import Link from "next/link";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import Logo from "./Logo";
import { getT } from "@/lib/i18n-server";

export default async function Footer({ settings }) {
  const t = await getT();
  return (
    <footer className="mt-24 bg-ink-900 text-[13px] text-white/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo name={settings.companyName} light tagline={false} />
          <p className="mt-4 leading-relaxed">{t.l("Distributeur de lubrifiants et fluides pour l'automobile, le transport, l'agriculture et l'industrie.", "موزّع زيوت ومواد تشحيم وسوائل للسيارات والنقل والفلاحة والصناعة.")}</p>
          <ul className="mt-5 space-y-2">
            <li className="flex gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-brand-500" /> {t.l(settings.address, settings.addressAr || settings.address)}</li>
            <li className="flex gap-2"><Phone size={15} className="mt-0.5 shrink-0 text-brand-500" /> <span dir="ltr">{settings.phone}</span></li>
            <li className="flex gap-2"><Mail size={15} className="mt-0.5 shrink-0 text-brand-500" /> {settings.email}</li>
            <li className="flex gap-2"><Clock size={15} className="mt-0.5 shrink-0 text-brand-500" /> {t.l(settings.openingHours, settings.openingHoursAr || settings.openingHours)}</li>
          </ul>
        </div>
        <FooterCol title={t.l("Gammes", "منتجاتنا")} links={[
          ["/produits?category=huiles-moteur-essence", t.l("Véhicules légers essence", "سيارات البنزين")], ["/produits?category=huiles-moteur-diesel", t.l("Véhicules légers diesel", "سيارات الديزل")],
          ["/produits?category=poids-lourds", t.l("Poids lourds", "الوزن الثقيل")], ["/produits?category=hydraulique", t.l("Hydraulique", "الزيوت الهيدروليكية")], ["/produits?category=transmission", t.l("Transmission", "ناقل الحركة")],
          ["/produits?category=agricole", t.l("STOU & UTTO agricole", "زيوت فلاحية STOU و UTTO")], ["/produits?category=graisses", t.l("Graisses", "الشحوم")], ["/produits?category=liquides-techniques", t.l("Liquides techniques", "السوائل التقنية")],
        ]} />
        <FooterCol title={t.l("L'entreprise", "الشركة")} links={[["/a-propos", t.l("Présentation", "من نحن")], ["/professionnels", t.l("Espace professionnels", "فضاء المهنيين")], ["/conseils", t.l("Conseils & actualités", "نصائح وأخبار")], ["/preconisation", t.l("Choisir son lubrifiant", "اختر زيتك")], ["/contact", t.l("Nous contacter", "اتصل بنا")]]} />
        <FooterCol title={t.l("Services", "الخدمات")} links={[["/suivi", t.l("Suivre ma commande", "تتبّع طلبي")], ["/inscription", t.l("Créer un compte client", "إنشاء حساب عميل")], ["/connexion", t("clientSpace")], ["/equipe", t("staffSpace")], ["/contact", t.l("Demande de devis", "طلب عرض سعر")]]} />
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-5 text-xs">
          <span>© {new Date().getFullYear()} {settings.companyName} — {t.l("Tous droits réservés", "جميع الحقوق محفوظة")}</span>
          <span>{t.l("Photos : Unsplash", "الصور: Unsplash")}</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <p className="mb-4 font-display text-base font-bold uppercase tracking-wider text-white">{title}</p>
      <ul className="space-y-2">
        {links.map(([h, l]) => <li key={h + l}><Link href={h} className="hover:text-brand-400">{l}</Link></li>)}
      </ul>
    </div>
  );
}
