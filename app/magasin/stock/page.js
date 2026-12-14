import StockPage from "@/components/stock/StockPage";
export const metadata = { title: "État du stock" };
export default function Page() { return <StockPage base="/magasin" isAdmin={false} />; }
