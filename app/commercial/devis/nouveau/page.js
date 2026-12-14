import OrderForm from "@/components/OrderForm";
export const metadata = { title: "Nouveau devis" };
export default function Page() { return <OrderForm role="commercial" mode="quote" backHref="/commercial/devis" />; }
