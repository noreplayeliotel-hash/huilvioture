import { route, ok, body, fail } from "@/lib/api";
import { User, Customer, Order, Quote } from "@/models";

// Espace client : statistiques, produits habituels, coordonnées
export const GET = route(async ({ session }) => {
  const u = await User.findById(session.id).populate("customer").lean();
  const cid = u?.customer?._id;
  if (!cid) return ok({ user: u, stats: {}, favorites: [] });
  const orders = await Order.find({ customer: cid }).select("status total amountPaid createdAt items").lean();
  const valid = orders.filter((o) => o.status !== "annulee");
  const fav = {};
  for (const o of valid) for (const i of o.items) {
    const k = String(i.product);
    fav[k] ||= { product: k, name: i.name, qty: 0, times: 0, last: o.createdAt };
    fav[k].qty += i.qty;
    fav[k].times += 1;
    if (o.createdAt > fav[k].last) fav[k].last = o.createdAt;
  }
  const year = new Date(new Date().getFullYear(), 0, 1);
  return ok({
    user: u,
    stats: {
      orders: valid.length,
      inProgress: valid.filter((o) => ["en_attente", "confirmee", "en_preparation", "en_livraison"].includes(o.status)).length,
      spent: valid.reduce((s, o) => s + o.total, 0),
      spentYear: valid.filter((o) => o.createdAt >= year).reduce((s, o) => s + o.total, 0),
      due: valid.filter((o) => o.status === "livree").reduce((s, o) => s + Math.max(0, o.total - (o.amountPaid || 0)), 0),
      quotes: await Quote.countDocuments({ customer: cid, status: "envoye" }),
      since: u.customer.createdAt,
    },
    favorites: Object.values(fav).sort((a, b) => b.times - a.times || b.qty - a.qty).slice(0, 8),
  });
}, { roles: ["client"] });

// Mise à jour des coordonnées (nom, téléphone, adresse de livraison, société)
export const PUT = route(async ({ req, session }) => {
  const d = await body(req);
  const u = await User.findById(session.id);
  if (!u) fail(404, "Compte introuvable");
  if (d.name) u.name = String(d.name).trim();
  if (d.phone) u.phone = String(d.phone).trim();
  await u.save();
  if (u.customer) {
    const set = {};
    for (const k of ["name", "phone", "address", "city", "company", "taxId"]) if (d[k] !== undefined) set[k] = String(d[k]).trim();
    if (set.phone && (await Customer.exists({ phone: set.phone, _id: { $ne: u.customer } }))) fail(400, "Ce numéro est déjà utilisé par un autre client");
    await Customer.updateOne({ _id: u.customer }, { $set: set });
  }
  return ok({ ok: true });
}, { roles: ["client"] });
