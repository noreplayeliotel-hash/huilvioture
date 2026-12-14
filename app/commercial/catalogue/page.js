"use client";
import { useEffect, useState } from "react";
import { useFetch } from "@/lib/client";
import { money } from "@/lib/format";
import { PageHeader, Loading } from "@/components/ui";
import ProductVisual from "@/components/ProductVisual";

export default function Page() {
  const { data } = useFetch("/api/products?active=true");
  const [q, setQ] = useState("");
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("q"); if (v) setQ(v); }, []);
  const items = (data?.items || []).filter((p) => !q || `${p.name} ${p.viscosity} ${p.brand} ${p.sku}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Catalogue & prix" subtitle="Prix public, prix professionnel et disponibilité en temps réel" />
      <input className="input mb-4" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!data ? <Loading /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => (
            <div key={p._id} className="card flex gap-3 p-3">
              <div className="h-20 w-16 shrink-0"><ProductVisual product={p} /></div>
              <div className="min-w-0 text-sm">
                <p className="font-semibold leading-tight">{p.name}</p>
                <p className="text-xs text-slate-500">{p.category?.name} · {p.specs}</p>
                <p className="mt-1">Public : <b>{money(p.price)}</b></p>
                {p.proPrice && <p className="text-blue-700">Pro : <b>{money(p.proPrice)}</b></p>}
                <p className={`text-xs font-semibold ${p.stock <= p.minStock ? "text-red-600" : "text-green-700"}`}>Stock : {p.stock}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
