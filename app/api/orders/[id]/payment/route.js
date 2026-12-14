import { route, ok, body, fail } from "@/lib/api";
import { Order } from "@/models";
import { addPayment, orderScope } from "@/lib/orders";

export const POST = route(async ({ req, params, session }) => {
  const o = await Order.findOne({ _id: params.id, ...(await orderScope(session)) });
  if (!o) fail(404, "Commande introuvable");
  if (o.status === "annulee") fail(400, "Commande annulée");
  const d = await body(req);
  await addPayment(o, d, session);
  return ok({ item: o });
}, { roles: ["admin", "commercial", "livreur"] });
