// ============================================================
// Composant : DelaiBadge
// CHEMIN    : components/shared/DelaiBadge.tsx
// GED-MINPOSTEL — Badge d'état du délai de traitement
// ============================================================

import * as React from "react";
import { Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { joursDepuis } from "@/lib/utils/formatters";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface DelaiBadgeProps {
  /** Date d'enregistrement du dossier (ISO) */
  dateEnregistrement: string;
  /** Délai maximum en jours ouvrables */
  delaiMaxJours?: number;
  /** Si true, force le badge en "dépassé" */
  delaiDepasse?: boolean;
  /** Affiche aussi le nombre de jours */
  afficherJours?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Calcul de l'état du délai
// ----------------------------------------------------------

type EtatDelai = "ok" | "attention" | "depasse";

function calculerEtatDelai(
  dateEnregistrement: string,
  delaiMaxJours: number,
  forcerDepasse: boolean,
): EtatDelai {
  if (forcerDepasse) return "depasse";

  const joursEcoules = joursDepuis(dateEnregistrement);

  if (joursEcoules >= delaiMaxJours) return "depasse";
  if (joursEcoules >= delaiMaxJours * 0.75) return "attention"; // 75% du délai = alerte
  return "ok";
}

// ----------------------------------------------------------
// Config visuelles par état
// ----------------------------------------------------------

const configEtat: Record<
  EtatDelai,
  {
    libelle: string;
    classes: string;
    Icone: React.ComponentType<{ className?: string }>;
  }
> = {
  ok: {
    libelle: "Dans les délais",
    classes: "bg-cm-vert/10 text-cm-vert",
    Icone: CheckCircle2,
  },
  attention: {
    libelle: "Délai bientôt",
    classes: "bg-cm-jaune/20 text-amber-700",
    Icone: Clock,
  },
  depasse: {
    libelle: "Délai dépassé",
    classes: "bg-cm-rouge/10 text-cm-rouge",
    Icone: AlertTriangle,
  },
};

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function DelaiBadge({
  dateEnregistrement,
  delaiMaxJours = 30,
  delaiDepasse = false,
  afficherJours = false,
  className,
}: DelaiBadgeProps) {
  const etat = calculerEtatDelai(
    dateEnregistrement,
    delaiMaxJours,
    delaiDepasse,
  );
  const config = configEtat[etat];
  const { Icone } = config;
  const joursEcoules = joursDepuis(dateEnregistrement);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
        config.classes,
        className,
      )}
      title={`${joursEcoules} jour${joursEcoules > 1 ? "s" : ""} depuis l'enregistrement`}
    >
      <Icone className="w-3.5 h-3.5 shrink-0" />
      {afficherJours ? `J+${joursEcoules}` : config.libelle}
    </span>
  );
}
