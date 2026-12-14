"use client";
import { useEffect, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { useToast } from "./Toast";
import { PageHeader, Loading, Field, Spinner } from "./ui";
import { ROLES } from "@/lib/constants";

export default function Profile() {
  const { toast } = useToast();
  const { data } = useFetch("/api/auth/me");
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data?.user) setF({ name: data.user.name, phone: data.user.phone || "", currentPassword: "", newPassword: "" }); }, [data]);
  if (!f) return <Loading />;
  const u = data.user;
  return (
    <div className="max-w-xl">
      <PageHeader title="Mon profil" subtitle={`${ROLES[u.role]} · ${u.email}`} />
      <form className="card space-y-4 p-6" onSubmit={async (e) => {
        e.preventDefault(); setSaving(true);
        try { await api("/api/auth/me", { method: "PUT", body: f }); toast("Profil mis à jour"); setF({ ...f, currentPassword: "", newPassword: "" }); }
        catch (err) { toast(err.message, "error"); } finally { setSaving(false); }
      }}>
        <Field label="Nom"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Téléphone"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        {u.zone && <p className="text-sm text-slate-500">Zone : {u.zone}</p>}
        {u.role === "commercial" && <p className="text-sm text-slate-500">Commission : {u.commissionRate || 0} % · Objectif mensuel : {u.monthlyTarget || 0} DT</p>}
        <hr className="border-slate-100" />
        <p className="text-sm font-semibold">Changer le mot de passe</p>
        <Field label="Mot de passe actuel"><input type="password" className="input" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
        <Field label="Nouveau mot de passe"><input type="password" className="input" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
        <div className="flex justify-end"><button className="btn-primary" disabled={saving}>{saving && <Spinner />} Enregistrer</button></div>
      </form>
    </div>
  );
}
