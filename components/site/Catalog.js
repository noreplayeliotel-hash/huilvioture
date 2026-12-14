"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { categoryImage, IMG } from "@/lib/images";
import { Loading } from "../ui";
import ProductCard from "./ProductCard";
import BannerSlideshow from "./BannerSlideshow";
import { useLang } from "../account/Lang";

const VISC = ["0W20", "5W30", "5W40", "10W40", "15W40", "20W50", "80W90", "85W140"];

export default function Catalog({ initial }) {
  const { t } = useLang();
  const [f, setF] = useState(initial);
  const { data: cats } = useFetch("/api/categories");
  const { data, loading } = useFetch("/api/products" + qs({ ...f, public: 1 }));
  const items = data?.items || [];
  const current = cats?.items?.find((c) => c.slug === f.category);
  const set = (k, v) => {
    const n = { ...f, [k]: v };
    setF(n);
    window.history.replaceState(null, "", "/produits" + qs(n));
  };
  return (
    <>
      <section className="relative overflow-hidden bg-ink-900">
        <BannerSlideshow images={current ? (current.images?.length ? current.images : [categoryImage(current)]) : [IMG.barrels]} />
        <div className="relative mx-auto max-w-7xl px-4 py-14 md:py-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/60">{t.l("Accueil", "الرئيسية")} / {t.l("Produits", "المنتجات")}{current ? ` / ${t.cat(current)}` : ""}</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase text-white md:text-6xl">{current ? t.cat(current) : t.l("Nos produits", "منتجاتنا")}</h1>
          <span className="mt-4 block h-[3px] w-16 bg-brand-500" />
          <p className="mt-4 max-w-2xl text-white/80">{(current && t.catDesc(current)) || t.l("Huiles moteur, transmission, hydrauliques, graisses et liquides techniques, du bidon de 1 L au fût de 208 L.", "زيوت المحرّكات وناقل الحركة والزيوت الهيدروليكية والشحوم والسوائل التقنية، من علبة لتر واحد إلى برميل 208 لترات.")}</p>
        </div>
      </section>

      <div className="border-b border-ink-100 bg-white">
        <div className="mx-auto flex max-w-7xl gap-0 overflow-x-auto px-4">
          <button onClick={() => set("category", "")} className={`whitespace-nowrap border-b-[3px] px-4 py-4 text-[13px] font-bold uppercase tracking-wide ${!f.category ? "border-brand-500 text-brand-500" : "border-transparent text-ink-900 hover:text-brand-500"}`}>{t.l("Toutes les gammes", "كلّ الأصناف")}</button>
          {(cats?.items || []).map((c) => (
            <button key={c._id} onClick={() => set("category", c.slug)} className={`whitespace-nowrap border-b-[3px] px-4 py-4 text-[13px] font-bold uppercase tracking-wide ${f.category === c.slug ? "border-brand-500 text-brand-500" : "border-transparent text-ink-900 hover:text-brand-500"}`}>{t.cat(c)}</button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div className="relative min-w-64 flex-1 md:max-w-sm">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-700/50" />
            <input className="input py-2.5 ps-9" placeholder={t.l("Nom, viscosité, norme…", "الاسم، اللزوجة، المعيار…")} value={f.q} onChange={(e) => set("q", e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1">
            {VISC.map((v) => (
              <button key={v} onClick={() => set("viscosity", f.viscosity === v ? "" : v)} className={`border px-3 py-2 text-xs font-bold ${f.viscosity === v ? "border-brand-500 bg-brand-500 text-white" : "border-ink-200 bg-white text-ink-900 hover:border-ink-900"}`}>{v}</button>
            ))}
          </div>
          <select className="input ms-auto w-auto py-2.5" value={f.sort} onChange={(e) => set("sort", e.target.value)}>
            <option value="">{t.l("Trier : pertinence", "الترتيب: الأنسب")}</option>
            <option value="price_asc">{t.l("Prix croissant", "السعر تصاعدياً")}</option>
            <option value="price_desc">{t.l("Prix décroissant", "السعر تنازلياً")}</option>
            <option value="name">{t.l("Nom A → Z", "الاسم أ ← ي")}</option>
          </select>
        </div>
        {(f.q || f.viscosity) && (
          <div className="mb-6 flex flex-wrap gap-2 text-sm">
            {f.q && <button onClick={() => set("q", "")} className="flex items-center gap-1 bg-ink-100 px-3 py-1">« {f.q} » <X size={14} /></button>}
            {f.viscosity && <button onClick={() => set("viscosity", "")} className="flex items-center gap-1 bg-ink-100 px-3 py-1">{f.viscosity} <X size={14} /></button>}
          </div>
        )}
        <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-700">{items.length} {t.l("produit(s)", "منتج")}</p>
        {loading && !data ? <Loading /> : items.length === 0 ? (
          <div className="border border-dashed border-ink-200 py-16 text-center text-ink-700">{t.l("Aucun produit ne correspond à votre recherche.", "لا يوجد منتج يطابق بحثك.")}</div>
        ) : (
          <div className={`grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 ${loading ? "opacity-60" : ""}`}>
            {items.map((p) => <ProductCard key={p._id} p={p} />)}
          </div>
        )}
      </div>
    </>
  );
}
