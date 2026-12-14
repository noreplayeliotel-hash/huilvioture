import { route, ok, body, fail } from "@/lib/api";
import { Quote } from "@/models";
import { quoteScope, quoteFields, setQuoteStatus, convertQuote } from "@/lib/quotes";
import { quoteStatus } from "@/lib/constants";

async function load(id, session) {
  const q = await Quote.findOne({ _id: id, ...(await quoteScope(session)) });
  if (!q) fail(404, "Devis introuvable");
  return q;
}

export const GET = route(async ({ params, session }) => {
  await load(params.id, session);
  const q = await Quote.findById(params.id).populate("commercial", "name phone email").populate("customer").lean();
  return ok({ item: { ...q, status: quoteStatus(q) } });
}, { roles: ["admin", "commercial", "client"] });

// Modification complète (tant que le devis n'est ni converti ni refusé)
export const PUT = route(async ({ req, params, session }) => {
  const q = await load(params.id, session);
  if (["converti", "refuse"].includes(q.status)) fail(400, "Ce devis ne peut plus être modifié");
  Object.assign(q, await quoteFields(await body(req), session));
  q.history.push({ status: q.status, note: "Devis modifié", byName: session.name });
  await q.save();
  return ok({ item: q });
}, { roles: ["admin", "commercial"] });

// { status, note } ou { action: "convert" } ou { action: "duplicate" }
export const PATCH = route(async ({ req, params, session }) => {
  const q = await load(params.id, session);
  const d = await body(req);
  if (d.action === "convert") {
    if (session.role === "client") fail(403, "Action non autorisée");
    const order = await convertQuote(q, session);
    return ok({ item: q, order: { _id: order._id, number: order.number } });
  }
  if (d.action === "extend") {
    if (session.role === "client") fail(403, "Action non autorisée");
    q.validUntil = new Date(Date.now() + (Number(d.days) || 15) * 86400000);
    q.history.push({ status: q.status, note: "Validité prolongée", byName: session.name });
    await q.save();
    return ok({ item: q });
  }
  if (!d.status) fail(400, "Action manquante");
  await setQuoteStatus(q, d.status, session, d.note);
  return ok({ item: q });
}, { roles: ["admin", "commercial", "client"] });

export const DELETE = route(async ({ params, session }) => {
  const q = await load(params.id, session);
  if (q.status === "converti") fail(400, "Un devis converti en commande ne peut pas être supprimé");
  if (session.role === "commercial" && q.status !== "brouillon") fail(403, "Seuls les brouillons peuvent être supprimés");
  await q.deleteOne();
  return ok({ ok: true });
}, { roles: ["admin", "commercial"] });
