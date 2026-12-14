"use client";
import { useState } from "react";
import Link from "next/link";
import { Printer, Phone, MapPin, Truck, CheckCircle2, XCircle, Wallet, PlayCircle, Ban } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { money, dateFr } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_METHODS, ORDER_SOURCES } from "@/lib/constants";
import { useToast } from "./Toast";
import { Modal, Loading, StatusBadge, PayBadge, Field, Spinner } from "./ui";

export default function OrderDetail({ id, role, onClose, onChange }) {
  const { toast } = useToast();
  const { data, loading, reload } = useFetch(id ? `/api/orders/${id}` : null);
  const { data: lData } = useFetch(role === "admin" && id ? "/api/users?role=livreur" : null);
  const [busy, setBusy] = useState(false);
  const [pay, setPay] = useState(null);
  const [deliver, setDeliver] = useState(null);
  const o = data?.item;
  const remaining = o ? Math.max(0, o.total - (o.amountPaid || 0)) : 0;

  const patch = async (body, msg) => {
    setBusy(true);
    try {
      await api(`/api/orders/${id}`, { method: "PATCH", body });
      toast(msg || "Commande mise à jour");
      await reload();
      onChange?.();
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addPayment = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/api/orders/${id}/payment`, { method: "POST", body: pay });
      toast("Paiement enregistré");
      setPay(null);
      await reload();
      onChange?.();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelivery = async (e) => {
    e.preventDefault();
    const ok = await patch({ status: "livree", note: deliver.note, deliveryNote: deliver.note, collect: Number(deliver.amount) > 0 ? { amount: Number(deliver.amount), method: deliver.method, reference: deliver.reference } : undefined }, "Livraison confirmée");
    if (ok) setDeliver(null);
  };

  const closed = o && ["annulee", "livree"].includes(o.status);

  return (
    <Modal open={!!id} onClose={onClose} title={o ? `Commande ${o.number}` : "Commande"} size="max-w-4xl">
      {loading && !o ? (
        <Loading />
      ) : !o ? null : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={o.status} />
            <PayBadge status={o.paymentStatus} />
            <span className="badge bg-slate-100 text-slate-600">{ORDER_SOURCES[o.source] || o.source}</span>
            <span className="text-xs text-slate-500">Créée le {dateFr(o.createdAt, true)}</span>
            <Link href={`/facture/${o._id}`} target="_blank" className="btn-ghost btn-sm ml-auto"><Printer size={14} /> Facture / BL</Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="label">Client</p>
              <p className="font-bold text-ink-900">{o.customerName}</p>
              <a href={`tel:${o.customerPhone}`} className="flex items-center gap-1 text-brand-600"><Phone size={14} /> {o.customerPhone}</a>
              <p className="mt-1 flex items-start gap-1 text-slate-600"><MapPin size={14} className="mt-0.5 shrink-0" /> {o.address || "—"}, {o.city}</p>
              {o.address && (
                <a className="mt-1 inline-block text-xs text-blue-600 underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address} ${o.city || ""} Tunisie`)}`}>Ouvrir dans Maps</a>
              )}
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="label">Livraison</p>
              <p>Livreur : <b>{o.livreur?.name || "Non assigné"}</b></p>
              <p>Préparation : {o.preparedAt ? <b className="text-green-700">prête ({o.preparedByName}, {dateFr(o.preparedAt, true)})</b> : <span className="text-slate-500">{["confirmee", "en_preparation"].includes(o.status) ? "en attente au magasin" : "—"}</span>}</p>
              {o.livreur?.phone && <p className="text-slate-500">{o.livreur.phone}</p>}
              <p>Prévue : {dateFr(o.deliveryDate)}</p>
              <p>Livrée : {dateFr(o.deliveredAt, true)}</p>
              {o.commercial && <p className="mt-1">Commercial : <b>{o.commercial.name}</b></p>}
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="label">Paiement</p>
              <p>Mode : {PAYMENT_METHODS[o.paymentMethod]}</p>
              <p>Payé : <b className="text-green-700">{money(o.amountPaid)}</b></p>
              <p>Reste : <b className={remaining > 0 ? "text-red-600" : ""}>{money(remaining)}</b></p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="table">
              <thead><tr><th>Produit</th><th className="text-right">Qté</th><th className="text-right">Prix unit.</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {o.items.map((i, k) => (
                  <tr key={k}><td>{i.name}</td><td className="text-right">{i.qty}</td><td className="text-right tabular-nums">{money(i.unitPrice)}</td><td className="text-right font-semibold tabular-nums">{money(i.total)}</td></tr>
                ))}
              </tbody>
              <tfoot className="text-sm">
                <tr><td colSpan={3} className="text-right">Sous-total</td><td className="text-right tabular-nums">{money(o.subtotal)}</td></tr>
                {o.discount > 0 && <tr><td colSpan={3} className="text-right">Remise</td><td className="text-right tabular-nums">- {money(o.discount)}</td></tr>}
                <tr><td colSpan={3} className="text-right">Livraison</td><td className="text-right tabular-nums">{money(o.deliveryFee)}</td></tr>
                <tr><td colSpan={3} className="text-right font-bold">Total TTC</td><td className="text-right text-base font-bold tabular-nums text-brand-600">{money(o.total)}</td></tr>
                {role === "admin" && o.totalCost > 0 && (
                  <tr><td colSpan={3} className="text-right text-xs text-slate-500">Marge brute</td><td className="text-right text-xs font-semibold tabular-nums text-green-700">{money(o.total - o.deliveryFee - o.totalCost)}</td></tr>
                )}
              </tfoot>
            </table>
          </div>

          {(o.notes || o.deliveryNote) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
              {o.notes && <p><b>Notes :</b> {o.notes}</p>}
              {o.deliveryNote && <p><b>Note livraison :</b> {o.deliveryNote}</p>}
            </div>
          )}

          {/* ACTIONS */}
          {o.status !== "annulee" && (
            <div className="rounded-lg border border-slate-200 p-4">
              <p className="label mb-3">Actions</p>
              <div className="flex flex-wrap items-end gap-2">
                {role === "admin" && (
                  <>
                    <Field label="Statut">
                      <select className="input" value={o.status} disabled={busy} onChange={(e) => {
                        const s = e.target.value;
                        if (s === "annulee" && !confirm("Annuler la commande ? Le stock sera restitué.")) return;
                        patch({ status: s });
                      }}>
                        {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </Field>
                    <Field label="Livreur">
                      <select className="input" value={o.livreur?._id || ""} disabled={busy} onChange={(e) => patch({ livreur: e.target.value }, "Livreur assigné")}>
                        <option value="">— Non assigné —</option>
                        {(lData?.items || []).filter((l) => l.active !== false).map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Date prévue">
                      <input type="date" className="input" defaultValue={o.deliveryDate ? String(o.deliveryDate).slice(0, 10) : ""} onBlur={(e) => e.target.value !== (o.deliveryDate ? String(o.deliveryDate).slice(0, 10) : "") && patch({ deliveryDate: e.target.value || null }, "Date planifiée")} />
                    </Field>
                  </>
                )}
                {role === "commercial" && ["en_attente", "confirmee"].includes(o.status) && (
                  <>
                    {o.status === "en_attente" && <button className="btn-primary" disabled={busy} onClick={() => patch({ status: "confirmee" })}><CheckCircle2 size={16} /> Confirmer</button>}
                    <button className="btn-danger" disabled={busy} onClick={() => confirm("Annuler cette commande ?") && patch({ status: "annulee" }, "Commande annulée")}><Ban size={16} /> Annuler</button>
                  </>
                )}
                {role === "client" && o.status === "en_attente" && (
                  <button className="btn-danger" disabled={busy} onClick={() => confirm("Annuler cette commande ?") && patch({ status: "annulee" }, "Commande annulée")}><Ban size={16} /> Annuler ma commande</button>
                )}
                {role === "livreur" && !closed && (
                  <>
                    {o.status !== "en_livraison" && <button className="btn-dark" disabled={busy} onClick={() => patch({ status: "en_livraison" }, "Livraison démarrée")}><PlayCircle size={16} /> Démarrer la livraison</button>}
                    <button className="btn-success" disabled={busy} onClick={() => setDeliver({ amount: remaining, method: "especes", note: "" })}><CheckCircle2 size={16} /> Livrée</button>
                    <button className="btn-danger" disabled={busy} onClick={() => { const note = prompt("Motif de l'échec (client absent, refus, adresse introuvable…)"); if (note) patch({ status: "echec", note, deliveryNote: note }, "Échec enregistré"); }}><XCircle size={16} /> Échec</button>
                  </>
                )}
                {["admin", "commercial", "livreur"].includes(role) && remaining > 0.0005 && (
                  <button className="btn-ghost" disabled={busy} onClick={() => setPay({ amount: remaining, method: "especes", reference: "" })}><Wallet size={16} /> Encaisser</button>
                )}
                {busy && <Spinner />}
              </div>

              {pay && (
                <form onSubmit={addPayment} className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
                  <Field label="Montant"><input type="number" step="0.001" max={remaining} className="input" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} required /></Field>
                  <Field label="Mode">
                    <select className="input" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                      {Object.entries(PAYMENT_METHODS).filter(([k]) => k !== "credit").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </Field>
                  <Field label="Référence (n° chèque…)"><input className="input" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></Field>
                  <div className="flex items-end gap-2"><button className="btn-primary" disabled={busy}>Valider</button><button type="button" className="btn-ghost" onClick={() => setPay(null)}>×</button></div>
                </form>
              )}

              {deliver && (
                <form onSubmit={confirmDelivery} className="mt-4 grid gap-3 rounded-lg bg-green-50 p-3 sm:grid-cols-4">
                  <Field label="Montant encaissé"><input type="number" step="0.001" min="0" max={remaining} className="input" value={deliver.amount} onChange={(e) => setDeliver({ ...deliver, amount: e.target.value })} /></Field>
                  <Field label="Mode">
                    <select className="input" value={deliver.method} onChange={(e) => setDeliver({ ...deliver, method: e.target.value })}>
                      {Object.entries(PAYMENT_METHODS).filter(([k]) => k !== "credit").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </Field>
                  <Field label="Note / réceptionnaire"><input className="input" value={deliver.note} onChange={(e) => setDeliver({ ...deliver, note: e.target.value })} /></Field>
                  <div className="flex items-end gap-2"><button className="btn-success" disabled={busy}><Truck size={16} /> Confirmer</button><button type="button" className="btn-ghost" onClick={() => setDeliver(null)}>×</button></div>
                </form>
              )}
            </div>
          )}

          <div>
            <p className="label mb-2">Historique</p>
            <ol className="relative space-y-3 border-l-2 border-slate-200 pl-4">
              {[...o.history].reverse().map((h, i) => (
                <li key={i} className="text-sm">
                  <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                  <div className="flex flex-wrap items-center gap-2"><StatusBadge status={h.status} /><span className="text-xs text-slate-500">{dateFr(h.at, true)} · {h.byName}</span></div>
                  {h.note && <p className="mt-0.5 text-slate-600">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}
