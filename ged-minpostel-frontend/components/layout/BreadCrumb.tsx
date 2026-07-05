// ============================================================
// Composant : BreadCrumb
// CHEMIN    : components/layout/BreadCrumb.tsx
// GED-MINPOSTEL — Fil d'Ariane institutionnel
// ============================================================

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface IBreadCrumbItem {
  /** Libellé affiché */
  libelle: string;
  /** URL (absent = élément courant, non cliquable) */
  href?: string;
  /** Icône optionnelle */
  icone?: React.ComponentType<{ className?: string }>;
}

export interface BreadCrumbProps {
  items: IBreadCrumbItem[];
  /** Affiche une icône maison en premier élément */
  avecAccueil?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function BreadCrumb({
  items,
  avecAccueil = true,
  className,
}: BreadCrumbProps) {
  // Construit la liste complète avec l'accueil en tête si demandé
  const tousLesItems: IBreadCrumbItem[] = [
    ...(avecAccueil
      ? [{ libelle: "Accueil", href: "/tableau-de-bord", icone: Home }]
      : []),
    ...items,
  ];

  return (
    <nav aria-label="Fil d'Ariane" className={cn("breadcrumb-inst", className)}>
      <ol className="flex items-center gap-1 flex-wrap">
        {tousLesItems.map((item, index) => {
          const estDernier = index === tousLesItems.length - 1;
          const Icone = item.icone;

          return (
            <li key={index} className="flex items-center gap-1">
              {/* Séparateur (sauf premier élément) */}
              {index > 0 && (
                <ChevronRight
                  className="w-3 h-3 breadcrumb-sep text-slate-300 shrink-0"
                  aria-hidden="true"
                />
              )}

              {/* Élément cliquable ou courant */}
              {item.href && !estDernier ? (
                <Link
                  href={item.href}
                  className="flex items-center gap-1 text-minpostel-blue hover:text-minpostel-navy hover:underline transition-colors"
                >
                  {Icone && <Icone className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.libelle}</span>
                </Link>
              ) : (
                <span
                  className={cn(
                    "flex items-center gap-1",
                    estDernier
                      ? "breadcrumb-current text-minpostel-navy font-medium"
                      : "text-slate-400",
                  )}
                  aria-current={estDernier ? "page" : undefined}
                >
                  {Icone && <Icone className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.libelle}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ----------------------------------------------------------
// Helper : génère un BreadCrumb pour les pages courantes
// ----------------------------------------------------------

/** Fil d'ariane pour une page de détail dossier */
export function BreadCrumbDossier({
  numeroReference,
}: {
  numeroReference?: string;
}) {
  return (
    <BreadCrumb
      items={[
        { libelle: "Dossiers", href: "/dossiers" },
        { libelle: numeroReference ?? "Détail dossier" },
      ]}
    />
  );
}

/** Fil d'ariane pour une page de détail usager */
export function BreadCrumbUsager({ denomination }: { denomination?: string }) {
  return (
    <BreadCrumb
      items={[
        { libelle: "Usagers", href: "/usagers" },
        { libelle: denomination ?? "Détail usager" },
      ]}
    />
  );
}
