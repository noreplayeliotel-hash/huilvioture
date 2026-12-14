import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Product, Category } from "@/models";
import { plain, loadSettings } from "@/lib/server-data";
import { IMG } from "@/lib/images";
import { ARTICLES } from "@/lib/articles";
import ProductCard from "@/components/site/ProductCard";
import CategoryTiles from "@/components/site/CategoryTiles";
import { getT } from "@/lib/i18n-server";
import { articleOf } from "@/lib/articles";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return t.lang === "ar" ? { title: { absolute: "LubriPlus — زيوت ومواد تشحيم وسوائل السيارات" } } : {};
}

async function getData() {
  try {
    await connectDB();
    const [featured, categories, count] = await Promise.all([
      Product.find({ active: true, featured: true }, "-costPrice").populate("category", "name nameAr slug color").limit(8).lean(),
      Category.find({ active: true }).sort({ order: 1 }).lean(),
      Product.countDocuments({ active: true }),
    ]);
    return plain({ featured, categories, count });
  } catch {
    return { featured: [], categories: [], count: 0 };
  }
}

export default async function Home() {
  const [{ featured, categories, count }, s, t] = await Promise.all([getData(), loadSettings(), getT()]);
  const ar = t.lang === "ar";
  return (
    <>
      {/* BANDEAU */}
      <section className="relative overflow-hidden bg-ink-900 md:h-[540px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.hero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-ink-950/90 via-ink-950/60 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-4 py-12 md:py-0">
          <p className="kicker">{t.l("Lubrifiants & fluides techniques", "زيوت ومواد تشحيم وسوائل تقنية")}</p>
          <h1 className="mt-3 max-w-2xl font-display text-[40px] font-bold uppercase leading-[0.95] text-white sm:text-5xl md:text-7xl">
            {ar ? <>نحمي كلّ محرّك،<br /> على كلّ طريق.</> : <>Protéger chaque moteur,<br /> sur chaque route.</>}
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">
            {t.l("Huiles moteur, transmission, hydrauliques, graisses et liquides pour véhicules légers, poids lourds, engins agricoles et industrie. Livraison partout en Tunisie.", "زيوت المحرّكات وناقل الحركة والزيوت الهيدروليكية والشحوم والسوائل للسيارات الخفيفة والوزن الثقيل والمعدّات الفلاحية والصناعة. توصيل إلى كامل أنحاء تونس.")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/produits" className="btn-primary justify-center px-6 py-3 text-sm uppercase tracking-wide">{t.l("Découvrir nos produits", "اكتشف منتجاتنا")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
            <Link href="/preconisation" className="btn justify-center border border-white/60 px-6 py-3 text-sm uppercase tracking-wide text-white hover:bg-white hover:text-ink-900">{t.l("Choisir mon lubrifiant", "اختر زيتي")}</Link>
          </div>
        </div>
      </section>

      {/* GAMMES EN TUILES */}
      <CategoryTiles categories={categories} t={t} />

      {/* PRÉSENTATION */}
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h2 className="h-section">{ar ? <>زيوت <span dir="ltr">{s.companyName}</span></> : `${s.companyName} Lubrifiants`}</h2>
        <span className="mx-auto mt-4 block h-[3px] w-16 bg-brand-500" />
        <p className="mt-6 text-[17px] leading-relaxed text-ink-700">
          {ar ? <>
            تضمّ تشكيلتنا مواد تشحيم بمختلف أحجام التعبئة، من علبة لتر واحد إلى برميل 208 لترات، إضافة إلى السوائل الضرورية لصيانة العربات:
            سيارات البنزين والديزل، الشاحنات والحافلات، آليات الأشغال، الجرارات، الدراجات النارية والماكينات الصناعية.
            اكتشف <Link href="/produits" className="font-semibold text-brand-500 hover:underline">{count || "عديد"} مرجعاً</Link> من زيوت المحرّكات ومواد التشحيم والسوائل.
          </> : <>
          Notre catalogue propose des lubrifiants en différents conditionnements, du bidon de 1 litre au fût de 208 litres, ainsi que les liquides indispensables à l&apos;entretien des véhicules :
          voitures essence et diesel, camions et bus, engins de chantier, tracteurs, motos et machines industrielles.
          Découvrez nos <Link href="/produits" className="font-semibold text-brand-500 hover:underline">{count || "nombreuses"} références</Link> d&apos;huiles moteur, lubrifiants et fluides.
          </>}
        </p>
        <Link href="/a-propos" className="mt-8 inline-block border border-brand-500 px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-brand-500 transition hover:bg-brand-500 hover:text-white">{t.l("En savoir plus", "اعرف المزيد")}</Link>
      </section>

      {/* CHIFFRES */}
      <section className="bg-ink-900">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-white/10 px-4 md:grid-cols-4 md:divide-x rtl:md:divide-x-reverse">
          {[
            [`${count || 30}+`, t.l("Références en stock", "مرجعاً في المخزون")],
            ["1 L → 208 L", t.l("Tous conditionnements", "كلّ أحجام التعبئة")],
            ["24 / 24", t.l("Gouvernorats livrés", "ولاية نوصل إليها")],
            [t.l("48 h", "48 ساعة"), t.l("Délai de livraison moyen", "معدّل أجل التوصيل"), true],
          ].map(([n, l, native]) => (
            <div key={l} className="py-10 text-center">
              <p dir={native && ar ? undefined : "ltr"} className="font-display text-4xl font-bold text-brand-500 md:text-5xl">{n}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-white/60">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRODUITS PHARES */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker">{t.l("Sélection", "اختيارنا")}</p>
              <h2 className="h-section mt-2">{t.l("Produits phares", "المنتجات الأكثر طلباً")}</h2>
            </div>
            <Link href="/produits" className="flex items-center gap-1 text-sm font-bold uppercase tracking-wide text-ink-900 hover:text-brand-500">{t.l("Tout le catalogue", "كلّ المنتجات")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
          </div>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => <ProductCard key={p._id} p={p} />)}
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="grid md:grid-cols-2">
        <div className="relative min-h-[380px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.warehouse} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="flex items-center bg-ink-50 px-6 py-16 md:px-16">
          <div className="max-w-lg">
            <p className="kicker">{t.l("Logistique", "الخدمات اللوجستية")}</p>
            <h2 className="h-section mt-2">{t.l("Stock permanent, livraison rapide", "مخزون دائم وتوصيل سريع")}</h2>
            <p className="mt-5 leading-relaxed text-ink-700">
              {t.l("Notre entrepôt et notre flotte de livraison nous permettent de servir particuliers, garages et flottes dans toute la Tunisie. Suivez votre commande en temps réel, de la préparation à la remise par notre livreur.", "يتيح لنا مستودعنا وأسطول التوصيل الخاص بنا خدمة الأفراد والورشات والأساطيل في كامل تونس. تابع طلبك لحظة بلحظة، من التحضير إلى التسليم على يد عون التوصيل.")}
            </p>
            <ul className="mt-6 space-y-2 text-sm font-semibold text-ink-900">
              <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 bg-brand-500" /> {t.l(`Livraison offerte dès ${s.freeDeliveryFrom} ${s.currency}`, `توصيل مجاني ابتداءً من ${s.freeDeliveryFrom} د.ت`)}</li>
              <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 bg-brand-500" /> {t.l("Paiement à la livraison : espèces ou chèque", "الدفع عند الاستلام: نقداً أو بصكّ")}</li>
              <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 bg-brand-500" /> {t.l("Facture et bon de livraison systématiques", "فاتورة ووصل تسليم مع كلّ طلب")}</li>
            </ul>
            <Link href="/suivi" className="btn-dark mt-8 px-6 py-3 uppercase tracking-wide">{t.l("Suivre une commande", "تتبّع طلباً")}</Link>
          </div>
        </div>
      </section>
      <section className="grid md:grid-cols-2">
        <div className="order-2 flex items-center bg-white px-6 py-16 md:order-1 md:px-16">
          <div className="max-w-lg">
            <p className="kicker">{t.l("Professionnels", "المهنيون")}</p>
            <h2 className="h-section mt-2">{t.l("Garages, stations, revendeurs, flottes", "ورشات، محطات، موزّعون، أساطيل")}</h2>
            <p className="mt-5 leading-relaxed text-ink-700">
              {t.l("Tarifs professionnels, commercial dédié qui vous rend visite, livraisons planifiées et facilités de paiement. Ouvrez votre compte professionnel en quelques minutes.", "أسعار خاصة بالمهنيين، مستشار تجاري يزورك، توصيلات مبرمجة وتسهيلات في الدفع. افتح حسابك المهني في دقائق.")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/professionnels" className="btn-primary px-6 py-3 uppercase tracking-wide">{t.l("Devenir partenaire", "كن شريكاً")}</Link>
              <a href={`tel:${s.phone}`} className="btn-ghost px-6 py-3"><Phone size={16} /> <span dir="ltr">{s.phone}</span></a>
            </div>
          </div>
        </div>
        <div className="relative order-1 min-h-[380px] md:order-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.garage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </section>

      {/* CONSEILS */}
      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="h-section text-center">{t.l("Conseils & actualités", "نصائح وأخبار")}</h2>
          <span className="mx-auto mt-4 block h-[3px] w-16 bg-brand-500" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {ARTICLES.map((x) => articleOf(x, t.lang)).map((a) => (
              <Link key={a.slug} href={`/conseils/${a.slug}`} className="group bg-white">
                <div className="aspect-[16/10] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <div className="p-6">
                  <h3 className="font-display text-xl font-bold uppercase leading-tight text-ink-900 group-hover:text-brand-500">{a.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-700">{a.excerpt}</p>
                  <p className="mt-4 text-xs text-ink-700/60">{t.date(a.date)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="bg-brand-500">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-10">
          <div>
            <p className="font-display text-3xl font-bold uppercase text-white">{t.l("Besoin d'un conseil technique ?", "تحتاج نصيحة تقنية؟")}</p>
            <p className="text-white/85">{t.l("Nos experts vous orientent vers le bon lubrifiant, du lundi au samedi.", "يرشدك خبراؤنا إلى الزيت المناسب، من الإثنين إلى السبت.")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${s.phone}`} className="btn bg-white px-6 py-3 uppercase tracking-wide text-brand-600 hover:bg-ink-50"><Phone size={16} /> <span dir="ltr">{s.phone}</span></a>
            <Link href="/contact" className="btn border border-white px-6 py-3 uppercase tracking-wide text-white hover:bg-white/10">{t.l("Nous écrire", "راسلنا")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
