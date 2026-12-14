"use client";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/components/site/Cart";
import { useFetch } from "@/lib/client";
import ProductVisual from "@/components/ProductVisual";
import { useLang } from "@/components/account/Lang";

export default function Page() {
  const { t } = useLang();
  const money = t.money;
  const { items, setQty, remove, subtotal, ready } = useCart();
  const { data } = useFetch("/api/settings");
  const s = data?.item;
  const fee = s ? (subtotal >= s.freeDeliveryFrom ? 0 : s.deliveryFee) : 0;
  if (!ready) return null;
  if (!items.length)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <ShoppingBag className="mx-auto text-slate-300" size={64} />
        <h1 className="mt-4 text-2xl font-bold">{t.l("Votre panier est vide", "سلّتك فارغة")}</h1>
        <Link href="/produits" className="btn-primary mt-6">{t.l("Découvrir nos produits", "اكتشف منتجاتنا")}</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 h-section">{t.l("Mon panier", "سلّتي")}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="card divide-y divide-slate-100">
          {items.map((i) => (
            <div key={i._id} className="flex items-center gap-4 p-4">
              <div className="h-20 w-20 shrink-0 bg-slate-50 p-2"><ProductVisual product={i} /></div>
              <div className="min-w-0 flex-1">
                <Link href={`/produits/${i.slug}`} className="font-bold text-ink-900 hover:text-brand-600" dir="ltr">{i.name}</Link>
                <p className="text-sm text-slate-500">{money(i.price)} / {t.l("unité", "الوحدة")}</p>
              </div>
              <div className="flex items-center border border-slate-300">
                <button className="p-2" onClick={() => setQty(i._id, i.qty - 1)}><Minus size={14} /></button>
                <span className="w-8 text-center text-sm font-bold">{i.qty}</span>
                <button className="p-2" onClick={() => setQty(i._id, i.qty + 1)}><Plus size={14} /></button>
              </div>
              <p className="w-28 text-end font-bold tabular-nums">{money(i.qty * i.price)}</p>
              <button className="p-2 text-slate-400 hover:text-red-600" onClick={() => remove(i._id)}><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div className="card h-fit p-6">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>{t("subtotal")}</span><b>{money(subtotal)}</b></div>
            <div className="flex justify-between"><span>{t("delivery")}</span><b>{fee ? money(fee) : t("free")}</b></div>
            {s && fee > 0 && <p className="rounded bg-brand-50 p-2 text-xs text-brand-800">{t.l(`Plus que ${money(s.freeDeliveryFrom - subtotal)} pour la livraison offerte !`, `بقي ${money(s.freeDeliveryFrom - subtotal)} للحصول على التوصيل المجاني!`)}</p>}
            <div className="flex justify-between border-t pt-3 text-lg"><span className="font-bold">{t.l("Total TTC", "المجموع شامل الأداءات")}</span><b className="text-brand-600">{money(subtotal + fee)}</b></div>
          </div>
          <Link href="/commande" className="btn-primary mt-6 w-full py-3 text-base">{t.l("Passer la commande", "إتمام الطلب")} <ArrowRight size={18} className="rtl:rotate-180" /></Link>
          <Link href="/produits" className="mt-3 block text-center text-sm text-slate-500 hover:text-brand-600">{t.l("Continuer mes achats", "مواصلة التسوّق")}</Link>
        </div>
      </div>
    </div>
  );
}
