import { Suspense } from "react";
import MovementsPage from "@/components/stock/MovementsPage";
export const metadata = { title: "Mouvements de stock" };
export default function Page() { return <Suspense><MovementsPage base="/magasin" /></Suspense>; }
