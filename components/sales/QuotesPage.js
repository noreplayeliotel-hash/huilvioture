"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Send, CheckCircle2, XCircle, Printer, ShoppingCart, Trash2, Pencil, MessageCircle, Clock, TrendingUp, Plus, CalendarPlus } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { dailyTrend } from "@/lib/trend";
import { money, dateFr, downloadCSV } from "@/lib/format";
import { QUOTE_STATUS } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, Empty, StatCard, Tabs, Modal, Spinner } from "@/components/ui";

export function QuoteBadge({ status }) {
  const s = QUOTE_STATUS[status] || { label: status, color: "bg-slate-100" };
  return <span className={`badge ${s.color}`}>{s.label}</span>;
}

export default function QuotesPage({ role }) {
  const base = role === "admin" ? "/admin" : "/commercial";
  const { data, loading, reload } = useFetch("/api/quotes");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("open"); if (v) setOpen(v); }, []);

  const items = data?.items || [];
  const sm = data?.summary || {};
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return items.filter((x) => (tab === "all" || x.status === tab) && (!s || `${x.number} ${x.customerName} ${x.customerPhone}`.toLowerCase().includes(s)));
  }, [items, tab, q]);
  const count = (st) => items.filter((x) => x.status === st).length;
  const qTrend = (f, v = () => 1, date = (x) => x.createdAt) => dailyTrend(items.filter(f), { value: v, date });

  return (
    <div>
      <PageHeader title={role === "admin" ? "Devis" : "Mes devis"} subtitle="Propositions de prix : envoi, relance, acceptation et conversion en commande en un clic">
        <button className="btn-ghost" onClick={() => downloadCSV("devis.csv", rows, [
          { label: "N°", value: (r) => r.number }, { label: "Date", value: (r) => dateFr(r.createdAt) }, { label: "Client", value: (r) => r.customerName },
          { label: "Total", value: (r) => r.total }, { label: "Validité", value: (r) => dateFr(r.validUntil) }, { label: "Statut", value: (r) => QUOTE_STATUS[r.status]?.label },
          { label: "Commercial", value: (r) => r.commercial?.name || "" },
        ])}>Export CSV</button>
        <Link href={`${base}/devis/nouveau`} className="btn-primary"><Plus size={16} /> Nouveau devis</Link>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="En attente de réponse" value={sm.open ?? "—"} icon={Clock} tone="blue" sub="devis envoyés" trend={qTrend(() => true)} />
        <StatCard label="Montant en jeu" value={money(sm.openValue)} icon={FileText} tone="amber" sub="brouillons + envoyés" trend={qTrend(() => true, (x) => x.total)} trendFormat={money} />
        <StatCard label="Devis gagnés" value={money(sm.wonValue)} icon={CheckCircle2} tone="green" sub={`${sm.won || 0} accepté(s) / converti(s)`} trend={qTrend((x) => ["accepte", "converti"].includes(x.status), (x) => x.total, (x) => x.convertedAt || x.updatedAt)} trendFormat={money} />
        <StatCard label="Taux de transformation" value={sm.conversion == null ? "—" : `${sm.conversion.toFixed(0)} %`} icon={TrendingUp} tone="purple" sub={`${sm.expired || 0} expiré(s)`} progress={{ value: sm.conversion || 0 }} />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: "all", label: "Tous", count: items.length },
        ...["brouillon", "envoye", "accepte", "converti", "refuse", "expire"].map((s) => ({ value: s, label: QUOTE_STATUS[s].label, count: count(s) })),
      ]} />
      <input className="input mb-4 max-w-md" placeholder="N° de devis, client, téléphone…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : rows.length === 0 ? <Empty label="Aucun devis"><Link href={`${base}/devis/nouveau`} className="btn-primary btn-sm mt-2">Créer un devis</Link></Empty> : (
          <table className="table">
            <thead><tr><th>N°</th><th>Date</th><th>Client</th>{role === "admin" && <th>Commercial</th>}<th>Validité</th><th>Statut</th><th className="text-right">Total TTC</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const soon = r.status === "envoye" && new Date(r.validUntil) - Date.now() < 3 * 86400000;
                return (
                  <tr key={r._id} className="cursor-pointer" onClick={() => setOpen(r._id)}>
                    <td className="font-mono text-xs font-bold text-brand-700">{r.number}</td>
                    <td className="text-xs">{dateFr(r.createdAt)}</td>
                    <td><p className="font-semibold">{r.customerName}</p><p className="text-xs text-slate-500">{r.city}</p></td>
                    {role === "admin" && <td className="text-xs">{r.commercial?.name || "—"}</td>}
                    <td className={`text-xs ${soon ? "font-bold text-amber-600" : ""}`}>{dateFr(r.validUntil)}{soon && " · bientôt"}</td>
                    <td><QuoteBadge status={r.status} />{r.orderNumber && <p className="mt-0.5 font-mono text-[10px] text-purple-700">{r.orderNumber}</p>}</td>
                    <td className="text-right font-bold tabular-nums">{money(r.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <QuoteDetail id={open} role={role} onClose={() => setOpen(null)} onChange={reload} />
    </div>
  );
}

export function QuoteDetail({ id, role, onClose, onChange }) {
  const router = useRouter();
  const { toast } = useToast();
  const { data, reload } = useFetch(id ? `/api/quotes/${id}` : null);
  const [busy, setBusy] = useState(false);
  const q = data?.item;
  const base = role === "admin" ? "/admin" : role === "commercial" ? "/commercial" : null;
  const staff = !!base;

  const act = async (bodyData, msg) => {
    setBusy(true);
    try {
      const r = await api(`/api/quotes/${id}`, { method: "PATCH", body: bodyData });
      toast(r.order ? `Commande ${r.order.number} créée` : msg);
      reload(); onChange?.();
      if (r.order && base) router.push(`${base}/commandes?open=${r.order._id}`);
    } catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm("Supprimer ce devis ?")) return;
    try { await api(`/api/quotes/${id}`, { method: "DELETE" }); toast("Devis supprimé"); onChange?.(); onClose(); } catch (e) { toast(e.message, "error"); }
  };
  const wa = q && `https://wa.me/${(q.customerPhone || "").replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${q.customerName}, voici notre devis ${q.number} d'un montant de ${money(q.total)}, valable jusqu'au ${dateFr(q.validUntil)}. Vous pouvez le consulter et l'accepter depuis votre espace client. Cordialement, LubriPlus.`)}`;

  return (
    <Modal open={!!id} onClose={onClose} title={q ? `Devis ${q.number}` : "Devis"} size="max-w-3xl"
      footer={q && (
        <div className="flex w-full flex-wrap items-center gap-2">
          <a href={`/devis/${q._id}`} target="_blank" rel="noreferrer" className="btn-ghost"><Printer size={16} /> Imprimer / PDF</a>
          {staff && q.customerPhone && <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost"><MessageCircle size={16} /> WhatsApp</a>}
          <span className="flex-1" />
          {busy && <Spinner />}
          {staff && q.status === "brouillon" && <>
            <button className="btn-ghost text-red-600" onClick={del}><Trash2 size={16} /></button>
            <Link href={`${base}/devis/${q._id}`} className="btn-ghost"><Pencil size={16} /> Modifier</Link>
            <button className="btn-dark" disabled={busy} onClick={() => act({ status: "envoye" }, "Devis marqué comme envoyé")}><Send size={16} /> Marquer envoyé</button>
          </>}
          {staff && ["envoye", "expire"].includes(q.status) && <>
            {q.status === "expire" && <button className="btn-ghost" disabled={busy} onClick={() => act({ action: "extend", days: 15 }, "Validité prolongée de 15 jours")}><CalendarPlus size={16} /> Prolonger</button>}
            <Link href={`${base}/devis/${q._id}`} className="btn-ghost"><Pencil size={16} /></Link>
            <button className="btn-ghost text-red-600" disabled={busy} onClick={() => { const n = prompt("Motif du refus (prix, délai, concurrent…) :"); if (n !== null) act({ status: "refuse", note: n }, "Devis marqué refusé"); }}><XCircle size={16} /> Refusé</button>
            <button className="btn-success" disabled={busy} onClick={() => act({ status: "accepte" }, "Devis accepté")}><CheckCircle2 size={16} /> Accepté</button>
          </>}
          {staff && ["envoye", "accepte", "expire", "brouillon"].includes(q.status) && (
            <button className="btn-primary" disabled={busy} onClick={() => confirm("Créer la commande et réserver le stock ?") && act({ action: "convert" })}><ShoppingCart size={16} /> Convertir en commande</button>
          )}
          {!staff && q.status === "envoye" && <>
            <button className="btn-ghost text-red-600" disabled={busy} onClick={() => { const n = prompt("Pourquoi refusez-vous ce devis ? (facultatif)"); if (n !== null) act({ status: "refuse", note: n }, "Devis refusé"); }}>Refuser</button>
            <button className="btn-success" disabled={busy} onClick={() => act({ status: "accepte" }, "Merci ! Votre commercial va vous contacter.")}><CheckCircle2 size={16} /> Accepter le devis</button>
          </>}
          {q.orderNumber && staff && <Link href={`${base}/commandes?q=${q.orderNumber}&open=${q.order}`} className="btn-primary">Voir la commande {q.orderNumber}</Link>}
        </div>
      )}>
      {!q ? <Loading /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="text-sm">
              <p className="text-lg font-bold text-ink-900">{q.customerName}</p>
              <p className="text-slate-500">{q.customerPhone} · {q.address} {q.city}</p>
              {q.commercial && <p className="text-slate-500">Commercial : {q.commercial.name}</p>}
            </div>
            <div className="text-right text-sm">
              <QuoteBadge status={q.status} />
              <p className="mt-1 text-slate-500">Émis le {dateFr(q.createdAt)}</p>
              <p className={q.status === "expire" ? "font-bold text-amber-600" : "text-slate-500"}>Valable jusqu&apos;au {dateFr(q.validUntil)}</p>
            </div>
          </div>
          <table className="table">
            <thead><tr><th>Produit</th><th className="text-right">Qté</th><th className="text-right">P.U.</th><th className="text-right">Total</th></tr></thead>
            <tbody>{q.items.map((i, k) => <tr key={k}><td>{i.name}</td><td className="text-right">{i.qty}</td><td className="text-right tabular-nums">{money(i.unitPrice)}</td><td className="text-right font-semibold tabular-nums">{money(i.total)}</td></tr>)}</tbody>
          </table>
          <div className="ml-auto w-72 space-y-1 text-sm">
            <div className="flex justify-between"><span>Sous-total</span><span>{money(q.subtotal)}</span></div>
            {q.discount > 0 && <div className="flex justify-between text-green-700"><span>Remise</span><span>- {money(q.discount)}</span></div>}
            <div className="flex justify-between"><span>Livraison</span><span>{q.deliveryFee ? money(q.deliveryFee) : "Offerte"}</span></div>
            <div className="flex justify-between border-t pt-2 text-lg font-bold"><span>Total TTC</span><span className="text-brand-600">{money(q.total)}</span></div>
            {staff && role === "admin" && q.totalCost > 0 && <p className="text-right text-xs text-slate-500">Marge estimée : {money(q.total - q.totalCost - q.deliveryFee)} ({(((q.total - q.totalCost - q.deliveryFee) / q.total) * 100).toFixed(1)} %)</p>}
          </div>
          {q.refuseReason && <p className="bg-red-50 p-3 text-sm text-red-700">Motif du refus : {q.refuseReason}</p>}
          {q.notes && <p className="bg-amber-50 p-3 text-sm">{q.notes}</p>}
          {staff && (
            <div>
              <p className="label">Historique</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {[...q.history].reverse().map((h, k) => <li key={k}>{dateFr(h.at, true)} — <b>{QUOTE_STATUS[h.status]?.label || h.status}</b> {h.note && `· ${h.note}`} · {h.byName}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
