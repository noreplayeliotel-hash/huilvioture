import Catalog from "@/components/site/Catalog";
import { getT } from "@/lib/i18n-server";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Nos produits", "منتجاتنا") }; }
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <Catalog initial={{ q: sp.q || "", category: sp.category || "", viscosity: sp.viscosity || "", sort: sp.sort || "" }} />;
}
