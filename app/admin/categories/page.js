"use client";
import CrudPage from "@/components/CrudPage";

export default function Page() {
  return (
    <CrudPage
      title="Catégories"
      endpoint="/api/categories"
      defaults={{ active: true, color: "#f97c07", order: 0 }}
      columns={[
        { label: "", render: (r) => <span className="block h-6 w-6 rounded-full" style={{ background: r.color }} /> },
        { label: "Nom", key: "name", render: (r) => <b>{r.name}</b> },
        { label: "Slug", key: "slug" },
        { label: "Produits", key: "count", align: "right" },
        { label: "Ordre", key: "order", align: "right" },
        { label: "État", render: (r) => (r.active ? "Active" : "Inactive") },
      ]}
      fields={[
        { name: "name", label: "Nom", required: true },
        { name: "slug", label: "Slug (URL)", hint: "Généré automatiquement si vide" },
        { name: "color", label: "Couleur", type: "color" },
        { name: "images", label: "Images de la gamme", type: "images", folder: "categories", max: 10, hint: "La première sert de tuile sur l'accueil ; toutes défilent en bandeau sur la page de la gamme. Vide = photo par défaut" },
        { name: "order", label: "Ordre d'affichage", type: "number" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "nameAr", label: "Nom en arabe (site)", dir: "rtl", placeholder: "زيوت المحركات" },
        { name: "descriptionAr", label: "Description en arabe (site)", type: "textarea", dir: "rtl" },
        { name: "active", label: "Active", type: "checkbox" },
      ]}
    />
  );
}
