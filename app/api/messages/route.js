import { route, ok, body, fail } from "@/lib/api";
import { Message } from "@/models";

export const GET = route(async () => {
  const items = await Message.find().sort({ createdAt: -1 }).limit(1000).lean();
  return ok({ items });
}, { roles: ["admin"] });

export const POST = route(async ({ req }) => {
  const d = await body(req);
  if (!d.name || !d.message || (!d.phone && !d.email)) fail(400, "Nom, message et un moyen de contact requis");
  const m = await Message.create({ name: d.name, email: d.email, phone: d.phone, subject: d.subject, message: String(d.message).slice(0, 5000) });
  return ok({ ok: true, id: m._id }, 201);
});
