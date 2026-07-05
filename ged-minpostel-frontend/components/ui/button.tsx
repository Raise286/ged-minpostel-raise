// ============================================================
// Composant : Button
// CHEMIN    : components/ui/button.tsx
// GED-MINPOSTEL — Bouton générique avec variantes MINPOSTEL
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types et variantes
// ----------------------------------------------------------

export type BoutonVariante =
  | "primary" // Vert camerounais — actions principales
  | "secondary" // Bleu institutionnel — actions secondaires
  | "danger" // Rouge camerounais — suppressions, rejets
  | "ghost" // Transparent — actions discrètes
  | "outline"; // Bordure — actions neutres

export type BoutonTaille = "sm" | "md" | "lg";

export interface BoutonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: BoutonVariante;
  taille?: BoutonTaille;
  /** Affiche un spinner à la place du contenu quand true */
  chargement?: boolean;
  /** Icône affichée à gauche du texte */
  iconeGauche?: React.ReactNode;
  /** Icône affichée à droite du texte */
  iconeDroite?: React.ReactNode;
}

// ----------------------------------------------------------
// Classes Tailwind par variante
// ----------------------------------------------------------

const classesVariante: Record<BoutonVariante, string> = {
  primary:
    "bg-cm-vert text-white hover:bg-[#006B51] active:bg-[#005C45] " +
    "focus-visible:ring-cm-vert/40",
  secondary:
    "bg-minpostel-blue text-white hover:bg-[#15407A] active:bg-[#0F3369] " +
    "focus-visible:ring-minpostel-blue/40",
  danger:
    "bg-cm-rouge text-white hover:bg-[#B80F20] active:bg-[#A00D1C] " +
    "focus-visible:ring-cm-rouge/40",
  ghost:
    "bg-transparent text-slate-600 hover:bg-slate-100 active:bg-slate-200 " +
    "focus-visible:ring-slate-400/40",
  outline:
    "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 " +
    "active:bg-slate-100 focus-visible:ring-slate-400/40",
};

const classesTaille: Record<BoutonTaille, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-11 px-6 text-base gap-2.5",
};

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export const Button = React.forwardRef<HTMLButtonElement, BoutonProps>(
  (
    {
      variante = "primary",
      taille = "md",
      chargement = false,
      iconeGauche,
      iconeDroite,
      disabled,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const estDesactive = disabled || chargement;

    return (
      <button
        ref={ref}
        disabled={estDesactive}
        className={cn(
          // Base commune
          "inline-flex items-center justify-center font-medium rounded-lg",
          "transition-colors duration-150 cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          // Variante et taille
          classesVariante[variante],
          classesTaille[taille],
          className,
        )}
        {...props}
      >
        {/* Spinner de chargement */}
        {chargement && (
          <span
            className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin shrink-0"
            aria-hidden="true"
          />
        )}

        {/* Icône gauche (masquée si chargement) */}
        {!chargement && iconeGauche && (
          <span className="shrink-0" aria-hidden="true">
            {iconeGauche}
          </span>
        )}

        {/* Contenu texte */}
        {children && <span className="truncate">{children}</span>}

        {/* Icône droite (masquée si chargement) */}
        {!chargement && iconeDroite && (
          <span className="shrink-0" aria-hidden="true">
            {iconeDroite}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";
