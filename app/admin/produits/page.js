"use client";
import CrudPage from "@/components/CrudPage";
import ProductVisual from "@/components/ProductVisual";
import { useFetch } from "@/lib/client";
import { money } from "@/lib/format";

export default function Page() {
  const { data } = useFetch("/api/categories");
  const cats = (data?.items || []).map((c) => ({ value: c._id, label: c.name }));
  return (
    <CrudPage
      title="Produits"
      subtitle="Catalogue, prix public / professionnel, prix d'achat et seuils de stock"
      endpoint="/api/products"
      csvName="produits"
      filters={[{ name: "category", label: "Toutes catégories", options: cats }]}
      defaults={{ active: true, unit: "L", minStock: 10, stock: 0 }}
      toForm={(r) => ({ ...r, category: r.category?._id || r.category })}
      columns={[
        { label: "", render: (r) => <div className="h-12 w-12"><ProductVisual product={r} /></div> },
        { label: "Produit", key: "name", render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-slate-500">{r.sku} · {r.category?.name || "—"}</p></div> },
        { label: "Viscosité", key: "viscosity" },
        { label: "Vol.", key: "volume", render: (r) => r.volume ? `${r.volume} ${r.unit}` : "—" },
        { label: "Prix public", key: "price", align: "right", render: (r) => money(r.price) },
        { label: "Prix pro", key: "proPrice", align: "right", render: (r) => r.proPrice ? money(r.proPrice) : "—" },
        { label: "Prix achat", key: "costPrice", align: "right", render: (r) => money(r.costPrice) },
        { label: "Marge", align: "right", csv: (r) => r.price ? (((r.price - r.costPrice) / r.price) * 100).toFixed(1) : "", render: (r) => r.price ? <span className="text-green-700">{(((r.price - (r.costPrice || 0)) / r.price) * 100).toFixed(0)} %</span> : "—" },
        { label: "Stock", key: "stock", align: "right", render: (r) => <span className={`font-bold ${r.stock <= r.minStock ? "text-red-600" : "text-green-700"}`}>{r.stock}</span> },
        { label: "État", key: "active", render: (r) => <span className={`badge ${r.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>{r.active ? "Actif" : "Inactif"}{r.featured ? " ★" : ""}</span> },
      ]}
      fields={[
        { name: "name", label: "Nom du produit", required: true, full: true },
        { name: "category", label: "Catégorie", type: "select", options: cats },
        { name: "brand", label: "Marque" },
        { name: "sku", label: "Référence (SKU)" },
        { name: "viscosity", label: "Viscosité", placeholder: "5W30, 10W40, 80W90…" },
        { name: "type", label: "Type", type: "select", options: ["Synthétique", "Semi-synthétique", "Minérale", "Graisse", "Liquide", "Autre"] },
        { name: "usage", label: "Usage", placeholder: "Essence, Diesel, Poids lourds…" },
        { name: "volume", label: "Contenance", type: "number" },
        { name: "unit", label: "Unité", type: "select", options: ["L", "kg", "ml", "g", "pièce"] },
        { name: "price", label: "Prix public TTC (DT)", type: "number", required: true },
        { name: "proPrice", label: "Prix professionnel (DT)", type: "number", hint: "Garages, revendeurs, flottes" },
        { name: "costPrice", label: "Prix d'achat (DT)", type: "number" },
        { name: "stock", label: "Stock initial", type: "number", hidden: (f, editing) => editing, hint: "Ensuite via la page Stock" },
        { name: "minStock", label: "Stock minimum (alerte)", type: "number" },
        { name: "location", label: "Emplacement entrepôt", placeholder: "A-01" },
        { name: "specs", label: "Normes / spécifications", placeholder: "API SP, ACEA C3, MB 229.51…", full: true },
        { name: "description", label: "Description", type: "textarea" },
        { name: "usageAr", label: "Usage en arabe (site)", dir: "rtl", placeholder: "بنزين وديزل حديث" },
        { name: "descriptionAr", label: "Description en arabe (site)", type: "textarea", dir: "rtl" },
        { name: "images", label: "Images du produit", type: "images", folder: "produits", max: 10 },
        { name: "featured", label: "Mis en avant", type: "checkbox", toggleLabel: "Afficher en page d'accueil" },
        { name: "active", label: "Actif", type: "checkbox", toggleLabel: "Visible et vendable" },
      ]}
    />
  );
}
