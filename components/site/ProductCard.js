"use client";
import Link from "next/link";
import { ShoppingCart, Check } from "lucide-react";
import { useState } from "react";
import ProductVisual from "../ProductVisual";
import { useCart } from "./Cart";
import { useLang } from "../account/Lang";

export default function ProductCard({ p }) {
  const { t } = useLang();
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const out = p.stock <= 0;
  return (
    <div className="group flex flex-col border border-ink-100 bg-white transition hover:border-brand-500">
      <Link href={`/produits/${p.slug}`} className="relative block aspect-square bg-ink-50 p-6">
        <ProductVisual product={p} />
        {out && <span className="absolute start-0 top-3 bg-ink-900 px-2 py-1 text-[10px] font-bold uppercase text-white">{t.l("Rupture", "نفدت الكمية")}</span>}
      </Link>
      <div className="flex flex-1 flex-col border-t border-ink-100 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-brand-500">{t.cat(p.category)}</p>
        <Link href={`/produits/${p.slug}`} className="mt-1 line-clamp-2 font-display text-lg font-bold uppercase leading-tight text-ink-900 group-hover:text-brand-500"><bdi>{p.name}</bdi></Link>
        <p className="mt-1 line-clamp-1 text-xs text-ink-700/70">{[t.type(p.type), p.specs].filter(Boolean).join(" · ")}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <p className="font-display text-2xl font-bold text-ink-900">{t.money(p.price)}</p>
            {p.volume > 1 && p.unit === "L" && <p className="text-[11px] text-ink-700/60">{t.money(p.price / p.volume)} {t.l("/ L TTC", "للتر")}</p>}
          </div>
          <button
            disabled={out}
            onClick={() => { add(p); setAdded(true); setTimeout(() => setAdded(false), 1500); }}
            className={`flex h-10 w-10 items-center justify-center text-white transition disabled:opacity-30 ${added ? "bg-green-600" : "bg-ink-900 hover:bg-brand-500"}`}
            title={t.l("Ajouter au panier", "أضف إلى السلة")}
          >
            {added ? <Check size={18} /> : <ShoppingCart size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
