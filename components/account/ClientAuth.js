"use client";
import { useState } from "react";
import Link from "next/link";
import { LogIn, UserPlus, ShoppingCart, Truck, FileText, BadgePercent, ArrowLeft, Lock, Phone } from "lucide-react";
import { api } from "@/lib/client";
import { IMG } from "@/lib/images";
import { CITIES, CUSTOMER_TYPES } from "@/lib/constants";
import { Spinner } from "@/components/ui";
import Logo from "@/components/site/Logo";
import { LangProvider, LangSwitch, useLang } from "./Lang";

export default function ClientAuth(props) {
  return (
    <LangProvider initial={props.lang}>
      <Inner {...props} />
    </LangProvider>
  );
}

function Inner({ mode, next, phone }) {
  const { t } = useLang();
  const isLogin = mode === "login";
  const BENEFITS = [[ShoppingCart, "b1"], [Truck, "b2"], [FileText, "b3"], [BadgePercent, "b4"]];
  return (
    <div className="grid min-h-screen bg-ink-950 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.garage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" dir="ltr" className="self-start"><Logo light tagline /></Link>
          <div>
            <p className="kicker">{t("clientSpace")}</p>
            <h1 className="mt-3 max-w-lg font-display text-6xl font-bold uppercase leading-none text-white">{t("clientSpace")}</h1>
            <span className="mt-5 block h-[3px] w-16 bg-brand-500" />
            <p className="mt-5 max-w-md text-white/70">{t("heroText")}</p>
            <div className="mt-10 grid max-w-xl grid-cols-2 gap-px bg-white/10">
              {BENEFITS.map(([I, k]) => (
                <div key={k} className="bg-ink-950/80 p-5">
                  <I size={24} strokeWidth={1.5} className="text-brand-500" />
                  <p className="mt-3 font-display text-lg font-bold uppercase text-white">{t(k)}</p>
                  <p className="text-xs text-white/50">{t(k + "d")}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-2 text-xs text-white/40"><Phone size={12} /> {t("forgot")} <span dir="ltr">{phone}</span></p>
        </div>
      </div>

      <div className="flex flex-col bg-white px-6 py-8">
        <div className="flex items-center justify-between">
          <Link href="/" dir="ltr" className="lg:invisible"><Logo tagline={false} /></Link>
          <LangSwitch />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className={`w-full ${isLogin ? "max-w-sm" : "max-w-lg"}`}>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-500"><Lock size={14} /> {t("secure")}</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase text-ink-900">{isLogin ? t("loginTitle") : t("registerTitle")}</h2>
            <p className="mt-1 text-sm text-ink-700/70">{isLogin ? t("loginSub") : t("registerSub")}</p>
            {isLogin ? <LoginForm next={next} /> : <RegisterForm />}
            <p className="mt-6 text-sm text-slate-500">
              {isLogin ? t("noAccount") : t("haveAccount")}{" "}
              <Link href={isLogin ? "/inscription" : "/connexion"} className="font-semibold text-brand-600 hover:underline">{isLogin ? t("createAccount") : t("login")}</Link>
            </p>
            <div className="mt-10 flex justify-between border-t border-ink-100 pt-5 text-sm">
              <Link href="/" className="flex items-center gap-1 text-ink-700 hover:text-brand-500"><ArrowLeft size={14} className="rtl:rotate-180" /> {t("backSite")}</Link>
              <Link href="/equipe" className="text-ink-700/70 hover:text-brand-500">{t("staffQ")} <b>{t("staffSpace")}</b></Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Input({ label, ...p }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input py-3" {...p} />
    </label>
  );
}

function LoginForm({ next }) {
  const { t } = useLang();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="mt-8 space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      try {
        const r = await api("/api/auth/login", { method: "POST", body: { ...f, space: "client" } });
        window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : r.redirect;
      } catch (x) { setErr(t.error(x.message)); setBusy(false); }
    }}>
      <Input label={t("email")} type="email" dir="ltr" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <Input label={t("password")} type="password" dir="ltr" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {err && <p className="border-s-4 border-red-500 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <button className="btn-primary w-full py-3.5 uppercase tracking-wide" disabled={busy}>{busy ? <Spinner /> : <LogIn size={16} className="rtl:rotate-180" />} {t("login")}</button>
    </form>
  );
}

function RegisterForm() {
  const { t } = useLang();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", city: "Tunis", address: "", type: "particulier", company: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="mt-8 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      try { const r = await api("/api/auth/register", { method: "POST", body: f }); window.location.href = r.redirect; }
      catch (x) { setErr(t.error(x.message)); setBusy(false); }
    }}>
      <Input label={`${t("fullName")} *`} required value={f.name} onChange={set("name")} />
      <Input label={`${t("phone")} *`} required dir="ltr" placeholder="+216 XX XXX XXX" value={f.phone} onChange={set("phone")} />
      <Input label={`${t("email")} *`} type="email" dir="ltr" required value={f.email} onChange={set("email")} />
      <Input label={`${t("pwMin")} *`} type="password" dir="ltr" minLength={6} required value={f.password} onChange={set("password")} />
      <label className="block"><span className="label">{t("youAre")}</span>
        <select className="input py-3" value={f.type} onChange={set("type")}>{Object.keys(CUSTOMER_TYPES).map((k) => <option key={k} value={k}>{t.status("customer", k)}</option>)}</select>
      </label>
      <Input label={t("companyOpt")} value={f.company} onChange={set("company")} />
      <label className="block"><span className="label">{t("city")}</span>
        <select className="input py-3" value={f.city} onChange={set("city")}>{CITIES.map((c) => <option key={c} value={c}>{t.city(c)}</option>)}</select>
      </label>
      <Input label={t("address")} value={f.address} onChange={set("address")} />
      {err && <p className="border-s-4 border-red-500 bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{err}</p>}
      <button className="btn-primary py-3.5 uppercase tracking-wide sm:col-span-2" disabled={busy}>{busy ? <Spinner /> : <UserPlus size={16} />} {t("register")}</button>
    </form>
  );
}
