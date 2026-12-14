"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductVisual from "../ProductVisual";
import { useLang } from "../account/Lang";

export default function ProductGallery({ product }) {
  const { t } = useLang();
  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const [i, setI] = useState(0);
  if (images.length <= 1)
    return <div className="flex aspect-square items-center justify-center border border-ink-100 bg-ink-50 p-14"><ProductVisual product={product} /></div>;
  const go = (d) => setI((x) => (x + d + images.length) % images.length);
  return (
    <div>
      <div className="group relative flex aspect-square items-center justify-center border border-ink-100 bg-ink-50 p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i]} alt={`${product.name} — image ${i + 1}`} className="h-full w-full object-contain" />
        <button onClick={() => go(-1)} aria-label={t.l("Image précédente", "الصورة السابقة")} className="absolute start-0 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center bg-ink-900/70 text-white opacity-0 transition hover:bg-brand-500 group-hover:opacity-100"><ChevronLeft size={20} className="rtl:rotate-180" /></button>
        <button onClick={() => go(1)} aria-label={t.l("Image suivante", "الصورة التالية")} className="absolute end-0 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center bg-ink-900/70 text-white opacity-0 transition hover:bg-brand-500 group-hover:opacity-100"><ChevronRight size={20} className="rtl:rotate-180" /></button>
        <span className="absolute bottom-3 end-3 bg-ink-900/70 px-2 py-0.5 text-xs font-semibold text-white">{i + 1} / {images.length}</span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {images.map((url, k) => (
          <button key={url} onClick={() => setI(k)} className={`aspect-square border-2 bg-ink-50 p-1 ${k === i ? "border-brand-500" : "border-transparent hover:border-ink-200"}`} aria-label={`${t.l("Image", "صورة")} ${k + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}
