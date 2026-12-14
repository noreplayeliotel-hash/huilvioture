import { Quote, Product, User, getSettings, nextNumber } from "@/models";
import { fail } from "./api";
import { resolveCustomer, createOrder } from "./orders";
import { quoteStatus } from "./constants";

const PRO_TYPES = ["garage", "station", "revendeur", "entreprise", "industriel", "agricole"];
const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;

export async function quoteScope(session) {
  if (session.role === "commercial") return { commercial: session.id };
  if (session.role === "client") {
    const u = await User.findById(session.id).lean();
    return { customer: u?.customer || null, status: { $ne: "brouillon" } };
  }
  return {};
}

/** Calcule les lignes et totaux d'un devis (pas de contrôle de stock : c'est une proposition) */
export async function quoteFields(d, session) {
  if (!Array.isArray(d.items) || !d.items.length) fail(400, "Ajoutez au moins un produit");
  const customer = await resolveCustomer(d, session);
  const pro = PRO_TYPES.includes(customer.type);
  const items = [];
  for (const line of d.items) {
    const p = await Product.findById(line.product);
    if (!p) fail(400, "Produit introuvable");
    const qty = Math.max(1, parseInt(line.qty, 10) || 1);
    const unitPrice = line.unitPrice !== undefined && line.unitPrice !== "" && !isNaN(Number(line.unitPrice)) ? Number(line.unitPrice) : pro && p.proPrice ? p.proPrice : p.price;
    items.push({ product: p._id, name: p.name, sku: p.sku, volume: p.volume, qty, unitPrice: round3(unitPrice), costPrice: p.costPrice || 0, total: round3(unitPrice * qty) });
  }
  const s = await getSettings();
  const subtotal = round3(items.reduce((a, i) => a + i.total, 0));
  const discount = round3(d.discount || 0);
  const deliveryFee = d.deliveryFee !== undefined && d.deliveryFee !== "" ? round3(d.deliveryFee) : subtotal >= (s.freeDeliveryFrom || Infinity) ? 0 : s.deliveryFee || 0;
  const validUntil = d.validUntil ? new Date(d.validUntil + "T00:00:00") : new Date(Date.now() + 15 * 86400000);
  return {
    customer: customer._id,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    address: d.address || customer.address,
    city: d.city || customer.city,
    items,
    subtotal,
    discount,
    deliveryFee,
    total: round3(Math.max(0, subtotal - discount + deliveryFee)),
    totalCost: round3(items.reduce((a, i) => a + i.costPrice * i.qty, 0)),
    validUntil,
    conditions: d.conditions,
    notes: d.notes,
    commercial: session.role === "commercial" ? session.id : d.commercial || customer.commercial || undefined,
  };
}

export async function createQuote(d, session) {
  const f = await quoteFields(d, session);
  const status = d.send ? "envoye" : "brouillon";
  return Quote.create({
    ...f,
    number: await nextNumber("DEV"),
    status,
    createdBy: session.id,
    createdByName: session.name,
    history: [{ status, note: "Devis créé", byName: session.name }],
  });
}

const ALLOWED = {
  admin: ["brouillon", "envoye", "accepte", "refuse"],
  commercial: ["brouillon", "envoye", "accepte", "refuse"],
  client: ["accepte", "refuse"],
};

export async function setQuoteStatus(q, status, session, note) {
  if (!(ALLOWED[session.role] || []).includes(status)) fail(403, "Action non autorisée");
  if (q.status === "converti") fail(400, "Devis déjà converti en commande");
  if (session.role === "client" && quoteStatus(q) !== "envoye") fail(400, "Ce devis n'attend plus de réponse");
  q.status = status;
  if (status === "refuse") q.refuseReason = note;
  q.history.push({ status, note, byName: session.name });
  await q.save();
  return q;
}

/** Transforme le devis en commande confirmée (le stock est réservé à ce moment-là) */
export async function convertQuote(q, session) {
  if (q.status === "converti") fail(400, `Déjà converti (${q.orderNumber})`);
  if (q.status === "refuse") fail(400, "Devis refusé : impossible de le convertir");
  const order = await createOrder(
    {
      customer: q.customer,
      items: q.items.map((i) => ({ product: i.product, qty: i.qty, unitPrice: i.unitPrice })),
      discount: q.discount,
      deliveryFee: q.deliveryFee,
      address: q.address,
      city: q.city,
      notes: [q.notes, `Issue du devis ${q.number}`].filter(Boolean).join(" — "),
      commercial: q.commercial,
      quote: q._id,
    },
    session,
    "devis"
  );
  q.status = "converti";
  q.order = order._id;
  q.orderNumber = order.number;
  q.convertedAt = new Date();
  q.history.push({ status: "converti", note: `Commande ${order.number}`, byName: session.name });
  await q.save();
  return order;
}
