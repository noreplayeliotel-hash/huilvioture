"use client";
import { useState } from "react";
import Link from "next/link";
import { LogIn, ShieldCheck, Briefcase, Truck, Warehouse, ArrowLeft, Lock } from "lucide-react";
import { api } from "@/lib/client";
import { IMG } from "@/lib/images";
import { Spinner } from "./ui";
import Logo from "./site/Logo";

const SPACES = [
  [ShieldCheck, "Administration", "Pilotage, ventes, équipe, paramètres"],
  [Briefcase, "Commercial", "Clients, visites, prise de commandes"],
  [Warehouse, "Magasinier", "Stock, réceptions, inventaires, préparation"],
  [Truck, "Livreur", "Tournées, livraisons, encaissements"],
];

export default function StaffLogin({ next }) {
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen bg-ink-950 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.warehouse} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo light tagline />
          <div>
            <p className="kicker">Back-office</p>
            <h1 className="mt-3 font-display text-6xl font-bold uppercase leading-none text-white">Espace<br />équipe</h1>
            <span className="mt-5 block h-[3px] w-16 bg-brand-500" />
            <div className="mt-10 grid max-w-xl grid-cols-2 gap-px bg-white/10">
              {SPACES.map(([I, t, d]) => (
                <div key={t} className="bg-ink-950/80 p-5">
                  <I size={24} strokeWidth={1.5} className="text-brand-500" />
                  <p className="mt-3 font-display text-lg font-bold uppercase text-white">{t}</p>
                  <p className="text-xs text-white/50">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-white/40">Accès réservé au personnel. Chaque action est enregistrée à votre nom.</p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden"><Logo tagline /></div>
          <p className="mt-8 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-500 lg:mt-0"><Lock size={14} /> Connexion sécurisée</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase text-ink-900">Espace équipe</h2>
          <p className="mt-1 text-sm text-ink-700/70">Administrateurs, commerciaux, magasiniers et livreurs.</p>
          <form
            className="mt-8 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault(); setBusy(true); setErr("");
              try {
                const r = await api("/api/auth/login", { method: "POST", body: { ...f, space: "staff" } });
                const target = next && next.startsWith("/") && !next.startsWith("//") ? next : r.redirect;
                window.location.href = target;
              } catch (x) { setErr(x.message); setBusy(false); }
            }}
          >
            <label className="block">
              <span className="label">Email professionnel</span>
              <input type="email" className="input py-3" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </label>
            <label className="block">
              <span className="label">Mot de passe</span>
              <input type="password" className="input py-3" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            </label>
            {err && <p className="border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
            <button className="btn-dark w-full py-3.5 uppercase tracking-wide" disabled={busy}>{busy ? <Spinner /> : <LogIn size={16} />} Accéder à mon espace</button>
          </form>
          <p className="mt-6 text-xs text-ink-700/60">Mot de passe oublié ? Contactez votre administrateur.</p>
          <div className="mt-10 flex justify-between border-t border-ink-100 pt-5 text-sm">
            <Link href="/" className="flex items-center gap-1 text-ink-700 hover:text-brand-500"><ArrowLeft size={14} /> Retour au site</Link>
            <Link href="/connexion" className="font-semibold text-ink-700 hover:text-brand-500">Espace client →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
