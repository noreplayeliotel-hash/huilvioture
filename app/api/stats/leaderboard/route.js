import { route, ok } from "@/lib/api";
import { Order, User, Quote, Visit } from "@/models";

// Classement des commerciaux sur le mois (CA, commandes, devis gagnés, visites)
export const GET = route(async ({ session, query }) => {
  const now = new Date();
  const m = query.month ? new Date(query.month + "-01T00:00:00") : new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(m.getFullYear(), m.getMonth() + 1, 1);
  const users = await User.find({ role: "commercial", active: true }).select("name zone monthlyTarget commissionRate").lean();
  const [sales, quotes, visits] = await Promise.all([
    Order.aggregate([{ $match: { commercial: { $ne: null }, status: { $ne: "annulee" }, createdAt: { $gte: m, $lt: end } } }, { $group: { _id: "$commercial", revenue: { $sum: "$total" }, orders: { $sum: 1 }, margin: { $sum: { $subtract: ["$total", { $ifNull: ["$totalCost", 0] }] } }, customers: { $addToSet: "$customer" } } }]),
    Quote.aggregate([{ $match: { createdAt: { $gte: m, $lt: end } } }, { $group: { _id: "$commercial", sent: { $sum: 1 }, won: { $sum: { $cond: [{ $in: ["$status", ["accepte", "converti"]] }, 1, 0] } } } }]),
    Visit.aggregate([{ $match: { date: { $gte: m, $lt: end } } }, { $group: { _id: "$commercial", n: { $sum: 1 } } }]).catch(() => []),
  ]);
  const S = Object.fromEntries(sales.map((x) => [String(x._id), x]));
  const Q = Object.fromEntries(quotes.map((x) => [String(x._id), x]));
  const V = Object.fromEntries(visits.map((x) => [String(x._id), x]));
  const rows = users.map((u) => {
    const s = S[String(u._id)] || {};
    const revenue = s.revenue || 0;
    return {
      id: String(u._id), name: u.name, zone: u.zone, me: String(u._id) === session.id,
      revenue, orders: s.orders || 0, customers: s.customers?.length || 0,
      margin: session.role === "admin" ? s.margin || 0 : undefined,
      target: u.monthlyTarget || 0, progress: u.monthlyTarget ? (revenue / u.monthlyTarget) * 100 : null,
      commission: session.role === "admin" || String(u._id) === session.id ? (revenue * (u.commissionRate || 0)) / 100 : undefined,
      quotes: Q[String(u._id)]?.sent || 0, quotesWon: Q[String(u._id)]?.won || 0, visits: V[String(u._id)]?.n || 0,
    };
  }).sort((a, b) => b.revenue - a.revenue).map((r, i) => ({ ...r, rank: i + 1 }));
  const daysIn = (end - m) / 86400000;
  const elapsed = Math.min(daysIn, Math.max(1, (Math.min(now, end) - m) / 86400000));
  return ok({ rows, month: m, daysIn, elapsed });
}, { roles: ["admin", "commercial"] });
