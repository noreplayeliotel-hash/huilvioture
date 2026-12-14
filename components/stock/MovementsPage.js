"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Download, ArrowDownLeft, ArrowUpRight, Users } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { dailyTrend } from "@/lib/trend";
import { dateFr, downloadCSV, num, money } from "@/lib/format";
import { STOCK_TYPES, ROLES } from "@/lib/constants";
import { PageHeader, Loading, StatCard } from "@/components/ui";

const TYPE_COLORS = {
  sortie: "bg-blue-100 text-blue-800", entree: "bg-green-100 text-green-800", reception: "bg-green-100 text-green-800",
  retour: "bg-teal-100 text-teal-800", ajustement: "bg-amber-100 text-amber-800", inventaire: "bg-amber-100 text-amber-800", perte: "bg-red-100 text-red-700",
};

/* Historique complet des mouvements : quoi, combien, pourquoi et PAR QUI */
export default function MovementsPage({ base }) {
  const sp = useSearchParams();
  const [f, setF] = useState({ type: "", product: sp.get("product") || "", user: "", direction: "", from: "", to: "" });
  const { data, loading } = useFetch("/api/stock" + qs(f));
  const { data: pData } = useFetch("/api/products");
  const items = data?.items || [];

  // Personnes ayant fait des mouvements (liste dérivée des mouvements de la période)
  const { data: allUsers } = useFetch("/api/stock" + qs({ from: f.from, to: f.to, limit: 5000 }));
  const people = useMemo(() => {
    const m = {};
    for (const x of allUsers?.items || []) {
      if (!x.user) continue;
      const k = String(x.user);
      m[k] ||= { id: k, name: x.userName, role: x.userRole, count: 0, in: 0, out: 0 };
      m[k].count++;
      if (x.qty > 0) m[k].in += x.qty; else m[k].out -= x.qty;
    }
    return Object.values(m).sort((a, b) => b.count - a.count);
  }, [allUsers]);

  return (
    <div>
      <PageHeader title="Mouvements & traçabilité" subtitle="Chaque entrée et sortie de stock, avec la personne qui l'a faite">
        <button className="btn-ghost" onClick={() => downloadCSV("mouvements-stock.csv", items, [
          { label: "Date", value: (m) => dateFr(m.createdAt, true) }, { label: "Produit", value: (m) => m.productName }, { label: "Type", value: (m) => STOCK_TYPES[m.type] },
          { label: "Quantité", value: (m) => m.qty }, { label: "Stock après", value: (m) => m.stockAfter }, { label: "Motif", value: (m) => m.reason }, { label: "Fournisseur", value: (m) => m.supplier },
          { label: "Par", value: (m) => m.userName }, { label: "Rôle", value: (m) => ROLES[m.userRole] || "" },
        ])}><Download size={16} /> CSV</button>
      </PageHeader>

      {data && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Mouvements affichés" value={num(items.length)} icon={Users} tone="slate" trend={dailyTrend(items, { days: 30 })} trendFormat={num} />
          <StatCard label="Unités entrées" value={`+${num(data.summary.in)}`} icon={ArrowDownLeft} tone="green" trend={dailyTrend(items.filter((m) => m.qty > 0), { value: (m) => m.qty })} trendFormat={num} />
          <StatCard label="Unités sorties" value={`-${num(data.summary.outQty)}`} icon={ArrowUpRight} tone="red" trend={dailyTrend(items.filter((m) => m.qty < 0), { value: (m) => -m.qty })} trendFormat={num} />
          <StatCard label="Valeur du stock" value={money(data.summary.value)} tone="brand" />
        </div>
      )}

      {people.length > 0 && (
        <div className="card mb-6">
          <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold uppercase tracking-wide text-ink-900">Qui gère le stock {f.from || f.to ? "sur la période" : ""}</p>
          <div className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-4">
            {people.map((p) => (
              <button key={p.id} onClick={() => setF({ ...f, user: f.user === p.id ? "" : p.id })} className={`bg-white p-4 text-left transition hover:bg-slate-50 ${f.user === p.id ? "ring-2 ring-inset ring-brand-500" : ""}`}>
                <p className="font-semibold text-ink-900">{p.name}</p>
                <p className="text-xs text-slate-500">{ROLES[p.role] || "—"}</p>
                <p className="mt-2 text-xs"><b>{p.count}</b> mouvements · <span className="text-green-700">+{p.in}</span> / <span className="text-red-600">-{p.out}</span></p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <select className="input w-auto" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="">Tous types</option>
            {Object.entries(STOCK_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="input w-auto" value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })}>
            <option value="">Entrées et sorties</option><option value="in">Entrées</option><option value="out">Sorties</option>
          </select>
          <select className="input w-auto max-w-64" value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })}>
            <option value="">Tous produits</option>
            {(pData?.items || []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select className="input w-auto" value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })}>
            <option value="">Toutes les personnes</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input type="date" className="input w-auto" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
          <input type="date" className="input w-auto" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </div>
        {!data ? <Loading /> : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="table">
              <thead><tr><th>Date</th><th>Produit</th><th>Type</th><th className="text-right">Qté</th><th className="text-right">Stock après</th><th>Motif / document</th><th>Par</th></tr></thead>
              <tbody>
                {items.slice(0, 500).map((m) => (
                  <tr key={m._id}>
                    <td className="whitespace-nowrap text-xs">{dateFr(m.createdAt, true)}</td>
                    <td className="font-medium">{m.productName}</td>
                    <td><span className={`badge ${TYPE_COLORS[m.type] || "bg-slate-100"}`}>{STOCK_TYPES[m.type] || m.type}</span></td>
                    <td className={`text-right font-bold ${m.qty > 0 ? "text-green-700" : "text-red-600"}`}>{m.qty > 0 ? "+" : ""}{m.qty}</td>
                    <td className="text-right">{m.stockAfter}</td>
                    <td className="text-xs">
                      {m.reason}
                      {m.supplier && <span className="text-slate-500"> · {m.supplier}</span>}
                      {m.unitCost ? <span className="text-slate-500"> · {money(m.unitCost)}/u</span> : null}
                      {m.purchase && <Link href={`${base}/receptions?id=${m.purchase}`} className="ml-1 text-brand-600 hover:underline">voir le bon</Link>}
                      {m.inventory && <Link href={`${base}/inventaires/${m.inventory}`} className="ml-1 text-brand-600 hover:underline">voir l&apos;inventaire</Link>}
                    </td>
                    <td className="whitespace-nowrap text-xs"><b>{m.userName || "Site web"}</b>{m.userRole && <span className="block text-slate-400">{ROLES[m.userRole]}</span>}</td>
                  </tr>
                ))}
                {!items.length && <tr><td colSpan={7} className="py-10 text-center text-slate-500">Aucun mouvement</td></tr>}
              </tbody>
            </table>
            {items.length > 500 && <p className="p-3 text-center text-xs text-slate-500">500 premiers mouvements affichés sur {items.length} — affinez les filtres ou exportez en CSV.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
