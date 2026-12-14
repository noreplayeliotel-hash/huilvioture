import { route, ok, dayRange } from "@/lib/api";
import { Product, StockMovement, Order, Purchase, Inventory } from "@/models";

// Tableau de bord du magasin
export const GET = route(async () => {
  const { start, end } = dayRange();
  const monthStart = new Date(start.getFullYear(), start.getMonth(), 1);
  const since30 = new Date(start); since30.setDate(since30.getDate() - 29);
  const [products, today, toPrepare, purchasesMonth, openInv, lastMoves, outByProduct, moveDays] = await Promise.all([
    Product.find({ active: true }, "name sku stock minStock costPrice price location volume unit").sort({ stock: 1 }).lean(),
    StockMovement.find({ createdAt: { $gte: start, $lt: end } }).lean(),
    Order.find({ status: { $in: ["confirmee", "en_preparation"] } }, "number customerName city status items deliveryDate preparedAt createdAt livreur").populate("livreur", "name").sort({ deliveryDate: 1, createdAt: 1 }).lean(),
    Purchase.find({ status: "recue", receivedAt: { $gte: monthStart } }, "total").lean(),
    Inventory.countDocuments({ status: "en_cours" }),
    StockMovement.find().sort({ createdAt: -1 }).limit(12).lean(),
    // ventes des 30 derniers jours par produit -> couverture en jours
    StockMovement.aggregate([
      { $match: { type: "sortie", createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      { $group: { _id: "$product", qty: { $sum: { $multiply: ["$qty", -1] } } } },
    ]),
    // entrées / sorties par jour (30 j) pour les courbes
    StockMovement.aggregate([
      { $match: { createdAt: { $gte: since30 } } },
      { $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Africa/Tunis" } },
        in: { $sum: { $cond: [{ $gt: ["$qty", 0] }, "$qty", 0] } },
        out: { $sum: { $cond: [{ $lt: ["$qty", 0] }, { $multiply: ["$qty", -1] }, 0] } },
      } },
    ]),
  ]);
  const md = Object.fromEntries(moveDays.map((d) => [d._id, d]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const k = new Date(since30.getTime() + i * 86400000 + 12 * 3600000).toLocaleDateString("sv-SE", { timeZone: "Africa/Tunis" });
    return { date: k, in: md[k]?.in || 0, out: md[k]?.out || 0 };
  });
  const sold = Object.fromEntries(outByProduct.map((x) => [String(x._id), x.qty]));
  const alerts = products
    .filter((p) => p.stock <= p.minStock)
    .map((p) => {
      const perDay = (sold[String(p._id)] || 0) / 30;
      return { ...p, perDay, daysLeft: perDay > 0 ? Math.floor(Math.max(0, p.stock) / perDay) : null, suggested: Math.max(0, Math.ceil(p.minStock * 3 - p.stock)) };
    });
  return ok({
    days,
    kpi: {
      value: products.reduce((s, p) => s + Math.max(0, p.stock) * (p.costPrice || 0), 0),
      units: products.reduce((s, p) => s + Math.max(0, p.stock), 0),
      out: products.filter((p) => p.stock <= 0).length,
      low: products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length,
      toPrepare: toPrepare.filter((o) => !o.preparedAt).length,
      ready: toPrepare.filter((o) => o.preparedAt).length,
      inToday: today.filter((m) => m.qty > 0).reduce((s, m) => s + m.qty, 0),
      outToday: today.filter((m) => m.qty < 0).reduce((s, m) => s - m.qty, 0),
      purchasesMonth: purchasesMonth.reduce((s, p) => s + p.total, 0),
      openInventories: openInv,
    },
    alerts,
    toPrepare,
    lastMoves,
  });
}, { roles: ["admin", "magasinier"] });
