import ContactForm from "@/components/site/ContactForm";
import PageBanner from "@/components/site/PageBanner";
import { loadSettings } from "@/lib/server-data";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Nous contacter", "اتصل بنا") }; }

export default async function Page() {
  const [s, t] = await Promise.all([loadSettings(), getT()]);
  return (
    <div>
      <PageBanner title={t.l("Nous contacter", "اتصل بنا")} subtitle={t.l("Demande de devis, préconisation technique ou suivi de commande : notre équipe vous répond rapidement.", "طلب عرض سعر، استشارة تقنية أو متابعة طلب: فريقنا يردّ عليك بسرعة.")} image={IMG.truck} crumbs={[[null, t.l("Contact", "اتصل بنا")]]} />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-[1fr_380px]">
        <ContactForm />
        <div className="bg-ink-900 p-8 text-white">
          <h2 className="font-display text-2xl font-bold uppercase">{t.l("Coordonnées", "بيانات الاتصال")}</h2>
          <span className="mt-3 block h-[3px] w-12 bg-brand-500" />
          <ul className="mt-6 space-y-5 text-sm">
            {[[Phone, t("phone"), s.phone, `tel:${s.phone}`], [Mail, t("email"), s.email, `mailto:${s.email}`], [MapPin, t("address"), t.l(s.address, s.addressAr || s.address)], [Clock, t.l("Horaires", "أوقات العمل"), t.l(s.openingHours, s.openingHoursAr || s.openingHours)]].map(([I, l, v, h]) => (
              <li key={l} className="flex gap-3">
                <I size={20} className="mt-0.5 shrink-0 text-brand-500" />
                <div><p className="text-xs font-bold uppercase tracking-wider text-white/50">{l}</p>{h ? <a href={h} dir="ltr" className="font-semibold hover:text-brand-400">{v}</a> : <p className="font-semibold">{v}</p>}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
