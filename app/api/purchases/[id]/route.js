import { route, ok, body, fail } from "@/lib/api";
import { Purchase } from "@/models";
import { purchaseFields, paymentStatusOf } from "@/lib/purchases";
import { receivePurchase, cancelPurchase } from "@/lib/stock";

const ROLES = ["admin", "magasinier"];
async function load(id) {
  const p = await Purchase.findById(id);
  if (!p) fail(404, "Bon de réception introuvable");
  return p;
}

export const GET = route(async ({ params }) => ok({ item: await Purchase.findById(params.id).populate("supplier").lean() }), { roles: ROLES });

// Modification d'un brouillon
export const PUT = route(async ({ req, params }) => {
  const p = await load(params.id);
  if (p.status !== "brouillon") fail(400, "Seul un brouillon peut être modifié");
  Object.assign(p, await purchaseFields(await body(req)));
  await p.save();
  return ok({ item: p });
}, { roles: ROLES });

// Actions : receive (entrée en stock), cancel, pay (règlement fournisseur, admin)
export const PATCH = route(async ({ req, params, session }) => {
  const p = await load(params.id);
  const d = await body(req);
  if (d.action === "receive") await receivePurchase(p, session);
  else if (d.action === "cancel") await cancelPurchase(p, session);
  else if (d.action === "pay") {
    if (session.role !== "admin") fail(403, "Seul l'administrateur enregistre les règlements fournisseurs");
    const amount = Number(d.amount);
    if (!(amount > 0)) fail(400, "Montant invalide");
    p.amountPaid = Math.round(((p.amountPaid || 0) + amount) * 1000) / 1000;
    p.paymentStatus = paymentStatusOf(p);
    await p.save();
  } else fail(400, "Action inconnue");
  return ok({ item: p });
}, { roles: ROLES });

export const DELETE = route(async ({ params }) => {
  const p = await load(params.id);
  if (p.status === "recue") fail(400, "Annulez d'abord la réception (le stock sera retiré)");
  await p.deleteOne();
  return ok({ ok: true });
}, { roles: ROLES });
