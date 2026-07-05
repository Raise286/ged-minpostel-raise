// ============================================================
// Composant : PageWrapper
// CHEMIN    : components/layout/PageWrapper.tsx
// GED-MINPOSTEL — Enveloppe standard des pages internes
//
// MODIFICATION style institutionnel :
//   - Titre avec barre d'accent tricolore verticale gauche
//   - Titre en bleu marine #0D2B5E (minpostel-navy)
//   - Sous-titre en gris ardoise
// ============================================================

"use client";

import { cn } from "@/lib/utils/cn";

interface PageWrapperProps {
  titre: string;
  sousTitre?: string;
  actions?: React.ReactNode;
  /** Fil d'Ariane optionnel (composant BreadCrumb) */
  breadcrumb?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function PageWrapper({
  titre,
  sousTitre,
  actions,
  breadcrumb,
  children,
  className,
}: PageWrapperProps) {
  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* En-tête de la page */}
      <div className="shrink-0 px-6 py-4 bg-white border-b border-slate-200">
        {/* Fil d'Ariane (si fourni) */}
        {breadcrumb && <div className="mb-2">{breadcrumb}</div>}

        {/* Titre + actions */}
        <div className="flex items-start justify-between gap-4">
          {/* Titre avec accent tricolore */}
          <div className="flex items-start gap-3 min-w-0">
            {/* Barre tricolore verticale — signature institutionnelle */}
            <div className="flex flex-col gap-[2px] shrink-0 mt-1">
              <div className="w-[3px] h-4 bg-cm-vert   rounded-full" />
              <div className="w-[3px] h-4 bg-cm-rouge  rounded-full" />
              <div className="w-[3px] h-4 bg-cm-jaune  rounded-full" />
            </div>

            {/* Texte */}
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-minpostel-navy leading-tight truncate">
                {titre}
              </h1>
              {sousTitre && (
                <p className="mt-0.5 text-sm text-slate-500 leading-snug">
                  {sousTitre}
                </p>
              )}
            </div>
          </div>

          {/* Actions (boutons, filtres) */}
          {actions && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
              {actions}
            </div>
          )}
        </div>
      </div>

      {/* Zone de contenu principale */}
      <div className="flex-1 overflow-auto p-6 bg-slate-50">{children}</div>
    </div>
  );
}
