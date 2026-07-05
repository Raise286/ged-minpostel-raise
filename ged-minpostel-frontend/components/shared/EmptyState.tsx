// ============================================================
// Composant : EmptyState
// CHEMIN    : components/shared/EmptyState.tsx
// GED-MINPOSTEL — État vide avec icône, message et action optionnelle
// ============================================================

import * as React from "react";
import { FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface EmptyStateProps {
  /** Titre principal */
  titre?: string;
  /** Description explicative */
  description?: string;
  /** Icône affichée (composant Lucide ou autre) */
  icone?: React.ComponentType<{ className?: string }>;
  /** Texte du bouton d'action */
  actionLibelle?: string;
  /** Callback du bouton d'action */
  onAction?: () => void;
  /** Icône du bouton d'action */
  actionIcone?: React.ReactNode;
  /** Taille de l'état vide */
  taille?: "sm" | "md" | "lg";
  className?: string;
}

const taillesPadding: Record<string, string> = {
  sm: "py-8",
  md: "py-12",
  lg: "py-16",
};

const taillesIcone: Record<string, string> = {
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-12 h-12",
};

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function EmptyState({
  titre = "Aucun élément",
  description,
  icone: Icone = FolderOpen,
  actionLibelle,
  onAction,
  actionIcone,
  taille = "md",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        taillesPadding[taille],
        "px-6",
        className,
      )}
    >
      {/* Icône */}
      <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <Icone className={cn(taillesIcone[taille], "text-slate-400")} />
      </div>

      {/* Titre */}
      <p className="text-sm font-semibold text-slate-600 mb-1">{titre}</p>

      {/* Description */}
      {description && (
        <p className="text-sm text-slate-400 max-w-xs leading-relaxed mb-4">
          {description}
        </p>
      )}

      {/* Bouton d'action */}
      {actionLibelle && onAction && (
        <Button
          variante="primary"
          taille="sm"
          onClick={onAction}
          iconeGauche={actionIcone}
        >
          {actionLibelle}
        </Button>
      )}
    </div>
  );
}
