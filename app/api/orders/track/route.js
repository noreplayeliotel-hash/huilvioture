import { route, ok, fail } from "@/lib/api";
import { Order } from "@/models";

export const GET = route(async ({ query }) => {
  if (!query.number || !query.phone) fail(400, "Numéro de commande et téléphone requis");
  const o = await Order.findOne({ number: query.number.trim().toUpperCase() }).populate("livreur", "name phone").lean();
  const digits = (s) => String(s || "").replace(/\D/g, "").slice(-8);
  if (!o || digits(o.customerPhone) !== digits(query.phone)) fail(404, "Aucune commande trouvée avec ces informations");
  return ok({
    item: {
      number: o.number, status: o.status, createdAt: o.createdAt, deliveredAt: o.deliveredAt, total: o.total,
      paymentStatus: o.paymentStatus, items: o.items.map(({ name, qty, unitPrice, total }) => ({ name, qty, unitPrice, total })),
      city: o.city, address: o.address, deliveryFee: o.deliveryFee, subtotal: o.subtotal, discount: o.discount,
      livreur: o.livreur ? { name: o.livreur.name, phone: o.livreur.phone } : null,
      history: o.history.map(({ status, at, note }) => ({ status, at, note })),
    },
  });
});
