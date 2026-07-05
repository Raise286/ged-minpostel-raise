// ============================================================
// Composant : ConfirmDialog
// CHEMIN    : components/shared/ConfirmDialog.tsx
// GED-MINPOSTEL — Boîte de dialogue de confirmation
// ============================================================

"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { BoutonVariante } from "@/components/ui/button";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface ConfirmDialogProps {
  /** Contrôle l'ouverture */
  ouvert: boolean;
  /** Titre de la boîte de confirmation */
  titre?: string;
  /** Message explicatif */
  message: string;
  /** Texte du bouton de confirmation */
  libelleConfirmer?: string;
  /** Texte du bouton d'annulation */
  libelleAnnuler?: string;
  /** Variante du bouton de confirmation */
  varianteConfirmer?: BoutonVariante;
  /** Callback de confirmation */
  onConfirmer: () => void;
  /** Callback d'annulation / fermeture */
  onAnnuler: () => void;
  /** Affiche un spinner sur le bouton confirmer (pendant une mutation) */
  enCours?: boolean;
  /** Type de dialogue (détermine l'icône et la couleur d'accent) */
  type?: "danger" | "avertissement" | "info";
}

// ----------------------------------------------------------
// Config par type
// ----------------------------------------------------------

const configType = {
  danger: {
    couleurIcone: "text-cm-rouge",
    bgIcone: "bg-cm-rouge/10",
    Icone: AlertTriangle,
  },
  avertissement: {
    couleurIcone: "text-cm-jaune",
    bgIcone: "bg-cm-jaune/10",
    Icone: AlertTriangle,
  },
  info: {
    couleurIcone: "text-minpostel-blue",
    bgIcone: "bg-minpostel-blue/10",
    Icone: AlertTriangle,
  },
};

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function ConfirmDialog({
  ouvert,
  titre = "Confirmer l'action",
  message,
  libelleConfirmer = "Confirmer",
  libelleAnnuler = "Annuler",
  varianteConfirmer = "danger",
  onConfirmer,
  onAnnuler,
  enCours = false,
  type = "danger",
}: ConfirmDialogProps) {
  const { couleurIcone, bgIcone, Icone } = configType[type];

  return (
    <Dialog
      ouvert={ouvert}
      onFermer={onAnnuler}
      taille="sm"
      fermetureDesactivee={enCours}
    >
      <DialogBody>
        {/* Icône + message */}
        <div className="flex items-start gap-4">
          <div
            className={`w-10 h-10 rounded-full ${bgIcone} flex items-center justify-center shrink-0 mt-0.5`}
          >
            <Icone className={`w-5 h-5 ${couleurIcone}`} />
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 mb-1">{titre}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
          </div>
        </div>
      </DialogBody>

      <DialogFooter>
        {/* Annuler */}
        <Button
          variante="ghost"
          taille="sm"
          onClick={onAnnuler}
          disabled={enCours}
        >
          {libelleAnnuler}
        </Button>

        {/* Confirmer */}
        <Button
          variante={varianteConfirmer}
          taille="sm"
          onClick={onConfirmer}
          chargement={enCours}
          disabled={enCours}
        >
          {libelleConfirmer}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
