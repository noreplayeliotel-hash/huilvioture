import { route, ok, body, fail } from "@/lib/api";
import { Product, StockMovement } from "@/models";
import { applyMovement } from "@/lib/stock";

const STOCK_ROLES = ["admin", "magasinier"];

export const GET = route(async ({ query }) => {
  const q = {};
  for (const f of ["product", "type", "user", "purchase", "inventory", "order"]) if (query[f]) q[f] = query[f];
  if (query.direction === "in") q.qty = { $gt: 0 };
  if (query.direction === "out") q.qty = { $lt: 0 };
  if (query.from || query.to) {
    q.createdAt = {};
    if (query.from) q.createdAt.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.createdAt.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  const items = await StockMovement.find(q).sort({ createdAt: -1 }).limit(Math.min(parseInt(query.limit || "2000", 10), 5000)).lean();
  const products = await Product.find({}, "name stock minStock costPrice price active").lean();
  const active = products.filter((p) => p.active);
  const summary = {
    value: products.reduce((s, p) => s + Math.max(0, p.stock || 0) * (p.costPrice || 0), 0),
    saleValue: products.reduce((s, p) => s + Math.max(0, p.stock || 0) * (p.price || 0), 0),
    low: active.filter((p) => p.stock > 0 && p.stock <= p.minStock).length,
    out: active.filter((p) => p.stock <= 0).length,
    count: active.length,
    units: products.reduce((s, p) => s + Math.max(0, p.stock || 0), 0),
    in: items.filter((m) => m.qty > 0).reduce((s, m) => s + m.qty, 0),
    outQty: items.filter((m) => m.qty < 0).reduce((s, m) => s - m.qty, 0),
  };
  return ok({ items, summary });
}, { roles: STOCK_ROLES });

// Mouvement manuel : entrée simple, ajustement (stock réel), perte / casse, retour client
export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!["entree", "ajustement", "perte", "retour"].includes(d.type)) fail(400, "Type de mouvement invalide");
  const p = await Product.findById(d.product);
  if (!p) fail(404, "Produit introuvable");
  let qty = Number(d.qty);
  if (isNaN(qty) || qty < 0) fail(400, "Quantité invalide");
  if (d.type === "ajustement") qty = qty - p.stock; // qty = stock réel compté
  else if (d.type === "perte") qty = -qty;
  if (qty === 0) fail(400, "Aucun changement de stock");
  if (["ajustement", "perte"].includes(d.type) && !String(d.reason || "").trim()) fail(400, "Indiquez le motif (obligatoire pour une perte ou un ajustement)");
  const { movement } = await applyMovement({ product: p, qty, type: d.type, session, unitCost: Number(d.unitCost) || undefined, supplier: d.supplier, reason: d.reason });
  if (d.type === "entree" && Number(d.unitCost) > 0 && d.updateCost && session.role === "admin") await Product.updateOne({ _id: p._id }, { costPrice: Number(d.unitCost) });
  return ok({ item: movement }, 201);
}, { roles: STOCK_ROLES });
