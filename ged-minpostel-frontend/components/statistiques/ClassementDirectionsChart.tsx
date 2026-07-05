// ============================================================
// Composant : ClassementDirectionsChart
// CHEMIN    : components/statistiques/ClassementDirectionsChart.tsx
// GED-MINPOSTEL — Classement des directions par volume (BarChart horizontal)
//
// Utilise Recharts (BarChart, layout="vertical" → barres horizontales).
// Couleur de chaque barre = performance (taux de réponses favorables) :
//   ≥ 70 %  → vert camerounais (cm-vert)
//   40-69 % → jaune/or camerounais (cm-jaune)
//   < 40 %  → rouge camerounais (cm-rouge)
// Réservé aux rôles avancés (MINISTRE, SG, DIRECTEUR, ADMIN) — RBAC
// appliqué dans la page appelante (app/(dashboard)/statistiques/page.tsx).
// Responsive via ResponsiveContainer. Tooltips en français.
// ============================================================

"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils/cn";
import { formaterPourcentage, formaterNombre } from "@/lib/utils/formatters";
import type { IClassementDirection } from "@/lib/types";

// ----------------------------------------------------------
// Tokens de couleur MINPOSTEL — seuils de performance
// ----------------------------------------------------------

const SEUIL_PERFORMANCE_FORTE = 70;
const SEUIL_PERFORMANCE_MOYENNE = 40;

const COULEURS_PERFORMANCE = {
  forte: "#007A5E", // cm-vert
  moyenne: "#FCD116", // cm-jaune
  faible: "#CE1126", // cm-rouge
} as const;

/** Détermine la couleur d'une barre selon le taux de réponses favorables. */
function couleurPerformance(tauxFavorable: number): string {
  if (tauxFavorable >= SEUIL_PERFORMANCE_FORTE)
    return COULEURS_PERFORMANCE.forte;
  if (tauxFavorable >= SEUIL_PERFORMANCE_MOYENNE)
    return COULEURS_PERFORMANCE.moyenne;
  return COULEURS_PERFORMANCE.faible;
}

// ----------------------------------------------------------
// Types des props
// ----------------------------------------------------------

export interface ClassementDirectionsChartProps {
  donnees: IClassementDirection[];
  chargement?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton
// ----------------------------------------------------------

function SkeletonClassement() {
  return (
    <div className="space-y-3.5 animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-12 h-3 rounded bg-slate-200 shrink-0" />
          <div
            className="h-5 rounded bg-slate-200"
            style={{ width: `${85 - i * 12}%` }}
          />
        </div>
      ))}
    </div>
  );
}

// ----------------------------------------------------------
// Tooltip personnalisé
// ----------------------------------------------------------

interface TooltipPayloadItem {
  payload: IClassementDirection;
}

function TooltipClassement({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;

  const direction = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-modal px-3 py-2.5 text-xs min-w-[220px]">
      <p className="font-semibold text-slate-800">{direction.sigle}</p>
      <p className="text-slate-400 mb-2 pb-2 border-b border-slate-100">
        {direction.intituleComplet}
      </p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Dossiers traités</span>
          <span className="font-bold text-minpostel-navy">
            {formaterNombre(direction.nombreDossiers)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Délai moyen</span>
          <span className="font-bold text-slate-700">
            {direction.delaiMoyen.toFixed(1)} j
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Taux favorable</span>
          <span
            className="font-bold"
            style={{ color: couleurPerformance(direction.tauxFavorable) }}
          >
            {formaterPourcentage(direction.tauxFavorable)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Légende des seuils de performance
// ----------------------------------------------------------

function LegendePerformance() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-[10px] text-slate-500">
      <div className="flex items-center gap-1.5">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: COULEURS_PERFORMANCE.forte }}
        />
        Performance forte (≥ {SEUIL_PERFORMANCE_FORTE} %)
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: COULEURS_PERFORMANCE.moyenne }}
        />
        Performance moyenne ({SEUIL_PERFORMANCE_MOYENNE}-
        {SEUIL_PERFORMANCE_FORTE - 1} %)
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: COULEURS_PERFORMANCE.faible }}
        />
        Performance faible (&lt; {SEUIL_PERFORMANCE_MOYENNE} %)
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

/**
 * Graphique en barres horizontales montrant le classement des
 * directions par volume de dossiers traités. La couleur de chaque
 * barre reflète la performance (taux de réponses favorables) de
 * la direction concernée.
 */
export function ClassementDirectionsChart({
  donnees,
  chargement = false,
  className,
}: ClassementDirectionsChartProps) {
  // Tri décroissant par volume — défensif si l'API ne trie pas déjà
  const donneesTriees = useMemo(
    () => [...donnees].sort((a, b) => b.nombreDossiers - a.nombreDossiers),
    [donnees],
  );

  // Hauteur adaptative selon le nombre de directions affichées
  const hauteurGraphique = useMemo(
    () => Math.max(180, Math.min(420, donneesTriees.length * 42)),
    [donneesTriees.length],
  );

  if (chargement) return <SkeletonClassement />;

  if (donneesTriees.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-slate-400">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height={hauteurGraphique}>
        <BarChart
          data={donneesTriees}
          layout="vertical"
          margin={{ top: 4, right: 24, left: 8, bottom: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#E2E8F0"
            horizontal={false}
          />

          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#718096" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />

          <YAxis
            type="category"
            dataKey="sigle"
            tick={{ fontSize: 11, fontWeight: 600, fill: "#0D2B5E" }}
            axisLine={false}
            tickLine={false}
            width={58}
          />

          <Tooltip
            content={<TooltipClassement />}
            cursor={{ fill: "#F7F8FA" }}
          />

          <Bar dataKey="nombreDossiers" radius={[0, 4, 4, 0]} maxBarSize={22}>
            {donneesTriees.map((entry) => (
              <Cell
                key={entry.idDirection}
                fill={couleurPerformance(entry.tauxFavorable)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <LegendePerformance />
    </div>
  );
}
