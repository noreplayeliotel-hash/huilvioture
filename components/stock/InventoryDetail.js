"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, CheckCheck, Printer, Ban, Search } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { dateFr, money } from "@/lib/format";
import { INVENTORY_STATUS } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { Loading, Spinner, StatCard } from "@/components/ui";

export default function InventoryDetail({ id, base }) {
  const { toast } = useToast();
  const { data, reload } = useFetch(`/api/inventories/${id}`);
  const inv = data?.item;
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState("");
  const [only, setOnly] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (inv) setCounts(Object.fromEntries(inv.lines.map((l) => [l._id, l.counted ?? ""])));
  }, [inv]);
  const open = inv?.status === "en_cours";
  const dirty = inv && inv.lines.some((l) => String(l.counted ?? "") !== String(counts[l._id] ?? ""));

  const lines = useMemo(() => (inv?.lines || []).map((l) => {
    const c = counts[l._id];
    const counted = c === "" || c === undefined ? null : Number(c);
    return { ...l, c, counted, gap: counted === null ? null : counted - l.expected };
  }), [inv, counts]);
  const shown = lines
    .filter((l) => !q || [l.productName, l.sku, l.location].join(" ").toLowerCase().includes(q.toLowerCase()))
    .filter((l) => (only === "todo" ? l.counted === null : only === "gap" ? l.gap : true));
  const done = lines.filter((l) => l.counted !== null);
  const gapValue = done.reduce((s, l) => s + l.gap * (l.unitCost || 0), 0);

  const save = async () => {
    setBusy(true);
    try { await api(`/api/inventories/${id}`, { method: "PUT", body: { counts } }); toast("Comptages enregistrés"); await reload(); } catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };
  const act = async (action) => {
    if (action === "validate" && !confirm(`Valider l'inventaire ? ${done.filter((l) => l.gap).length} écart(s) seront appliqués au stock. Les produits non comptés ne sont pas modifiés.`)) return;
    if (action === "cancel" && !confirm("Annuler cet inventaire ? Aucun stock ne sera modifié.")) return;
    setBusy(true);
    try {
      if (dirty) await api(`/api/inventories/${id}`, { method: "PUT", body: { counts } });
      const r = await api(`/api/inventories/${id}`, { method: "PATCH", body: { action } });
      toast(action === "validate" ? `Inventaire validé : ${r.adjusted} produit(s) corrigé(s)` : "Inventaire annulé");
      await reload();
    } catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };

  if (!inv) return <Loading />;
  return (
    <div>
      <Link href={`${base}/inventaires`} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft size={14} /> Inventaires</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{inv.number} · {inv.label}</h1>
          <p className="text-sm text-slate-500">
            <span className={`badge mr-2 ${INVENTORY_STATUS[inv.status]?.color}`}>{INVENTORY_STATUS[inv.status]?.label}</span>
            Ouvert par {inv.createdByName} le {dateFr(inv.createdAt, true)}{inv.validatedByName && <> · validé par <b>{inv.validatedByName}</b> le {dateFr(inv.validatedAt, true)}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn-ghost" href={`/impression/inventaire/${id}?blind=1`} target="_blank"><Printer size={16} /> Feuille de comptage</a>
          {open && <button className="btn-ghost text-red-600" disabled={busy} onClick={() => act("cancel")}><Ban size={16} /> Annuler</button>}
          {open && <button className="btn-ghost" disabled={busy || !dirty} onClick={save}><Save size={16} /> Enregistrer</button>}
          {open && <button className="btn-primary" disabled={busy || !done.length} onClick={() => act("validate")}>{busy ? <Spinner /> : <CheckCheck size={16} />} Valider l&apos;inventaire</button>}
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Produits comptés" value={`${done.length} / ${lines.length}`} tone="blue" progress={{ value: lines.length ? (done.length / lines.length) * 100 : 0, label: `${lines.length ? ((done.length / lines.length) * 100).toFixed(0) : 0} % de l’inventaire` }} />
        <StatCard label="Produits avec écart" value={done.filter((l) => l.gap).length} tone="amber" progress={{ value: done.length ? (done.filter((l) => l.gap).length / done.length) * 100 : 0, label: "des produits comptés" }} />
        <StatCard label="Écart en unités" value={done.reduce((s, l) => s + l.gap, 0)} tone={done.reduce((s, l) => s + l.gap, 0) < 0 ? "red" : "green"} />
        <StatCard label="Écart en valeur (achat)" value={money(gapValue)} tone={gapValue < 0 ? "red" : "green"} />
      </div>
      <div className="card">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-56 flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Produit, référence, emplacement…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="input w-auto" value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">Toutes les lignes</option><option value="todo">Restant à compter</option><option value="gap">Avec écart</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Emplacement</th><th>Produit</th><th className="text-right">Théorique</th><th className="w-36 text-right">Compté</th><th className="text-right">Écart</th><th className="text-right">Valeur écart</th></tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l._id} className={l.gap ? "bg-amber-50/60" : ""}>
                  <td className="font-mono text-xs font-bold">{l.location || "—"}</td>
                  <td><p className="font-medium">{l.productName}</p><p className="text-xs text-slate-400">{l.sku}</p></td>
                  <td className="text-right text-slate-500">{l.expected}</td>
                  <td className="text-right">
                    {open ? (
                      <input type="number" min="0" inputMode="numeric" className="input w-28 py-1.5 text-right font-bold" value={l.c ?? ""} placeholder="—"
                        onChange={(e) => setCounts({ ...counts, [l._id]: e.target.value })}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const inputs = [...document.querySelectorAll("input[type=number]")]; inputs[inputs.indexOf(e.currentTarget) + 1]?.focus(); } }} />
                    ) : <b>{l.counted ?? "—"}</b>}
                  </td>
                  <td className={`text-right font-bold ${l.gap < 0 ? "text-red-600" : l.gap > 0 ? "text-green-700" : "text-slate-400"}`}>{l.gap === null ? "" : `${l.gap > 0 ? "+" : ""}${l.gap}`}</td>
                  <td className="text-right tabular-nums text-xs">{l.gap ? money(l.gap * (l.unitCost || 0)) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {open && <p className="border-t border-slate-100 p-3 text-xs text-slate-500">Astuce : Entrée passe à la ligne suivante. Pensez à enregistrer régulièrement ; seuls les produits comptés sont corrigés à la validation.</p>}
      </div>
    </div>
  );
}
