"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "./Cart";
import { useToast } from "../Toast";
import { useLang } from "../account/Lang";

export default function AddToCart({ product }) {
  const { t } = useLang();
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const out = product.stock <= 0;
  return (
    <div className="mt-6 flex flex-wrap items-stretch gap-3">
      <div className="flex items-center border border-ink-200 bg-white">
        <button className="px-3 py-3 disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty(qty - 1)} aria-label="-"><Minus size={16} /></button>
        <span className="w-10 text-center font-bold">{qty}</span>
        <button className="px-3 py-3 disabled:opacity-30" disabled={qty >= product.stock} onClick={() => setQty(qty + 1)} aria-label="+"><Plus size={16} /></button>
      </div>
      <button className="btn-primary px-6 uppercase tracking-wide" disabled={out} onClick={() => { add(product, qty); toast(t.l(`${product.name} ajouté au panier`, `أُضيف ${product.name} إلى السلة`)); }}>
        <ShoppingCart size={18} /> {t.l("Ajouter au panier", "أضف إلى السلة")}
      </button>
      <button className="btn-dark px-6 uppercase tracking-wide" disabled={out} onClick={() => { add(product, qty); router.push("/commande"); }}>{t.l("Commander", "اطلب الآن")}</button>
    </div>
  );
}
