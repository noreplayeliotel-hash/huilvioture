"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingCart, Phone, Menu, X, User, Search, Mail } from "lucide-react";
import { useCart } from "./Cart";
import Logo from "./Logo";
import { LangSwitch, useLang } from "../account/Lang";

export default function Header({ settings, session }) {
  const { t, lang, setLang } = useLang();
  const { count } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const account = session ? { admin: "/admin", commercial: "/commercial", livreur: "/livreur", magasinier: "/magasin", client: "/compte" }[session.role] : "/connexion";
  const active = (h) => pathname === h || pathname.startsWith(h + "/");
  const LINKS = [
    { href: "/a-propos", label: t.l("Présentation", "من نحن") },
    { href: "/produits", label: t.l("Nos produits", "منتجاتنا") },
    { href: "/preconisation", label: t.l("Choisir son lubrifiant", "اختر زيتك") },
    { href: "/professionnels", label: t.l("Professionnels", "المهنيون") },
    { href: "/conseils", label: t.l("Conseils", "نصائح") },
    { href: "/contact", label: t.l("Nous contacter", "اتصل بنا") },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#e8e8e6]">
        <div className="hidden bg-ink-900 text-[12px] text-white/70 md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
            <span className="flex items-center gap-5">
              <a href={`tel:${settings.phone}`} dir="ltr" className="flex items-center gap-1.5 hover:text-white"><Phone size={12} /> {settings.phone}</a>
              <a href={`mailto:${settings.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail size={12} /> {settings.email}</a>
            </span>
            <span className="flex items-center gap-5">
              <Link href="/suivi" className="hover:text-white">{t.l("Suivre ma commande", "تتبّع طلبي")}</Link>
              {session ? <Link href={account} className="hover:text-white">{t.l("Mon espace", "فضائي")}</Link> : (<><Link href="/connexion" className="hover:text-white">{t("clientSpace")}</Link><Link href="/equipe" className="hover:text-white">{t("staffSpace")}</Link></>)}
              <LangSwitch dark compact />
            </span>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6 sm:py-4">
          <Link href="/" className="min-w-0 shrink" aria-label={t.l("Accueil", "الرئيسية")}><Logo name={settings.companyName} tagline={[t.l("Lubrifiants", "زيوت ومواد تشحيم"), t.l("& fluides auto", "وسوائل السيارات")]} /></Link>
          <nav className="ms-auto hidden items-center xl:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={`relative whitespace-nowrap px-3 py-2 text-[13px] font-bold uppercase tracking-wide transition ${active(l.href) ? "text-brand-500" : "text-ink-900 hover:text-brand-500"}`}>
                {l.label}
                {active(l.href) && <span className="absolute inset-x-3 -bottom-[17px] h-[3px] bg-brand-500" />}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex shrink-0 items-center xl:ms-2">
            {/* mobile : un seul bouton pour passer à l’autre langue */}
            <button type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} className="me-1 border border-ink-100 px-2 py-1 text-xs font-bold text-ink-900 hover:border-brand-500 hover:text-brand-500 md:hidden" aria-label={t.l("Changer de langue", "تغيير اللغة")}>{lang === "ar" ? "FR" : "عربي"}</button>
            <button onClick={() => setSearch(!search)} className="p-1.5 text-ink-900 hover:text-brand-500 sm:p-2" aria-label={t.l("Rechercher", "بحث")}><Search size={20} /></button>
            <Link href={account} className="p-1.5 text-ink-900 hover:text-brand-500 sm:p-2" aria-label={t.l("Mon compte", "حسابي")}><User size={20} /></Link>
            <Link href="/panier" className="relative p-1.5 text-ink-900 sm:p-2 hover:text-brand-500" aria-label={t.l("Panier", "السلة")}>
              <ShoppingCart size={20} />
              {count > 0 && <span className="absolute end-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center bg-brand-500 px-1 text-[10px] font-bold text-white">{count}</span>}
            </Link>
            <button className="p-1.5 xl:hidden sm:p-2" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {search && (
          <form className="border-t border-ink-100 bg-ink-50" onSubmit={(e) => { e.preventDefault(); setSearch(false); router.push(`/produits?q=${encodeURIComponent(q)}`); }}>
            <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
              <Search size={18} className="text-ink-700" />
              <input autoFocus className="flex-1 bg-transparent text-lg outline-none" placeholder={t.l("Rechercher un produit : 5W30, 15W40, graisse, liquide de frein…", "ابحث عن منتج: 5W30، 15W40، شحم، سائل فرامل…")} value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn-primary">{t.l("Rechercher", "بحث")}</button>
            </div>
          </form>
        )}
        {open && (
          <nav className="border-t border-ink-100 px-4 py-2 xl:hidden">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-ink-100 py-3 text-sm font-bold uppercase tracking-wide text-ink-900">{l.label}</Link>
            ))}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 text-sm text-ink-700 md:hidden">
              <Link href="/suivi" onClick={() => setOpen(false)}>{t.l("Suivre ma commande", "تتبّع طلبي")}</Link>
              {!session && <Link href="/equipe" onClick={() => setOpen(false)}>{t("staffSpace")}</Link>}
              <a href={`tel:${settings.phone}`} dir="ltr" className="flex items-center gap-1.5"><Phone size={14} /> {settings.phone}</a>
              <span className="ms-auto"><LangSwitch compact /></span>
            </div>
          </nav>
        )}
      </header>
      {pathname !== "/preconisation" && (
        <Link href="/preconisation" className="fixed end-0 top-1/2 z-30 hidden w-[74px] -translate-y-1/2 flex-col items-center gap-1 bg-brand-500 px-2 py-4 text-center text-[10px] font-bold uppercase leading-tight text-white shadow-lg transition hover:bg-brand-600 md:flex">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" /></svg>
          {t.l("Choisir votre lubrifiant", "اختر زيت محرّكك")}
        </Link>
      )}
    </>
  );
}
