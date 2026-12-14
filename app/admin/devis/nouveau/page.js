import OrderForm from "@/components/OrderForm";
export const metadata = { title: "Nouveau devis" };
export default function Page() { return <OrderForm role="admin" mode="quote" backHref="/admin/devis" />; }
