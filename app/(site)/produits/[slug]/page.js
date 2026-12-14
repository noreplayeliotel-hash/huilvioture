import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck, Phone, FileText } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Product } from "@/models";
import { plain, loadSettings } from "@/lib/server-data";
import ProductGallery from "@/components/site/ProductGallery";
import ProductCard from "@/components/site/ProductCard";
import AddToCart from "@/components/site/AddToCart";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

async function load(slug) {
  await connectDB();
  const p = await Product.findOne({ slug, active: true }, "-costPrice").populate("category", "name nameAr slug color").lean();
  if (!p) return null;
  const related = await Product.find({ active: true, category: p.category?._id, _id: { $ne: p._id } }, "-costPrice").populate("category", "name nameAr slug color").limit(4).lean();
  return plain({ p, related });
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try { const d = await load(slug); return { title: d?.p?.name || "Produit" }; } catch { return { title: "Produit" }; }
}

export default async function Page({ params }) {
  const { slug } = await params;
  const [d, s, t] = await Promise.all([load(slug), loadSettings(), getT()]);
  if (!d) notFound();
  const { p, related } = d;
  const specs = [
    [t.l("Gamme", "الصنف"), t.cat(p.category)], [t.l("Viscosité", "اللزوجة"), p.viscosity], [t.l("Type", "النوع"), t.type(p.type)], [t.l("Conditionnement", "التعبئة"), p.volume && `${p.volume} ${p.unit}`],
    [t.l("Normes & homologations", "المعايير والمصادقات"), p.specs], [t.l("Utilisation", "الاستعمال"), t.usage(p)], [t.l("Référence", "المرجع"), p.sku], [t.l("Marque", "العلامة"), p.brand],
  ].filter(([, v]) => v);
  return (
    <div>
      <div className="border-b border-ink-100 bg-white">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-700/70">
          <Link href="/" className="hover:text-brand-500">{t.l("Accueil", "الرئيسية")}</Link><ChevronRight size={12} className="rtl:rotate-180" />
          <Link href="/produits" className="hover:text-brand-500">{t.l("Produits", "المنتجات")}</Link><ChevronRight size={12} className="rtl:rotate-180" />
          {p.category && <><Link href={`/produits?category=${p.category.slug}`} className="hover:text-brand-500">{t.cat(p.category)}</Link><ChevronRight size={12} className="rtl:rotate-180" /></>}
          <span className="text-ink-900" dir="ltr">{p.name}</span>
        </nav>
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 lg:grid-cols-2">
        <ProductGallery product={p} />
        <div>
          <p className="kicker">{t.cat(p.category)}</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none text-ink-900 md:text-5xl"><bdi>{p.name}</bdi></h1>
          <span className="mt-4 block h-[3px] w-16 bg-brand-500" />
          {t.desc(p) && <p className="mt-6 leading-relaxed text-ink-700">{t.desc(p)}</p>}
          <div className="mt-8 flex items-end gap-4 border-y border-ink-100 py-5">
            <div>
              <p className="font-display text-4xl font-bold text-ink-900">{t.money(p.price)}</p>
              <p className="text-xs text-ink-700/70">{t.l("TTC", "شامل الأداءات")}{p.volume > 1 && p.unit === "L" ? ` · ${t.l("soit", "أي")} ${t.money(p.price / p.volume)} ${t.l("le litre", "للتر")}` : ""}</p>
            </div>
            <p className={`ms-auto text-sm font-bold uppercase ${p.stock > 0 ? "text-green-700" : "text-red-600"}`}>{p.stock > 0 ? `● ${t.l("En stock", "متوفّر")}` : `● ${t.l("Rupture", "نفدت الكمية")}`}</p>
          </div>
          <AddToCart product={p} />
          <div className="mt-8 grid gap-px bg-ink-100 sm:grid-cols-3">
            {[[Truck, t.l(`Livraison offerte dès ${s.freeDeliveryFrom} ${s.currency}`, `توصيل مجاني ابتداءً من ${s.freeDeliveryFrom} د.ت`)], [ShieldCheck, t.l("Produit conforme aux normes", "منتج مطابق للمعايير")], [Phone, `${t.l("Conseil", "استشارة")} : ${s.phone}`]].map(([I, t]) => (
              <div key={t} className="flex items-center gap-2 bg-white p-3 text-xs font-semibold text-ink-900"><I size={18} className="shrink-0 text-brand-500" /> {t}</div>
            ))}
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4">
        <h2 className="font-display text-2xl font-bold uppercase text-ink-900">{t.l("Caractéristiques techniques", "الخصائص التقنية")}</h2>
        <table className="mt-4 w-full border border-ink-100 bg-white text-sm">
          <tbody>
            {specs.map(([k, v], i) => (
              <tr key={k} className={i % 2 ? "bg-ink-50" : ""}><th className="w-1/3 border-b border-ink-100 px-4 py-3 text-start font-bold uppercase tracking-wide text-ink-900">{k}</th><td className="border-b border-ink-100 px-4 py-3 text-ink-700">{v}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-700"><FileText size={16} className="text-brand-500" /> {t.l("Fiche technique et fiche de données de sécurité disponibles sur", "البطاقة التقنية وبطاقة بيانات السلامة متوفّرتان عند")} <Link href="/contact" className="font-semibold text-brand-500 hover:underline">{t.l("simple demande", "الطلب")}</Link>.</p>
      </section>

      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-7xl px-4">
          <h2 className="font-display text-2xl font-bold uppercase text-ink-900">{t.l("Dans la même gamme", "من نفس الصنف")}</h2>
          <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">{related.map((r) => <ProductCard key={r._id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
