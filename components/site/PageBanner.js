import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";

export default async function PageBanner({ title, subtitle, image = IMG.engine, crumbs = [] }) {
  const t = await getT();
  return (
    <section className="relative overflow-hidden bg-ink-900">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="absolute inset-0 bg-ink-950/40" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 md:py-20">
        <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs font-semibold uppercase tracking-wider text-white/60">
          <Link href="/" className="hover:text-white">{t.l("Accueil", "الرئيسية")}</Link>
          {crumbs.map(([href, label]) => (
            <span key={label} className="flex items-center gap-1"><ChevronRight size={12} className="rtl:rotate-180" />{href ? <Link href={href} className="hover:text-white">{label}</Link> : <span className="text-white">{label}</span>}</span>
          ))}
        </nav>
        <h1 className="font-display text-4xl font-bold uppercase leading-none text-white md:text-6xl">{title}</h1>
        <span className="mt-4 block h-[3px] w-16 bg-brand-500" />
        {subtitle && <p className="mt-4 max-w-2xl text-white/80">{subtitle}</p>}
      </div>
    </section>
  );
}
