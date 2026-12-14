import { Promo } from "@/models";
import { fail } from "./api";

const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;

/** Vérifie un code promo et calcule la remise. channel : "site" ou "equipe" */
export async function evaluatePromo(code, subtotal, channel = "site") {
  const p = await Promo.findOne({ code: String(code || "").toUpperCase().trim() });
  if (!p || !p.active) fail(400, "Code promo invalide");
  const now = new Date();
  if (p.startsAt && now < p.startsAt) fail(400, "Ce code promo n'est pas encore actif");
  if (p.endsAt && now >= new Date(new Date(p.endsAt).getTime() + 86400000)) fail(400, "Ce code promo a expiré");
  if (p.maxUses && p.uses >= p.maxUses) fail(400, "Ce code promo a atteint sa limite d'utilisation");
  if (p.channel !== "tous" && p.channel !== channel) fail(400, "Ce code promo n'est pas valable ici");
  if (subtotal < (p.minAmount || 0)) fail(400, `Code valable dès ${p.minAmount} DT d'achat`);
  let d = p.type === "percent" ? (subtotal * p.value) / 100 : p.value;
  if (p.type === "percent" && p.maxDiscount) d = Math.min(d, p.maxDiscount);
  return { promo: p, discount: round3(Math.max(0, Math.min(d, subtotal))) };
}

/** Compte une utilisation (atomique : refuse si la limite vient d'être atteinte) */
export async function consumePromo(p) {
  const q = { _id: p._id };
  if (p.maxUses) q.uses = { $lt: p.maxUses };
  const r = await Promo.updateOne(q, { $inc: { uses: 1 } });
  if (!r.modifiedCount) fail(400, "Ce code promo a atteint sa limite d'utilisation");
}
