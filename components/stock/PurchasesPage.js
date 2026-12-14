"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Trash2, PackageCheck, Printer, Ban, Wallet, Search, FileText } from "lucide-react";
import { api, useFetch, qs } from "@/lib/client";
import { dailyTrend } from "@/lib/trend";
import { money, dateFr, todayISO, num } from "@/lib/format";
import { PURCHASE_STATUS, PAYMENT_STATUS } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, StatCard, Modal, Field, Spinner, Tabs } from "@/components/ui";

const empty = () => ({ supplier: "", invoiceRef: "", date: todayISO(), note: "", items: [{ product: "", qty: "", unitCost: "" }] });

/* Réceptions fournisseurs : bon de réception → entrée en stock + prix d'achat moyen pondéré */
export default function PurchasesPage({ isAdmin }) {
  const sp = useSearchParams();
  const { toast } = useToast();
  const [f, setF] = useState({ status: "", q: "" });
  const { data, reload } = useFetch("/api/purchases" + qs(f));
  const { data: sup } = useFetch("/api/suppliers?active=true");
  const { data: prod } = useFetch("/api/products?active=true");
  const products = prod?.items || [];
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (sp.get("new")) setEdit(empty()); }, [sp]);
  useEffect(() => {
    const id = sp.get("id");
    if (id) api(`/api/purchases/${id}`).then((r) => setView(r.item)).catch(() => {});
  }, [sp]);

  const total = (edit?.items || []).reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.unitCost) || 0), 0);
  const setItem = (k, patch) => setEdit({ ...edit, items: edit.items.map((it, j) => (j === k ? { ...it, ...patch } : it)) });

  const save = async (receive) => {
    setBusy(true);
    try {
      const body = { ...edit, items: edit.items.filter((i) => i.product), receive };
      if (edit._id) {
        await api(`/api/purchases/${edit._id}`, { method: "PUT", body });
        if (receive) await api(`/api/purchases/${edit._id}`, { method: "PATCH", body: { action: "receive" } });
      } else await api("/api/purchases", { method: "POST", body });
      toast(receive ? "Marchandise réceptionnée : stock mis à jour" : "Bon enregistré en brouillon");
      setEdit(null);
      reload();
    } catch (err) { toast(err.message, "error"); } finally { setBusy(false); }
  };

  const act = async (p, action, extra = {}) => {
    if (action === "cancel" && !confirm(p.status === "recue" ? "Annuler cette réception ? Les quantités seront retirées du stock." : "Annuler ce brouillon ?")) return;
    try {
      const r = await api(`/api/purchases/${p._id}`, { method: "PATCH", body: { action, ...extra } });
      toast(action === "receive" ? "Stock mis à jour" : action === "pay" ? "Règlement enregistré" : "Bon annulé");
      setView(r.item);
      reload();
    } catch (err) { toast(err.message, "error"); }
  };

  const s = data?.summary;
  return (
    <div>
      <PageHeader title="Réceptions fournisseurs" subtitle="Bons de réception : la marchandise reçue entre en stock et met à jour le prix d'achat moyen">
        <button className="btn-primary" onClick={() => setEdit(empty())}><Plus size={16} /> Nouvelle réception</button>
      </PageHeader>
      {s && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Réceptions (filtre)" value={num(s.count)} icon={PackageCheck} tone="green" trend={dailyTrend((data?.items || []).filter((p) => p.status === "recue"), { date: (p) => p.date || p.receivedAt, days: 60 })} />
          <StatCard label="Montant des achats" value={money(s.total)} icon={FileText} trend={dailyTrend((data?.items || []).filter((p) => p.status === "recue"), { date: (p) => p.date || p.receivedAt, value: (p) => p.total, days: 60 })} trendFormat={money} />
          <StatCard label="Reste à payer aux fournisseurs" value={money(s.unpaid)} icon={Wallet} tone="red" progress={{ value: s.total ? (s.unpaid / s.total) * 100 : 0, label: "part des achats non réglée" }} />
          <StatCard label="Brouillons à réceptionner" value={num(s.drafts)} icon={PackageCheck} tone="amber" />
        </div>
      )}
      <Tabs value={f.status} onChange={(v) => setF({ ...f, status: v })} tabs={[{ value: "", label: "Tous" }, { value: "brouillon", label: "Brouillons" }, { value: "recue", label: "Reçus" }, { value: "annulee", label: "Annulés" }]} />
      <div className="card">
        <div className="flex gap-2 border-b border-slate-100 p-3">
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="N° de bon, fournisseur, facture, produit…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        </div>
        {!data ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>N°</th><th>Date</th><th>Fournisseur</th><th>Facture fourn.</th><th className="text-right">Articles</th><th className="text-right">Montant</th><th>État</th><th>Règlement</th><th>Réceptionné par</th></tr></thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className="cursor-pointer hover:bg-slate-50" onClick={() => setView(p)}>
                    <td className="font-mono text-xs font-semibold">{p.number}</td>
                    <td className="text-xs">{dateFr(p.date)}</td>
                    <td className="font-medium">{p.supplierName || "—"}</td>
                    <td className="text-xs">{p.invoiceRef}</td>
                    <td className="text-right">{p.items.reduce((s, i) => s + i.qty, 0)}</td>
                    <td className="text-right font-semibold tabular-nums">{money(p.total)}</td>
                    <td><span className={`badge ${PURCHASE_STATUS[p.status]?.color}`}>{PURCHASE_STATUS[p.status]?.label}</span></td>
                    <td>{p.status === "recue" && <span className={`badge ${PAYMENT_STATUS[p.paymentStatus]?.color}`}>{PAYMENT_STATUS[p.paymentStatus]?.label}</span>}</td>
                    <td className="text-xs">{p.receivedByName || <span className="text-slate-400">créé par {p.createdByName}</span>}</td>
                  </tr>
                ))}
                {!data.items.length && <tr><td colSpan={9} className="py-10 text-center text-slate-500">Aucun bon de réception</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Saisie / modification d'un bon */}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? `Modifier ${edit.number}` : "Nouvelle réception fournisseur"} size="max-w-4xl">
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Fournisseur">
                <select className="input" value={edit.supplier || ""} onChange={(e) => setEdit({ ...edit, supplier: e.target.value })}>
                  <option value="">— Choisir —</option>
                  {(sup?.items || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="N° facture / BL fournisseur"><input className="input" value={edit.invoiceRef || ""} onChange={(e) => setEdit({ ...edit, invoiceRef: e.target.value })} /></Field>
              <Field label="Date de réception"><input type="date" className="input" value={String(edit.date || "").slice(0, 10)} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            </div>
            <div className="border border-slate-200">
              <table className="table">
                <thead><tr><th>Produit</th><th className="w-28 text-right">Quantité</th><th className="w-36 text-right">Prix achat unit.</th><th className="w-32 text-right">Total</th><th className="w-10"></th></tr></thead>
                <tbody>
                  {edit.items.map((it, k) => {
                    const p = products.find((x) => x._id === it.product);
                    return (
                      <tr key={k}>
                        <td>
                          <select className="input py-1.5" value={it.product} onChange={(e) => { const np = products.find((x) => x._id === e.target.value); setItem(k, { product: e.target.value, unitCost: it.unitCost || np?.costPrice || "" }); }}>
                            <option value="">— Produit —</option>
                            {products.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                          </select>
                          {p && <p className="mt-1 text-[11px] text-slate-500">Stock actuel {p.stock} · CUMP {money(p.costPrice)}{p.location ? ` · ${p.location}` : ""}</p>}
                        </td>
                        <td><input type="number" min="1" className="input py-1.5 text-right" value={it.qty} onChange={(e) => setItem(k, { qty: e.target.value })} /></td>
                        <td><input type="number" min="0" step="0.001" className="input py-1.5 text-right" value={it.unitCost} onChange={(e) => setItem(k, { unitCost: e.target.value })} /></td>
                        <td className="text-right tabular-nums">{money((Number(it.qty) || 0) * (Number(it.unitCost) || 0))}</td>
                        <td><button type="button" className="p-1 text-red-500 disabled:opacity-30" disabled={edit.items.length === 1} onClick={() => setEdit({ ...edit, items: edit.items.filter((_, j) => j !== k) })}><Trash2 size={16} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot><tr><td colSpan={3}><button type="button" className="btn-ghost btn-sm" onClick={() => setEdit({ ...edit, items: [...edit.items, { product: "", qty: "", unitCost: "" }] })}><Plus size={14} /> Ajouter une ligne</button></td><td className="text-right font-bold">{money(total)}</td><td /></tr></tfoot>
              </table>
            </div>
            <Field label="Remarque (état des colis, manquants…)"><input className="input" value={edit.note || ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
            <div className="flex flex-wrap justify-end gap-2">
              <button className="btn-ghost" onClick={() => setEdit(null)}>Annuler</button>
              <button className="btn-ghost" disabled={busy} onClick={() => save(false)}>Enregistrer en brouillon</button>
              <button className="btn-primary" disabled={busy} onClick={() => save(true)}>{busy ? <Spinner /> : <PackageCheck size={16} />} Réceptionner : entrer en stock</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Détail d'un bon */}
      <Modal open={!!view} onClose={() => setView(null)} title={view ? `Bon de réception ${view.number}` : ""} size="max-w-3xl">
        {view && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`badge ${PURCHASE_STATUS[view.status]?.color}`}>{PURCHASE_STATUS[view.status]?.label}</span>
              {view.status === "recue" && <span className={`badge ${PAYMENT_STATUS[view.paymentStatus]?.color}`}>{PAYMENT_STATUS[view.paymentStatus]?.label}</span>}
              <span className="text-sm text-slate-500">{view.supplierName} · {dateFr(view.date)}{view.invoiceRef ? ` · facture ${view.invoiceRef}` : ""}</span>
            </div>
            <table className="table border border-slate-100">
              <thead><tr><th>Produit</th><th className="text-right">Qté</th><th className="text-right">Prix unit.</th><th className="text-right">Total</th></tr></thead>
              <tbody>{view.items.map((i) => <tr key={i._id || i.product}><td>{i.productName}</td><td className="text-right">{i.qty}</td><td className="text-right">{money(i.unitCost)}</td><td className="text-right">{money(i.total)}</td></tr>)}</tbody>
              <tfoot><tr><td colSpan={3} className="text-right font-bold">Total</td><td className="text-right font-bold">{money(view.total)}</td></tr>
                {view.status === "recue" && <tr><td colSpan={3} className="text-right text-sm">Déjà payé / reste</td><td className="text-right text-sm">{money(view.amountPaid)} / <b className="text-red-600">{money(view.total - view.amountPaid)}</b></td></tr>}</tfoot>
            </table>
            <p className="text-xs text-slate-500">
              Créé par {view.createdByName} le {dateFr(view.createdAt, true)}
              {view.receivedAt && <> · réceptionné par <b>{view.receivedByName}</b> le {dateFr(view.receivedAt, true)}</>}
              {view.note && <><br />Remarque : {view.note}</>}
            </p>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <a className="btn-ghost" href={`/impression/reception/${view._id}`} target="_blank"><Printer size={16} /> Imprimer</a>
              {view.status !== "annulee" && <button className="btn-ghost text-red-600" onClick={() => act(view, "cancel")}><Ban size={16} /> Annuler</button>}
              {view.status === "brouillon" && <button className="btn-ghost" onClick={() => { setEdit({ ...view, supplier: view.supplier?._id || view.supplier || "" }); setView(null); }}>Modifier</button>}
              {view.status === "brouillon" && <button className="btn-primary" onClick={() => act(view, "receive")}><PackageCheck size={16} /> Réceptionner</button>}
              {isAdmin && view.status === "recue" && view.paymentStatus !== "paye" && (
                <button className="btn-dark" onClick={() => { const a = prompt("Montant réglé au fournisseur (DT)", (view.total - view.amountPaid).toFixed(3)); if (a) act(view, "pay", { amount: Number(a) }); }}><Wallet size={16} /> Enregistrer un règlement</button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
