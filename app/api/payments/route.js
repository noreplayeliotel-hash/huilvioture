import { route, ok } from "@/lib/api";
import { Payment } from "@/models";

export const GET = route(async ({ session, query }) => {
  const q = {};
  if (session.role !== "admin") q.collectedBy = session.id;
  else if (query.collectedBy) q.collectedBy = query.collectedBy;
  if (query.method) q.method = query.method;
  if (query.from || query.to) {
    q.date = {};
    if (query.from) q.date.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.date.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  const items = await Payment.find(q).sort({ date: -1 }).limit(3000).lean();
  return ok({ items, total: items.reduce((s, p) => s + p.amount, 0) });
}, { roles: ["admin", "commercial", "livreur"] });
