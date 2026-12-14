"use client";
import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/client";
import { Field, Spinner } from "../ui";
import { useLang } from "../account/Lang";

export default function ContactForm({ defaultSubject = "" }) {
  const { t } = useLang();
  const [f, setF] = useState({ name: "", phone: "", email: "", subject: defaultSubject, message: "" });
  const [state, setState] = useState("idle");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (state === "done")
    return <div className="card flex flex-col items-center p-10 text-center"><CheckCircle2 size={56} className="text-green-500" /><p className="mt-3 text-lg font-bold">{t.l("Message envoyé !", "تمّ إرسال رسالتك!")}</p><p className="text-slate-500">{t.l("Nous vous recontactons très vite.", "سنتّصل بك في أقرب وقت.")}</p></div>;
  return (
    <form className="card grid gap-4 p-6 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setState("busy"); setErr("");
      try { await api("/api/messages", { method: "POST", body: f }); setState("done"); } catch (x) { setErr(t.error(x.message)); setState("idle"); }
    }}>
      <Field label={t.l("Nom / Société *", "الاسم / الشركة *")}><input className="input" required value={f.name} onChange={set("name")} /></Field>
      <Field label={`${t("phone")} *`}><input className="input" required dir="ltr" value={f.phone} onChange={set("phone")} /></Field>
      <Field label={t("email")}><input type="email" dir="ltr" className="input" value={f.email} onChange={set("email")} /></Field>
      <Field label={t.l("Sujet", "الموضوع")}>
        <select className="input" value={f.subject} onChange={set("subject")}>
          <option value="">— {t.l("Choisir", "اختر")} —</option>
          {[["Demande de devis", "طلب عرض سعر"], ["Devenir revendeur / partenaire", "أصبح موزّعاً / شريكاً"], ["Conseil technique", "استشارة تقنية"], ["Suivi de commande", "متابعة طلب"], ["Autre", "موضوع آخر"]].map(([v, ar]) => <option key={v} value={v}>{t.l(v, ar)}</option>)}
        </select>
      </Field>
      <Field label={t.l("Message *", "الرسالة *")} className="sm:col-span-2"><textarea className="input min-h-36" required value={f.message} onChange={set("message")} /></Field>
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <div className="sm:col-span-2"><button className="btn-primary px-6 py-3" disabled={state === "busy"}>{state === "busy" ? <Spinner /> : <Send size={16} className="rtl:-scale-x-100" />} {t.l("Envoyer", "إرسال")}</button></div>
    </form>
  );
}
