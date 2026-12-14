import InventoryDetail from "@/components/stock/InventoryDetail";
export const metadata = { title: "Inventaire" };
export default async function Page({ params }) {
  const { id } = await params;
  return <InventoryDetail id={id} base="/magasin" />;
}
