import mongoose from "mongoose";
import { Order, Payment, Expense, Product, Customer, User, Category } from "@/models";

const TZ = process.env.APP_TZ || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const oid = (id) => new mongoose.Types.ObjectId(String(id));

export function scopeMatch(session, extra = {}) {
  const m = {};
  if (session.role === "commercial") m.commercial = oid(session.id);
  if (session.role === "livreur") m.livreur = oid(session.id);
  if (session.role === "admin") {
    if (extra.commercial) m.commercial = oid(extra.commercial);
    if (extra.livreur) m.livreur = oid(extra.livreur);
    if (extra.city) m.city = extra.city;
    if (extra.source) m.source = extra.source;
  }
  return m;
}

const fmtDay = (field) => ({ $dateToString: { format: "%Y-%m-%d", date: field, timezone: TZ } });

/** Rapport des ventes complet sur une période [start, end[ */
export async function salesReport({ start, end }, session, extra = {}) {
  const scope = scopeMatch(session, extra);
  const created = { ...scope, createdAt: { $gte: start, $lt: end } };
  const valid = { ...created, status: { $ne: "annulee" } };
  const delivered = { ...scope, status: "livree", deliveredAt: { $gte: start, $lt: end } };

  const payMatch = { date: { $gte: start, $lt: end } };
  if (session.role !== "admin") payMatch.collectedBy = oid(session.id);
  else if (extra.collectedBy) payMatch.collectedBy = oid(extra.collectedBy);
  // Pour un commercial : encaissements sur ses commandes
  let payOrderFilter = null;
  if (session.role === "commercial") {
    delete payMatch.collectedBy;
    const ids = await Order.find(scope, "_id").lean();
    payOrderFilter = ids.map((o) => o._id);
    payMatch.order = { $in: payOrderFilter };
  }

  const [
    summaryAgg, cancelledAgg, deliveredAgg, byDay, deliveredByDay, byProduct, byCategory, byCommercial, byLivreur,
    byCity, bySource, byStatus, byHour, payments, paymentsByMethod, paymentsByDay, expensesAgg, expensesByDay, expensesByCat,
    byCustomerType, topCustomers,
  ] = await Promise.all([
    Order.aggregate([
      { $match: valid },
      { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: "$total" }, cost: { $sum: "$totalCost" }, discount: { $sum: "$discount" }, deliveryFees: { $sum: "$deliveryFee" }, paid: { $sum: "$amountPaid" }, customers: { $addToSet: "$customer" } } },
    ]),
    Order.aggregate([{ $match: { ...created, status: "annulee" } }, { $group: { _id: null, n: { $sum: 1 }, amount: { $sum: "$total" } } }]),
    Order.aggregate([{ $match: delivered }, { $group: { _id: null, n: { $sum: 1 }, revenue: { $sum: "$total" }, cost: { $sum: "$totalCost" } } }]),
    Order.aggregate([
      { $match: valid },
      { $group: {
        _id: fmtDay("$createdAt"), orders: { $sum: 1 }, revenue: { $sum: "$total" }, cost: { $sum: "$totalCost" }, paid: { $sum: "$amountPaid" }, customers: { $addToSet: "$customer" },
        units: { $sum: { $reduce: { input: "$items", initialValue: 0, in: { $add: ["$$value", "$$this.qty"] } } } },
        liters: { $sum: { $reduce: { input: "$items", initialValue: 0, in: { $add: ["$$value", { $multiply: ["$$this.qty", { $ifNull: ["$$this.volume", 0] }] }] } } } },
      } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: delivered },
      { $group: { _id: fmtDay("$deliveredAt"), delivered: { $sum: 1 }, deliveredRevenue: { $sum: "$total" } } },
    ]),
    Order.aggregate([
      { $match: valid },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", name: { $first: "$items.name" }, qty: { $sum: "$items.qty" }, revenue: { $sum: "$items.total" }, cost: { $sum: { $multiply: ["$items.qty", { $ifNull: ["$items.costPrice", 0] }] } }, liters: { $sum: { $multiply: ["$items.qty", { $ifNull: ["$items.volume", 0] }] } } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: valid },
      { $unwind: "$items" },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p" } },
      { $unwind: { path: "$p", preserveNullAndEmptyArrays: true } },
      { $group: { _id: "$p.category", qty: { $sum: "$items.qty" }, revenue: { $sum: "$items.total" } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: valid },
      { $group: { _id: "$commercial", orders: { $sum: 1 }, revenue: { $sum: "$total" }, cost: { $sum: "$totalCost" } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: { ...scope, livreur: { $ne: null }, $or: [{ deliveredAt: { $gte: start, $lt: end } }, { createdAt: { $gte: start, $lt: end } }] } },
      { $group: {
        _id: "$livreur",
        assigned: { $sum: 1 },
        delivered: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "livree"] }, { $gte: ["$deliveredAt", start] }, { $lt: ["$deliveredAt", end] }] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", "echec"] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $in: ["$status", ["confirmee", "en_preparation", "en_livraison"]] }, 1, 0] } },
        deliveredAmount: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "livree"] }, { $gte: ["$deliveredAt", start] }] }, "$total", 0] } },
      } },
      { $sort: { delivered: -1 } },
    ]),
    Order.aggregate([{ $match: valid }, { $group: { _id: "$city", orders: { $sum: 1 }, revenue: { $sum: "$total" } } }, { $sort: { revenue: -1 } }]),
    Order.aggregate([{ $match: valid }, { $group: { _id: "$source", orders: { $sum: 1 }, revenue: { $sum: "$total" } } }, { $sort: { revenue: -1 } }]),
    Order.aggregate([{ $match: created }, { $group: { _id: "$status", n: { $sum: 1 }, amount: { $sum: "$total" } } }]),
    Order.aggregate([
      { $match: valid },
      { $group: { _id: { $hour: { date: "$createdAt", timezone: TZ } }, orders: { $sum: 1 }, revenue: { $sum: "$total" } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([{ $match: payMatch }, { $group: { _id: null, total: { $sum: "$amount" }, n: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: payMatch }, { $group: { _id: "$method", total: { $sum: "$amount" }, n: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    Payment.aggregate([{ $match: payMatch }, { $group: { _id: fmtDay("$date"), collected: { $sum: "$amount" } } }]),
    session.role === "admin"
      ? Expense.aggregate([{ $match: { date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: "$amount" } } }])
      : Promise.resolve([]),
    session.role === "admin"
      ? Expense.aggregate([{ $match: { date: { $gte: start, $lt: end } } }, { $group: { _id: fmtDay("$date"), expenses: { $sum: "$amount" } } }])
      : Promise.resolve([]),
    session.role === "admin"
      ? Expense.aggregate([{ $match: { date: { $gte: start, $lt: end } } }, { $group: { _id: "$category", total: { $sum: "$amount" } } }, { $sort: { total: -1 } }])
      : Promise.resolve([]),
    Order.aggregate([
      { $match: valid },
      { $lookup: { from: "customers", localField: "customer", foreignField: "_id", as: "c" } },
      { $unwind: { path: "$c", preserveNullAndEmptyArrays: true } },
      { $group: { _id: "$c.type", orders: { $sum: 1 }, revenue: { $sum: "$total" } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: valid },
      { $group: { _id: "$customer", name: { $first: "$customerName" }, orders: { $sum: 1 }, revenue: { $sum: "$total" }, paid: { $sum: "$amountPaid" } } },
      { $sort: { revenue: -1 } },
      { $limit: 15 },
    ]),
  ]);

  // Noms des utilisateurs / catégories
  const userIds = [...byCommercial, ...byLivreur].map((x) => x._id).filter(Boolean);
  const users = await User.find({ _id: { $in: userIds } }, "name commissionRate monthlyTarget").lean();
  const uMap = Object.fromEntries(users.map((u) => [String(u._id), u]));
  const cats = await Category.find({}, "name color").lean();
  const cMap = Object.fromEntries(cats.map((c) => [String(c._id), c]));

  // Fusion par jour
  const days = {};
  const ensure = (d) => (days[d] ||= { date: d, orders: 0, revenue: 0, cost: 0, margin: 0, delivered: 0, deliveredRevenue: 0, collected: 0, expenses: 0, unpaid: 0, customers: 0, units: 0, liters: 0 });
  for (const d of byDay) Object.assign(ensure(d._id), { orders: d.orders, revenue: d.revenue, cost: d.cost, margin: d.revenue - d.cost, unpaid: d.revenue - d.paid, customers: d.customers.length, units: d.units, liters: d.liters });
  for (const d of deliveredByDay) Object.assign(ensure(d._id), { delivered: d.delivered, deliveredRevenue: d.deliveredRevenue });
  for (const d of paymentsByDay) ensure(d._id).collected = d.collected;
  for (const d of expensesByDay) ensure(d._id).expenses = d.expenses;
  // Jours vides de la période (max 400 jours)
  const span = Math.round((end - start) / 86400000);
  if (span <= 400) {
    for (let t = new Date(start); t < end; t.setDate(t.getDate() + 1)) {
      ensure(new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(t));
    }
  }
  const series = Object.values(days).sort((a, b) => a.date.localeCompare(b.date));

  const s = summaryAgg[0] || {};
  const revenue = s.revenue || 0;
  const cost = s.cost || 0;
  const expenses = expensesAgg[0]?.total || 0;
  const del = deliveredAgg[0] || {};

  return {
    range: { start, end },
    summary: {
      orders: s.orders || 0,
      revenue,
      cost,
      margin: revenue - cost,
      marginRate: revenue ? ((revenue - cost) / revenue) * 100 : 0,
      discount: s.discount || 0,
      deliveryFees: s.deliveryFees || 0,
      avgBasket: s.orders ? revenue / s.orders : 0,
      customers: s.customers?.length || 0,
      unpaid: revenue - (s.paid || 0),
      cancelled: cancelledAgg[0]?.n || 0,
      cancelledAmount: cancelledAgg[0]?.amount || 0,
      delivered: del.n || 0,
      deliveredRevenue: del.revenue || 0,
      collected: payments[0]?.total || 0,
      expenses,
      netProfit: revenue - cost - expenses,
      units: byProduct.reduce((a, p) => a + p.qty, 0),
      liters: byProduct.reduce((a, p) => a + (p.liters || 0), 0),
    },
    series,
    byProduct: byProduct.map((p) => ({ id: p._id, name: p.name, qty: p.qty, liters: p.liters, revenue: p.revenue, margin: p.revenue - p.cost })),
    byCategory: byCategory.map((c) => ({ name: cMap[String(c._id)]?.name || "Sans catégorie", color: cMap[String(c._id)]?.color, qty: c.qty, revenue: c.revenue })),
    byCommercial: byCommercial.map((c) => {
      const u = uMap[String(c._id)];
      return { id: c._id, name: u?.name || "Direct / site web", orders: c.orders, revenue: c.revenue, margin: c.revenue - c.cost, commission: u ? (c.revenue * (u.commissionRate || 0)) / 100 : 0, target: u?.monthlyTarget || 0 };
    }),
    byLivreur: byLivreur.map((l) => ({ id: l._id, name: uMap[String(l._id)]?.name || "—", ...l, _id: undefined })),
    byCity: byCity.map((c) => ({ name: c._id || "Non renseignée", orders: c.orders, revenue: c.revenue })),
    bySource: bySource.map((c) => ({ name: c._id, orders: c.orders, revenue: c.revenue })),
    byStatus: byStatus.map((c) => ({ status: c._id, n: c.n, amount: c.amount })),
    byHour: byHour.map((h) => ({ hour: h._id, orders: h.orders, revenue: h.revenue })),
    byPaymentMethod: paymentsByMethod.map((p) => ({ method: p._id, total: p.total, n: p.n })),
    byCustomerType: byCustomerType.map((c) => ({ type: c._id || "particulier", orders: c.orders, revenue: c.revenue })),
    expensesByCategory: expensesByCat.map((e) => ({ category: e._id, total: e.total })),
    topCustomers: topCustomers.map((c) => ({ id: c._id, name: c.name, orders: c.orders, revenue: c.revenue, debt: c.revenue - c.paid })),
  };
}

/** Indicateurs globaux (hors période) */
export async function globalIndicators(session) {
  const scope = scopeMatch(session);
  const [statusCounts, debtAgg, lowStock, products, customers, unassigned] = await Promise.all([
    Order.aggregate([{ $match: { ...scope, status: { $in: ["en_attente", "confirmee", "en_preparation", "en_livraison", "echec"] } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...scope, status: { $ne: "annulee" } } }, { $group: { _id: null, debt: { $sum: { $subtract: ["$total", "$amountPaid"] } } } }]),
    session.role === "admin" ? Product.find({ active: true, $expr: { $lte: ["$stock", "$minStock"] } }, "name stock minStock volume").sort({ stock: 1 }).limit(20).lean() : [],
    session.role === "admin" ? Product.countDocuments({ active: true }) : 0,
    Customer.countDocuments(session.role === "commercial" ? { commercial: session.id } : {}),
    session.role === "admin" ? Order.countDocuments({ livreur: null, status: { $in: ["en_attente", "confirmee", "en_preparation"] } }) : 0,
  ]);
  return {
    pending: Object.fromEntries(statusCounts.map((s) => [s._id, s.n])),
    debt: debtAgg[0]?.debt || 0,
    lowStock,
    products,
    customers,
    unassigned,
  };
}
