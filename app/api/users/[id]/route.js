import bcrypt from "bcryptjs";
import { route, ok, body, fail } from "@/lib/api";
import { User, Order } from "@/models";

export const GET = route(async ({ params }) => {
  const u = await User.findById(params.id).lean();
  if (!u) fail(404, "Utilisateur introuvable");
  return ok({ item: u });
}, { roles: ["admin"] });

export const PUT = route(async ({ req, params, session }) => {
  const d = await body(req);
  delete d._id;
  if (d.password) {
    if (String(d.password).length < 6) fail(400, "Mot de passe : 6 caractères minimum");
    d.password = await bcrypt.hash(d.password, 10);
  } else delete d.password;
  if (params.id === session.id && (d.active === false || (d.role && d.role !== "admin")))
    fail(400, "Vous ne pouvez pas désactiver ou rétrograder votre propre compte");
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = null;
  if (d.email) d.email = d.email.toLowerCase().trim();
  const u = await User.findByIdAndUpdate(params.id, d, { returnDocument: "after", runValidators: true });
  if (!u) fail(404, "Utilisateur introuvable");
  return ok({ item: u });
}, { roles: ["admin"] });

export const DELETE = route(async ({ params, session }) => {
  if (params.id === session.id) fail(400, "Impossible de supprimer votre propre compte");
  if (await Order.exists({ $or: [{ commercial: params.id }, { livreur: params.id }, { createdBy: params.id }] })) {
    await User.findByIdAndUpdate(params.id, { active: false });
    return ok({ ok: true, archived: true, message: "Utilisateur avec historique : compte désactivé." });
  }
  await User.findByIdAndDelete(params.id);
  return ok({ ok: true });
}, { roles: ["admin"] });
