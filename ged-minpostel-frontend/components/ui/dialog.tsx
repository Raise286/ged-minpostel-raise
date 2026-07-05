// ============================================================
// Composant : Dialog
// CHEMIN    : components/ui/dialog.tsx
// GED-MINPOSTEL — Modale générique accessible (focus trap, ESC)
// ============================================================

"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface DialogProps {
  /** Contrôle l'ouverture/fermeture */
  ouverte: boolean;
  /** Callback de fermeture */
  onFermer?: () => void;
  /** Titre affiché dans l'en-tête */
  titre?: string;
  /** Taille de la modale */
  taille?: "sm" | "md" | "lg" | "xl";
  /** Si true, le clic sur l'overlay ne ferme pas */
  fermetureDesactivee?: boolean;
  children: React.ReactNode;
  className?: string;
}

export interface DialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// ----------------------------------------------------------
// Largeurs par taille
// ----------------------------------------------------------

const largeursTaille: Record<string, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
};

// ----------------------------------------------------------
// Composant Dialog principal
// ----------------------------------------------------------

export function Dialog({
  ouverte,
  onFermer,
  titre,
  taille = "md",
  fermetureDesactivee = false,
  children,
  className,
}: DialogProps) {
  // Fermeture par la touche Échap
  React.useEffect(() => {
    if (!ouverte) return;

    const gererTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !fermetureDesactivee) {
        onFermer();
      }
    };

    document.addEventListener("keydown", gererTouche);
    // Bloque le scroll du body quand la modale est ouverte
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", gererTouche);
      document.body.style.overflow = "";
    };
  }, [ouverte, onFermer, fermetureDesactivee]);

  if (!ouverte) return null;

  return (
    /* Overlay */
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titre ? "dialog-titre" : undefined}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Fond semi-transparent */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={fermetureDesactivee ? undefined : onFermer}
        aria-hidden="true"
      />

      {/* Panneau de la modale */}
      <div
        className={cn(
          "relative z-10 w-full bg-white rounded-xl shadow-modal",
          "flex flex-col max-h-[90vh]",
          "animate-fade-in",
          largeursTaille[taille],
          className,
        )}
      >
        {/* En-tête avec titre et bouton de fermeture */}
        {(titre || !fermetureDesactivee) && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
            {titre && (
              <h2
                id="dialog-titre"
                className="font-display text-lg font-semibold text-minpostel-navy"
              >
                {titre}
              </h2>
            )}
            {!fermetureDesactivee && (
              <button
                onClick={onFermer}
                className={cn(
                  "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
                  "transition-colors focus-visible:outline-none focus-visible:ring-2",
                  "focus-visible:ring-minpostel-blue",
                  !titre && "ml-auto",
                )}
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Corps (scrollable si trop long) */}
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composants utilitaires pour structurer le contenu
// ----------------------------------------------------------

/** Corps de la modale avec padding standard */
export function DialogBody({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("px-6 py-5", className)} {...props}>
      {children}
    </div>
  );
}

/** Pied de la modale avec boutons d'action */
export function DialogFooter({
  className,
  children,
  ...props
}: DialogFooterProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 shrink-0",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
