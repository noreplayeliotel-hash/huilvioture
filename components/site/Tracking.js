"use client";
import { useEffect, useState } from "react";
import { Search, Package, CheckCircle2, Truck, ClipboardCheck, Clock, XCircle } from "lucide-react";
import { api } from "@/lib/client";
import { Field, Spinner } from "../ui";
import { useLang } from "../account/Lang";

const STEPS = [
  { s: "en_attente", l: ["Reçue", "تمّ الاستلام"], i: Clock },
  { s: "confirmee", l: ["Confirmée", "مؤكَّد"], i: ClipboardCheck },
  { s: "en_preparation", l: ["Préparation", "التحضير"], i: Package },
  { s: "en_livraison", l: ["En route", "في الطريق"], i: Truck },
  { s: "livree", l: ["Livrée", "تمّ التسليم"], i: CheckCircle2 },
];

export default function Tracking({ initialNumber, initialPhone }) {
  const { t: tr } = useLang();
  const money = tr.money;
  const [n, setN] = useState(initialNumber);
  const [t, setT] = useState(initialPhone);
  const [o, setO] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const search = async (e) => {
    e?.preventDefault();
    setBusy(true); setErr("");
    try { setO((await api(`/api/orders/track?number=${encodeURIComponent(n)}&phone=${encodeURIComponent(t)}`)).item); }
    catch (x) { setErr(tr.error(x.message)); setO(null); } finally { setBusy(false); }
  };
  useEffect(() => { if (initialNumber && initialPhone) search(); /* eslint-disable-next-line */ }, []);
  const idx = o ? STEPS.findIndex((x) => x.s === o.status) : -1;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="h-section">{tr.l("Suivre ma commande", "تتبّع طلبي")}</h1>
      <form onSubmit={search} className="card mt-6 grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto]">
        <Field label={tr.l("N° de commande", "رقم الطلب")}><input className="input" required dir="ltr" placeholder="CMD-2026-00001" value={n} onChange={(e) => setN(e.target.value)} /></Field>
        <Field label={tr("phone")}><input className="input" required dir="ltr" value={t} onChange={(e) => setT(e.target.value)} /></Field>
        <button className="btn-primary self-end py-2.5" disabled={busy}>{busy ? <Spinner /> : <Search size={16} />} {tr.l("Rechercher", "بحث")}</button>
      </form>
      {err && <p className="mt-4 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      {o && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-lg font-bold">{o.number}</p>
            <span className="badge bg-ink-100">{tr.status("order", o.status)}</span>
          </div>
          <p className="text-sm text-slate-500">{tr.l("Passée le", "بتاريخ")} {tr.date(o.createdAt)}</p>
          {["annulee", "echec"].includes(o.status) ? (
            <p className="mt-6 flex items-center gap-2 bg-red-50 p-4 text-red-700"><XCircle /> {tr.status("order", o.status)} — {tr.l("contactez-nous pour plus d'informations.", "اتّصل بنا لمزيد من المعلومات.")}</p>
          ) : (
            <div className="mt-8 flex items-center">
              {STEPS.map((st, i) => (
                <div key={st.s} className="flex flex-1 flex-col items-center text-center">
                  <div className="flex w-full items-center">
                    <div className={`h-1 flex-1 ${i === 0 ? "invisible" : i <= idx ? "bg-brand-500" : "bg-slate-200"}`} />
                    <span className={`flex h-10 w-10 items-center justify-center ${i <= idx ? "bg-brand-500 text-white" : "bg-slate-200 text-slate-400"}`}><st.i size={18} /></span>
                    <div className={`h-1 flex-1 ${i === STEPS.length - 1 ? "invisible" : i < idx ? "bg-brand-500" : "bg-slate-200"}`} />
                  </div>
                  <p className={`mt-2 text-xs font-semibold ${i <= idx ? "text-ink-900" : "text-slate-400"}`}>{tr.l(...st.l)}</p>
                </div>
              ))}
            </div>
          )}
          {o.livreur && o.status === "en_livraison" && <p className="mt-6 bg-purple-50 p-3 text-sm text-purple-800">{tr.l("Votre livreur", "عون التوصيل")} <b>{o.livreur.name}</b> {tr.l("est en route", "في الطريق إليك")}{o.livreur.phone && <> — <a className="underline" dir="ltr" href={`tel:${o.livreur.phone}`}>{o.livreur.phone}</a></>}.</p>}
          <table className="table mt-6">
            <tbody>
              {o.items.map((i, k) => <tr key={k}><td>{i.qty} × <span dir="ltr">{i.name}</span></td><td className="text-end">{money(i.total)}</td></tr>)}
              <tr><td>{tr("delivery")}</td><td className="text-end">{money(o.deliveryFee)}</td></tr>
              {o.discount > 0 && <tr><td>{tr("discount")}</td><td className="text-end">- {money(o.discount)}</td></tr>}
              <tr className="font-bold"><td>{tr("total")}</td><td className="text-end text-brand-600">{money(o.total)}</td></tr>
            </tbody>
          </table>
          <p className="mt-3 text-sm text-slate-500">{tr("delivery")} : {o.address}, {tr.city(o.city)}</p>
        </div>
      )}
    </div>
  );
}
