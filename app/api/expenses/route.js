import { route, ok, body, fail } from "@/lib/api";
import { Expense } from "@/models";

export const GET = route(async ({ query }) => {
  const q = {};
  if (query.category) q.category = query.category;
  if (query.from || query.to) {
    q.date = {};
    if (query.from) q.date.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.date.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  const items = await Expense.find(q).sort({ date: -1 }).limit(2000).lean();
  return ok({ items });
}, { roles: ["admin"] });

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!d.label || !(Number(d.amount) > 0)) fail(400, "Libellé et montant requis");
  d.user = session.id;
  d.userName = session.name;
  if (!d.date) delete d.date;
  return ok({ item: await Expense.create(d) }, 201);
}, { roles: ["admin", "livreur", "commercial"] });
