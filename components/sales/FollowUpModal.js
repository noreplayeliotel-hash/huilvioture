"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { money } from "@/lib/format";
import { FOLLOWUP_CHANNELS, FOLLOWUP_RESULTS } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { Modal, Field, Spinner } from "@/components/ui";

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// Enregistrer une relance de paiement (appel, visite, WhatsApp…) et la promesse obtenue
export default function FollowUpModal({ customer, onClose, onSaved }) {
  const { toast } = useToast();
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (customer) setF({ channel: "appel", result: "promesse", note: "", promiseDate: inDays(7), promiseAmount: customer.debt ? Math.round(customer.debt) : "" });
  }, [customer]);
  if (!customer || !f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    setSaving(true);
    try {
      await api("/api/followups", { method: "POST", body: { ...f, customer: customer.customer || customer._id, promiseDate: f.result === "promesse" ? f.promiseDate : undefined, promiseAmount: f.result === "promesse" ? Number(f.promiseAmount) || undefined : undefined } });
      toast("Relance enregistrée");
      onSaved?.();
      onClose();
    } catch (e) { toast(e.message, "error"); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={`Relance · ${customer.name}`} size="max-w-lg"
      footer={<><button className="btn-ghost" onClick={onClose}>Annuler</button><button className="btn-primary" disabled={saving} onClick={save}>{saving && <Spinner />} Enregistrer</button></>}>
      {customer.debt > 0 && <p className="mb-4 bg-red-50 p-3 text-sm text-red-700">Reste dû : <b>{money(customer.debt)}</b>{customer.age != null && ` · plus ancien impayé : ${customer.age} jours`}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Moyen"><select className="input" value={f.channel} onChange={set("channel")}>{Object.entries(FOLLOWUP_CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Résultat"><select className="input" value={f.result} onChange={set("result")}>{Object.entries(FOLLOWUP_RESULTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {f.result === "promesse" && <>
          <Field label="Paiera le"><input type="date" className="input" min={inDays(0)} value={f.promiseDate} onChange={set("promiseDate")} /></Field>
          <Field label="Montant promis (DT)"><input type="number" className="input" value={f.promiseAmount} onChange={set("promiseAmount")} /></Field>
        </>}
        <Field label="Compte rendu" className="sm:col-span-2"><textarea className="input" value={f.note} onChange={set("note")} placeholder="Ce qui a été dit, interlocuteur, prochaine étape…" /></Field>
      </div>
    </Modal>
  );
}
