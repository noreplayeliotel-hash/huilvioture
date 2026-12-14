"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PackagePlus, ClipboardList, Warehouse, AlertTriangle, Banknote, Boxes, Download, PackageX, Check } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { money, num, downloadCSV } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, StatCard, Tabs } from "@/components/ui";
import MovementModal from "./MovementModal";

/* État du stock : niveaux, valeur, seuils d'alerte et emplacements (base = /admin ou /magasin) */
export default function StockPage({ base, isAdmin }) {
  const { toast } = useToast();
  const [tab, setTab] = useState("tous");
  const { data: pData, reload } = useFetch("/api/products?sort=stock");
  const { data: sData, reload: reloadS } = useFetch("/api/stock?limit=1");
  const { data: cats } = useFetch("/api/categories");
  const [mv, setMv] = useState(null);
  const [q, setQ] = useState("");
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("q"); if (v) setQ(v); }, []);
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState({}); // { id: { minStock, location } }
  const all = pData?.items || [];
  const s = sData?.summary;
  const rows = all
    .filter((p) => (tab === "alerte" ? p.active && p.stock > 0 && p.stock <= p.minStock : tab === "rupture" ? p.active && p.stock <= 0 : tab === "inactifs" ? !p.active : p.active))
    .filter((p) => !cat || p.category?._id === cat)
    .filter((p) => !q || [p.name, p.sku, p.location].join(" ").toLowerCase().includes(q.toLowerCase()));

  const saveRow = async (p) => {
    const e = edit[p._id];
    try {
      await api(`/api/stock/products/${p._id}`, { method: "PATCH", body: e });
      toast("Réglages du produit enregistrés");
      setEdit(({ [p._id]: _, ...rest }) => rest);
      reload();
    } catch (err) { toast(err.message, "error"); }
  };

  return (
    <div>
      <PageHeader title="État du stock" subtitle="Niveaux, valeur, seuils d'alerte et emplacements en entrepôt">
        <Link href={`${base}/inventaires`} className="btn-ghost"><ClipboardList size={16} /> Inventaire</Link>
        <button className="btn-ghost" onClick={() => setMv({ type: "perte", product: "", qty: "" })}><PackageX size={16} /> Perte / casse</button>
        <Link href={`${base}/receptions?new=1`} className="btn-primary"><PackagePlus size={16} /> Réception fournisseur</Link>
      </PageHeader>
      {s && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Valeur du stock (achat)" value={money(s.value)} icon={Warehouse} />
          {isAdmin ? <StatCard label="Valeur de vente" value={money(s.saleValue)} icon={Banknote} tone="green" progress={{ value: s.saleValue ? ((s.saleValue - s.value) / s.saleValue) * 100 : 0, label: `marge potentielle ${money(s.saleValue - s.value)}` }} /> : <StatCard label="Unités en stock" value={num(s.units)} icon={Boxes} tone="blue" />}
          <StatCard label="Sous le seuil d'alerte" value={s.low} icon={AlertTriangle} tone="amber" progress={{ value: s.count ? (s.low / s.count) * 100 : 0, label: s.count ? `${((s.low / s.count) * 100).toFixed(0)} % des produits` : "" }} />
          <StatCard label="En rupture" value={s.out} icon={PackageX} tone="red" progress={{ value: s.count ? (s.out / s.count) * 100 : 0, label: s.count ? `${((s.out / s.count) * 100).toFixed(0)} % des produits` : "" }} />
        </div>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: "tous", label: "Produits actifs" },
        { value: "alerte", label: `Sous le seuil${s ? ` (${s.low})` : ""}` },
        { value: "rupture", label: `Ruptures${s ? ` (${s.out})` : ""}` },
        { value: "inactifs", label: "Inactifs" },
      ]} />
      <div className="card">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <input className="input min-w-56 flex-1" placeholder="Produit, référence, emplacement…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Toutes les gammes</option>
            {(cats?.items || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <button className="btn-ghost" title="Exporter en CSV" onClick={() => downloadCSV("stock.csv", rows, [
            { label: "Produit", value: (r) => r.name }, { label: "Réf", value: (r) => r.sku }, { label: "Emplacement", value: (r) => r.location },
            { label: "Stock", value: (r) => r.stock }, { label: "Seuil", value: (r) => r.minStock },
            { label: "Prix achat", value: (r) => r.costPrice }, { label: "Valeur", value: (r) => ((r.costPrice || 0) * Math.max(0, r.stock)).toFixed(3) },
          ])}><Download size={16} /></button>
        </div>
        {!pData ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Produit</th><th>Emplacement</th><th className="text-right">Stock</th><th className="text-right">Seuil</th><th>Niveau</th><th className="text-right">Prix achat (CUMP)</th><th className="text-right">Valeur</th><th></th></tr></thead>
              <tbody>
                {rows.map((p) => {
                  const e = edit[p._id];
                  const pct = Math.min(100, (Math.max(0, p.stock) / Math.max(1, p.minStock * 3)) * 100);
                  return (
                    <tr key={p._id}>
                      <td><p className="font-semibold">{p.name}</p><p className="text-xs text-slate-400">{[p.sku, p.category?.name].filter(Boolean).join(" · ")}</p></td>
                      <td>{e ? <input className="input w-24 py-1" value={e.location} onChange={(x) => setEdit({ ...edit, [p._id]: { ...e, location: x.target.value } })} placeholder="A-01" /> : <span className="font-mono text-xs">{p.location || "—"}</span>}</td>
                      <td className={`text-right text-base font-bold ${p.stock <= 0 ? "text-red-600" : p.stock <= p.minStock ? "text-amber-600" : ""}`}>{p.stock}</td>
                      <td className="text-right">{e ? <input type="number" min="0" className="input w-20 py-1 text-right" value={e.minStock} onChange={(x) => setEdit({ ...edit, [p._id]: { ...e, minStock: x.target.value } })} /> : <span className="text-slate-500">{p.minStock}</span>}</td>
                      <td className="w-28"><div className="h-2 bg-slate-100"><div className={`h-2 ${p.stock <= 0 ? "bg-red-500" : p.stock <= p.minStock ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${Math.max(pct, p.stock > 0 ? 4 : 0)}%` }} /></div></td>
                      <td className="text-right tabular-nums">{money(p.costPrice)}</td>
                      <td className="text-right tabular-nums">{money((p.costPrice || 0) * Math.max(0, p.stock))}</td>
                      <td className="whitespace-nowrap text-right">
                        {e ? (
                          <>
                            <button className="btn-primary btn-sm" onClick={() => saveRow(p)}><Check size={14} /></button>
                            <button className="btn-ghost btn-sm" onClick={() => setEdit(({ [p._id]: _, ...rest }) => rest)}>✕</button>
                          </>
                        ) : (
                          <>
                            <button className="btn-ghost btn-sm" onClick={() => setEdit({ ...edit, [p._id]: { minStock: p.minStock, location: p.location || "" } })}>Réglages</button>
                            <button className="btn-ghost btn-sm" onClick={() => setMv({ type: "ajustement", product: p._id, qty: p.stock })}>Corriger</button>
                            <Link className="btn-ghost btn-sm" href={`${base}/mouvements?product=${p._id}`}>Historique</Link>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && <tr><td colSpan={8} className="py-10 text-center text-slate-500">Aucun produit</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <MovementModal mv={mv} setMv={setMv} products={all} isAdmin={isAdmin} onDone={() => { reload(); reloadS(); }} />
    </div>
  );
}
