"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Printer, Download } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { money, num, todayISO, toISODate, downloadCSV, dateFr } from "@/lib/format";
import { PAYMENT_METHODS, ORDER_SOURCES, CUSTOMER_TYPES, EXPENSE_CATEGORIES, ORDER_STATUS } from "@/lib/constants";
import { PageHeader, Loading, ErrorBox, Tabs } from "./ui";
import KpiBoard from "./sales/KpiBoard";
import { SalesAreaChart, HBarChart, DonutChart, VBarChart } from "./Charts";
import OrdersTable from "./OrdersTable";

const shift = (iso, n) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

function presets() {
  const t = new Date();
  const iso = toISODate;
  const y = new Date(t); y.setDate(t.getDate() - 1);
  const w = new Date(t); w.setDate(t.getDate() - 6);
  const m1 = new Date(t.getFullYear(), t.getMonth(), 1);
  const pm1 = new Date(t.getFullYear(), t.getMonth() - 1, 1);
  const pm2 = new Date(t.getFullYear(), t.getMonth(), 0);
  const y1 = new Date(t.getFullYear(), 0, 1);
  return [
    { label: "7 jours", from: iso(w), to: iso(t) },
    { label: "Ce mois", from: iso(m1), to: iso(t) },
    { label: "Mois dernier", from: iso(pm1), to: iso(pm2) },
    { label: "Cette année", from: iso(y1), to: iso(t) },
    { label: "Hier", from: iso(y), to: iso(y) },
  ];
}

function Section({ title, children, className = "" }) {
  return (
    <div className={`card p-5 ${className}`}>
      <h3 className="mb-4 font-bold text-ink-900">{title}</h3>
      {children}
    </div>
  );
}

function MiniTable({ rows, cols }) {
  if (!rows?.length) return <p className="py-6 text-center text-sm text-slate-400">Aucune donnée</p>;
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr>{cols.map((c) => <th key={c.label} className={c.right ? "text-right" : ""}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{cols.map((c) => <td key={c.label} className={c.right ? "text-right tabular-nums" : ""}>{c.render(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SalesReport({ role, title = "Ventes journalières", defaultMode = "jour" }) {
  const [mode, setMode] = useState(defaultMode);
  const [day, setDay] = useState(todayISO());
  const [range, setRange] = useState(presets()[1]);
  const [extra, setExtra] = useState({});
  const from = mode === "jour" ? day : range.from;
  const to = mode === "jour" ? day : range.to;
  const { data, loading, error } = useFetch("/api/stats/sales" + qs({ from, to, ...extra }));
  // Période précédente de même durée (comparaison) et 30 derniers jours (courbes en mode jour)
  const len = Math.round((new Date(to + "T12:00:00") - new Date(from + "T12:00:00")) / 86400000) + 1;
  const { data: prevData } = useFetch("/api/stats/sales" + qs({ from: shift(from, -len), to: shift(from, -1), ...extra }));
  const { data: trendData } = useFetch(mode === "jour" ? "/api/stats/sales" + qs({ from: shift(day, -29), to: day, ...extra }) : null);
  const { data: users } = useFetch(role === "admin" ? "/api/users" : null);
  const isAdmin = role === "admin";
  const s = data?.summary;
  const single = from === to;

  const exportCSV = () => {
    downloadCSV(`ventes_${from}_${to}.csv`, data.series, [
      { label: "Date", value: (r) => r.date },
      { label: "Commandes", value: (r) => r.orders },
      { label: "CA (DT)", value: (r) => r.revenue.toFixed(3) },
      ...(isAdmin ? [{ label: "Marge (DT)", value: (r) => r.margin.toFixed(3) }] : []),
      { label: "Livrées", value: (r) => r.delivered },
      { label: "CA livré", value: (r) => r.deliveredRevenue.toFixed(3) },
      { label: "Encaissé (DT)", value: (r) => r.collected.toFixed(3) },
      ...(isAdmin ? [{ label: "Dépenses (DT)", value: (r) => r.expenses.toFixed(3) }, { label: "Résultat (DT)", value: (r) => (r.margin - r.expenses).toFixed(3) }] : []),
    ]);
  };
  const exportProducts = () =>
    downloadCSV(`produits_${from}_${to}.csv`, data.byProduct, [
      { label: "Produit", value: (r) => r.name },
      { label: "Quantité", value: (r) => r.qty },
      { label: "Litres", value: (r) => r.liters },
      { label: "CA (DT)", value: (r) => r.revenue.toFixed(3) },
      ...(isAdmin ? [{ label: "Marge (DT)", value: (r) => r.margin.toFixed(3) }] : []),
    ]);

  return (
    <div>
      <PageHeader title={title} subtitle={single ? `Journée du ${new Date(from + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` : `Du ${dateFr(from + "T12:00:00")} au ${dateFr(to + "T12:00:00")}`}>
        {data && <button className="btn-ghost" onClick={exportCSV}><Download size={16} /> Jours CSV</button>}
        {data && <button className="btn-ghost" onClick={exportProducts}><Download size={16} /> Produits CSV</button>}
        <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} /> Imprimer</button>
      </PageHeader>

      <div className="no-print card mb-6 flex flex-wrap items-center gap-3 p-3">
        <Tabs value={mode} onChange={setMode} tabs={[{ value: "jour", label: "Par jour" }, { value: "periode", label: "Par période" }]} />
        {mode === "jour" ? (
          <div className="mb-4 flex items-center gap-1">
            <button className="btn-ghost px-2" onClick={() => setDay(shift(day, -1))}><ChevronLeft size={16} /></button>
            <input type="date" className="input w-auto" value={day} max={todayISO()} onChange={(e) => e.target.value && setDay(e.target.value)} />
            <button className="btn-ghost px-2" disabled={day >= todayISO()} onClick={() => setDay(shift(day, 1))}><ChevronRight size={16} /></button>
            <button className="btn-ghost btn-sm" onClick={() => setDay(todayISO())}>Aujourd&apos;hui</button>
          </div>
        ) : (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input type="date" className="input w-auto" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
            <span className="text-slate-400">→</span>
            <input type="date" className="input w-auto" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
            {presets().map((p) => (
              <button key={p.label} className="btn-ghost btn-sm" onClick={() => setRange(p)}>{p.label}</button>
            ))}
          </div>
        )}
        {isAdmin && (
          <div className="mb-4 ml-auto flex flex-wrap gap-2">
            <select className="input w-auto" value={extra.commercial || ""} onChange={(e) => setExtra({ ...extra, commercial: e.target.value })}>
              <option value="">Tous commerciaux</option>
              {(users?.items || []).filter((u) => u.role === "commercial").map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
            <select className="input w-auto" value={extra.source || ""} onChange={(e) => setExtra({ ...extra, source: e.target.value })}>
              <option value="">Tous canaux</option>
              {Object.entries(ORDER_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        )}
      </div>

      <ErrorBox error={error} />
      {loading && !data ? (
        <Loading />
      ) : !s ? null : (
        <div className={`space-y-6 ${loading ? "opacity-60" : ""}`}>
          <KpiBoard
            s={s}
            prev={prevData?.summary}
            trend={single ? trendData?.series : data.series}
            prevSeries={single ? null : prevData?.series}
            single={single}
            day={from}
            isAdmin={isAdmin}
            role={role}
            commission={role === "commercial" ? data.byCommercial[0]?.commission ?? null : null}
            onPickDay={(d) => { setMode("jour"); setDay(d); }}
          />

          {single ? (
            <Section title="Ventes par heure">
              <VBarChart data={Array.from({ length: 24 }, (_, h) => ({ hour: h, ...(data.byHour.find((x) => x.hour === h) || { orders: 0, revenue: 0 }) })).filter((x) => x.hour >= 6 && x.hour <= 22 || x.revenue > 0)} xKey="hour" xFormatter={(h) => `${h}h`} bars={[{ key: "revenue", name: "CA" }]} />
            </Section>
          ) : (
            <Section title="Chiffre d'affaires, encaissements et commandes">
              <SalesAreaChart data={data.series} />
            </Section>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Ventes par produit">
              <MiniTable
                rows={data.byProduct}
                cols={[
                  { label: "Produit", render: (r) => <span className="font-medium">{r.name}</span> },
                  { label: "Qté", right: true, render: (r) => num(r.qty) },
                  { label: "Litres", right: true, render: (r) => num(r.liters, 1) },
                  { label: "CA", right: true, render: (r) => money(r.revenue) },
                  ...(isAdmin ? [{ label: "Marge", right: true, render: (r) => <span className="text-green-700">{money(r.margin)}</span> }] : []),
                ]}
              />
            </Section>
            <Section title="Répartition par catégorie">
              <DonutChart data={data.byCategory} />
            </Section>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Section title="Encaissements par mode">
              <MiniTable rows={data.byPaymentMethod} cols={[{ label: "Mode", render: (r) => PAYMENT_METHODS[r.method] || r.method }, { label: "Nb", right: true, render: (r) => r.n }, { label: "Montant", right: true, render: (r) => <b>{money(r.total)}</b> }]} />
            </Section>
            <Section title="Par canal de vente">
              <DonutChart data={data.bySource.map((x) => ({ ...x, name: ORDER_SOURCES[x.name] || x.name }))} height={220} />
            </Section>
            <Section title="Par type de client">
              <MiniTable rows={data.byCustomerType} cols={[{ label: "Type", render: (r) => CUSTOMER_TYPES[r.type] || r.type }, { label: "Cmd", right: true, render: (r) => r.orders }, { label: "CA", right: true, render: (r) => money(r.revenue) }]} />
            </Section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {isAdmin && (
              <Section title="Performance des commerciaux">
                <MiniTable rows={data.byCommercial} cols={[{ label: "Commercial", render: (r) => r.name }, { label: "Cmd", right: true, render: (r) => r.orders }, { label: "CA", right: true, render: (r) => money(r.revenue) }, { label: "Marge", right: true, render: (r) => money(r.margin) }, { label: "Commission", right: true, render: (r) => money(r.commission) }]} />
              </Section>
            )}
            {role !== "livreur" && (
              <Section title="Livreurs">
                <MiniTable rows={data.byLivreur} cols={[{ label: "Livreur", render: (r) => r.name }, { label: "Assignées", right: true, render: (r) => r.assigned }, { label: "Livrées", right: true, render: (r) => <b className="text-green-700">{r.delivered}</b> }, { label: "En cours", right: true, render: (r) => r.inProgress }, { label: "Échecs", right: true, render: (r) => r.failed }, { label: "Montant livré", right: true, render: (r) => money(r.deliveredAmount) }]} />
              </Section>
            )}
            <Section title="Par ville">
              <HBarChart data={data.byCity.slice(0, 10)} />
            </Section>
            <Section title="Meilleurs clients">
              <MiniTable rows={data.topCustomers} cols={[{ label: "Client", render: (r) => r.name }, { label: "Cmd", right: true, render: (r) => r.orders }, { label: "CA", right: true, render: (r) => money(r.revenue) }, { label: "Reste dû", right: true, render: (r) => <span className={r.debt > 0 ? "text-red-600" : ""}>{money(r.debt)}</span> }]} />
            </Section>
            {isAdmin && (
              <Section title="Dépenses par catégorie">
                <MiniTable rows={data.expensesByCategory} cols={[{ label: "Catégorie", render: (r) => EXPENSE_CATEGORIES[r.category] || r.category }, { label: "Montant", right: true, render: (r) => money(r.total) }]} />
              </Section>
            )}
            <Section title="Statuts des commandes de la période">
              <MiniTable rows={data.byStatus} cols={[{ label: "Statut", render: (r) => ORDER_STATUS[r.status]?.label || r.status }, { label: "Nb", right: true, render: (r) => r.n }, { label: "Montant", right: true, render: (r) => money(r.amount) }]} />
            </Section>
          </div>

          {!single && (
            <Section title="Détail jour par jour">
              <MiniTable
                rows={[...data.series].reverse().filter((d) => d.orders || d.collected || d.expenses || d.delivered)}
                cols={[
                  { label: "Date", render: (r) => new Date(r.date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" }) },
                  { label: "Cmd", right: true, render: (r) => r.orders },
                  { label: "CA", right: true, render: (r) => money(r.revenue) },
                  ...(isAdmin ? [{ label: "Marge", right: true, render: (r) => money(r.margin) }] : []),
                  { label: "Livrées", right: true, render: (r) => r.delivered },
                  { label: "Encaissé", right: true, render: (r) => money(r.collected) },
                  ...(isAdmin ? [{ label: "Dépenses", right: true, render: (r) => money(r.expenses) }, { label: "Résultat", right: true, render: (r) => <b className={r.margin - r.expenses >= 0 ? "text-green-700" : "text-red-600"}>{money(r.margin - r.expenses)}</b> }] : []),
                ]}
              />
            </Section>
          )}

          <div>
            <h3 className="mb-3 font-bold text-ink-900">Commandes de la période</h3>
            <OrdersTable key={`${from}-${to}`} role={role} hideHeader initialFilters={{ from, to }} />
          </div>
        </div>
      )}
    </div>
  );
}
