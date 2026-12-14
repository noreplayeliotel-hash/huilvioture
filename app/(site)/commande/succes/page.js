import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() { const t = await getT(); return { title: t.l("Commande confirmée", "تمّ تأكيد الطلب") }; }
export default async function Page({ searchParams }) {
  const [{ n, t: tel }, t] = await Promise.all([searchParams, getT()]);
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <CheckCircle2 className="mx-auto text-green-500" size={72} />
      <h1 className="mt-4 h-section">{t.l("Merci pour votre commande !", "شكراً على طلبك!")}</h1>
      <p className="mt-3 text-slate-600">{t.l("Votre commande", "تمّ تسجيل طلبك")} <b className="font-mono text-brand-600" dir="ltr">{n}</b> {t.l("a bien été enregistrée. Notre équipe vous contactera rapidement pour confirmer la livraison.", "بنجاح. سيتّصل بك فريقنا قريباً لتأكيد التوصيل.")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={`/suivi?n=${n || ""}&t=${encodeURIComponent(tel || "")}`} className="btn-primary">{t.l("Suivre ma commande", "تتبّع طلبي")}</Link>
        <Link href="/produits" className="btn-ghost">{t.l("Continuer mes achats", "مواصلة التسوّق")}</Link>
      </div>
    </div>
  );
}
