// ============================================================
// Composant : DossierCard
// CHEMIN    : components/dossiers/DossierCard.tsx
// GED-MINPOSTEL — Carte résumé d'un dossier (vue liste / mobile)
//
// Affiche les informations essentielles d'un dossier sous forme
// de carte cliquable. Utilisé comme alternative responsive au
// tableau sur mobile (< md) et dans les widgets de tableau de bord.
// ============================================================

"use client";

import Link from "next/link";
import { AlertTriangle, Calendar, Building2, ChevronRight } from "lucide-react";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { DelaiBadge } from "@/components/shared/DelaiBadge";
import { cn } from "@/lib/utils/cn";
import { formaterDate } from "@/lib/utils/formatters";
import { ROUTES } from "@/lib/constants";
import type { IDossierResume } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface DossierCardProps {
  /** Données du dossier à afficher */
  dossier: IDossierResume;
  /** Classe CSS additionnelle */
  className?: string;
  /** Mode compact (moins d'informations affichées) */
  compact?: boolean;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function DossierCard({
  dossier,
  className,
  compact = false,
}: DossierCardProps) {
  return (
    <Link
      href={ROUTES.DOSSIER_DETAIL(dossier.id)}
      className={cn(
        // Base
        "block card p-4 hover:border-minpostel-blue hover:shadow-sm",
        "transition-all duration-150 group focus-visible:outline-none",
        "focus-visible:ring-2 focus-visible:ring-minpostel-blue focus-visible:ring-offset-1",
        // Mise en évidence si délai dépassé
        dossier.delaiDepasse && "border-l-4 border-l-cm-rouge",
        className,
      )}
      aria-label={`Dossier ${dossier.numeroReference} — ${dossier.usager.denominationAffichable}`}
    >
      {/* ── En-tête : Référence + Badge statut ── */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0 flex-1">
          {/* Numéro de référence */}
          <span className="ref-dossier text-xs font-semibold text-minpostel-blue block">
            {dossier.numeroReference}
          </span>

          {/* Alerte délai dépassé */}
          {dossier.delaiDepasse && (
            <span className="inline-flex items-center gap-1 text-xs text-cm-rouge font-medium mt-0.5">
              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
              Délai dépassé
            </span>
          )}
        </div>

        {/* Badge statut + flèche */}
        <div className="flex items-center gap-1.5 shrink-0">
          <BadgeStatut statut={dossier.statutActuel} />
          <ChevronRight
            className="w-4 h-4 text-slate-300 group-hover:text-minpostel-blue transition-colors"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* ── Usager ── */}
      <div className="flex items-center gap-1.5 mb-2">
        <Building2
          className="w-3.5 h-3.5 text-slate-400 shrink-0"
          aria-hidden="true"
        />
        <span
          className="text-sm font-medium text-slate-800 truncate"
          title={dossier.usager.denominationAffichable}
        >
          {dossier.usager.denominationAffichable}
        </span>
        <span className="text-xs text-slate-400 shrink-0">
          — {dossier.usager.typeUsager}
        </span>
      </div>

      {/* ── Objet ── */}
      {!compact && (
        <p
          className="text-sm text-slate-500 line-clamp-2 mb-3"
          title={dossier.objet}
        >
          {dossier.objet}
        </p>
      )}

      {/* ── Pied : Date + Direction + Délai ── */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-50">
        {/* Date d'enregistrement */}
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{formaterDate(dossier.dateEnregistrement)}</span>
        </div>

        {/* Direction assignée */}
        {dossier.directionAssignee && (
          <span className="text-xs text-slate-500 font-medium bg-slate-50 px-1.5 py-0.5 rounded">
            {dossier.directionAssignee.sigle}
          </span>
        )}

        {/* Badge délai si dépassé */}
        {dossier.delaiDepasse && !compact && (
          <DelaiBadge dateEnregistrement={dossier.dateEnregistrement} />
        )}
      </div>
    </Link>
  );
}

// ----------------------------------------------------------
// Skeleton : chargement en cours
// ----------------------------------------------------------

export function DossierCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("card p-4", className)} aria-hidden="true">
      {/* En-tête */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="space-y-1.5">
          <div className="skeleton h-3.5 w-28 rounded" />
          <div className="skeleton h-3 w-16 rounded" />
        </div>
        <div className="skeleton h-5 w-24 rounded-full" />
      </div>

      {/* Usager */}
      <div className="flex items-center gap-1.5 mb-2">
        <div className="skeleton h-3.5 w-3.5 rounded-full" />
        <div className="skeleton h-4 w-36 rounded" />
      </div>

      {/* Objet */}
      <div className="space-y-1.5 mb-3">
        <div className="skeleton h-3.5 w-full rounded" />
        <div className="skeleton h-3.5 w-3/4 rounded" />
      </div>

      {/* Pied */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-50">
        <div className="skeleton h-3 w-20 rounded" />
        <div className="skeleton h-5 w-10 rounded" />
      </div>
    </div>
  );
}
