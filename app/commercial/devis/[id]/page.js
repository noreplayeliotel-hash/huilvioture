import OrderForm from "@/components/OrderForm";
export const metadata = { title: "Modifier le devis" };
export default async function Page({ params }) {
  const { id } = await params;
  return <OrderForm role="commercial" mode="quote" quoteId={id} backHref="/commercial/devis" />;
}
