"use client";
import { useState } from "react";
import { Wallet, Truck, Fuel, Printer, ChevronLeft, ChevronRight } from "lucide-react";
import { api, useFetch, qs } from "@/lib/client";
import { dailyTrend, pick } from "@/lib/trend";
import { money, dateFr, todayISO, toISODate } from "@/lib/format";
import { PAYMENT_METHODS, EXPENSE_CATEGORIES } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, StatCard, Field, Spinner } from "@/components/ui";

const shift = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return toISODate(d); };

export default function Page() {
  const { toast } = useToast();
  const [day, setDay] = useState(todayISO());
  const { data: pay } = useFetch("/api/payments" + qs({ from: day, to: day }));
  const { data: rep } = useFetch("/api/stats/sales" + qs({ from: day, to: day }));
  const { data: me } = useFetch("/api/auth/me");
  // 14 jours jusqu'au jour affiché, pour les courbes
  const { data: pay14 } = useFetch("/api/payments" + qs({ from: shift(day, -13), to: day }));
  const { data: rep14 } = useFetch("/api/stats/sales" + qs({ from: shift(day, -13), to: day }));
  const P = pay14?.items || [];
  const tr = (f) => dailyTrend(P.filter(f), { date: (p) => p.date || p.createdAt, value: (p) => p.amount, from: shift(day, -13), to: day });
  const [exp, setExp] = useState({ category: "carburant", label: "Carburant", amount: "" });
  const [saving, setSaving] = useState(false);
  const rows = pay?.items || [];
  const byMethod = rows.reduce((a, p) => ({ ...a, [p.method]: (a[p.method] || 0) + p.amount }), {});
  const cash = byMethod.especes || 0;

  return (
    <div>
      <PageHeader title="Ma caisse" subtitle={`Clôture de caisse du ${dateFr(day + "T12:00:00")} — ${me?.user?.name || ""}`}>
        <button className="btn-ghost px-2" onClick={() => setDay(shift(day, -1))}><ChevronLeft size={16} /></button>
        <input type="date" className="input w-auto" value={day} max={todayISO()} onChange={(e) => e.target.value && setDay(e.target.value)} />
        <button className="btn-ghost px-2" disabled={day >= todayISO()} onClick={() => setDay(shift(day, 1))}><ChevronRight size={16} /></button>
        <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} /> Imprimer</button>
      </PageHeader>
      {!pay || !rep ? <Loading /> : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total encaissé" value={money(pay.total)} icon={Wallet} tone="green" sub={`${rows.length} paiement(s)`} trend={tr(() => true)} trendFormat={money} />
            <StatCard label="Espèces à remettre" value={money(cash)} icon={Wallet} tone="brand" progress={{ value: pay.total ? (cash / pay.total) * 100 : 0, label: "part des espèces" }} trend={tr((p) => p.method === "especes")} trendFormat={money} />
            <StatCard label="Livraisons effectuées" value={rep.summary.delivered} icon={Truck} tone="purple" sub={money(rep.summary.deliveredRevenue)} trend={pick(rep14?.series, "delivered")} />
            <StatCard label="Chèques / autres" value={money(pay.total - cash)} icon={Wallet} tone="slate" trend={tr((p) => p.method !== "especes")} trendFormat={money} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card overflow-x-auto lg:col-span-2">
              <table className="table">
                <thead><tr><th>Heure</th><th>Commande</th><th>Client</th><th>Mode</th><th>Réf.</th><th className="text-right">Montant</th></tr></thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p._id}><td className="text-xs">{new Date(p.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</td><td className="font-mono text-xs">{p.orderNumber}</td><td>{p.customerName}</td><td>{PAYMENT_METHODS[p.method]}</td><td className="text-xs">{p.reference || "—"}</td><td className="text-right font-semibold tabular-nums">{money(p.amount)}</td></tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-slate-400">Aucun encaissement</td></tr>}
                </tbody>
                <tfoot>
                  {Object.entries(byMethod).map(([k, v]) => (
                    <tr key={k} className="bg-slate-50"><td colSpan={5} className="text-right font-semibold">{PAYMENT_METHODS[k]}</td><td className="text-right font-bold tabular-nums">{money(v)}</td></tr>
                  ))}
                </tfoot>
              </table>
              <div className="hidden p-6 print:block">
                <p className="mt-10 text-sm">Signature livreur : ____________________ &nbsp;&nbsp;&nbsp; Signature caisse : ____________________</p>
              </div>
            </div>
            <form className="card no-print space-y-3 p-5" onSubmit={async (e) => {
              e.preventDefault(); setSaving(true);
              try { await api("/api/expenses", { method: "POST", body: { ...exp, date: new Date().toISOString() } }); toast("Dépense déclarée"); setExp({ ...exp, amount: "" }); }
              catch (err) { toast(err.message, "error"); } finally { setSaving(false); }
            }}>
              <h3 className="flex items-center gap-2 font-bold"><Fuel size={18} /> Déclarer une dépense</h3>
              <Field label="Catégorie">
                <select className="input" value={exp.category} onChange={(e) => setExp({ ...exp, category: e.target.value, label: EXPENSE_CATEGORIES[e.target.value] })}>
                  {["carburant", "transport", "entretien", "autre"].map((k) => <option key={k} value={k}>{EXPENSE_CATEGORIES[k]}</option>)}
                </select>
              </Field>
              <Field label="Libellé"><input className="input" required value={exp.label} onChange={(e) => setExp({ ...exp, label: e.target.value })} /></Field>
              <Field label="Montant (DT)"><input type="number" step="0.001" min="0" className="input" required value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} /></Field>
              <button className="btn-primary w-full" disabled={saving}>{saving && <Spinner />} Enregistrer</button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
