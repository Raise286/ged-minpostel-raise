// ============================================================
// Layout : Dashboard (pages internes protégées)
// CHEMIN  : app/(dashboard)/layout.tsx
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Structure MODIFIÉE — style institutionnel MINPOSTEL :
//
//   ┌─────────────────────────────────────────────────────┐
//   │            HEADER (pleine largeur)                  │
//   │  Bandeau tricolore + Bannière institutionnelle      │
//   │  + Barre applicative (breadcrumb, notifs, profil)   │
//   ├──────────────┬──────────────────────────────────────┤
//   │   SIDEBAR    │         CONTENU DE LA PAGE           │
//   │  (navigation)│         (flex-1, scrollable)         │
//   └──────────────┴──────────────────────────────────────┘
//
// Changement par rapport à l'ancienne version :
//   Avant → Header était dans la colonne droite uniquement
//   Maintenant → Header est au-dessus de l'ensemble (flex-col)
// ============================================================

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { useAuthStore } from "@/lib/stores/auth.store";
import { useUiStore } from "@/lib/stores/notifications.store";
import { ROUTE_NON_AUTHENTIFIE } from "@/lib/constants";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const { estAuthentifie, chargement } = useAuthStore();
  const { menuMobileOuvert, setMenuMobileOuvert } = useUiStore();

  // Redirection si non authentifié (le middleware gère côté serveur)
  useEffect(() => {
    if (!chargement && !estAuthentifie) {
      router.replace(ROUTE_NON_AUTHENTIFIE);
    }
  }, [chargement, estAuthentifie, router]);

  // Écran de chargement — emblème tricolore animé
  if (chargement) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-minpostel-navy">
        {/* Armoiries minimalistes en chargement */}
        <div className="flex gap-1.5 justify-center mb-5">
          {(["bg-cm-vert", "bg-cm-rouge", "bg-cm-jaune"] as const).map(
            (couleur, i) => (
              <div
                key={i}
                className={`w-2.5 h-10 rounded-sm ${couleur} animate-pulse`}
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ),
          )}
        </div>
        <p className="text-blue-200 text-sm tracking-wide">
          GED-MINPOSTEL — Chargement…
        </p>
        <p className="text-blue-400 text-xs mt-1">
          Ministère des Postes et Télécommunications
        </p>
      </div>
    );
  }

  if (!estAuthentifie) return null;

  return (
    /*
     * Conteneur racine en COLONNE :
     * Header occupe toute la largeur en haut,
     * puis la rangée Sidebar + contenu en dessous.
     */
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50">
      {/* ── HEADER PLEINE LARGEUR (bannière institutionnelle) ── */}
      <Header />

      {/* ── RANGÉE : Sidebar + Contenu ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar desktop */}
        <div className="hidden md:flex flex-col shrink-0">
          <Sidebar />
        </div>

        {/* Overlay + Drawer sidebar mobile */}
        {menuMobileOuvert && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/50 md:hidden"
              onClick={() => setMenuMobileOuvert(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 left-0 z-50 flex flex-col md:hidden animate-slide-in">
              <Sidebar />
            </div>
          </>
        )}

        {/* Contenu principal scrollable */}
        <main
          className="flex-1 overflow-auto min-w-0"
          id="contenu-principal"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
