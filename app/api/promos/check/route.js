import { route, ok, body } from "@/lib/api";
import { evaluatePromo } from "@/lib/promos";

// Vérification d'un code au panier (aperçu ; la remise réelle est recalculée à la commande)
export const POST = route(async ({ req, session }) => {
  const { code, subtotal } = await body(req);
  const staff = session && ["admin", "commercial"].includes(session.role);
  const { promo, discount } = await evaluatePromo(code, Number(subtotal) || 0, staff ? "equipe" : "site");
  return ok({ code: promo.code, label: promo.label, discount });
});
