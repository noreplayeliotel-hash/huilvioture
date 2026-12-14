"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Car, Fuel, Truck, Bike, Tractor, Factory, Forklift, Cog } from "lucide-react";
import { useLang } from "../account/Lang";

const VEHICLES = [
  ["huiles-moteur-essence", ["Voiture essence", "سيارة بنزين"], Car], ["huiles-moteur-diesel", ["Voiture diesel", "سيارة ديزل"], Fuel], ["poids-lourds", ["Camion / bus", "شاحنة / حافلة"], Truck],
  ["moto", ["Moto / scooter", "دراجة نارية / سكوتر"], Bike], ["agricole", ["Tracteur", "جرّار"], Tractor], ["hydraulique", ["Engin de chantier", "آلية أشغال"], Forklift],
  ["transmission", ["Boîte / pont", "علبة سرعة / جسر"], Cog], ["industrie", ["Machine industrielle", "ماكينة صناعية"], Factory],
];
const VISC = ["0W20", "5W30", "5W40", "10W40", "15W40", "20W50", "80W90", "85W140"];

export default function OilFinder() {
  const { t } = useLang();
  const router = useRouter();
  const [cat, setCat] = useState("");
  const [visc, setVisc] = useState("");
  return (
    <div className="border border-ink-100 bg-white p-6 md:p-10">
      <p className="font-display text-xl font-bold uppercase text-ink-900"><span className="text-brand-500">1.</span> {t.l("Votre véhicule ou équipement", "عربتك أو معدّاتك")}</p>
      <div className="mt-4 grid grid-cols-2 gap-px bg-ink-100 md:grid-cols-4">
        {VEHICLES.map(([v, l, I]) => (
          <button key={v} onClick={() => setCat(v)} className={`flex flex-col items-center gap-2 p-5 text-sm font-bold uppercase transition ${cat === v ? "bg-brand-500 text-white" : "bg-white text-ink-900 hover:bg-ink-50"}`}>
            <I size={30} strokeWidth={1.4} /> {t.l(...l)}
          </button>
        ))}
      </div>
      <p className="mt-8 font-display text-xl font-bold uppercase text-ink-900"><span className="text-brand-500">2.</span> {t.l("Viscosité préconisée", "اللزوجة الموصى بها")} <span className="text-sm font-medium normal-case text-ink-700/60">({t.l("facultatif", "اختياري")})</span></p>
      <div className="mt-4 flex flex-wrap gap-2">
        {VISC.map((v) => (
          <button key={v} onClick={() => setVisc(visc === v ? "" : v)} className={`border px-4 py-2 text-sm font-bold ${visc === v ? "border-brand-500 bg-brand-500 text-white" : "border-ink-200 text-ink-900 hover:border-ink-900"}`}>{v}</button>
        ))}
      </div>
      <button className="btn-primary mt-10 w-full py-4 text-base uppercase tracking-wide" onClick={() => router.push(`/produits?${new URLSearchParams({ ...(cat && { category: cat }), ...(visc && { viscosity: visc }) })}`)}>
        <Search size={18} /> {t.l("Voir les produits compatibles", "عرض المنتجات المناسبة")}
      </button>
      <p className="mt-4 text-center text-sm text-ink-700/70">{t.l("Un doute ? Appelez nos conseillers : ils vous orientent gratuitement.", "لديك شكّ؟ اتّصل بمستشارينا: يرشدونك مجاناً.")}</p>
    </div>
  );
}
