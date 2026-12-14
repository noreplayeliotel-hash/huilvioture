"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { HandCoins, AlertTriangle, Clock, Users, Phone, MessageCircle, FileText, BellRing, CheckCircle2 } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { money, dateFr, downloadCSV } from "@/lib/format";
import { FOLLOWUP_CHANNELS, FOLLOWUP_RESULTS, CUSTOMER_TYPES } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, Empty, StatCard, Tabs } from "@/components/ui";
import FollowUpModal from "./FollowUpModal";

const RISK = { eleve: ["Élevé", "bg-red-100 text-red-700"], moyen: ["Moyen", "bg-amber-100 text-amber-800"], faible: ["Faible", "bg-green-100 text-green-700"] };

function Aging({ r }) {
  const parts = [["b0", "bg-green-500"], ["b30", "bg-amber-400"], ["b60", "bg-orange-500"], ["b90", "bg-red-600"]];
  return (
    <div className="flex h-2 w-28 overflow-hidden bg-slate-100" title={`0-30 j : ${money(r.b0)} · 31-60 j : ${money(r.b30)} · 61-90 j : ${money(r.b60)} · +90 j : ${money(r.b90)}`}>
      {parts.map(([k, c]) => r[k] > 0 && <span key={k} className={c} style={{ width: `${(r[k] / r.debt) * 100}%` }} />)}
    </div>
  );
}

export default function ReceivablesPage({ role }) {
  const base = role === "admin" ? "/admin" : "/commercial";
  const { toast } = useToast();
  const { data, loading, reload } = useFetch("/api/receivables");
  const { data: fData, reload: reloadF } = useFetch("/api/followups?pending=true");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [relance, setRelance] = useState(null);
  const rows = data?.rows || [];
  const sm = data?.summary || {};
  const promises = fData?.items || [];
  const today = new Date(new Date().toDateString()).getTime() + 86400000;
  const duePromises = promises.filter((p) => new Date(p.promiseDate).getTime() < today);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return rows.filter((r) => (tab === "all" || (tab === "30" && r.age > 30) || (tab === "90" && r.age > 90) || (tab === "limit" && r.overLimit) || (tab === "never" && !r.followUps))
      && (!s || `${r.name} ${r.phone} ${r.city} ${r.company || ""}`.toLowerCase().includes(s)));
  }, [rows, tab, q]);

  const wa = (r) => `https://wa.me/${(r.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${r.name}, sauf erreur de notre part, votre compte LubriPlus présente un solde de ${money(r.debt)} (${r.orders.length} facture(s), la plus ancienne du ${dateFr(r.oldest)}). Merci de nous indiquer la date de règlement prévue. Cordialement.`)}`;
  const close = async (p) => { try { await api(`/api/followups/${p._id}`, { method: "PATCH" }); toast("Promesse clôturée"); reloadF(); } catch (e) { toast(e.message, "error"); } };

  return (
    <div>
      <PageHeader title="Créances & relances" subtitle="Balance âgée des impayés (commandes livrées non soldées), promesses de paiement et historique des relances">
        <button className="btn-ghost" onClick={() => downloadCSV("creances.csv", list, [
          { label: "Client", value: (r) => r.name }, { label: "Téléphone", value: (r) => r.phone }, { label: "Ville", value: (r) => r.city },
          { label: "Reste dû", value: (r) => r.debt }, { label: "0-30 j", value: (r) => r.b0 }, { label: "31-60 j", value: (r) => r.b30 }, { label: "61-90 j", value: (r) => r.b60 }, { label: "+90 j", value: (r) => r.b90 },
          { label: "Ancienneté (j)", value: (r) => r.age }, { label: "Dernier paiement", value: (r) => dateFr(r.lastPayment) }, { label: "Relances", value: (r) => r.followUps },
        ])}>Export CSV</button>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total à encaisser" value={money(sm.total)} icon={HandCoins} tone="red" sub={`${sm.customers || 0} client(s)`} />
        <StatCard label="Plus de 60 jours" value={money((sm.b60 || 0) + (sm.b90 || 0))} icon={Clock} tone="amber" sub={`dont +90 j : ${money(sm.b90)}`} progress={{ value: sm.total ? (((sm.b60 || 0) + (sm.b90 || 0)) / sm.total) * 100 : 0, label: `${sm.total ? ((((sm.b60 || 0) + (sm.b90 || 0)) / sm.total) * 100).toFixed(0) : 0} % du total dû` }} />
        <StatCard label="Plafond dépassé" value={sm.overLimit ?? "—"} icon={AlertTriangle} tone="purple" sub={`${sm.highRisk || 0} client(s) à risque élevé`} />
        <StatCard label="Promesses à vérifier" value={duePromises.length} icon={BellRing} tone="blue" sub={`${promises.length} promesse(s) en cours`} progress={{ value: promises.length ? (duePromises.length / promises.length) * 100 : 0, label: "échues sur les promesses en cours" }} />
      </div>

      {sm.total > 0 && (
        <div className="card mb-6 p-5">
          <p className="label mb-3">Balance âgée</p>
          <div className="flex h-4 overflow-hidden">
            {[["b0", "bg-green-500", "0–30 j"], ["b30", "bg-amber-400", "31–60 j"], ["b60", "bg-orange-500", "61–90 j"], ["b90", "bg-red-600", "+90 j"]].map(([k, c]) => sm[k] > 0 && <span key={k} className={c} style={{ width: `${(sm[k] / sm.total) * 100}%` }} />)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
            {[["b0", "bg-green-500", "0–30 jours"], ["b30", "bg-amber-400", "31–60 jours"], ["b60", "bg-orange-500", "61–90 jours"], ["b90", "bg-red-600", "Plus de 90 jours"]].map(([k, c, l]) => (
              <div key={k} className="flex items-center gap-2"><span className={`h-3 w-3 ${c}`} /><span className="text-slate-500">{l}</span><b className="ml-auto tabular-nums">{money(sm[k])}</b></div>
            ))}
          </div>
        </div>
      )}

      {duePromises.length > 0 && (
        <div className="card mb-6 border-blue-200 p-5">
          <p className="mb-3 flex items-center gap-2 font-bold text-ink-900"><BellRing size={18} className="text-blue-600" /> Promesses de paiement arrivées à échéance</p>
          <div className="divide-y divide-slate-100">
            {duePromises.map((p) => (
              <div key={p._id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <span className="font-semibold">{p.customerName}</span>
                <span className="text-slate-500">promis le {dateFr(p.createdAt)} pour le <b>{dateFr(p.promiseDate)}</b>{p.promiseAmount ? ` · ${money(p.promiseAmount)}` : ""}</span>
                <span className="text-xs text-slate-400">par {p.byName}</span>
                <span className="flex-1" />
                <button className="btn-ghost btn-sm" onClick={() => setRelance(rows.find((r) => r.customer === String(p.customer)) || { customer: p.customer, name: p.customerName })}>Relancer</button>
                <button className="btn-success btn-sm" onClick={() => close(p)}><CheckCircle2 size={14} /> Tenue</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: "all", label: "Tous", count: rows.length },
        { value: "30", label: "+30 jours", count: rows.filter((r) => r.age > 30).length },
        { value: "90", label: "+90 jours", count: rows.filter((r) => r.age > 90).length },
        { value: "limit", label: "Plafond dépassé", count: rows.filter((r) => r.overLimit).length },
        { value: "never", label: "Jamais relancés", count: rows.filter((r) => !r.followUps).length },
      ]} />
      <input className="input mb-4 max-w-md" placeholder="Client, téléphone, ville…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : list.length === 0 ? <Empty label="Aucune créance dans cette vue 🎉" /> : (
          <table className="table">
            <thead><tr><th>Client</th>{role === "admin" && <th>Commercial</th>}<th className="text-right">Reste dû</th><th>Ancienneté</th><th>Risque</th><th>Dernier paiement</th><th>Dernière relance</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.customer}>
                  <td>
                    <Link href={`${base}/clients/${r.customer}`} className="font-semibold hover:text-brand-600">{r.name}</Link>
                    <p className="text-xs text-slate-500">{CUSTOMER_TYPES[r.type] || ""} · {r.city} · {r.orders.length} facture(s)</p>
                  </td>
                  {role === "admin" && <td className="text-xs">{r.commercial || "—"}</td>}
                  <td className="text-right">
                    <p className="font-bold tabular-nums text-red-600">{money(r.debt)}</p>
                    {r.creditLimit > 0 && <p className={`text-[11px] ${r.overLimit ? "font-bold text-purple-700" : "text-slate-400"}`}>plafond {money(r.creditLimit)}</p>}
                  </td>
                  <td><p className="mb-1 text-xs">{r.age} j</p><Aging r={r} /></td>
                  <td><span className={`badge ${RISK[r.risk][1]}`}>{RISK[r.risk][0]}</span></td>
                  <td className="text-xs">{r.lastPayment ? dateFr(r.lastPayment) : <span className="text-slate-400">aucun</span>}</td>
                  <td className="max-w-52 text-xs">
                    {r.lastFollowUp ? <>
                      <p>{dateFr(r.lastFollowUp.createdAt)} · {FOLLOWUP_CHANNELS[r.lastFollowUp.channel]}</p>
                      <p className="truncate text-slate-500">{FOLLOWUP_RESULTS[r.lastFollowUp.result]}{r.lastFollowUp.promiseDate ? ` le ${dateFr(r.lastFollowUp.promiseDate)}` : ""}</p>
                    </> : <span className="text-slate-400">jamais</span>}
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <a href={`tel:${r.phone}`} className="btn-ghost btn-sm" title="Appeler"><Phone size={14} /></a>
                      <a href={wa(r)} target="_blank" rel="noreferrer" className="btn-ghost btn-sm" title="Rappel WhatsApp"><MessageCircle size={14} /></a>
                      <a href={`/releve/${r.customer}`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm" title="Relevé de compte"><FileText size={14} /></a>
                      <button className="btn-dark btn-sm" onClick={() => setRelance(r)}>Relance</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <FollowUpModal customer={relance} onClose={() => setRelance(null)} onSaved={() => { reload(); reloadF(); }} />
    </div>
  );
}
