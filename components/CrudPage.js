"use client";
import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, Download, Upload, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { api, qs, useFetch } from "@/lib/client";
import { useToast } from "./Toast";
import { Modal, PageHeader, Loading, Empty, ErrorBox, Field, Toggle, Spinner } from "./ui";
import { downloadCSV } from "@/lib/format";

const optList = (o) => (Array.isArray(o) ? o.map((x) => (typeof x === "string" ? { value: x, label: x } : x)) : Object.entries(o || {}).map(([value, label]) => ({ value, label })));

export function FormField({ f, value, onChange }) {
  const set = (v) => onChange(f.name, v);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  if (f.type === "select")
    return (
      <select className="input" value={value ?? ""} onChange={(e) => set(e.target.value)} required={f.required}>
        <option value="">{f.placeholder || "— Choisir —"}</option>
        {optList(f.options).map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  if (f.type === "textarea") return <textarea className="input min-h-24" dir={f.dir} value={value ?? ""} onChange={(e) => set(e.target.value)} required={f.required} placeholder={f.placeholder} />;
  if (f.type === "checkbox") return <Toggle checked={!!value} onChange={set} label={f.toggleLabel || ""} />;
  if (f.type === "images") {
    const list = Array.isArray(value) ? value : [];
    const max = f.max || 10;
    const uploadMany = async (files) => {
      const imgs = [...(files || [])].filter((x) => x.type.startsWith("image/")).slice(0, max - list.length);
      if (!imgs.length) return toast(list.length >= max ? `${max} images maximum` : "Choisissez des images", "error");
      setUploading(true);
      const urls = [];
      for (const file of imgs) {
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("folder", f.folder || "uploads");
          urls.push((await api("/api/upload", { method: "POST", form: fd })).url);
        } catch (err) {
          toast(`${file.name} : ${err.message}`, "error");
        }
      }
      setUploading(false);
      if (urls.length) {
        set([...list, ...urls]);
        toast(`${urls.length} image(s) envoyée(s) sur Cloudinary`);
      }
    };
    const move = (i, j) => { const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; set(n); };
    return (
      <div
        className="space-y-3 border border-dashed border-ink-200 bg-ink-50/50 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); uploadMany(e.dataTransfer.files); }}
      >
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {list.map((url, i) => (
            <div key={url} className={`group relative aspect-square border bg-white ${i === 0 ? "border-brand-500" : "border-ink-100"}`}>
              <img src={url} alt="" className="h-full w-full object-contain p-1" />
              {i === 0 && <span className="absolute left-0 top-0 bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Principale</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink-900/80 opacity-0 transition group-hover:opacity-100">
                <button type="button" title="Vers la gauche" disabled={i === 0} onClick={() => move(i, i - 1)} className="p-1 text-white disabled:opacity-30"><ChevronLeft size={14} /></button>
                {i > 0 && <button type="button" title="Image principale" onClick={() => set([url, ...list.filter((u) => u !== url)])} className="p-1 text-white"><Star size={14} /></button>}
                <button type="button" title="Retirer" onClick={() => set(list.filter((u) => u !== url))} className="p-1 text-red-300"><Trash2 size={14} /></button>
                <button type="button" title="Vers la droite" disabled={i === list.length - 1} onClick={() => move(i, i + 1)} className="p-1 text-white disabled:opacity-30"><ChevronRight size={14} /></button>
              </div>
            </div>
          ))}
          {list.length < max && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:border-brand-500 hover:text-brand-500">
              {uploading ? <Spinner /> : <Upload size={20} />}
              {uploading ? "Envoi…" : "Ajouter"}
              <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={(e) => { uploadMany(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        <input
          className="input text-xs"
          placeholder="…ou collez l'URL d'une image puis Entrée (copiée sur Cloudinary à l'enregistrement)"
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const u = e.currentTarget.value.trim();
            if (/^https?:\/\//.test(u) && !list.includes(u) && list.length < max) { set([...list, u]); e.currentTarget.value = ""; }
          }}
        />
        <p className="text-xs text-ink-700/60">
          {list.length}/{max} images · plusieurs fichiers à la fois ou glisser-déposer · la première est l&apos;image principale · survolez une image pour la déplacer, la mettre en principale ou la retirer
        </p>
      </div>
    );
  }
  if (f.type === "image") {
    const onCloud = /res\.cloudinary\.com/.test(value || "");
    const upload = async (file) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) return toast("Choisissez une image", "error");
      setUploading(true);
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", f.folder || "uploads");
        const r = await api("/api/upload", { method: "POST", form: fd });
        set(r.url);
        toast(r.storage === "cloudinary" ? "Image envoyée sur Cloudinary" : "Image enregistrée");
      } catch (err) {
        toast(err.message, "error");
      } finally {
        setUploading(false);
      }
    };
    return (
      <div
        className="flex gap-4 border border-dashed border-ink-200 bg-ink-50/50 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0]); }}
      >
        <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-ink-100 bg-white">
          {uploading ? <Spinner /> : value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <Upload size={22} className="text-ink-700/40" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="btn-primary cursor-pointer">
              <Upload size={16} /> {value ? "Remplacer l'image" : "Choisir une image"}
              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {value && <button type="button" className="btn-ghost" onClick={() => set("")}><Trash2 size={16} /> Retirer</button>}
          </div>
          <input className="input text-xs" value={value ?? ""} onChange={(e) => set(e.target.value)} placeholder="…ou collez l'URL d'une image (elle sera copiée sur Cloudinary)" />
          <p className="text-xs text-ink-700/60">
            {value ? (onCloud ? "✓ Hébergée sur Cloudinary" : "Sera copiée sur Cloudinary à l'enregistrement") : "Glissez-déposez une image ici · JPG, PNG, WEBP · 10 Mo max"}
          </p>
        </div>
      </div>
    );
  }
  return (
    <input
      className="input"
      type={f.type || "text"}
      step={f.type === "number" ? f.step || "any" : undefined}
      value={f.type === "date" && value ? String(value).slice(0, 10) : value ?? ""}
      onChange={(e) => set(f.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
      required={f.required && !(f.requiredOnCreateOnly && f._editing)}
      placeholder={f.placeholder}
      dir={f.dir}
      min={f.min}
    />
  );
}

export function FormGrid({ fields, form, setForm, editing }) {
  const onChange = (k, v) => setForm((x) => ({ ...x, [k]: v }));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields
        .filter((f) => !f.hidden || !f.hidden(form, editing))
        .map((f) => (
          <Field key={f.name} label={f.label + (f.required && !(f.requiredOnCreateOnly && editing) ? " *" : "")} hint={f.hint} className={f.full || f.type === "textarea" || f.type === "image" || f.type === "images" ? "sm:col-span-2" : ""}>
            <FormField f={{ ...f, _editing: editing }} value={form[f.name]} onChange={onChange} />
          </Field>
        ))}
    </div>
  );
}

/**
 * Page CRUD générique.
 */
export default function CrudPage({
  title, subtitle, endpoint, columns, fields, filters = [], defaults = {}, canCreate = true, canEdit = true, canDelete = true,
  toForm = (r) => r, toBody = (f) => f, rowActions, extraToolbar, csvName, onRowClick, searchPlaceholder = "Rechercher…", itemsKey = "items", footer,
}) {
  const { toast } = useToast();
  const [q, setQ] = useState("");
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("q"); if (v) setQ(v); }, []);
  const [fv, setFv] = useState({});
  const url = endpoint + qs({ q, ...fv });
  const { data, loading, error, reload } = useFetch(url);
  const [editing, setEditing] = useState(null); // null | {} (new) | row
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const rows = useMemo(() => data?.[itemsKey] || [], [data, itemsKey]);

  const openNew = () => {
    setForm({ ...defaults });
    setEditing({});
  };
  const openEdit = (row) => {
    setForm(toForm({ ...row }));
    setEditing(row);
  };
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = toBody({ ...form }, editing?._id);
      if (editing?._id) await api(`${endpoint}/${editing._id}`, { method: "PUT", body });
      else await api(endpoint, { method: "POST", body });
      toast(editing?._id ? "Modifications enregistrées" : "Élément créé");
      setEditing(null);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };
  const remove = async (row) => {
    if (!confirm(`Supprimer « ${row.name || row.label || row.number || "cet élément"} » ?`)) return;
    try {
      const r = await api(`${endpoint}/${row._id}`, { method: "DELETE" });
      toast(r.message || "Supprimé", r.archived ? "info" : "success");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle}>
        {extraToolbar}
        {csvName && rows.length > 0 && (
          <button
            className="btn-ghost"
            onClick={() => downloadCSV(`${csvName}.csv`, rows, columns.filter((c) => c.key || c.csv).map((c) => ({ label: c.label, value: c.csv || ((r) => r[c.key]) })))}
          >
            <Download size={16} /> Export CSV
          </button>
        )}
        {canCreate && fields && (
          <button className="btn-primary" onClick={openNew}>
            <Plus size={16} /> Ajouter
          </button>
        )}
      </PageHeader>

      <div className="card">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder={searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {filters.map((f) => (
            <select key={f.name} className="input w-auto" value={fv[f.name] || ""} onChange={(e) => setFv((x) => ({ ...x, [f.name]: e.target.value }))}>
              <option value="">{f.label}</option>
              {optList(f.options).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ))}
          <span className="text-xs text-slate-400">{rows.length} élément(s)</span>
        </div>
        <ErrorBox error={error} />
        {loading && !data ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.label} className={c.align === "right" ? "text-right" : ""}>{c.label}</th>
                  ))}
                  {(canEdit || canDelete || rowActions) && <th className="text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id} className={onRowClick ? "cursor-pointer" : ""} onClick={() => onRowClick?.(r)}>
                    {columns.map((c) => (
                      <td key={c.label} className={c.align === "right" ? "text-right tabular-nums" : ""}>
                        {c.render ? c.render(r, reload) : r[c.key] ?? "—"}
                      </td>
                    ))}
                    {(canEdit || canDelete || rowActions) && (
                      <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {rowActions?.(r, reload)}
                        {canEdit && fields && (
                          <button className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600" onClick={() => openEdit(r)} title="Modifier">
                            <Pencil size={16} />
                          </button>
                        )}
                        {canDelete && (
                          <button className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" onClick={() => remove(r)} title="Supprimer">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              {footer && <tfoot>{footer(rows)}</tfoot>}
            </table>
          </div>
        )}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? "Modifier" : "Ajouter"}>
        <form onSubmit={save}>
          <FormGrid fields={fields || []} form={form} setForm={setForm} editing={!!editing?._id} />
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Annuler</button>
            <button className="btn-primary" disabled={saving}>{saving && <Spinner />} Enregistrer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
