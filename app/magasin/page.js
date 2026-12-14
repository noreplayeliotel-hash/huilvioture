import { getSession } from "@/lib/auth";
import StockDashboard from "@/components/stock/StockDashboard";
export const metadata = { title: "Espace magasin" };
export default async function Page() {
  const session = await getSession();
  return <StockDashboard user={session} base="/magasin" />;
}
