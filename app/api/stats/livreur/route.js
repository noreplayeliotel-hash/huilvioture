import mongoose from "mongoose";
import { route, ok } from "@/lib/api";
import { Order, Payment } from "@/models";

// Performances du livreur connecté sur 30 jours
export const GET = route(async ({ session }) => {
  const me = new mongoose.Types.ObjectId(session.id);
  const since = new Date(Date.now() - 30 * 86400000);
  since.setHours(0, 0, 0, 0);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [orders, pays] = await Promise.all([
    Order.find({ livreur: me, updatedAt: { $gte: since }, status: { $in: ["livree", "echec"] } }).select("status deliveredAt updatedAt createdAt city total history").lean(),
    Payment.aggregate([{ $match: { collectedBy: me, createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Africa/Tunis" } }, amount: { $sum: "$amount" } } }]),
  ]);
  const days = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const k = d.toLocaleDateString("sv-SE", { timeZone: "Africa/Tunis" });
    days[k] = { date: k, delivered: 0, failed: 0, collected: 0 };
  }
  const cities = {};
  let delays = [];
  for (const o of orders) {
    const at = o.status === "livree" ? o.deliveredAt || o.updatedAt : o.updatedAt;
    const k = new Date(at).toLocaleDateString("sv-SE", { timeZone: "Africa/Tunis" });
    if (days[k]) days[k][o.status === "livree" ? "delivered" : "failed"]++;
    if (o.status === "livree") {
      cities[o.city || "—"] = (cities[o.city || "—"] || 0) + 1;
      delays.push((new Date(at) - new Date(o.createdAt)) / 3600000);
    }
  }
  for (const p of pays) if (days[p._id]) days[p._id].collected = p.amount;
  const delivered = orders.filter((o) => o.status === "livree");
  const failed = orders.filter((o) => o.status === "echec");
  const month = delivered.filter((o) => new Date(o.deliveredAt || o.updatedAt) >= monthStart).length;
  delays = delays.sort((a, b) => a - b);
  return ok({
    summary: {
      delivered: delivered.length, failed: failed.length, month,
      successRate: delivered.length + failed.length ? (delivered.length / (delivered.length + failed.length)) * 100 : null,
      collected: pays.reduce((s, p) => s + p.amount, 0),
      medianHours: delays.length ? delays[Math.floor(delays.length / 2)] : null,
    },
    days: Object.values(days),
    cities: Object.entries(cities).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 8),
  });
}, { roles: ["livreur"] });
