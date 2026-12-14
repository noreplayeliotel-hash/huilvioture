import { route, ok, body, fail } from "@/lib/api";
import { Inventory } from "@/models";
import { validateInventory } from "@/lib/stock";

const ROLES = ["admin", "magasinier"];
async function load(id) {
  const i = await Inventory.findById(id);
  if (!i) fail(404, "Inventaire introuvable");
  return i;
}

export const GET = route(async ({ params }) => ok({ item: await Inventory.findById(params.id).populate("category", "name").lean() }), { roles: ROLES });

// Saisie des comptages : { counts: { lineId: nombre | null } }
export const PUT = route(async ({ req, params }) => {
  const inv = await load(params.id);
  if (inv.status !== "en_cours") fail(400, "Inventaire clôturé");
  const { counts = {}, note } = await body(req);
  for (const l of inv.lines) {
    if (!(String(l._id) in counts)) continue;
    const v = counts[String(l._id)];
    if (v === null || v === "") l.counted = undefined;
    else {
      const n = Number(v);
      if (isNaN(n) || n < 0) fail(400, `Comptage invalide pour ${l.productName}`);
      l.counted = Math.round(n);
    }
  }
  if (note !== undefined) inv.note = note;
  await inv.save();
  return ok({ item: inv });
}, { roles: ROLES });

export const PATCH = route(async ({ req, params, session }) => {
  const inv = await load(params.id);
  const { action } = await body(req);
  if (action === "validate") return ok(await validateInventory(inv, session));
  if (action === "cancel") {
    if (inv.status !== "en_cours") fail(400, "Inventaire déjà clôturé");
    inv.status = "annulee";
    await inv.save();
    return ok({ item: inv });
  }
  fail(400, "Action inconnue");
}, { roles: ROLES });
