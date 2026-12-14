import { route, ok, fail } from "@/lib/api";
import { FollowUp } from "@/models";

// Promesse tenue / clôturée
export const PATCH = route(async ({ params, session }) => {
  const f = await FollowUp.findById(params.id);
  if (!f) fail(404, "Introuvable");
  if (session.role !== "admin" && String(f.by) !== session.id) fail(403, "Accès refusé");
  f.done = true;
  await f.save();
  return ok({ item: f });
}, { roles: ["admin", "commercial"] });
