"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Phone, Mail, MapPin, Plus, FileText, Printer, BellRing } from "lucide-react";
import { useFetch } from "@/lib/client";
import { monthlyTrend } from "@/lib/trend";
import { money, dateFr } from "@/lib/format";
import { CUSTOMER_TYPES, PAYMENT_METHODS, FOLLOWUP_CHANNELS, FOLLOWUP_RESULTS, quoteStatus } from "@/lib/constants";
import { QuoteBadge, QuoteDetail } from "./sales/QuotesPage";
import FollowUpModal from "./sales/FollowUpModal";
import { Loading, ErrorBox, StatCard, StatusBadge, PayBadge, Tabs } from "./ui";
import OrderDetail from "./OrderDetail";
import { Banknote, ShoppingCart, Wallet, AlertCircle } from "lucide-react";

export default function CustomerDetail({ id, role }) {
  const { data, loading, error, reload } = useFetch(`/api/customers/${id}`);
  const [tab, setTab] = useState("orders");
  const [open, setOpen] = useState(null);
  const [openQuote, setOpenQuote] = useState(null);
  const [relance, setRelance] = useState(false);
  const { data: qData, reload: reloadQ } = useFetch(`/api/quotes?customer=${id}`);
  const { data: fData, reload: reloadF } = useFetch(`/api/followups?customer=${id}`);
  const quotes = qData?.items || [];
  const follows = fData?.items || [];
  const base = role === "admin" ? "/admin" : "/commercial";
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const { item: c, orders, payments, summary } = data;
  return (
    <div className="space-y-6">
      <Link href={`${base}/clients`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft size={16} /> Clients</Link>
      <div className="card flex flex-wrap items-start justify-between gap-4 p-5">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{c.name}</h1>
          {c.company && <p className="text-slate-500">{c.company}</p>}
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
            <span className="badge bg-blue-100 text-blue-700">{CUSTOMER_TYPES[c.type]}</span>
            <a href={`tel:${c.phone}`} className="flex items-center gap-1"><Phone size={14} /> {c.phone}</a>
            {c.email && <span className="flex items-center gap-1"><Mail size={14} /> {c.email}</span>}
            <span className="flex items-center gap-1"><MapPin size={14} /> {c.address || "—"}, {c.city || "—"}</span>
          </div>
          {c.commercial && <p className="mt-2 text-sm">Commercial : <b>{c.commercial.name}</b></p>}
          {c.taxId && <p className="text-sm">Matricule fiscal : {c.taxId}</p>}
          {c.notes && <p className="mt-2 rounded bg-amber-50 p-2 text-sm">{c.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/releve/${c._id}`} target="_blank" rel="noreferrer" className="btn-ghost"><Printer size={16} /> Relevé de compte</a>
          <button className="btn-ghost" onClick={() => setRelance(true)}><BellRing size={16} /> Relance</button>
          <Link href={`${base}/devis/nouveau?customer=${c._id}`} className="btn-ghost"><FileText size={16} /> Devis</Link>
          <Link href={`${base}/commandes/nouvelle?customer=${c._id}`} className="btn-primary"><Plus size={16} /> Nouvelle commande</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Chiffre d'affaires" value={money(summary.revenue)} icon={Banknote} sub="12 derniers mois" trend={monthlyTrend(orders.filter((o) => o.status !== "annulee"), { value: (o) => o.total })} trendFormat={money} />
        <StatCard label="Commandes" value={summary.count} icon={ShoppingCart} tone="blue" sub="par mois" trend={monthlyTrend(orders.filter((o) => o.status !== "annulee"))} />
        <StatCard label="Payé" value={money(summary.paid)} icon={Wallet} tone="green" progress={{ value: summary.revenue ? (summary.paid / summary.revenue) * 100 : 0, label: "du chiffre d’affaires réglé" }} trend={monthlyTrend(payments, { date: (p) => p.date || p.createdAt, value: (p) => p.amount })} trendFormat={money} />
        <StatCard label="Reste dû" value={money(summary.debt)} icon={AlertCircle} tone="red" sub={c.creditLimit ? `Plafond : ${money(c.creditLimit)}` : ""} progress={c.creditLimit ? { value: (summary.debt / c.creditLimit) * 100, label: `${((summary.debt / c.creditLimit) * 100).toFixed(0)} % du plafond utilisé` } : undefined} />
      </div>
      <div className="card p-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: "orders", label: "Commandes", count: orders.length }, { value: "payments", label: "Paiements", count: payments.length }, { value: "quotes", label: "Devis", count: quotes.length }, { value: "follow", label: "Relances", count: follows.length }]} />
        {tab === "quotes" ? (
          quotes.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Aucun devis</p> : (
            <table className="table">
              <thead><tr><th>N°</th><th>Date</th><th>Validité</th><th>Statut</th><th className="text-right">Total</th></tr></thead>
              <tbody>{quotes.map((q) => <tr key={q._id} className="cursor-pointer" onClick={() => setOpenQuote(q._id)}><td className="font-mono text-xs font-semibold text-brand-700">{q.number}</td><td>{dateFr(q.createdAt)}</td><td>{dateFr(q.validUntil)}</td><td><QuoteBadge status={quoteStatus(q)} /></td><td className="text-right tabular-nums">{money(q.total)}</td></tr>)}</tbody>
            </table>
          )
        ) : tab === "follow" ? (
          follows.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Aucune relance enregistrée</p> : (
            <ul className="divide-y divide-slate-100">
              {follows.map((f) => (
                <li key={f._id} className="py-3 text-sm">
                  <p><b>{dateFr(f.createdAt, true)}</b> · {FOLLOWUP_CHANNELS[f.channel]} · <span className={f.result === "promesse" ? "text-blue-700" : f.result === "refus" ? "text-red-600" : ""}>{FOLLOWUP_RESULTS[f.result]}</span>{f.promiseDate && <> pour le <b>{dateFr(f.promiseDate)}</b></>}{f.promiseAmount ? ` (${money(f.promiseAmount)})` : ""}{f.done && <span className="ml-2 badge bg-green-100 text-green-700">tenue</span>}</p>
                  {f.note && <p className="text-slate-600">{f.note}</p>}
                  <p className="text-xs text-slate-400">par {f.byName}</p>
                </li>
              ))}
            </ul>
          )
        ) : tab === "orders" ? (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>N°</th><th>Date</th><th className="text-right">Total</th><th className="text-right">Payé</th><th>Statut</th><th>Paiement</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id} className="cursor-pointer" onClick={() => setOpen(o._id)}>
                    <td className="font-mono text-xs font-semibold text-brand-700">{o.number}</td>
                    <td>{dateFr(o.createdAt, true)}</td>
                    <td className="text-right tabular-nums">{money(o.total)}</td>
                    <td className="text-right tabular-nums">{money(o.amountPaid)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><PayBadge status={o.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <table className="table">
            <thead><tr><th>Date</th><th>Commande</th><th>Mode</th><th>Réf.</th><th>Encaissé par</th><th className="text-right">Montant</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id}><td>{dateFr(p.date, true)}</td><td className="font-mono text-xs">{p.orderNumber}</td><td>{PAYMENT_METHODS[p.method]}</td><td>{p.reference || "—"}</td><td>{p.collectedByName}</td><td className="text-right font-semibold tabular-nums">{money(p.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <OrderDetail id={open} role={role} onClose={() => setOpen(null)} onChange={reload} />
      <QuoteDetail id={openQuote} role={role} onClose={() => setOpenQuote(null)} onChange={reloadQ} />
      {relance && <FollowUpModal customer={{ _id: c._id, name: c.name, debt: summary.debt }} onClose={() => setRelance(false)} onSaved={() => { reloadF(); setTab("follow"); }} />}
    </div>
  );
}
