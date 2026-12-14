import OrderForm from "@/components/OrderForm";
export const metadata = { title: "Nouvelle commande" };
export default function Page() { return <OrderForm role="commercial" backHref="/commercial/commandes" />; }
