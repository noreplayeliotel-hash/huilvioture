import OrdersTable from "@/components/OrdersTable";
export const metadata = { title: "Mes commandes" };
export default function Page() { return <OrdersTable role="commercial" title="Mes commandes" newHref="/commercial/commandes/nouvelle" />; }
