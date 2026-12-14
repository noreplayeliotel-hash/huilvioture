import Link from "next/link";
import { loadSettings } from "@/lib/server-data";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";
import PageBanner from "@/components/site/PageBanner";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Présentation", "من نحن") }; }

export default async function Page() {
  const [s, t] = await Promise.all([loadSettings(), getT()]);
  const n = s.companyName;
  return (
    <div>
      <PageBanner title={t.l("Présentation", "من نحن")} subtitle={t.l(`${n}, distributeur de lubrifiants et fluides techniques en Tunisie.`, `${n}، موزّع زيوت ومواد تشحيم وسوائل تقنية في تونس.`)} image={IMG.factory} crumbs={[[null, t.l("Présentation", "من نحن")]]} />
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 lg:grid-cols-2">
        <div>
          <p className="kicker">{t.l("Qui sommes-nous", "من نحن")}</p>
          <h2 className="h-section mt-2">{t.l("Le bon lubrifiant, au bon endroit, au bon moment", "الزيت المناسب، في المكان المناسب، في الوقت المناسب")}</h2>
          <div className="mt-6 space-y-4 leading-relaxed text-ink-700">
            <p>{t.l(`${n} accompagne les particuliers, les garages, les stations-service, les transporteurs, les agriculteurs et les industriels dans le choix et l'approvisionnement de leurs lubrifiants.`, `ترافق ${n} الأفراد والورشات ومحطات الوقود والناقلين والفلاحين والصناعيين في اختيار مواد التشحيم والتزوّد بها.`)}</p>
            <p>{t.l("Notre gamme couvre les huiles moteur pour véhicules légers et poids lourds, les huiles de transmission, les huiles hydrauliques et industrielles, les huiles agricoles STOU et UTTO, les graisses ainsi que les liquides de refroidissement, de frein et lave-glace.", "تشمل تشكيلتنا زيوت المحرّكات للسيارات الخفيفة والوزن الثقيل، وزيوت ناقل الحركة، والزيوت الهيدروليكية والصناعية، والزيوت الفلاحية STOU و UTTO، والشحوم، إضافة إلى سوائل التبريد والفرامل وغسيل الزجاج.")}</p>
            <p>{t.l("Grâce à notre équipe commerciale terrain et à notre propre flotte de livraison, nous garantissons disponibilité, conseil et réactivité dans les 24 gouvernorats.", "بفضل فريقنا التجاري الميداني وأسطول التوصيل الخاص بنا، نضمن التوفّر والنصيحة وسرعة الاستجابة في الولايات الأربع والعشرين.")}</p>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.pouring} alt="" className="aspect-[4/3] w-full object-cover" />
      </section>
      <section className="bg-ink-900">
        <div className="mx-auto grid max-w-7xl gap-px bg-white/10 md:grid-cols-4">
          {[
            [t.l("Qualité", "الجودة"), t.l("Des produits conformes aux normes API, ACEA, ISO et aux homologations constructeurs.", "منتجات مطابقة لمعايير API و ACEA و ISO ولمصادقات الصانعين.")],
            [t.l("Conseil", "النصيحة"), t.l("Des préconisations adaptées à chaque véhicule, engin ou machine.", "توصيات ملائمة لكلّ عربة أو آلية أو ماكينة.")],
            [t.l("Proximité", "القرب"), t.l("Des commerciaux qui rendent visite à nos clients professionnels.", "مستشارون تجاريون يزورون حرفاءنا المهنيين.")],
            [t.l("Logistique", "اللوجستيك"), t.l("Un entrepôt et une flotte de livraison pour des délais courts.", "مستودع وأسطول توصيل لآجال قصيرة.")],
          ].map(([title, d], i) => (
            <div key={title} className="bg-ink-900 p-8">
              <p className="font-display text-5xl font-bold text-brand-500">0{i + 1}</p>
              <h3 className="mt-3 font-display text-xl font-bold uppercase text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="grid md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.delivery} alt="" className="h-full min-h-[320px] w-full object-cover" />
        <div className="flex items-center bg-ink-50 px-6 py-16 md:px-16">
          <div>
            <h2 className="h-section">{t.l("Travaillons ensemble", "لنعمل معاً")}</h2>
            <p className="mt-4 leading-relaxed text-ink-700">{t.l("Particulier ou professionnel, contactez-nous pour un devis, une préconisation ou l'ouverture d'un compte.", "فرداً كنت أو مهنياً، اتّصل بنا لطلب عرض سعر أو استشارة أو لفتح حساب.")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="btn-primary px-6 py-3 uppercase tracking-wide">{t.l("Nous contacter", "اتصل بنا")}</Link>
              <Link href="/produits" className="btn-ghost px-6 py-3 uppercase tracking-wide">{t.l("Voir les produits", "تصفّح المنتجات")}</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
