import { route, ok, body, fail } from "@/lib/api";
import { Customer, Order, Payment } from "@/models";

async function load(id, session) {
  const c = await Customer.findById(id);
  if (!c) fail(404, "Client introuvable");
  if (session.role === "commercial" && String(c.commercial) !== session.id) fail(403, "Ce client n'est pas dans votre portefeuille");
  return c;
}

export const GET = route(async ({ params, session }) => {
  await load(params.id, session);
  const item = await Customer.findById(params.id).populate("commercial", "name").lean();
  const orders = await Order.find({ customer: params.id }).sort({ createdAt: -1 }).limit(200).lean();
  const payments = await Payment.find({ customer: params.id }).sort({ date: -1 }).limit(200).lean();
  const valid = orders.filter((o) => o.status !== "annulee");
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const paid = valid.reduce((s, o) => s + (o.amountPaid || 0), 0);
  return ok({ item, orders, payments, summary: { revenue, paid, debt: revenue - paid, count: valid.length } });
}, { roles: ["admin", "commercial"] });

export const PUT = route(async ({ req, params, session }) => {
  const c = await load(params.id, session);
  const d = await body(req);
  delete d._id;
  if (session.role === "commercial") delete d.commercial;
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = null;
  Object.assign(c, d);
  await c.save();
  return ok({ item: c });
}, { roles: ["admin", "commercial"] });

export const DELETE = route(async ({ params }) => {
  if (await Order.exists({ customer: params.id })) {
    await Customer.findByIdAndUpdate(params.id, { active: false });
    return ok({ ok: true, archived: true, message: "Client avec historique : il a été désactivé." });
  }
  await Customer.findByIdAndDelete(params.id);
  return ok({ ok: true });
}, { roles: ["admin"] });
