import { Product, Supplier } from "@/models";
import { fail } from "@/lib/api";

const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;

/** Normalise les champs d'un bon de réception envoyés par le formulaire */
export async function purchaseFields(d) {
  const out = {};
  if (d.supplier !== undefined) {
    const s = d.supplier ? await Supplier.findById(d.supplier).lean() : null;
    if (d.supplier && !s) fail(400, "Fournisseur introuvable");
    out.supplier = s?._id || null;
    out.supplierName = s?.name || d.supplierName || "";
  } else if (d.supplierName !== undefined) out.supplierName = d.supplierName;
  for (const f of ["invoiceRef", "note"]) if (d[f] !== undefined) out[f] = d[f];
  if (d.date) out.date = new Date(d.date);
  if (d.items !== undefined) {
    if (!Array.isArray(d.items) || !d.items.length) fail(400, "Ajoutez au moins un produit");
    const ids = d.items.map((i) => i.product);
    const products = await Product.find({ _id: { $in: ids } }, "name costPrice").lean();
    const map = Object.fromEntries(products.map((p) => [String(p._id), p]));
    out.items = d.items.map((i) => {
      const p = map[String(i.product)];
      if (!p) fail(400, "Produit introuvable dans le bon");
      const qty = Math.round(Number(i.qty));
      if (!(qty > 0)) fail(400, `Quantité invalide pour ${p.name}`);
      const unitCost = r3(i.unitCost === "" || i.unitCost === undefined ? p.costPrice : i.unitCost);
      if (unitCost < 0) fail(400, `Prix invalide pour ${p.name}`);
      return { product: p._id, productName: p.name, qty, unitCost, total: r3(qty * unitCost) };
    });
    out.total = r3(out.items.reduce((s, i) => s + i.total, 0));
  }
  return out;
}

export function paymentStatusOf(p) {
  return p.amountPaid >= p.total - 0.001 && p.total > 0 ? "paye" : p.amountPaid > 0 ? "partiel" : "non_paye";
}
