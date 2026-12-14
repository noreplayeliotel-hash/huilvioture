"use client";
import { useState } from "react";
import Link from "next/link";
import { Banknote, ShoppingCart, Wallet, TrendingUp, Clock, Truck, AlertTriangle, Users, Package, Target, Droplets, CreditCard } from "lucide-react";
import { useFetch } from "@/lib/client";
import { money, num, dateFr } from "@/lib/format";
import { PageHeader, Loading, ErrorBox, StatCard, pctDelta, StatusBadge } from "./ui";
import { SalesAreaChart, HBarChart, DonutChart } from "./Charts";
import { pick } from "@/lib/trend";
import OrderDetail from "./OrderDetail";

export default function Dashboard({ role }) {
  const { data, loading, error, reload } = useFetch("/api/stats/dashboard");
  const [open, setOpen] = useState(null);
  const isAdmin = role === "admin";
  const base = role === "admin" ? "/admin" : "/commercial";

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const { today: t, yesterday: y, month: m, prevMonth: pm, indicators: ind, me } = data;
  const targetPct = me.monthlyTarget ? Math.min(100, (m.revenue / me.monthlyTarget) * 100) : null;
  const hello = new Date().getHours() < 18 ? "Bonjour" : "Bonsoir";
  // courbes : 30 derniers jours, et cumul du mois en cours
  const S = data.series || [];
  const monthKey = new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Tunis" }).slice(0, 7);
  const MS = S.filter((d) => d.date.startsWith(monthKey));
  const cumul = (f) => { let c = 0; return MS.map((d) => ({ date: d.date, v: (c += f(d)) })); };

  return (
    <div className="space-y-6">
      <PageHeader title={`${hello}, ${me.name?.split(" ")[0] || ""}`} subtitle={new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}>
        <Link href={`${base}/commandes/nouvelle`} className="btn-primary">+ Nouvelle commande</Link>
        <Link href={isAdmin ? "/admin/ventes" : "/commercial/ventes"} className="btn-ghost">Ventes du jour</Link>
      </PageHeader>

      <div>
        <p className="label mb-2">Aujourd&apos;hui</p>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="CA du jour" value={money(t.revenue)} icon={Banknote} delta={pctDelta(t.revenue, y.revenue)} vs="vs hier" trend={pick(S, "revenue")} trendFormat={money} />
          <StatCard label="Commandes" value={num(t.orders)} icon={ShoppingCart} tone="blue" delta={pctDelta(t.orders, y.orders)} vs="vs hier" trend={pick(S, "orders")} trendFormat={num} />
          <StatCard label="Encaissé" value={money(t.collected)} icon={Wallet} tone="purple" delta={pctDelta(t.collected, y.collected)} vs="vs hier" sub={`${t.delivered} livraison(s)`} trend={pick(S, "collected")} trendFormat={money} />
          {isAdmin ? (
            <StatCard label="Résultat du jour" value={money(t.netProfit)} icon={TrendingUp} tone={t.netProfit >= 0 ? "green" : "red"} sub={`marge ${money(t.margin)} − dépenses ${money(t.expenses)}`} trend={pick(S, (d) => d.margin - d.expenses)} trendFormat={money} />
          ) : (
            <StatCard label="Commission du jour" value={money((t.revenue * me.commissionRate) / 100)} icon={TrendingUp} tone="green" sub={`${me.commissionRate}% du CA`} trend={pick(S, (d) => (d.revenue * me.commissionRate) / 100)} trendFormat={money} />
          )}
        </div>
      </div>

      <div>
        <p className="label mb-2">Ce mois</p>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="CA du mois" value={money(m.revenue)} icon={Banknote} delta={pctDelta(m.revenue, pm.revenue)} vs="vs mois dernier" trend={cumul((d) => d.revenue)} trendFormat={money} />
          <StatCard label="Volume vendu" value={`${num(m.liters)} L`} icon={Droplets} tone="cyan" delta={pctDelta(m.liters, pm.liters)} vs="vs mois dernier" sub={`${num(m.orders)} cmd · panier ${money(m.avgBasket)}`} trend={pick(MS, "liters")} trendFormat={(v) => `${num(v, 1)} L`} />
          {isAdmin ? (
            <StatCard label="Marge brute" value={money(m.margin)} icon={TrendingUp} tone="green" delta={pctDelta(m.margin, pm.margin)} vs="vs mois dernier" sub={`net ${money(m.netProfit)}`} progress={{ value: m.marginRate, label: `${m.marginRate.toFixed(1).replace(".", ",")} % du CA` }} trend={cumul((d) => d.margin)} trendFormat={money} />
          ) : (
            <StatCard label="Commission du mois" value={money((m.revenue * me.commissionRate) / 100)} icon={TrendingUp} tone="green" trend={cumul((d) => (d.revenue * me.commissionRate) / 100)} trendFormat={money} />
          )}
          <StatCard label="Créances clients" value={money(ind.debt)} icon={CreditCard} tone="red" sub="impayés créés par jour (30 j)" trend={pick(S, (d) => Math.max(0, d.unpaid || 0))} trendFormat={money} />
        </div>
      </div>

      {targetPct !== null && (
        <div className="card p-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-bold text-ink-900"><Target size={18} /> Objectif mensuel</span>
            <span><b>{money(m.revenue)}</b> / {money(me.monthlyTarget)}</span>
          </div>
          <div className="h-2 overflow-hidden bg-slate-100">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${targetPct}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">{targetPct.toFixed(0)} % atteint</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href={`${base}/commandes`} className="group flex items-center gap-3 border border-ink-100 bg-white px-4 py-3 transition hover:border-ink-300">
          <Clock size={18} className="shrink-0 text-slate-400 group-hover:text-amber-500" /> <div className="min-w-0 flex-1"><p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums">{ind.pending.en_attente || 0}</p><p className="mt-1 text-xs text-slate-500">En attente de confirmation</p></div><span className="text-xs text-slate-300 group-hover:text-ink-900">Voir →</span>
        </Link>
        <Link href={isAdmin ? "/admin/livraisons" : `${base}/commandes`} className="group flex items-center gap-3 border border-ink-100 bg-white px-4 py-3 transition hover:border-ink-300">
          <Truck size={18} className="shrink-0 text-slate-400 group-hover:text-purple-500" /> <div className="min-w-0 flex-1"><p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums">{(ind.pending.confirmee || 0) + (ind.pending.en_preparation || 0) + (ind.pending.en_livraison || 0)}</p><p className="mt-1 text-xs text-slate-500">À livrer / en cours</p></div><span className="text-xs text-slate-300 group-hover:text-ink-900">Voir →</span>
        </Link>
        {isAdmin ? (
          <>
            <Link href="/admin/livraisons" className="group flex items-center gap-3 border border-ink-100 bg-white px-4 py-3 transition hover:border-ink-300">
              <AlertTriangle size={18} className="shrink-0 text-slate-400 group-hover:text-red-500" /> <div className="min-w-0 flex-1"><p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums">{ind.unassigned}</p><p className="mt-1 text-xs text-slate-500">Sans livreur assigné</p></div><span className="text-xs text-slate-300 group-hover:text-ink-900">Voir →</span>
            </Link>
            <Link href="/admin/stock" className="group flex items-center gap-3 border border-ink-100 bg-white px-4 py-3 transition hover:border-ink-300">
              <Package size={18} className="shrink-0 text-slate-400 group-hover:text-red-500" /> <div className="min-w-0 flex-1"><p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums">{ind.lowStock.length}</p><p className="mt-1 text-xs text-slate-500">Produits en stock bas</p></div><span className="text-xs text-slate-300 group-hover:text-ink-900">Voir →</span>
            </Link>
          </>
        ) : (
          <Link href="/commercial/clients" className="group flex items-center gap-3 border border-ink-100 bg-white px-4 py-3 transition hover:border-ink-300">
            <Users size={18} className="shrink-0 text-slate-400 group-hover:text-blue-500" /> <div className="min-w-0 flex-1"><p className="font-display text-2xl font-bold leading-none text-ink-900 tabular-nums">{ind.customers}</p><p className="mt-1 text-xs text-slate-500">Clients dans mon portefeuille</p></div><span className="text-xs text-slate-300 group-hover:text-ink-900">Voir →</span>
          </Link>
        )}
      </div>

      <div className="card p-5">
        <h3 className="mb-4 font-bold text-ink-900">30 derniers jours</h3>
        <SalesAreaChart data={data.series} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-bold text-ink-900">Top produits du mois</h3>
          {data.monthDetail.byProduct.length ? <HBarChart data={data.monthDetail.byProduct} /> : <p className="py-8 text-center text-sm text-slate-400">Aucune vente</p>}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 font-bold text-ink-900">Ventes par catégorie (mois)</h3>
          <DonutChart data={data.monthDetail.byCategory} />
        </div>
        {isAdmin && (
          <div className="card p-5">
            <h3 className="mb-4 font-bold text-ink-900">Commerciaux (mois)</h3>
            <table className="table">
              <thead><tr><th>Commercial</th><th className="text-right">Cmd</th><th className="text-right">CA</th><th className="text-right">Objectif</th></tr></thead>
              <tbody>
                {data.monthDetail.byCommercial.map((c) => (
                  <tr key={c.name}><td>{c.name}</td><td className="text-right">{c.orders}</td><td className="text-right font-semibold tabular-nums">{money(c.revenue)}</td><td className="text-right text-xs">{c.target ? `${((c.revenue / c.target) * 100).toFixed(0)} %` : "—"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {isAdmin && (
          <div className="card p-5">
            <h3 className="mb-4 font-bold text-ink-900">Livreurs aujourd&apos;hui</h3>
            {data.todayDetail.byLivreur.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Aucune livraison aujourd&apos;hui</p> : (
              <table className="table">
                <thead><tr><th>Livreur</th><th className="text-right">Livrées</th><th className="text-right">En cours</th><th className="text-right">Échecs</th><th className="text-right">Montant</th></tr></thead>
                <tbody>
                  {data.todayDetail.byLivreur.map((l) => (
                    <tr key={l.name}><td>{l.name}</td><td className="text-right font-bold text-green-700">{l.delivered}</td><td className="text-right">{l.inProgress}</td><td className="text-right">{l.failed}</td><td className="text-right tabular-nums">{money(l.deliveredAmount)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {isAdmin && ind.lowStock.length > 0 && (
          <div className="card p-5">
            <h3 className="mb-4 flex items-center gap-2 font-bold text-red-700"><AlertTriangle size={18} /> Alertes stock</h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {ind.lowStock.map((p) => (
                <li key={p._id} className="flex justify-between py-2"><span>{p.name}</span><span className={`font-bold ${p.stock === 0 ? "text-red-600" : "text-amber-600"}`}>{p.stock} / min {p.minStock}</span></li>
              ))}
            </ul>
          </div>
        )}
        <div className={`card p-5 ${isAdmin && ind.lowStock.length > 0 ? "" : "lg:col-span-2"}`}>
          <h3 className="mb-4 font-bold text-ink-900">Dernières commandes</h3>
          <table className="table">
            <tbody>
              {data.recent.map((o) => (
                <tr key={o._id} className="cursor-pointer" onClick={() => setOpen(o._id)}>
                  <td className="font-mono text-xs font-semibold text-brand-700">{o.number}</td>
                  <td><p className="font-medium">{o.customerName}</p><p className="text-xs text-slate-500">{dateFr(o.createdAt, true)}</p></td>
                  <td className="text-right font-semibold tabular-nums">{money(o.total)}</td>
                  <td className="text-right"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <OrderDetail id={open} role={role} onClose={() => setOpen(null)} onChange={reload} />
    </div>
  );
}
