import OrdersTable from "@/components/OrdersTable";
export const metadata = { title: "Commandes" };
export default function Page() { return <OrdersTable role="admin" title="Commandes" subtitle="Toutes les commandes : site web, commerciaux, téléphone" newHref="/admin/commandes/nouvelle" />; }
