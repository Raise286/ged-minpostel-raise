// ============================================================
// Page racine — GED-MINPOSTEL
// CHEMIN : app/page.tsx
//
// Redirection immédiate vers /tableau-de-bord.
// La redirection est aussi configurée dans next.config.ts mais
// cette page sert de fallback côté client.
// ============================================================

import { redirect } from "next/navigation";

export default function PageRacine() {
  redirect("/tableau-de-bord");
}
