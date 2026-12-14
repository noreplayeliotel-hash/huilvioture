import bcrypt from "bcryptjs";
import { route, ok, body, fail } from "@/lib/api";
import { createToken, setSessionCookie } from "@/lib/auth";
import { User, Customer } from "@/models";

export const POST = route(async ({ req }) => {
  const d = await body(req);
  if (!d.name || !d.email || !d.phone || !d.password) fail(400, "Tous les champs obligatoires doivent être remplis");
  if (String(d.password).length < 6) fail(400, "Mot de passe : 6 caractères minimum");
  const email = String(d.email).toLowerCase().trim();
  if (await User.findOne({ email })) fail(409, "Un compte existe déjà avec cet email");
  let customer = await Customer.findOne({ phone: d.phone.trim() });
  if (!customer)
    customer = await Customer.create({
      name: d.name, phone: d.phone.trim(), email, address: d.address, city: d.city,
      type: d.type || "particulier", company: d.company,
    });
  const user = await User.create({
    name: d.name, email, phone: d.phone, password: await bcrypt.hash(d.password, 10), role: "client", customer: customer._id,
  });
  await setSessionCookie(await createToken(user));
  return ok({ user: { id: user._id, name: user.name, role: user.role }, redirect: "/compte" }, 201);
});
