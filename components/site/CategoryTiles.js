import Link from "next/link";
import { Car, Truck, Bike, Cog, Forklift, Factory, Tractor, Wrench, Droplets, BookOpen, Fuel, Search } from "lucide-react";
import { categoryImage } from "@/lib/images";
import { makeT } from "@/lib/i18n";

const ICONS = {
  "huiles-moteur-essence": Car, "huiles-moteur-diesel": Fuel, "poids-lourds": Truck, moto: Bike, transmission: Cog,
  hydraulique: Forklift, industrie: Factory, agricole: Tractor, graisses: Wrench, "liquides-techniques": Droplets,
};

export default function CategoryTiles({ categories, withCatalog = true, t = makeT("fr") }) {
  const list = categories.slice(0, 10);
  // sur mobile (2 colonnes), la dernière tuile prend toute la largeur si le nombre est impair : pas de case vide
  const oddMobile = (list.length + (withCatalog ? 2 : 0)) % 2 === 1;
  return (
    <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
      {list.map((c) => {
        const I = ICONS[c.slug] || Droplets;
        return (
          <Link key={c._id} href={`/produits?category=${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden bg-ink-900 lg:aspect-square">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={categoryImage(c)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover grayscale transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-brand-600 mix-blend-multiply opacity-80 transition group-hover:opacity-95" />
            <div className="absolute inset-0 bg-ink-950/30" />
            <div className="relative flex h-full flex-col items-center justify-center p-4 text-center text-white">
              <I size={40} strokeWidth={1.4} />
              <p className="mt-3 font-display text-lg font-bold uppercase leading-tight tracking-wide md:text-xl">{t.cat(c)}</p>
              <span className="mt-2 h-[2px] w-0 bg-white transition-all duration-300 group-hover:w-12" />
            </div>
          </Link>
        );
      })}
      {withCatalog && (
        <Link href="/preconisation" className="group relative flex aspect-[4/3] flex-col items-center justify-center bg-ink-900 p-4 text-center text-white transition hover:bg-ink-800 lg:aspect-square">
          <Search size={40} strokeWidth={1.4} className="text-brand-500" />
          <p className="mt-3 font-display text-lg font-bold uppercase leading-tight tracking-wide md:text-xl">{t.l("Choisir son lubrifiant", "اختر زيتك")}</p>
        </Link>
      )}
      {withCatalog && (
        <Link href="/produits" className={`group relative flex ${oddMobile ? "col-span-2 aspect-[8/3] md:col-span-1 md:aspect-[4/3]" : "aspect-[4/3]"} flex-col items-center justify-center bg-brand-500 p-4 text-center text-white transition hover:bg-brand-600 lg:aspect-square`}>
          <BookOpen size={40} strokeWidth={1.4} />
          <p className="mt-3 font-display text-lg font-bold uppercase leading-tight tracking-wide md:text-xl">{t.l("Tout le catalogue", "كلّ المنتجات")}</p>
        </Link>
      )}
    </section>
  );
}
