// ============================================================
// Composant : LoadingSpinner
// CHEMIN    : components/shared/LoadingSpinner.tsx
// GED-MINPOSTEL — Indicateurs de chargement MINPOSTEL
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface LoadingSpinnerProps {
  /** Taille du spinner */
  taille?: "sm" | "md" | "lg";
  /** Message d'accessibilité */
  label?: string;
  /** Centre le spinner dans son conteneur */
  centre?: boolean;
  className?: string;
}

const taillesSpinner: Record<string, string> = {
  sm: "w-4 h-4 border-2",
  md: "w-6 h-6 border-2",
  lg: "w-8 h-8 border-[3px]",
};

// ----------------------------------------------------------
// Spinner simple (inline)
// ----------------------------------------------------------

export function LoadingSpinner({
  taille = "md",
  label = "Chargement en cours…",
  centre = false,
  className,
}: LoadingSpinnerProps) {
  return (
    <div
      className={cn(centre && "flex justify-center items-center", className)}
      role="status"
      aria-label={label}
    >
      <span
        className={cn(
          "inline-block rounded-full border-slate-200 border-t-minpostel-blue animate-spin",
          taillesSpinner[taille],
        )}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}

// ----------------------------------------------------------
// Écran de chargement pleine page
// ----------------------------------------------------------

export function LoadingPage({ message = "Chargement…" }: { message?: string }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center bg-slate-50"
      role="status"
      aria-label={message}
    >
      {/* Emblème tricolore animé */}
      <div className="flex gap-1.5 mb-6" aria-hidden="true">
        {(["bg-cm-vert", "bg-cm-rouge", "bg-cm-jaune"] as const).map(
          (couleur, i) => (
            <div
              key={couleur}
              className={`w-2 h-10 rounded-sm ${couleur} animate-pulse`}
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ),
        )}
      </div>
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

// ----------------------------------------------------------
// Overlay de chargement (par-dessus un contenu existant)
// ----------------------------------------------------------

export function LoadingOverlay({
  visible,
  message,
}: {
  visible: boolean;
  message?: string;
}) {
  if (!visible) return null;

  return (
    <div
      className={cn(
        "absolute inset-0 z-10 flex flex-col items-center justify-center",
        "bg-white/80 backdrop-blur-sm rounded-xl",
      )}
      role="status"
      aria-label={message ?? "Chargement…"}
    >
      <LoadingSpinner taille="lg" />
      {message && <p className="text-sm text-slate-500 mt-3">{message}</p>}
    </div>
  );
}
