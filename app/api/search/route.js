import { route, ok, escapeRegex } from "@/lib/api";
import { Order, Customer, Product, Quote, Supplier, User } from "@/models";
import { orderScope } from "@/lib/orders";
import { quoteScope } from "@/lib/quotes";
import { money } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/constants";

const BASE = { admin: "/admin", commercial: "/commercial", magasinier: "/magasin", livreur: "/livreur" };

// Recherche globale du back-office (Ctrl/⌘ + K), limitée à ce que chaque rôle peut voir
export const GET = route(async ({ session, query }) => {
  const term = String(query.q || "").trim();
  if (term.length < 2) return ok({ results: {} });
  const r = { $regex: escapeRegex(term), $options: "i" };
  const role = session.role;
  const base = BASE[role];
  const out = {};

  const oq = { ...(await orderScope(session)), $or: [{ number: r }, { customerName: r }, { customerPhone: r }] };
  const orders = await Order.find(oq).sort({ createdAt: -1 }).limit(6).lean();
  const orderHref = (o) => role === "magasinier" ? `/magasin/preparation` : role === "livreur" ? `/livreur/historique?q=${o.number}&open=${o._id}` : `${base}/commandes?q=${o.number}&open=${o._id}`;
  out.orders = orders.map((o) => ({ title: `${o.number} · ${o.customerName}`, sub: `${ORDER_STATUS[o.status]?.label} · ${o.city || ""}`, meta: money(o.total), href: orderHref(o) }));

  if (["admin", "commercial"].includes(role)) {
    const cq = { $or: [{ name: r }, { company: r }, { phone: r }, { city: r }] };
    if (role === "commercial") cq.commercial = session.id;
    const cs = await Customer.find(cq).limit(6).lean();
    out.customers = cs.map((c) => ({ title: c.name, sub: [c.company, c.phone, c.city].filter(Boolean).join(" · "), href: `${base}/clients/${c._id}` }));
    const qs = await Quote.find({ ...(await quoteScope(session)), $or: [{ number: r }, { customerName: r }] }).sort({ createdAt: -1 }).limit(5).lean();
    out.quotes = qs.map((q) => ({ title: `${q.number} · ${q.customerName}`, meta: money(q.total), href: `${base}/devis?open=${q._id}` }));
  }

  if (role !== "livreur") {
    const ps = await Product.find({ $or: [{ name: r }, { sku: r }, { viscosity: r }, { location: r }] }).limit(6).lean();
    const pHref = role === "admin" ? "/admin/produits" : role === "magasinier" ? "/magasin/stock" : "/commercial/catalogue";
    out.products = ps.map((p) => ({ title: p.name, sub: [p.sku, p.location && `emplacement ${p.location}`].filter(Boolean).join(" · "), meta: `stock ${p.stock}`, href: `${pHref}?q=${encodeURIComponent(p.name)}` }));
  }
  if (["admin", "magasinier"].includes(role)) {
    const ss = await Supplier.find({ $or: [{ name: r }, { contact: r }, { brands: r }] }).limit(4).lean();
    out.suppliers = ss.map((s) => ({ title: s.name, sub: s.contact, href: `${base}/fournisseurs?q=${encodeURIComponent(s.name)}` }));
  }
  if (role === "admin") {
    const us = await User.find({ role: { $ne: "client" }, $or: [{ name: r }, { email: r }] }).limit(4).lean();
    out.users = us.map((u) => ({ title: u.name, sub: `${u.role} · ${u.email}`, href: `/admin/utilisateurs?q=${encodeURIComponent(u.name)}` }));
  }
  return ok({ results: out });
}, { roles: ["admin", "commercial", "magasinier", "livreur"] });
