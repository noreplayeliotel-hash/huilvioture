import { route, ok } from "@/lib/api";
import { Product, Order, Message, Purchase, Inventory, Quote, FollowUp } from "@/models";
import { overdueCount } from "@/lib/receivables";

// Compteurs pour les pastilles du menu de l'espace équipe
export const GET = route(async ({ session }) => {
  const r = session.role;
  const out = {};
  if (["admin", "magasinier"].includes(r)) {
    out.lowStock = await Product.countDocuments({ active: true, $expr: { $lte: ["$stock", "$minStock"] } });
    out.toPrepare = await Order.countDocuments({ status: { $in: ["confirmee", "en_preparation"] }, preparedAt: null });
    out.draftPurchases = await Purchase.countDocuments({ status: "brouillon" });
    out.openInventories = await Inventory.countDocuments({ status: "en_cours" });
  }
  if (r === "admin") {
    out.pendingOrders = await Order.countDocuments({ status: "en_attente" });
    out.unassigned = await Order.countDocuments({ status: { $in: ["confirmee", "en_preparation"] }, livreur: null });
    out.messages = await Message.countDocuments({ read: { $ne: true } });
  }
  if (r === "commercial") out.pendingOrders = await Order.countDocuments({ status: "en_attente", commercial: session.id });
  if (["admin", "commercial"].includes(r)) {
    const mine = r === "commercial" ? { commercial: session.id } : {};
    const now = new Date();
    out.openQuotes = await Quote.countDocuments({ ...mine, status: "envoye", validUntil: { $gte: new Date(now.toDateString()) } });
    out.expiringQuotes = await Quote.countDocuments({ ...mine, status: "envoye", validUntil: { $gte: new Date(now.toDateString()), $lt: new Date(now.getTime() + 3 * 86400000) } });
    out.overdue = await overdueCount(session);
    out.promisesToday = await FollowUp.countDocuments({ ...(r === "commercial" ? { by: session.id } : {}), result: "promesse", done: false, promiseDate: { $lt: new Date(new Date(now.toDateString()).getTime() + 86400000) } });
  }
  if (r === "livreur") out.deliveries = await Order.countDocuments({ livreur: session.id, status: { $in: ["confirmee", "en_preparation", "en_livraison"] } });
  return ok(out);
}, { roles: ["admin", "commercial", "livreur", "magasinier"] });
