// ============================================================
// Composant : BadgeStatut
// CHEMIN    : components/ui/badge-statut.tsx
// GED-MINPOSTEL — Badge coloré basé sur le statut d'un dossier
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { STATUT_META } from "@/lib/constants";
import type { StatutDossier } from "@/lib/types";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface BadgeStatutProps {
  statut: StatutDossier;
  /** Affiche le statut sous forme réduite (sans texte) */
  compacte?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Mapping couleurs Tailwind → classes CSS inline
// Le STATUT_META utilise des noms de couleurs Tailwind (ex: "blue-100")
// On les convertit en variables CSS du thème MINPOSTEL pour les cas
// spéciaux, sinon on utilise les classes Tailwind directement.
// ----------------------------------------------------------

/** Couleurs spéciales remappées sur la charte MINPOSTEL */
const COULEURS_SPECIALES: Partial<
  Record<string, { bg: string; texte: string }>
> = {
  "green-100": { bg: "#dcfce7", texte: "#007A5E" },
  "green-900": { bg: "#dcfce7", texte: "#007A5E" },
  "red-100": { bg: "#fee2e2", texte: "#CE1126" },
  "yellow-100": { bg: "#fef9c3", texte: "#92400e" },
};

export function BadgeStatut({
  statut,
  compacte = false,
  className,
}: BadgeStatutProps) {
  const meta = STATUT_META[statut];

  if (!meta) {
    return (
      <span className={cn("badge bg-gray-100 text-gray-600", className)}>
        {statut}
      </span>
    );
  }

  // Construit les classes de couleur
  const couleurSpeciale = COULEURS_SPECIALES[meta.couleurBg];

  // Style inline pour les couleurs spéciales, classes Tailwind sinon
  const styleInline = couleurSpeciale
    ? { backgroundColor: couleurSpeciale.bg, color: couleurSpeciale.texte }
    : undefined;

  const classesCouleur = !couleurSpeciale
    ? `bg-${meta.couleurBg} text-${meta.couleurTexte}`
    : "";

  return (
    <span
      className={cn("badge whitespace-nowrap", classesCouleur, className)}
      style={styleInline}
      title={compacte ? meta.libelle : undefined}
    >
      {compacte ? (
        /* Petit point coloré en mode compact */
        <span
          className="w-2 h-2 rounded-full inline-block"
          style={{ backgroundColor: meta.couleurHex }}
          aria-label={meta.libelle}
        />
      ) : (
        meta.libelle
      )}
    </span>
  );
}

// ----------------------------------------------------------
// Composant Badge générique (pour autres usages)
// ----------------------------------------------------------

export type BadgeVariante =
  | "default"
  | "succes"
  | "avertissement"
  | "erreur"
  | "info"
  | "neutre";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variante?: BadgeVariante;
}

const classesBadgeVariante: Record<BadgeVariante, string> = {
  default: "bg-minpostel-blue/10 text-minpostel-blue",
  succes: "bg-cm-vert/10 text-cm-vert",
  avertissement: "bg-cm-jaune/20 text-amber-800",
  erreur: "bg-cm-rouge/10 text-cm-rouge",
  info: "bg-blue-100 text-blue-700",
  neutre: "bg-slate-100 text-slate-600",
};

export function Badge({
  variante = "default",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn("badge", classesBadgeVariante[variante], className)}
      {...props}
    >
      {children}
    </span>
  );
}
