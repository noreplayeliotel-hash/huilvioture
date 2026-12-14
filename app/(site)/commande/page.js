"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Banknote, TicketPercent, X } from "lucide-react";
import { useCart } from "@/components/site/Cart";
import { api, useFetch } from "@/lib/client";
import { CITIES, CUSTOMER_TYPES } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import { Field, Spinner } from "@/components/ui";
import { useLang } from "@/components/account/Lang";

export default function Page() {
  const { t } = useLang();
  const money = t.money;
  const { items, subtotal, clear, ready } = useCart();
  const { data } = useFetch("/api/settings");
  const { data: me } = useFetch("/api/auth/me");
  const router = useRouter();
  const { toast } = useToast();
  const [f, setF] = useState({ customerName: "", customerPhone: "", customerEmail: "", address: "", city: "Tunis", customerType: "particulier", notes: "", deliveryDate: "", paymentMethod: "especes" });
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState(null);
  const [checking, setChecking] = useState(false);
  const applyPromo = async () => {
    if (!code.trim()) return;
    setChecking(true);
    try { setPromo(await api("/api/promos/check", { method: "POST", body: { code, subtotal } })); }
    catch (err) { setPromo(null); toast(t.error(err.message), "error"); }
    finally { setChecking(false); }
  };
  // le montant du panier change : on revérifie le code
  useEffect(() => { if (promo) applyPromo(); }, [subtotal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = me?.user?.customer;
    if (c) setF((x) => ({ ...x, customerName: c.name, customerPhone: c.phone, customerEmail: c.email || "", address: c.address || "", city: c.city || x.city, customerType: c.type }));
  }, [me]);
  const s = data?.item;
  const fee = s ? (subtotal >= s.freeDeliveryFrom ? 0 : s.deliveryFee) : 0;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (ready && !items.length)
    return <div className="py-24 text-center"><p className="text-lg">{t.l("Votre panier est vide.", "سلّتك فارغة.")}</p><Link href="/produits" className="btn-primary mt-4">{t.l("Voir les produits", "تصفّح المنتجات")}</Link></div>;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api("/api/orders", { method: "POST", body: { ...f, promoCode: promo?.code, items: items.map((i) => ({ product: i._id, qty: i.qty })) } });
      clear();
      router.push(`/commande/succes?n=${r.number}&t=${encodeURIComponent(f.customerPhone)}`);
    } catch (err) {
      toast(t.error(err.message), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 h-section">{t.l("Finaliser ma commande", "إتمام طلبي")}</h1>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 font-bold text-ink-900">{t.l("Vos coordonnées", "بياناتك")}</h2>
            {!me?.user && <p className="mb-4 text-sm text-slate-500">{t.l("Déjà client ?", "لديك حساب؟")} <Link href="/connexion?next=/commande" className="font-semibold text-brand-600">{t.l("Connectez-vous", "سجّل الدخول")}</Link> {t.l("pour retrouver vos commandes.", "لتجد كلّ طلباتك.")}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`${t("fullName")} *`}><input className="input" required value={f.customerName} onChange={set("customerName")} /></Field>
              <Field label={`${t("phone")} *`}><input className="input" required type="tel" dir="ltr" placeholder="+216 XX XXX XXX" value={f.customerPhone} onChange={set("customerPhone")} /></Field>
              <Field label={t("email")}><input className="input" type="email" dir="ltr" value={f.customerEmail} onChange={set("customerEmail")} /></Field>
              <Field label={t("youAre")}>
                <select className="input" value={f.customerType} onChange={set("customerType")}>
                  {Object.keys(CUSTOMER_TYPES).map((k) => <option key={k} value={k}>{t.status("customer", k)}</option>)}
                </select>
              </Field>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="mb-4 font-bold text-ink-900">{t("delivery")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.l("Adresse complète *", "العنوان الكامل *")} className="sm:col-span-2"><input className="input" required value={f.address} onChange={set("address")} placeholder={t.l("Rue, n°, quartier…", "النهج، الرقم، الحيّ…")} /></Field>
              <Field label={`${t("city")} *`}>
                <select className="input" required value={f.city} onChange={set("city")}>{CITIES.map((c) => <option key={c} value={c}>{t.city(c)}</option>)}</select>
              </Field>
              <Field label={t.l("Date souhaitée", "التاريخ المرغوب")}><input type="date" className="input" value={f.deliveryDate} min={new Date().toISOString().slice(0, 10)} onChange={set("deliveryDate")} /></Field>
              <Field label={t.l("Instructions", "ملاحظات للتوصيل")} className="sm:col-span-2"><textarea className="input" value={f.notes} onChange={set("notes")} placeholder={t.l("Horaires, étage, repère…", "التوقيت، الطابق، علامة مميّزة…")} /></Field>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="mb-4 font-bold text-ink-900">{t("payment")}</h2>
            <label className="flex cursor-pointer items-center gap-3 border-2 border-brand-500 bg-brand-50 p-4">
              <input type="radio" checked readOnly className="accent-brand-500" />
              <Banknote className="text-brand-600" />
              <div><p className="font-semibold">{t.l("Paiement à la livraison", "الدفع عند الاستلام")}</p><p className="text-sm text-slate-500">{t.l("Espèces ou chèque à la réception", "نقداً أو بصكّ عند الاستلام")}</p></div>
            </label>
          </div>
        </div>
        <div className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="mb-4 font-bold text-ink-900">{t.l("Récapitulatif", "ملخّص الطلب")}</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => <li key={i._id} className="flex justify-between gap-2"><span>{i.qty} × <span dir="ltr">{i.name}</span></span><b className="whitespace-nowrap">{money(i.qty * i.price)}</b></li>)}
          </ul>
          <div className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><span>{t("subtotal")}</span><b>{money(subtotal)}</b></div>
            {promo && <div className="flex justify-between text-green-700"><span>{t.l("Code", "الرمز")} {promo.code}</span><b>- {money(promo.discount)}</b></div>}
            <div className="flex justify-between"><span>{t("delivery")}</span><b>{fee ? money(fee) : t("free")}</b></div>
            <div className="flex justify-between text-lg"><span className="font-bold">{t("total")}</span><b className="text-brand-600">{money(Math.max(0, subtotal - (promo?.discount || 0)) + fee)}</b></div>
          </div>
          <div className="mt-4 border-t pt-4">
            {promo ? (
              <div className="flex items-center gap-2 border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
                <TicketPercent size={16} /> <span className="flex-1"><b>{promo.code}</b> {t.l("appliqué", "مُطبَّق")}{promo.label && t.lang === "fr" ? ` · ${promo.label}` : ""}</span>
                <button type="button" onClick={() => { setPromo(null); setCode(""); }} aria-label={t.l("Retirer le code", "إزالة الرمز")}><X size={16} /></button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input className="input uppercase" placeholder={t.l("Code promo", "رمز التخفيض")} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyPromo(); } }} />
                <button type="button" className="btn-dark" onClick={applyPromo} disabled={checking}>{checking ? <Spinner /> : t.l("Appliquer", "تطبيق")}</button>
              </div>
            )}
          </div>
          <button className="btn-primary mt-6 w-full py-3 text-base" disabled={saving}>{saving ? <Spinner /> : <Lock size={16} />} {t.l("Confirmer la commande", "تأكيد الطلب")}</button>
          <p className="mt-3 text-center text-xs text-slate-400">{t.l("Un conseiller vous appellera pour confirmer la livraison.", "سيتّصل بك أحد مستشارينا لتأكيد التوصيل.")}</p>
        </div>
      </form>
    </div>
  );
}
