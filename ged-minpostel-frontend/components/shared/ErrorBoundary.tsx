// ============================================================
// Composant : ErrorBoundary
// CHEMIN    : components/shared/ErrorBoundary.tsx
// GED-MINPOSTEL — Boundary React pour capturer les erreurs de rendu
// ============================================================

"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Composant de fallback personnalisé */
  fallback?: React.ReactNode;
  /** Callback appelé quand une erreur est capturée */
  onErreur?: (error: Error, info: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  aUneErreur: boolean;
  erreur: Error | null;
}

// ----------------------------------------------------------
// Composant (doit être une classe pour componentDidCatch)
// ----------------------------------------------------------

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { aUneErreur: false, erreur: null };
  }

  static getDerivedStateFromError(erreur: Error): ErrorBoundaryState {
    return { aUneErreur: true, erreur };
  }

  componentDidCatch(erreur: Error, info: React.ErrorInfo) {
    // Log en développement uniquement
    if (process.env.NODE_ENV === "development") {
      console.error("[ErrorBoundary] Erreur capturée :", erreur, info);
    }
    this.props.onErreur?.(erreur, info);
  }

  reinitialiser = () => {
    this.setState({ aUneErreur: false, erreur: null });
  };

  render() {
    if (this.state.aUneErreur) {
      // Utilise le fallback personnalisé si fourni
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Fallback par défaut
      return (
        <EcranErreur
          message={
            process.env.NODE_ENV === "development"
              ? this.state.erreur?.message
              : undefined
          }
          onReinit={this.reinitialiser}
        />
      );
    }

    return this.props.children;
  }
}

// ----------------------------------------------------------
// Écran d'erreur par défaut
// ----------------------------------------------------------

function EcranErreur({
  message,
  onReinit,
}: {
  message?: string;
  onReinit: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center">
      {/* Icône */}
      <div className="w-14 h-14 rounded-full bg-cm-rouge/10 flex items-center justify-center mb-4">
        <AlertTriangle className="w-7 h-7 text-cm-rouge" />
      </div>

      {/* Titre */}
      <h2 className="font-display text-lg font-semibold text-slate-800 mb-2">
        Une erreur est survenue
      </h2>

      {/* Message technique (dev uniquement) */}
      {message && (
        <p className="text-xs text-slate-400 font-mono mb-4 max-w-md bg-slate-50 rounded p-3">
          {message}
        </p>
      )}

      <p className="text-sm text-slate-500 mb-6 max-w-sm">
        L'application a rencontré un problème inattendu. Vous pouvez tenter de
        recharger cette section.
      </p>

      {/* Action */}
      <Button
        variante="secondary"
        taille="sm"
        onClick={onReinit}
        iconeGauche={<RefreshCw className="w-4 h-4" />}
      >
        Réessayer
      </Button>
    </div>
  );
}
