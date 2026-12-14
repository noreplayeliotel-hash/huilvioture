import { route, ok, body, escapeRegex } from "@/lib/api";
import { Purchase, nextNumber } from "@/models";
import { purchaseFields } from "@/lib/purchases";
import { receivePurchase } from "@/lib/stock";

const ROLES = ["admin", "magasinier"];

export const GET = route(async ({ query }) => {
  const q = {};
  for (const f of ["status", "supplier", "paymentStatus"]) if (query[f]) q[f] = query[f];
  if (query.from || query.to) {
    q.date = {};
    if (query.from) q.date.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.date.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ number: r }, { supplierName: r }, { invoiceRef: r }, { "items.productName": r }];
  }
  const items = await Purchase.find(q).sort({ date: -1, createdAt: -1 }).limit(1000).lean();
  const recues = items.filter((p) => p.status === "recue");
  const summary = {
    count: recues.length,
    total: recues.reduce((s, p) => s + p.total, 0),
    unpaid: recues.reduce((s, p) => s + Math.max(0, p.total - (p.amountPaid || 0)), 0),
    drafts: items.filter((p) => p.status === "brouillon").length,
  };
  return ok({ items, summary });
}, { roles: ROLES });

// Crée un bon (brouillon) ; receive: true le réceptionne immédiatement en stock
export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  const data = await purchaseFields({ items: [], ...d });
  const p = await Purchase.create({ ...data, number: await nextNumber("BR"), createdBy: session.id, createdByName: session.name });
  if (d.receive) await receivePurchase(p, session);
  return ok({ item: p }, 201);
}, { roles: ROLES });
