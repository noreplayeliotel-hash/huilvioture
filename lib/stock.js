// Toute modification de stock passe par ici : mise à jour atomique + trace (qui, quand, pourquoi)
import { Product, StockMovement } from "@/models";
import { fail } from "@/lib/api";

const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;

/**
 * Applique un mouvement signé (qty > 0 entrée, < 0 sortie) et l'enregistre.
 * Refuse un stock négatif. Renvoie { product, movement }.
 */
export async function applyMovement({ product, qty, type, session, reason, supplier, unitCost, order, purchase, inventory }) {
  qty = Number(qty);
  if (!qty) fail(400, "Quantité nulle");
  const id = product?._id || product;
  const guard = qty < 0 ? { stock: { $gte: -qty } } : {};
  const updated = await Product.findOneAndUpdate({ _id: id, ...guard }, { $inc: { stock: qty } }, { returnDocument: "after" });
  if (!updated) {
    const p = await Product.findById(id, "name stock").lean();
    if (!p) fail(404, "Produit introuvable");
    fail(400, `Stock insuffisant pour ${p.name} (disponible : ${p.stock})`);
  }
  const movement = await StockMovement.create({
    product: updated._id, productName: updated.name, type, qty, stockAfter: updated.stock,
    unitCost: unitCost || undefined, supplier, reason, order, purchase, inventory,
    user: session?.id, userName: session?.name, userRole: session?.role,
  });
  return { product: updated, movement };
}

/** Coût moyen unitaire pondéré (CUMP) après une entrée */
export function weightedCost(stockBefore, costBefore, qty, unitCost) {
  if (!(unitCost > 0)) return costBefore;
  const before = Math.max(0, stockBefore);
  if (before + qty <= 0) return r3(unitCost);
  return r3((before * (costBefore || 0) + qty * unitCost) / (before + qty));
}

/** Réception d'un bon fournisseur : entrée en stock de chaque ligne + mise à jour du prix d'achat (CUMP) */
export async function receivePurchase(purchase, session) {
  if (purchase.status !== "brouillon") fail(400, "Ce bon a déjà été traité");
  if (!purchase.items?.length) fail(400, "Le bon de réception est vide");
  for (const it of purchase.items) {
    const before = await Product.findById(it.product, "stock costPrice").lean();
    if (!before) fail(400, `Produit introuvable : ${it.productName}`);
    await applyMovement({
      product: it.product, qty: Math.abs(it.qty), type: "reception", session, unitCost: it.unitCost,
      supplier: purchase.supplierName, purchase: purchase._id, reason: `Réception ${purchase.number}${purchase.invoiceRef ? ` (fact. ${purchase.invoiceRef})` : ""}`,
    });
    const cost = weightedCost(before.stock, before.costPrice, Math.abs(it.qty), Number(it.unitCost));
    if (cost !== before.costPrice) await Product.updateOne({ _id: it.product }, { costPrice: cost });
  }
  purchase.status = "recue";
  purchase.receivedAt = new Date();
  purchase.receivedBy = session.id;
  purchase.receivedByName = session.name;
  await purchase.save();
  return purchase;
}

/** Annule un bon : un brouillon est simplement annulé, un bon reçu est retiré du stock (si disponible) */
export async function cancelPurchase(purchase, session) {
  if (purchase.status === "annulee") fail(400, "Bon déjà annulé");
  if (purchase.status === "recue") {
    for (const it of purchase.items) {
      const p = await Product.findById(it.product, "name stock").lean();
      if (!p || p.stock < it.qty) fail(400, `Impossible d'annuler : stock insuffisant pour ${it.productName}`);
    }
    for (const it of purchase.items)
      await applyMovement({ product: it.product, qty: -Math.abs(it.qty), type: "reception", session, purchase: purchase._id, supplier: purchase.supplierName, reason: `Annulation réception ${purchase.number}` });
  }
  purchase.status = "annulee";
  await purchase.save();
  return purchase;
}

/** Valide un inventaire : chaque écart entre stock compté et stock actuel devient un mouvement « inventaire » */
export async function validateInventory(inv, session) {
  if (inv.status !== "en_cours") fail(400, "Inventaire déjà clôturé");
  const counted = inv.lines.filter((l) => l.counted !== undefined && l.counted !== null);
  if (!counted.length) fail(400, "Aucune ligne comptée");
  let adjusted = 0;
  for (const l of counted) {
    const p = await Product.findById(l.product, "stock").lean();
    if (!p) continue;
    const diff = Number(l.counted) - p.stock;
    if (diff !== 0) {
      await applyMovement({ product: l.product, qty: diff, type: "inventaire", session, inventory: inv._id, unitCost: l.unitCost, reason: `Inventaire ${inv.number}` });
      adjusted++;
    }
  }
  inv.status = "validee";
  inv.validatedAt = new Date();
  inv.validatedBy = session.id;
  inv.validatedByName = session.name;
  await inv.save();
  return { inventory: inv, adjusted };
}
