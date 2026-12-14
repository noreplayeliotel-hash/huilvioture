import { route, ok, body, fail } from "@/lib/api";
import { Product } from "@/models";

// Le magasinier règle seuil d'alerte et emplacement, sans toucher aux prix ni à la fiche
export const PATCH = route(async ({ req, params }) => {
  const d = await body(req);
  const set = {};
  if (d.minStock !== undefined) {
    const n = Number(d.minStock);
    if (isNaN(n) || n < 0) fail(400, "Seuil invalide");
    set.minStock = n;
  }
  if (d.location !== undefined) set.location = String(d.location).trim().slice(0, 40);
  const p = await Product.findByIdAndUpdate(params.id, set, { returnDocument: "after" });
  if (!p) fail(404, "Produit introuvable");
  return ok({ item: { _id: p._id, minStock: p.minStock, location: p.location } });
}, { roles: ["admin", "magasinier"] });
