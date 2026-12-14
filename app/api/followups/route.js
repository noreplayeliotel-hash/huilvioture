import { route, ok, body, fail } from "@/lib/api";
import { FollowUp, Customer } from "@/models";

async function canSee(session, customerId) {
  if (session.role === "admin") return true;
  const c = await Customer.findById(customerId).lean();
  return c && String(c.commercial) === session.id;
}

export const GET = route(async ({ session, query }) => {
  const q = {};
  if (query.customer) {
    if (!(await canSee(session, query.customer))) fail(403, "Accès refusé");
    q.customer = query.customer;
  } else if (session.role === "commercial") q.by = session.id;
  if (query.pending === "true") Object.assign(q, { result: "promesse", done: false });
  const items = await FollowUp.find(q).sort({ createdAt: -1 }).limit(300).lean();
  return ok({ items });
}, { roles: ["admin", "commercial"] });

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!d.customer) fail(400, "Client requis");
  if (!(await canSee(session, d.customer))) fail(403, "Ce client n'est pas dans votre portefeuille");
  const c = await Customer.findById(d.customer).lean();
  if (d.result === "promesse" && !d.promiseDate) fail(400, "Date de la promesse requise");
  const f = await FollowUp.create({
    customer: c._id, customerName: c.name, channel: d.channel, result: d.result, note: d.note,
    promiseDate: d.promiseDate || undefined, promiseAmount: d.promiseAmount || undefined,
    by: session.id, byName: session.name,
  });
  return ok({ item: f }, 201);
}, { roles: ["admin", "commercial"] });
