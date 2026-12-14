import { Suspense } from "react";
import PurchasesPage from "@/components/stock/PurchasesPage";
export const metadata = { title: "Réceptions fournisseurs" };
export default function Page() { return <Suspense><PurchasesPage isAdmin={false} /></Suspense>; }
