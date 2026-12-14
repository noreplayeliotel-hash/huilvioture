"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Download, Plus } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { money, dateFr, downloadCSV } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_STATUS, ORDER_SOURCES, PAYMENT_METHODS, CITIES } from "@/lib/constants";
import { PageHeader, Loading, Empty, ErrorBox, StatusBadge, PayBadge } from "./ui";
import OrderDetail from "./OrderDetail";

export default function OrdersTable({ role, title = "Commandes", subtitle, newHref, initialFilters = {}, hideHeader }) {
  const [f, setF] = useState({ q: "", status: "", paymentStatus: "", source: "", city: "", livreur: "", from: "", to: "", ...initialFilters });
  const { data, loading, error, reload } = useFetch("/api/orders" + qs(f));
  const { data: lData } = useFetch(role === "admin" ? "/api/users?role=livreur" : null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("q")) setF((x) => ({ ...x, q: p.get("q") }));
    if (p.get("open")) setOpen(p.get("open"));
  }, []);
  const rows = data?.items || [];
  const totals = rows.filter((r) => r.status !== "annulee").reduce((a, r) => ({ total: a.total + r.total, paid: a.paid + (r.amountPaid || 0) }), { total: 0, paid: 0 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div>
      {!hideHeader && (
        <PageHeader title={title} subtitle={subtitle}>
          {rows.length > 0 && (
            <button
              className="btn-ghost"
              onClick={() =>
                downloadCSV("commandes.csv", rows, [
                  { label: "N°", value: (r) => r.number },
                  { label: "Date", value: (r) => dateFr(r.createdAt, true) },
                  { label: "Client", value: (r) => r.customerName },
                  { label: "Téléphone", value: (r) => r.customerPhone },
                  { label: "Ville", value: (r) => r.city },
                  { label: "Articles", value: (r) => r.items.map((i) => `${i.qty}x ${i.name}`).join(" | ") },
                  { label: "Total", value: (r) => r.total.toFixed(3) },
                  { label: "Payé", value: (r) => (r.amountPaid || 0).toFixed(3) },
                  { label: "Statut", value: (r) => ORDER_STATUS[r.status]?.label },
                  { label: "Paiement", value: (r) => PAYMENT_STATUS[r.paymentStatus]?.label },
                  { label: "Mode", value: (r) => PAYMENT_METHODS[r.paymentMethod] },
                  { label: "Canal", value: (r) => ORDER_SOURCES[r.source] },
                  { label: "Commercial", value: (r) => r.commercial?.name || "" },
                  { label: "Livreur", value: (r) => r.livreur?.name || "" },
                ])
              }
            >
              <Download size={16} /> Export CSV
            </button>
          )}
          {newHref && <Link href={newHref} className="btn-primary"><Plus size={16} /> Nouvelle commande</Link>}
        </PageHeader>
      )}

      <div className="card">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="N°, client, téléphone, ville…" value={f.q} onChange={set("q")} />
          </div>
          <select className="input w-auto" value={f.status} onChange={set("status")}>
            <option value="">Tous statuts</option>
            <option value="ouvertes">Toutes ouvertes</option>
            {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          {role !== "client" && (
            <select className="input w-auto" value={f.paymentStatus} onChange={set("paymentStatus")}>
              <option value="">Tout paiement</option>
              {Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          )}
          {role === "admin" && (
            <>
              <select className="input w-auto" value={f.source} onChange={set("source")}>
                <option value="">Tous canaux</option>
                {Object.entries(ORDER_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select className="input w-auto" value={f.livreur} onChange={set("livreur")}>
                <option value="">Tous livreurs</option>
                <option value="none">Non assignées</option>
                {(lData?.items || []).map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}
              </select>
              <select className="input w-auto" value={f.city} onChange={set("city")}>
                <option value="">Toutes villes</option>
                {CITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </>
          )}
          <input type="date" className="input w-auto" value={f.from} onChange={set("from")} title="Du" />
          <input type="date" className="input w-auto" value={f.to} onChange={set("to")} title="Au" />
        </div>
        <ErrorBox error={error} />
        {loading && !data ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty label="Aucune commande" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>N°</th><th>Date</th><th>Client</th><th>Ville</th><th className="text-right">Total</th><th>Statut</th><th>Paiement</th>
                  {role === "admin" && <th>Canal</th>}
                  {role !== "livreur" && role !== "client" && <th>Livreur</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id} className="cursor-pointer" onClick={() => setOpen(r._id)}>
                    <td className="font-mono text-xs font-semibold text-brand-700">{r.number}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{dateFr(r.createdAt, true)}</td>
                    <td><p className="font-semibold">{r.customerName}</p><p className="text-xs text-slate-500">{r.customerPhone}</p></td>
                    <td>{r.city}</td>
                    <td className="text-right font-semibold tabular-nums">{money(r.total)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><PayBadge status={r.paymentStatus} /></td>
                    {role === "admin" && <td className="text-xs">{ORDER_SOURCES[r.source]}</td>}
                    {role !== "livreur" && role !== "client" && <td className="text-xs">{r.livreur?.name || <span className="text-amber-600">—</span>}</td>}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={4} className="text-right">{rows.length} commande(s) — Total (hors annulées)</td>
                  <td className="text-right tabular-nums">{money(totals.total)}</td>
                  <td colSpan={5} className="text-xs text-slate-500">Encaissé : {money(totals.paid)} · Reste : {money(totals.total - totals.paid)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
      <OrderDetail id={open} role={role} onClose={() => setOpen(null)} onChange={reload} />
    </div>
  );
}
