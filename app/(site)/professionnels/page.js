import { BadgePercent, UserCheck, CalendarClock, CreditCard, FileText, Warehouse } from "lucide-react";
import ContactForm from "@/components/site/ContactForm";
import PageBanner from "@/components/site/PageBanner";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Espace professionnels", "فضاء المهنيين") }; }

export default async function Page() {
  const t = await getT();
  return (
    <div>
      <PageBanner title={t.l("Espace professionnels", "فضاء المهنيين")} subtitle={t.l("Garages, mécaniciens, stations-service, revendeurs, transporteurs, agriculteurs et industriels.", "الورشات، الميكانيكيون، محطات الوقود، الموزّعون، الناقلون، الفلاحون والصناعيون.")} image={IMG.workshop} crumbs={[[null, t.l("Professionnels", "المهنيون")]]} />
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="grid gap-px bg-ink-100 md:grid-cols-3">
          {[
            [BadgePercent, t.l("Tarifs professionnels", "أسعار المهنيين"), t.l("Prix dégressifs selon les volumes, appliqués automatiquement à vos commandes.", "أسعار تنازلية حسب الكميات، تُطبَّق آلياً على طلباتك.")],
            [UserCheck, t.l("Commercial dédié", "مستشار تجاري خاص"), t.l("Un interlocuteur unique qui vous rend visite et prend vos commandes sur place.", "مخاطَب واحد يزورك ويتسلّم طلباتك في عين المكان.")],
            [CalendarClock, t.l("Livraisons planifiées", "توصيلات مبرمجة"), t.l("Tournées régulières dans votre zone, en bidons, jerricans ou fûts.", "جولات منتظمة في منطقتك، في علب أو بيدونات أو براميل.")],
            [CreditCard, t.l("Facilités de paiement", "تسهيلات في الدفع"), t.l("Espèces, chèque, virement ou traite selon accord commercial.", "نقداً، بصكّ، بتحويل بنكي أو بكمبيالة حسب الاتفاق التجاري.")],
            [FileText, t.l("Documents", "الوثائق"), t.l("Factures, bons de livraison, fiches techniques et fiches de sécurité.", "الفواتير، وصولات التسليم، البطاقات التقنية وبطاقات السلامة.")],
            [Warehouse, t.l("Disponibilité", "التوفّر"), t.l("Un stock permanent pour éviter toute rupture dans votre atelier.", "مخزون دائم لتفادي أيّ نقص في ورشتك.")],
          ].map(([I, title, d]) => (
            <div key={title} className="bg-white p-8">
              <I size={34} strokeWidth={1.4} className="text-brand-500" />
              <h2 className="mt-4 font-display text-xl font-bold uppercase text-ink-900">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="h-section text-center">{t.l("Demande d'ouverture de compte", "طلب فتح حساب")}</h2>
          <span className="mx-auto mb-10 mt-4 block h-[3px] w-16 bg-brand-500" />
          <ContactForm defaultSubject="Devenir revendeur / partenaire" />
        </div>
      </section>
    </div>
  );
}
