// ============================================================
// Composant : DossiersParStatutChart
// CHEMIN    : components/statistiques/DossiersParStatutChart.tsx
// GED-MINPOSTEL — Répartition des dossiers par statut (PieChart)
//
// Utilise Recharts (PieChart + Cell).
// Couleurs : tokens MINPOSTEL extraits de IRepartitionStatut.couleur.
// Responsive via ResponsiveContainer.
// ============================================================

"use client";

import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils/cn";
import type { IRepartitionStatut } from "@/lib/types";

// ----------------------------------------------------------
// Types des props
// ----------------------------------------------------------

export interface DossiersParStatutChartProps {
  donnees: IRepartitionStatut[];
  chargement?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton
// ----------------------------------------------------------

function SkeletonPieChart() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-6 animate-pulse">
      {/* Cercle simulé */}
      <div className="w-40 h-40 rounded-full bg-slate-200" />
      {/* Légende simulée */}
      <div className="space-y-2 w-full max-w-xs">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-slate-200 shrink-0" />
            <div className="h-3 bg-slate-200 rounded flex-1" />
            <div className="w-8 h-3 bg-slate-200 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Tooltip personnalisé
// ----------------------------------------------------------

interface TooltipPayloadItem {
  name: string;
  value: number;
  payload: IRepartitionStatut;
}

function TooltipPie({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-modal px-3 py-2 text-xs">
      <p className="font-semibold text-slate-800">{item.name}</p>
      <p className="text-slate-500 mt-0.5">
        <span className="font-bold text-minpostel-navy">{item.value}</span>{" "}
        dossier{item.value > 1 ? "s" : ""}
      </p>
      <p className="text-slate-400">
        {item.payload.count > 0
          ? `${((item.value / item.payload.count) * 100).toFixed(0)}%`
          : ""}
      </p>
    </div>
  );
}

// ----------------------------------------------------------
// Légende personnalisée
// ----------------------------------------------------------

interface LegendPayloadItem {
  value: string;
  color: string;
  payload: { value: number };
}

function LegendePie({ payload }: { payload?: LegendPayloadItem[] }) {
  if (!payload) return null;

  return (
    <ul className="flex flex-col gap-1.5 mt-2">
      {payload.map((item, index) => (
        <li
          key={index}
          className="flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="shrink-0 w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-slate-600 truncate">{item.value}</span>
          </div>
          <span className="font-semibold text-slate-700 shrink-0">
            {item.payload.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

/**
 * Graphique en camembert montrant la répartition des dossiers par statut.
 * Utilise les couleurs hex fournies par l'API (IRepartitionStatut.couleur).
 */
export function DossiersParStatutChart({
  donnees,
  chargement = false,
  className,
}: DossiersParStatutChartProps) {
  // Total pour les pourcentages
  const total = useMemo(
    () => donnees.reduce((acc, d) => acc + d.count, 0),
    [donnees],
  );

  // Données adaptées pour Recharts
  const donneesRecharts = useMemo(
    () =>
      donnees.map((d) => ({
        ...d,
        name: d.libelle,
        value: d.count,
      })),
    [donnees],
  );

  if (chargement) return <SkeletonPieChart />;

  if (donnees.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-slate-400">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      {/* Total centré au-dessus du graphique */}
      <div className="text-center mb-2">
        <span className="text-2xl font-bold text-minpostel-navy">{total}</span>
        <p className="text-xs text-slate-400">dossiers au total</p>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={donneesRecharts}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
            dataKey="value"
            strokeWidth={0}
          >
            {donneesRecharts.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.couleur} />
            ))}
          </Pie>
          <Tooltip content={<TooltipPie />} />
          <Legend
            content={<LegendePie />}
            layout="vertical"
            verticalAlign="bottom"
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
