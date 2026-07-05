// ============================================================
// Composant : KpiCard
// CHEMIN    : components/statistiques/KpiCard.tsx
// GED-MINPOSTEL — Carte d'indicateur clé de performance
//
// Utilisé sur la page /statistiques pour afficher les métriques
// principales : total dossiers, taux favorable, délai moyen, etc.
//
// Props :
//   - titre        : libellé de l'indicateur
//   - valeur       : valeur principale (nombre ou chaîne formatée)
//   - sousTitre    : texte complémentaire sous la valeur
//   - icone        : composant Lucide Icon
//   - couleurAccent: couleur hex de l'accent (token MINPOSTEL)
//   - tendance     : { valeur, sens } — variation vs période précédente
//   - chargement   : affiche un skeleton si true
// ============================================================

"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

interface ITendance {
  /** Valeur numérique de la variation (ex: 12.5 pour +12.5%) */
  valeur: number;
  /** Sens de la tendance */
  sens: "hausse" | "baisse" | "stable";
  /** Label de contexte (ex: "vs mois précédent") */
  contexte?: string;
}

export interface KpiCardProps {
  titre: string;
  valeur: string | number;
  sousTitre?: string;
  icone: React.ComponentType<{ className?: string }>;
  /** Couleur hex de l'icône et de l'accent (ex: "#007A5E") */
  couleurAccent: string;
  tendance?: ITendance;
  chargement?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton
// ----------------------------------------------------------

function KpiCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("card p-5 animate-pulse", className)}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-slate-200" />
        <div className="w-16 h-5 rounded-full bg-slate-200" />
      </div>
      <div className="w-20 h-8 rounded bg-slate-200 mb-2" />
      <div className="w-32 h-3.5 rounded bg-slate-200" />
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

/**
 * Carte d'indicateur clé pour le module statistiques.
 * Affiche une valeur principale avec icône colorée, sous-titre
 * et indicateur de tendance optionnel.
 */
export function KpiCard({
  titre,
  valeur,
  sousTitre,
  icone: Icone,
  couleurAccent,
  tendance,
  chargement = false,
  className,
}: KpiCardProps) {
  if (chargement) return <KpiCardSkeleton className={className} />;

  // ----------------------------------------------------------
  // Calcul de la configuration de tendance
  // ----------------------------------------------------------

  const tendanceConfig = tendance
    ? {
        hausse: {
          Icone: TrendingUp,
          couleur: "text-cm-vert",
          bg: "bg-green-50",
          signe: "+",
        },
        baisse: {
          Icone: TrendingDown,
          couleur: "text-cm-rouge",
          bg: "bg-red-50",
          signe: "-",
        },
        stable: {
          Icone: Minus,
          couleur: "text-slate-400",
          bg: "bg-slate-100",
          signe: "",
        },
      }[tendance.sens]
    : null;

  return (
    <div
      className={cn(
        "card p-5 flex flex-col gap-3 hover:shadow-md transition-shadow",
        className,
      )}
    >
      {/* En-tête : icône + badge tendance */}
      <div className="flex items-start justify-between">
        {/* Icône avec fond coloré semi-transparent */}
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${couleurAccent}1A` }} // 1A = ~10% opacité
        >
          <Icone className="w-5 h-5" style={{ color: couleurAccent }} />
        </div>

        {/* Badge tendance */}
        {tendance && tendanceConfig && (
          <div
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold",
              tendanceConfig.bg,
              tendanceConfig.couleur,
            )}
          >
            <tendanceConfig.Icone className="w-3 h-3" />
            <span>
              {tendanceConfig.signe}
              {Math.abs(tendance.valeur).toFixed(1)}%
            </span>
          </div>
        )}
      </div>

      {/* Valeur principale */}
      <div>
        <p
          className="text-3xl font-bold leading-tight"
          style={{ color: couleurAccent }}
        >
          {valeur}
        </p>

        {/* Titre */}
        <p className="text-sm font-medium text-slate-600 mt-1 leading-snug">
          {titre}
        </p>

        {/* Sous-titre */}
        {sousTitre && (
          <p className="text-xs text-slate-400 mt-1 leading-snug">
            {sousTitre}
          </p>
        )}

        {/* Contexte de la tendance */}
        {tendance?.contexte && (
          <p className="text-[10px] text-slate-400 mt-1.5 pt-1.5 border-t border-slate-100">
            {tendance.contexte}
          </p>
        )}
      </div>

      {/* Barre d'accent en bas de la carte */}
      <div
        className="h-0.5 rounded-full mt-auto"
        style={{ backgroundColor: `${couleurAccent}40` }} // 40 = ~25% opacité
      />
    </div>
  );
}
