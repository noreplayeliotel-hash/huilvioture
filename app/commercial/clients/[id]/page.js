import CustomerDetail from "@/components/CustomerDetail";
export default async function Page({ params }) { const { id } = await params; return <CustomerDetail id={id} role="commercial" />; }
