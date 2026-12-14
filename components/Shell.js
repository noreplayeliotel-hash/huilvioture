"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, Globe, LogOut, Menu, Search, Plus, UserCircle, ChevronDown, X } from "lucide-react";
import { NAV, QUICK, ALERT_TEXT } from "./nav";
import { ROLES } from "@/lib/constants";
import Wordmark from "./Wordmark";
import CommandPalette from "./shell/CommandPalette";

const SAME_PAGE = { promisesToday: "overdue", expiringQuotes: "openQuotes" };
const URGENT = ["lowStock", "overdue", "promisesToday", "unassigned"];

function useOutside(ref, cb) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, cb]);
}

export default function Shell({ user, area, children, accent = "bg-brand-500" }) {
  const { title, items: nav } = NAV[area];
  const quick = QUICK[area] || [];
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState({});
  const [palette, setPalette] = useState(false);
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const bellRef = useRef(null);
  const menuRef = useRef(null);
  useOutside(bellRef, () => setBell(false));
  useOutside(menuRef, () => setMenu(false));

  // Pastilles + notifications, rafraîchies toutes les 60 s
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/alerts").then((r) => (r.ok ? r.json() : {})).then((d) => alive && setAlerts(d || {})).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [pathname]);

  // Ctrl / ⌘ + K : recherche globale
  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((x) => !x); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/equipe");
    router.refresh();
  };

  const links = nav.filter((i) => i.href);
  const activeHref = links
    .filter((i) => pathname === i.href || (i.href !== links[0].href && pathname.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const current = links.find((i) => i.href === activeHref);
  const profile = links.find((i) => i.href.endsWith("/profil"));

  const notifs = Object.entries(ALERT_TEXT)
    .filter(([k]) => alerts[k] > 0)
    .map(([k, txt]) => ({ key: k, text: txt(alerts[k]), href: links.find((i) => i.badge === (SAME_PAGE[k] || k))?.href, urgent: URGENT.includes(k) }))
    .filter((n) => n.href);
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const Sidebar = (
    <aside className="flex h-full w-64 flex-col bg-ink-950 text-slate-400">
      <div className="px-5 pb-4 pt-5">
        <Link href={links[0].href} className="block"><Wordmark light /></Link>
        <span className="mt-3 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
          <span className={`h-2 w-2 ${accent}`} />{title}
        </span>
      </div>
      <button onClick={() => setPalette(true)} className="mx-3 mb-2 flex items-center gap-2 border border-white/10 bg-white/5 px-3 py-2 text-left text-sm text-slate-400 transition hover:border-white/20 hover:text-white">
        <Search size={15} /> <span className="flex-1">Rechercher…</span>
        <kbd className="text-[10px] text-slate-500">⌘K</kbd>
      </button>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {nav.map((item) =>
          item.section ? (
            <p key={item.section} className="px-3 pb-1.5 pt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">{item.section}</p>
          ) : (
            <Link key={item.href} href={item.href}
              className={`group relative flex items-center gap-3 px-3 py-2 text-[13px] font-medium transition ${
                item.href === activeHref ? "bg-white/[0.07] text-white" : "hover:bg-white/[0.04] hover:text-white"
              }`}>
              {item.href === activeHref && <span className="absolute inset-y-1 left-0 w-[3px] bg-brand-500" />}
              <item.icon size={17} className={item.href === activeHref ? "text-brand-400" : "text-slate-500 group-hover:text-slate-300"} />
              <span className="flex-1">{item.label}</span>
              {item.badge && alerts[item.badge] > 0 && (
                <span className={`min-w-5 px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white ${item.tone === "red" ? "bg-red-500" : "bg-brand-500"}`}>{alerts[item.badge]}</span>
              )}
            </Link>
          )
        )}
      </nav>
      <div className="border-t border-white/10 px-5 py-3 text-[11px] text-slate-600">LubriPlus · gestion commerciale</div>
    </aside>
  );

  return (
    <div className="min-h-screen lg:flex">
      <div className="no-print fixed inset-y-0 left-0 z-40 hidden lg:block">{Sidebar}</div>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="relative h-full">
            {Sidebar}
            <button onClick={() => setOpen(false)} className="absolute right-2 top-4 p-1 text-white/60" aria-label="Fermer"><X size={20} /></button>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="min-w-0 flex-1 lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-ink-100 bg-white/95 px-4 backdrop-blur md:gap-3 md:px-6">
          <button onClick={() => setOpen(true)} className="p-1.5 hover:bg-slate-100 lg:hidden" aria-label="Menu"><Menu size={22} /></button>
          <div className="min-w-0 flex-1">
            <p className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">{title}</p>
            <p className="truncate font-display text-lg font-bold uppercase leading-tight tracking-wide text-ink-900">{current?.label || title}</p>
          </div>
          <span className="hidden text-xs capitalize text-slate-400 xl:block">{today}</span>
          <button onClick={() => setPalette(true)} className="hidden items-center gap-2 border border-slate-200 px-3 py-2 text-sm text-slate-400 hover:border-slate-300 md:flex">
            <Search size={15} /> Rechercher <kbd className="ml-4 text-[10px]">⌘K</kbd>
          </button>
          <button onClick={() => setPalette(true)} className="p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Rechercher"><Search size={19} /></button>
          {quick.map((q) => (
            <Link key={q.href} href={q.href} className="btn-primary hidden px-3 sm:inline-flex"><Plus size={15} /> {q.label}</Link>
          ))}

          <div className="relative" ref={bellRef}>
            <button onClick={() => setBell(!bell)} className="relative p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
              <Bell size={19} />
              {notifs.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-red-500 px-1 text-[9px] font-bold text-white">{notifs.length}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 top-12 w-80 border border-ink-100 bg-white shadow-xl">
                <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-widest text-slate-500">À traiter</p>
                {notifs.length === 0 ? <p className="px-4 py-6 text-center text-sm text-slate-400">Tout est à jour ✓</p> : notifs.map((n) => (
                  <Link key={n.key} href={n.href} onClick={() => setBell(false)} className="flex items-start gap-3 border-b border-slate-50 px-4 py-3 text-sm hover:bg-brand-50/50">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 ${n.urgent ? "bg-red-500" : "bg-brand-500"}`} />
                    <span className="text-slate-700">{n.text}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 py-1 pl-1 pr-2 hover:bg-slate-100">
              <span className={`flex h-9 w-9 items-center justify-center font-display text-base font-bold text-white ${accent}`}>{user?.name?.[0]?.toUpperCase()}</span>
              <span className="hidden text-left md:block">
                <span className="block max-w-36 truncate text-sm font-semibold text-ink-900">{user?.name}</span>
                <span className="block text-[11px] text-slate-500">{ROLES[user?.role]}</span>
              </span>
              <ChevronDown size={14} className="hidden text-slate-400 md:block" />
            </button>
            {menu && (
              <div className="absolute right-0 top-12 w-56 border border-ink-100 bg-white py-1 text-sm shadow-xl">
                <div className="border-b border-slate-100 px-4 py-2 md:hidden"><p className="font-semibold">{user?.name}</p><p className="text-xs text-slate-500">{ROLES[user?.role]}</p></div>
                {profile && <Link href={profile.href} onClick={() => setMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50"><UserCircle size={15} /> Mon profil</Link>}
                <Link href="/" className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50"><Globe size={15} /> Voir le site</Link>
                <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50"><LogOut size={15} /> Déconnexion</button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-6 lg:p-8">{children}</main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} nav={links} />
    </div>
  );
}
