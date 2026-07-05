// ============================================================
// Root Layout — GED-MINPOSTEL
// Initialise : React Query, Toaster, MSW (mode mock), Polices
// ============================================================

import type { Metadata } from "next";
import {
  Playfair_Display,
  Source_Sans_3,
  JetBrains_Mono,
} from "next/font/google";
import { Providers } from "@/components/shared/Providers";
import "@/app/globals.css";

// ----------------------------------------------------------
// Polices Google — chargées via next/font (optimisé, pas de
// @import url() dans le CSS, compatible Tailwind v4)
// ----------------------------------------------------------

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | GED-MINPOSTEL",
    default: "GED-MINPOSTEL — Gestion Électronique de Documents",
  },
  description:
    "Application de Gestion Électronique de Documents du Ministère des Postes et Télécommunications du Cameroun.",
  keywords: ["MINPOSTEL", "GED", "Cameroun", "documents", "courrier"],
  robots: "noindex, nofollow", // Application interne — ne pas indexer
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${playfairDisplay.variable} ${sourceSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-body antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
