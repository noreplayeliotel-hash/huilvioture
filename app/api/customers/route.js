import { route, ok, body, fail, escapeRegex } from "@/lib/api";
import { Customer, Order } from "@/models";

export const GET = route(async ({ session, query }) => {
  const q = {};
  if (session.role === "commercial") q.commercial = session.id;
  if (query.commercial) q.commercial = query.commercial;
  if (query.type) q.type = query.type;
  if (query.city) q.city = query.city;
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ name: r }, { phone: r }, { company: r }, { email: r }, { city: r }];
  }
  const items = await Customer.find(q).populate("commercial", "name").sort({ name: 1 }).limit(2000).lean();
  // Chiffre d'affaires & reste à payer par client
  const stats = await Order.aggregate([
    { $match: { customer: { $in: items.map((c) => c._id) }, status: { $ne: "annulee" } } },
    { $group: { _id: "$customer", orders: { $sum: 1 }, revenue: { $sum: "$total" }, paid: { $sum: "$amountPaid" }, last: { $max: "$createdAt" } } },
  ]);
  const map = Object.fromEntries(stats.map((s) => [String(s._id), s]));
  return ok({
    items: items.map((c) => {
      const s = map[String(c._id)] || {};
      return { ...c, orders: s.orders || 0, revenue: s.revenue || 0, debt: (s.revenue || 0) - (s.paid || 0), lastOrder: s.last };
    }),
  });
}, { roles: ["admin", "commercial"] });

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!d.name || !d.phone) fail(400, "Nom et téléphone requis");
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  if (session.role === "commercial") d.commercial = session.id;
  if (await Customer.findOne({ phone: d.phone.trim() })) fail(409, "Un client existe déjà avec ce téléphone");
  return ok({ item: await Customer.create(d) }, 201);
}, { roles: ["admin", "commercial"] });
