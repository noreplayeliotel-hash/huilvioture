import OrderForm from "@/components/OrderForm";
export const metadata = { title: "Modifier le devis" };
export default async function Page({ params }) {
  const { id } = await params;
  return <OrderForm role="admin" mode="quote" quoteId={id} backHref="/admin/devis" />;
}
