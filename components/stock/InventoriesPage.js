"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Plus } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { dateFr, money } from "@/lib/format";
import { INVENTORY_STATUS } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, Modal, Field, Spinner } from "@/components/ui";

export default function InventoriesPage({ base }) {
  const router = useRouter();
  const { toast } = useToast();
  const { data } = useFetch("/api/inventories");
  const { data: cats } = useFetch("/api/categories");
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api("/api/inventories", { method: "POST", body: open });
      toast(`Inventaire ${r.item.number} ouvert`);
      router.push(`${base}/inventaires/${r.item._id}`);
    } catch (err) { toast(err.message, "error"); setBusy(false); }
  };
  return (
    <div>
      <PageHeader title="Inventaires" subtitle="Comptage physique du stock : les écarts sont corrigés et tracés à la validation">
        <button className="btn-primary" onClick={() => setOpen({ label: "", category: "" })}><Plus size={16} /> Nouvel inventaire</button>
      </PageHeader>
      <div className="card">
        {!data ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>N°</th><th>Libellé</th><th>Ouvert le</th><th>Avancement</th><th className="text-right">Écart (unités)</th><th className="text-right">Écart (valeur)</th><th>État</th><th>Par</th></tr></thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i._id} className="cursor-pointer hover:bg-slate-50" onClick={() => router.push(`${base}/inventaires/${i._id}`)}>
                    <td className="font-mono text-xs font-semibold">{i.number}</td>
                    <td className="font-medium">{i.label}{i.category && <span className="text-xs text-slate-500"> · {i.category.name}</span>}</td>
                    <td className="text-xs">{dateFr(i.createdAt, true)}</td>
                    <td className="w-40">
                      <div className="h-2 bg-slate-100"><div className="h-2 bg-brand-500" style={{ width: `${(i.counted / Math.max(1, i.total)) * 100}%` }} /></div>
                      <p className="mt-1 text-[11px] text-slate-500">{i.counted} / {i.total} produits comptés</p>
                    </td>
                    <td className={`text-right font-bold ${i.gap < 0 ? "text-red-600" : i.gap > 0 ? "text-green-700" : ""}`}>{i.gap > 0 ? "+" : ""}{i.gap}</td>
                    <td className={`text-right tabular-nums ${i.gapValue < 0 ? "text-red-600" : ""}`}>{money(i.gapValue)}</td>
                    <td><span className={`badge ${INVENTORY_STATUS[i.status]?.color}`}>{INVENTORY_STATUS[i.status]?.label}</span></td>
                    <td className="text-xs">{i.validatedByName ? <>validé par <b>{i.validatedByName}</b></> : <>ouvert par {i.createdByName}</>}</td>
                  </tr>
                ))}
                {!data.items.length && <tr><td colSpan={8} className="py-12 text-center text-slate-500"><ClipboardCheck className="mx-auto mb-2 text-slate-300" size={32} />Aucun inventaire pour l&apos;instant</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title="Ouvrir un inventaire">
        {open && (
          <form onSubmit={create} className="space-y-4">
            <p className="text-sm text-slate-600">Le stock théorique de chaque produit est photographié à l&apos;ouverture. Vous saisissez ensuite les quantités comptées, puis vous validez : seuls les écarts sont corrigés.</p>
            <Field label="Libellé"><input className="input" placeholder="Inventaire mensuel, contrôle allée B…" value={open.label} onChange={(e) => setOpen({ ...open, label: e.target.value })} /></Field>
            <Field label="Périmètre">
              <select className="input" value={open.category} onChange={(e) => setOpen({ ...open, category: e.target.value })}>
                <option value="">Tout le stock (produits actifs)</option>
                {(cats?.items || []).map((c) => <option key={c._id} value={c._id}>Gamme : {c.name}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setOpen(null)}>Annuler</button>
              <button className="btn-primary" disabled={busy}>{busy && <Spinner />} Ouvrir l&apos;inventaire</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
