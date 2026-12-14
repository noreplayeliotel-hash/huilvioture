import "./globals.css";
import { Barlow, Barlow_Condensed, Cairo } from "next/font/google";
import { ToastProvider } from "@/components/Toast";
import MobileTables from "@/components/MobileTables";

const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const arabic = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800"], variable: "--font-ar", display: "swap" });
const head = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-head", display: "swap" });

export const metadata = {
  title: { default: "LubriPlus — Lubrifiants et fluides automobiles", template: "%s | LubriPlus" },
  description: "Huiles moteur, lubrifiants poids lourds, hydrauliques, transmission, graisses et liquides techniques. Vente et livraison partout en Tunisie.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={`${body.variable} ${head.variable} ${arabic.variable}`}>
      <body>
        <MobileTables />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
