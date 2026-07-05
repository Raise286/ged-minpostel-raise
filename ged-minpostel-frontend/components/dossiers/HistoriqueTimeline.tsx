// ============================================================
// Composant : HistoriqueTimeline
// CHEMIN    : components/dossiers/HistoriqueTimeline.tsx
// GED-MINPOSTEL — Journal des actions sur un dossier
// ============================================================

"use client";

import * as React from "react";
import {
  CheckCircle2,
  XCircle,
  FileText,
  Send,
  UserCheck,
  Archive,
  Plus,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formaterDateComplete } from "@/lib/utils/formatters";
import type { IEtapeCircuit } from "@/lib/types";
import { ActionCircuit } from "@/lib/types";

// ----------------------------------------------------------
// Config visuelle par type d'action
// ----------------------------------------------------------

const configAction: Record<
  ActionCircuit,
  {
    Icone: React.ComponentType<{ className?: string }>;
    couleurIcone: string;
    couleurBg: string;
    libelle: string;
  }
> = {
  [ActionCircuit.ENREGISTREMENT]: {
    Icone: Plus,
    couleurIcone: "text-minpostel-blue",
    couleurBg: "bg-minpostel-blue/10",
    libelle: "Enregistrement",
  },
  [ActionCircuit.EXPEDITION]: {
    Icone: Send,
    couleurIcone: "text-minpostel-blue",
    couleurBg: "bg-minpostel-blue/10",
    libelle: "Expédition",
  },
  [ActionCircuit.RECEPTION]: {
    Icone: ArrowRight,
    couleurIcone: "text-cm-vert",
    couleurBg: "bg-cm-vert/10",
    libelle: "Réception",
  },
  [ActionCircuit.VISA]: {
    Icone: UserCheck,
    couleurIcone: "text-cm-vert",
    couleurBg: "bg-cm-vert/10",
    libelle: "Visa",
  },
  [ActionCircuit.ATTRIBUTION_DIRECTION]: {
    Icone: UserCheck,
    couleurIcone: "text-minpostel-blue",
    couleurBg: "bg-minpostel-blue/10",
    libelle: "Attribution direction",
  },
  [ActionCircuit.DELEGATION]: {
    Icone: ArrowRight,
    couleurIcone: "text-minpostel-blue",
    couleurBg: "bg-minpostel-blue/10",
    libelle: "Délégation",
  },
  [ActionCircuit.ASSIGNATION]: {
    Icone: UserCheck,
    couleurIcone: "text-minpostel-blue",
    couleurBg: "bg-minpostel-blue/10",
    libelle: "Assignation",
  },
  [ActionCircuit.INSTRUCTION]: {
    Icone: FileText,
    couleurIcone: "text-cm-jaune",
    couleurBg: "bg-cm-jaune/20",
    libelle: "Instruction",
  },
  [ActionCircuit.PRODUCTION_REPONSE]: {
    Icone: FileText,
    couleurIcone: "text-cm-jaune",
    couleurBg: "bg-cm-jaune/20",
    libelle: "Production de réponse",
  },
  [ActionCircuit.VALIDATION]: {
    Icone: CheckCircle2,
    couleurIcone: "text-cm-vert",
    couleurBg: "bg-cm-vert/10",
    libelle: "Validation",
  },
  [ActionCircuit.REJET]: {
    Icone: XCircle,
    couleurIcone: "text-cm-rouge",
    couleurBg: "bg-cm-rouge/10",
    libelle: "Rejet",
  },
  [ActionCircuit.EXPEDITION_USAGER]: {
    Icone: Send,
    couleurIcone: "text-cm-vert",
    couleurBg: "bg-cm-vert/10",
    libelle: "Expédition à l'usager",
  },
  [ActionCircuit.CLOTURE]: {
    Icone: CheckCircle2,
    couleurIcone: "text-cm-vert",
    couleurBg: "bg-cm-vert/10",
    libelle: "Clôture",
  },
  [ActionCircuit.ARCHIVAGE]: {
    Icone: Archive,
    couleurIcone: "text-slate-500",
    couleurBg: "bg-slate-100",
    libelle: "Archivage",
  },
};

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface HistoriqueTimelineProps {
  etapes: IEtapeCircuit[];
  className?: string;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function HistoriqueTimeline({
  etapes,
  className,
}: HistoriqueTimelineProps) {
  // Tri chronologique
  const etapesTriees = [...etapes].sort(
    (a, b) =>
      new Date(a.dateAction).getTime() - new Date(b.dateAction).getTime(),
  );

  if (etapesTriees.length === 0) {
    return (
      <p className="text-sm text-slate-400 text-center py-6">
        Aucune action enregistrée.
      </p>
    );
  }

  return (
    <ol
      className={cn("relative", className)}
      aria-label="Historique du dossier"
    >
      {etapesTriees.map((etape, index) => {
        const config = configAction[etape.actionEffectuee] ?? {
          Icone: FileText,
          couleurIcone: "text-slate-400",
          couleurBg: "bg-slate-100",
          libelle: etape.actionEffectuee,
        };
        const { Icone } = config;
        const estDernier = index === etapesTriees.length - 1;

        return (
          <li key={etape.id} className="flex gap-4 relative">
            {/* Ligne verticale de connexion */}
            {!estDernier && (
              <div className="absolute left-[18px] top-9 bottom-0 w-px bg-slate-200" />
            )}

            {/* Icône */}
            <div
              className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center shrink-0 z-10",
                config.couleurBg,
              )}
            >
              <Icone className={cn("w-4 h-4", config.couleurIcone)} />
            </div>

            {/* Contenu */}
            <div className={cn("flex-1 pb-5 min-w-0", estDernier && "pb-0")}>
              {/* En-tête : action + date */}
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <p className="text-sm font-semibold text-slate-800">
                  {config.libelle}
                </p>
                <time
                  className="text-xs text-slate-400 whitespace-nowrap"
                  dateTime={etape.dateAction}
                >
                  {formaterDateComplete(etape.dateAction)}
                </time>
              </div>

              {/* Acteur */}
              <p className="text-xs text-slate-500 mt-0.5">
                <span className="text-slate-400">Par </span>
                <span className="font-medium">{etape.nomActeur}</span>
                <span className="text-slate-400">
                  {" "}
                  — {etape.roleActeur.replace(/_/g, " ")}
                </span>
              </p>

              {/* Annotation */}
              {etape.annotations && (
                <p className="mt-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                  {etape.annotations}
                </p>
              )}

              {/* Motif de rejet */}
              {etape.motifRejet && (
                <p className="mt-1.5 text-xs text-cm-rouge bg-cm-rouge/5 border border-cm-rouge/20 rounded-lg px-3 py-2 leading-relaxed">
                  <span className="font-semibold">Motif du rejet : </span>
                  {etape.motifRejet}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
