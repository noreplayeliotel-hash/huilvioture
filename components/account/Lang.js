"use client";
import { createContext, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LANGS, LANG_COOKIE, makeT } from "@/lib/i18n";

const Ctx = createContext({ lang: "fr", t: makeT("fr"), setLang: () => {} });
export const useLang = () => useContext(Ctx);

// Langue de l'espace client, mémorisée 1 an dans un cookie (lu côté serveur : pas de clignotement)
export function LangProvider({ initial = "fr", children, className = "" }) {
  const router = useRouter();
  const [lang, setL] = useState(initial === "ar" ? "ar" : "fr");
  const setLang = (l) => {
    setL(l);
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh(); // les pages rendues côté serveur se mettent à jour
  };
  const value = useMemo(() => ({ lang, setLang, t: makeT(lang) }), [lang]);
  return (
    <Ctx.Provider value={value}>
      <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} className={`${lang === "ar" ? "font-ar" : ""} ${className}`}>{children}</div>
    </Ctx.Provider>
  );
}

export function LangSwitch({ dark = false, compact = false }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`inline-flex items-center gap-1 border p-0.5 text-sm ${dark ? "border-white/20" : "border-ink-100"}`}>
      {!compact && <Languages size={15} className={`mx-1.5 ${dark ? "text-white/50" : "text-slate-400"}`} />}
      {Object.entries(LANGS).map(([k, l]) => (
        <button key={k} type="button" onClick={() => setLang(k)}
          className={`${compact ? "px-2 py-0.5 text-xs" : "px-2.5 py-1"} font-semibold transition ${lang === k ? "bg-brand-500 text-white" : dark ? "text-white/70 hover:text-white" : "text-slate-600 hover:text-ink-900"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}
