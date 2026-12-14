import bcrypt from "bcryptjs";
import { route, ok, body, fail } from "@/lib/api";
import { User } from "@/models";

export const GET = route(async ({ session }) => {
  if (!session) return ok({ user: null });
  const user = await User.findById(session.id).populate("customer").lean();
  return ok({ user });
});

// Mise à jour du profil / mot de passe
export const PUT = route(async ({ req, session }) => {
  if (!session) fail(401, "Non authentifié");
  const d = await body(req);
  const user = await User.findById(session.id).select("+password");
  if (d.name) user.name = d.name;
  if (d.phone) user.phone = d.phone;
  if (d.newPassword) {
    if (!(await bcrypt.compare(d.currentPassword || "", user.password))) fail(400, "Mot de passe actuel incorrect");
    if (String(d.newPassword).length < 6) fail(400, "Nouveau mot de passe : 6 caractères minimum");
    user.password = await bcrypt.hash(d.newPassword, 10);
  }
  await user.save();
  return ok({ ok: true });
}, { roles: ["admin", "commercial", "livreur", "magasinier", "client"] });
