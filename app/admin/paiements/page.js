"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { dailyTrend } from "@/lib/trend";
import { money, dateFr, downloadCSV, todayISO, toISODate } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/constants";
import { PageHeader, Loading, Empty, StatCard } from "@/components/ui";
import { Wallet } from "lucide-react";

export default function Page() {
  const [f, setF] = useState({ from: todayISO(), to: todayISO(), method: "", collectedBy: "" });
  const { data, loading } = useFetch("/api/payments" + qs(f));
  const { data: u } = useFetch("/api/users");
  const rows = data?.items || [];
  // 30 derniers jours (mêmes filtres mode / encaisseur) pour les courbes
  const { data: d30 } = useFetch("/api/payments" + qs({ method: f.method, collectedBy: f.collectedBy, from: toISODate(new Date(Date.now() - 29 * 86400000)), to: todayISO() }));
  const tr = (m) => dailyTrend((d30?.items || []).filter((p) => !m || p.method === m), { date: (p) => p.date || p.createdAt, value: (p) => p.amount });
  const byMethod = rows.reduce((a, p) => ({ ...a, [p.method]: (a[p.method] || 0) + p.amount }), {});
  return (
    <div>
      <PageHeader title="Encaissements" subtitle="Tous les paiements reçus (livreurs, commerciaux, bureau)">
        {rows.length > 0 && (
          <button className="btn-ghost" onClick={() => downloadCSV("encaissements.csv", rows, [
            { label: "Date", value: (r) => dateFr(r.date, true) }, { label: "Commande", value: (r) => r.orderNumber }, { label: "Client", value: (r) => r.customerName },
            { label: "Mode", value: (r) => PAYMENT_METHODS[r.method] }, { label: "Référence", value: (r) => r.reference }, { label: "Encaissé par", value: (r) => r.collectedByName }, { label: "Montant", value: (r) => r.amount.toFixed(3) },
          ])}><Download size={16} /> Export CSV</button>
        )}
      </PageHeader>
      <div className="card mb-4 flex flex-wrap gap-2 p-3">
        <input type="date" className="input w-auto" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
        <input type="date" className="input w-auto" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        <select className="input w-auto" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
          <option value="">Tous modes</option>
          {Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input w-auto" value={f.collectedBy} onChange={(e) => setF({ ...f, collectedBy: e.target.value })}>
          <option value="">Tous encaisseurs</option>
          {(u?.items || []).map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
        </select>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total encaissé" value={money(data?.total)} icon={Wallet} tone="green" sub={`${rows.length} paiement(s)`} trend={tr()} trendFormat={money} />
        {Object.entries(byMethod).map(([k, v]) => <StatCard key={k} label={PAYMENT_METHODS[k]} value={money(v)} tone={{ especes: "green", cheque: "blue", virement: "purple", traite: "amber" }[k] || "slate"} progress={{ value: data?.total ? (v / data.total) * 100 : 0, label: `${data?.total ? ((v / data.total) * 100).toFixed(0) : 0} % des encaissements` }} trend={tr(k)} trendFormat={money} />)}
      </div>
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : rows.length === 0 ? <Empty label="Aucun encaissement sur la période" /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Commande</th><th>Client</th><th>Mode</th><th>Référence</th><th>Encaissé par</th><th className="text-right">Montant</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p._id}><td className="text-xs">{dateFr(p.date, true)}</td><td className="font-mono text-xs">{p.orderNumber}</td><td>{p.customerName}</td><td>{PAYMENT_METHODS[p.method]}</td><td>{p.reference || "—"}</td><td>{p.collectedByName}</td><td className="text-right font-semibold tabular-nums">{money(p.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
