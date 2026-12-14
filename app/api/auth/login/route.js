import bcrypt from "bcryptjs";
import { route, ok, body, fail } from "@/lib/api";
import { createToken, setSessionCookie } from "@/lib/auth";
import { User } from "@/models";
import { ROLE_HOME, STAFF_ROLES } from "@/lib/constants";
import { logEvent } from "@/lib/activity";

// space : "client" (site public, /connexion) ou "staff" (espace équipe, /equipe)
export const POST = route(async ({ req }) => {
  const { email, password, space = "client" } = await body(req);
  if (!email || !password) fail(400, "Email et mot de passe requis");
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    await logEvent({ user: user?._id, userName: user?.name || String(email).slice(0, 80), userRole: user?.role || "inconnu", action: "login_failed", label: `Échec de connexion (${space === "staff" ? "espace équipe" : "espace client"})`, entity: "Connexion", status: 401, ip: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local" });
    fail(401, "Identifiants incorrects");
  }
  if (!user.active) fail(403, "Compte désactivé, contactez l'administrateur");
  const isStaff = STAFF_ROLES.includes(user.role);
  if (space === "staff" && !isStaff) fail(403, "Ce compte est un compte client : connectez-vous depuis l'espace client du site.");
  if (space !== "staff" && isStaff) fail(403, "Compte de l'équipe : connectez-vous depuis l'espace équipe (/equipe).");
  user.lastLogin = new Date();
  await user.save();
  await setSessionCookie(await createToken(user));
  return ok({ user: { id: user._id, name: user.name, role: user.role }, redirect: ROLE_HOME[user.role] });
});
