import { item } from "@/lib/crud";
import { route, ok, fail } from "@/lib/api";
import { Supplier, Purchase } from "@/models";

const h = item(Supplier, {
  roles: ["admin", "magasinier"],
  fields: ["name", "contact", "phone", "email", "address", "city", "taxId", "paymentTerms", "brands", "notes", "active"],
});
export const { GET, PUT } = h;
export const DELETE = route(async ({ params }) => {
  if (await Purchase.exists({ supplier: params.id })) {
    await Supplier.findByIdAndUpdate(params.id, { active: false });
    return ok({ ok: true, archived: true, message: "Fournisseur utilisé dans des réceptions : il a été désactivé." });
  }
  const s = await Supplier.findByIdAndDelete(params.id);
  if (!s) fail(404, "Introuvable");
  return ok({ ok: true });
}, { roles: ["admin"] });
