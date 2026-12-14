import SalesReport from "@/components/SalesReport";
export const metadata = { title: "Rapports" };
export default function Page() { return <SalesReport role="admin" title="Rapports & analyses" defaultMode="periode" />; }
