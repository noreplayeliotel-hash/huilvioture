import bcrypt from "bcryptjs";
import { route, ok, body, fail } from "@/lib/api";
import { User } from "@/models";

export const GET = route(async ({ query, session }) => {
  const q = {};
  if (query.role) q.role = query.role;
  else q.role = { $ne: "client" };
  if (query.clients === "1") delete q.role;
  if (session.role !== "admin") q.active = true; // liste des livreurs/commerciaux pour sélection
  const items = await User.find(q).sort({ role: 1, name: 1 }).lean();
  return ok({ items: session.role === "admin" ? items : items.map(({ _id, name, role, zone }) => ({ _id, name, role, zone })) });
}, { roles: ["admin", "commercial"] });

export const POST = route(async ({ req }) => {
  const d = await body(req);
  if (!d.name || !d.email || !d.password || !d.role) fail(400, "Nom, email, rôle et mot de passe requis");
  if (String(d.password).length < 6) fail(400, "Mot de passe : 6 caractères minimum");
  d.email = d.email.toLowerCase().trim();
  d.password = await bcrypt.hash(d.password, 10);
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  const u = await User.create(d);
  const { password, ...rest } = u.toObject();
  return ok({ item: rest }, 201);
}, { roles: ["admin"] });
