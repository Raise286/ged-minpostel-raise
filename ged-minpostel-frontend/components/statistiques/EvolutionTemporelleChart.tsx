// ============================================================
// Composant : EvolutionTemporelleChart
// CHEMIN    : components/statistiques/EvolutionTemporelleChart.tsx
// GED-MINPOSTEL — Évolution temporelle des dossiers (LineChart)
//
// Affiche 3 courbes sur la même période :
//   - Enregistrés  (bleu institutionnel)
//   - Clôturés     (gris ardoise)
//   - Favorables   (vert camerounais)
// Responsive via ResponsiveContainer. Tooltips en français.
// ============================================================

"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils/cn";
import type { IEvolutionTemporelle } from "@/lib/types";

// ----------------------------------------------------------
// Tokens de couleur MINPOSTEL pour les courbes
// ----------------------------------------------------------

const COULEURS = {
  enregistres: "#1A4A8A", // minpostel-blue
  clotures: "#4A5568", // minpostel-grey
  favorables: "#007A5E", // cm-vert
} as const;

// ----------------------------------------------------------
// Types des props
// ----------------------------------------------------------

export interface EvolutionTemporelleChartProps {
  donnees: IEvolutionTemporelle[];
  chargement?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton
// ----------------------------------------------------------

function SkeletonLineChart() {
  return (
    <div className="animate-pulse">
      {/* Axes simulés */}
      <div className="flex items-end gap-1 h-40 mb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-slate-200 rounded-t"
            // eslint-disable-next-line react-hooks/purity
            style={{ height: `${30 + Math.random() * 70}%` }}
          />
        ))}
      </div>
      {/* Légende simulée */}
      <div className="flex gap-4 justify-center mt-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-6 h-2 rounded bg-slate-200" />
            <div className="w-16 h-3 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Tooltip personnalisé
// ----------------------------------------------------------

interface TooltipPayload {
  name: string;
  value: number;
  color: string;
}

function TooltipLine({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const libelles: Record<string, string> = {
    enregistres: "Enregistrés",
    clotures: "Clôturés",
    favorables: "Favorables",
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-modal px-3 py-2.5 text-xs min-w-[140px]">
      <p className="font-semibold text-slate-700 mb-2 pb-1.5 border-b border-slate-100">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={p.name} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: p.color }}
              />
              <span className="text-slate-500">
                {libelles[p.name] ?? p.name}
              </span>
            </div>
            <span className="font-bold text-slate-700">{p.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Légende personnalisée
// ----------------------------------------------------------

interface LegendPayloadItem {
  value: string;
  color: string;
}

function LegendeLines({ payload }: { payload?: LegendPayloadItem[] }) {
  const libelles: Record<string, string> = {
    enregistres: "Enregistrés",
    clotures: "Clôturés",
    favorables: "Favorables",
  };

  if (!payload) return null;

  return (
    <div className="flex flex-wrap gap-4 justify-center mt-2">
      {payload.map((item) => (
        <div
          key={item.value}
          className="flex items-center gap-1.5 text-xs text-slate-500"
        >
          <span
            className="inline-block w-6 h-0.5 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          {libelles[item.value] ?? item.value}
        </div>
      ))}
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

/**
 * Graphique en courbes affichant l'évolution temporelle des dossiers
 * sur les périodes fournies par l'API (mois, semaine, etc.).
 */
export function EvolutionTemporelleChart({
  donnees,
  chargement = false,
  className,
}: EvolutionTemporelleChartProps) {
  if (chargement) return <SkeletonLineChart />;

  if (donnees.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-slate-400">
        Aucune donnée disponible pour la période sélectionnée
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart
          data={donnees}
          margin={{ top: 4, right: 16, left: -8, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#E2E8F0"
            vertical={false}
          />

          <XAxis
            dataKey="periode"
            tick={{ fontSize: 11, fill: "#718096" }}
            axisLine={false}
            tickLine={false}
          />

          <YAxis
            tick={{ fontSize: 11, fill: "#718096" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />

          <Tooltip content={<TooltipLine />} />

          <Legend content={<LegendeLines />} />

          {/* Courbe : Enregistrés */}
          <Line
            type="monotone"
            dataKey="enregistres"
            stroke={COULEURS.enregistres}
            strokeWidth={2.5}
            dot={{ r: 4, fill: COULEURS.enregistres, strokeWidth: 0 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />

          {/* Courbe : Clôturés */}
          <Line
            type="monotone"
            dataKey="clotures"
            stroke={COULEURS.clotures}
            strokeWidth={2}
            strokeDasharray="4 2"
            dot={{ r: 3, fill: COULEURS.clotures, strokeWidth: 0 }}
            activeDot={{ r: 5, strokeWidth: 0 }}
          />

          {/* Courbe : Favorables */}
          <Line
            type="monotone"
            dataKey="favorables"
            stroke={COULEURS.favorables}
            strokeWidth={2.5}
            dot={{ r: 4, fill: COULEURS.favorables, strokeWidth: 0 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
