import { route, ok, body, fail } from "@/lib/api";
import { Visit, Customer } from "@/models";

export const GET = route(async ({ session, query }) => {
  const q = {};
  if (session.role === "commercial") q.commercial = session.id;
  else if (query.commercial) q.commercial = query.commercial;
  if (query.from || query.to) {
    q.date = {};
    if (query.from) q.date.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.date.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  const items = await Visit.find(q).sort({ date: -1 }).limit(1000).lean();
  return ok({ items });
}, { roles: ["admin", "commercial"] });

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!d.customer) fail(400, "Client requis");
  const c = await Customer.findById(d.customer);
  if (!c) fail(404, "Client introuvable");
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  const v = await Visit.create({
    ...d, customerName: c.name,
    commercial: session.role === "commercial" ? session.id : d.commercial || session.id,
    commercialName: session.name,
  });
  return ok({ item: v }, 201);
}, { roles: ["admin", "commercial"] });
