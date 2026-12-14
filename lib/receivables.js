import mongoose from "mongoose";
import { Order, Customer, Payment, FollowUp } from "@/models";

const DAY = 86400000;
const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;

/** Filtre des commandes visibles : le commercial ne voit que son portefeuille */
export async function receivableScope(session) {
  if (session.role !== "commercial") return {};
  const mine = await Customer.find({ commercial: session.id }).distinct("_id");
  return { $or: [{ commercial: new mongoose.Types.ObjectId(session.id) }, { customer: { $in: mine } }] };
}

const unpaid = { $expr: { $gt: [{ $subtract: ["$total", { $ifNull: ["$amountPaid", 0] }] }, 0.001] } };

/** Créances = commandes livrées non soldées, regroupées par client avec balance âgée */
export async function receivables(session) {
  const scope = await receivableScope(session);
  const orders = await Order.find({ ...scope, status: "livree", ...unpaid })
    .select("number customer customerName customerPhone city total amountPaid deliveredAt createdAt commercial")
    .populate("commercial", "name")
    .lean();
  const now = Date.now();
  const map = new Map();
  for (const o of orders) {
    const k = String(o.customer);
    const rest = round3(o.total - (o.amountPaid || 0));
    const at = o.deliveredAt || o.createdAt;
    const age = Math.floor((now - new Date(at).getTime()) / DAY);
    const c = map.get(k) || { customer: k, name: o.customerName, phone: o.customerPhone, city: o.city, commercial: o.commercial?.name, debt: 0, orders: [], b0: 0, b30: 0, b60: 0, b90: 0, oldest: at };
    c.debt = round3(c.debt + rest);
    c.orders.push({ _id: o._id, number: o.number, total: o.total, rest, at, age });
    c[age <= 30 ? "b0" : age <= 60 ? "b30" : age <= 90 ? "b60" : "b90"] += rest;
    if (new Date(at) < new Date(c.oldest)) c.oldest = at;
    map.set(k, c);
  }
  const ids = [...map.keys()].map((x) => new mongoose.Types.ObjectId(x));
  const [customers, lastPay, follows] = await Promise.all([
    Customer.find({ _id: { $in: ids } }).select("type creditLimit company phone").lean(),
    Payment.aggregate([{ $match: { customer: { $in: ids } } }, { $group: { _id: "$customer", at: { $max: "$date" }, last: { $max: "$createdAt" } } }]),
    FollowUp.aggregate([{ $match: { customer: { $in: ids } } }, { $sort: { createdAt: -1 } }, { $group: { _id: "$customer", last: { $first: "$$ROOT" }, n: { $sum: 1 } } }]),
  ]);
  const cMap = Object.fromEntries(customers.map((c) => [String(c._id), c]));
  const pMap = Object.fromEntries(lastPay.map((p) => [String(p._id), p.at || p.last]));
  const fMap = Object.fromEntries(follows.map((f) => [String(f._id), f]));
  const rows = [...map.values()].map((r) => {
    const c = cMap[r.customer] || {};
    const f = fMap[r.customer];
    const age = Math.floor((now - new Date(r.oldest).getTime()) / DAY);
    return {
      ...r,
      b0: round3(r.b0), b30: round3(r.b30), b60: round3(r.b60), b90: round3(r.b90),
      age,
      type: c.type,
      company: c.company,
      creditLimit: c.creditLimit || 0,
      overLimit: c.creditLimit > 0 && r.debt > c.creditLimit,
      lastPayment: pMap[r.customer] || null,
      followUps: f?.n || 0,
      lastFollowUp: f?.last || null,
      risk: age > 90 || (c.creditLimit > 0 && r.debt > c.creditLimit) ? "eleve" : age > 45 ? "moyen" : "faible",
    };
  });
  rows.sort((a, b) => b.debt - a.debt);
  const sum = (k) => round3(rows.reduce((s, r) => s + r[k], 0));
  return {
    rows,
    summary: { total: sum("debt"), b0: sum("b0"), b30: sum("b30"), b60: sum("b60"), b90: sum("b90"), customers: rows.length, overLimit: rows.filter((r) => r.overLimit).length, highRisk: rows.filter((r) => r.risk === "eleve").length },
  };
}

/** Nombre de clients avec un impayé de plus de 30 jours (pastille du menu) */
export async function overdueCount(session) {
  const scope = await receivableScope(session);
  const r = await Order.aggregate([
    { $match: { ...scope, status: "livree", deliveredAt: { $lt: new Date(Date.now() - 30 * DAY) }, ...unpaid } },
    { $group: { _id: "$customer" } },
    { $count: "n" },
  ]);
  return r[0]?.n || 0;
}
