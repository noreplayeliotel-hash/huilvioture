import { route, ok, body, fail, escapeRegex } from "@/lib/api";
import { Order } from "@/models";
import { createOrder, orderScope } from "@/lib/orders";

export const GET = route(async ({ session, query }) => {
  const q = await orderScope(session);
  for (const f of ["status", "paymentStatus", "source", "city", "paymentMethod"]) if (query[f]) q[f] = query[f];
  if (query.status === "actives") q.status = { $in: ["confirmee", "en_preparation", "en_livraison"] };
  if (query.status === "a_preparer") q.status = { $in: ["confirmee", "en_preparation"] };
  if (query.status === "ouvertes") q.status = { $in: ["en_attente", "confirmee", "en_preparation", "en_livraison"] };
  if (session.role === "admin") {
    if (query.livreur === "none") q.livreur = null;
    else if (query.livreur) q.livreur = query.livreur;
    if (query.commercial) q.commercial = query.commercial;
  }
  if (query.customer) q.customer = query.customer;
  const dateField = query.dateField === "deliveredAt" ? "deliveredAt" : query.dateField === "deliveryDate" ? "deliveryDate" : "createdAt";
  if (query.from || query.to) {
    q[dateField] = {};
    if (query.from) q[dateField].$gte = new Date(query.from + "T00:00:00");
    if (query.to) q[dateField].$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ number: r }, { customerName: r }, { customerPhone: r }, { city: r }];
  }
  const items = await Order.find(q)
    .populate("livreur", "name phone")
    .populate("commercial", "name")
    .sort({ createdAt: -1 })
    .limit(Math.min(parseInt(query.limit || "1000", 10), 5000))
    .lean();
  return ok({ items });
}, { roles: ["admin", "commercial", "livreur", "magasinier", "client"] });

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (session?.role === "livreur") fail(403, "Les livreurs ne créent pas de commandes");
  if (!session || session.role === "client") {
    if (!d.customerName || !d.customerPhone || !d.address || !d.city) fail(400, "Nom, téléphone, adresse et ville requis");
    if (!/^[+\d\s]{8,}$/.test(d.customerPhone)) fail(400, "Numéro de téléphone invalide");
  }
  const order = await createOrder(d, session, session ? session.role : "site");
  return ok({ item: order, number: order.number }, 201);
});
