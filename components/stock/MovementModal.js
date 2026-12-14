"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { STOCK_TYPES } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { Modal, Field, Spinner } from "@/components/ui";

const HINTS = {
  entree: "Petite entrée hors bon de réception (dépannage, échantillon…). Pour une livraison fournisseur, utilisez « Réceptions ».",
  ajustement: "Saisissez le stock réellement compté : l'écart est enregistré. Pour un comptage complet, ouvrez un inventaire.",
  perte: "Produit cassé, périmé, fuite… La quantité est retirée du stock.",
  retour: "Retour d'un client hors annulation de commande : la quantité est remise en stock.",
};

/* Mouvement manuel ; mv = { type, product, qty, … } ou null */
export default function MovementModal({ mv, setMv, products, isAdmin, onDone }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  if (!mv) return null;
  const p = products.find((x) => x._id === mv.product);
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/stock", { method: "POST", body: mv });
      toast("Mouvement de stock enregistré");
      setMv(null);
      onDone?.();
    } catch (err) { toast(err.message, "error"); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={() => setMv(null)} title="Mouvement de stock">
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <select className="input" value={mv.type} onChange={(e) => setMv({ ...mv, type: e.target.value })}>
            {["entree", "ajustement", "perte", "retour"].map((k) => <option key={k} value={k}>{STOCK_TYPES[k]}</option>)}
          </select>
        </Field>
        <Field label="Produit *">
          <select className="input" required value={mv.product} onChange={(e) => setMv({ ...mv, product: e.target.value })}>
            <option value="">—</option>
            {products.map((x) => <option key={x._id} value={x._id}>{x.name} (stock {x.stock})</option>)}
          </select>
        </Field>
        <p className="-mt-2 text-xs text-slate-500 sm:col-span-2">{HINTS[mv.type]}</p>
        <Field label={mv.type === "ajustement" ? "Stock réel compté *" : "Quantité *"} hint={p ? `Stock actuel : ${p.stock}${p.location ? ` · emplacement ${p.location}` : ""}` : ""}>
          <input type="number" min="0" className="input" required value={mv.qty} onChange={(e) => setMv({ ...mv, qty: e.target.value })} />
        </Field>
        {mv.type === "entree" && (
          <>
            <Field label="Prix d'achat unitaire"><input type="number" step="0.001" className="input" value={mv.unitCost ?? ""} onChange={(e) => setMv({ ...mv, unitCost: e.target.value })} /></Field>
            <Field label="Fournisseur"><input className="input" value={mv.supplier || ""} onChange={(e) => setMv({ ...mv, supplier: e.target.value })} /></Field>
            {isAdmin && <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={!!mv.updateCost} onChange={(e) => setMv({ ...mv, updateCost: e.target.checked })} /> Mettre à jour le prix d&apos;achat</label>}
          </>
        )}
        <Field label={`Motif${["perte", "ajustement"].includes(mv.type) ? " *" : ""}`} className="sm:col-span-2">
          <input className="input" required={["perte", "ajustement"].includes(mv.type)} value={mv.reason || ""} onChange={(e) => setMv({ ...mv, reason: e.target.value })} placeholder={mv.type === "perte" ? "Bidon percé, produit périmé…" : ""} />
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-ghost" onClick={() => setMv(null)}>Annuler</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner />} Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
