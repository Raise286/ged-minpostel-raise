// ============================================================
// Composant : RejetModal
// CHEMIN    : components/workflow/RejetModal.tsx
// GED-MINPOSTEL — Modale de rejet d'une étape du circuit
//
// Le motif de rejet est obligatoire (min 10 caractères).
// Conforme au CDC §3.4 : tout rejet doit être justifié.
// ============================================================

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { XCircle, AlertTriangle } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { useWorkflow } from "@/lib/hooks/useWorkflow";
import { schemaRejet, type IRejetFormData } from "@/lib/utils/validators";
import type { IDossier } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface RejetModalProps {
  dossier: IDossier;
  ouverte: boolean;
  onFermer: () => void;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function RejetModal({ dossier, ouverte, onFermer }: RejetModalProps) {
  const { rejeter, rejetEnCours } = useWorkflow(dossier.id);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<IRejetFormData>({
    resolver: zodResolver(schemaRejet),
    defaultValues: { motifRejet: "" },
  });

  const motif = watch("motifRejet");

  // Réinitialise à la fermeture
  React.useEffect(() => {
    if (!ouverte) reset();
  }, [ouverte, reset]);

  // ----------------------------------------------------------
  // Soumission
  // ----------------------------------------------------------

  const onSoumettre = (data: IRejetFormData) => {
    rejeter(
      { idDossier: dossier.id, motifRejet: data.motifRejet },
      { onSuccess: () => onFermer() },
    );
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <Dialog
      ouverte={ouverte}
      onFermer={rejetEnCours ? undefined : onFermer}
      titre="Rejeter le dossier"
      taille="md"
    >
      <form onSubmit={handleSubmit(onSoumettre)} noValidate>
        {/* ── Résumé du dossier ── */}
        <div className="bg-slate-50 rounded-lg p-3 mb-5 border border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="ref-dossier text-xs font-semibold text-minpostel-blue">
              {dossier.numeroReference}
            </span>
            <BadgeStatut statut={dossier.statutActuel} />
          </div>
          <p className="text-sm text-slate-600 line-clamp-2">{dossier.objet}</p>
        </div>

        {/* ── Avertissement ── */}
        <div className="flex items-start gap-2.5 p-3 bg-cm-rouge/5 border border-cm-rouge/20 rounded-lg mb-5">
          <AlertTriangle
            className="w-4 h-4 text-cm-rouge shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm text-slate-700">
            Le rejet renverra ce dossier à l&apos;étape précédente. Le motif
            saisi sera visible par tous les acteurs du circuit et enregistré
            dans le journal d&apos;audit.
          </p>
        </div>

        {/* ── Motif de rejet (obligatoire) ── */}
        <div className="mb-6">
          <label htmlFor="motif-rejet" className="label-field">
            Motif du rejet{" "}
            <span className="text-cm-rouge" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="motif-rejet"
            rows={5}
            placeholder="Expliquez clairement la raison du rejet et les corrections attendues…"
            className="input-field resize-none"
            {...register("motifRejet")}
            aria-required="true"
            aria-describedby={errors.motifRejet ? "err-motif" : "aide-motif"}
          />

          {/* Compteur de caractères + erreur */}
          <div className="flex items-center justify-between mt-1">
            {errors.motifRejet ? (
              <p id="err-motif" className="error-field" role="alert">
                {errors.motifRejet.message}
              </p>
            ) : (
              <p id="aide-motif" className="text-xs text-slate-400">
                Minimum 10 caractères
              </p>
            )}
            <span className="text-xs text-slate-400">
              {motif.length} / 1000
            </span>
          </div>
        </div>

        {/* ── Boutons ── */}
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variante="ghost"
            taille="md"
            onClick={onFermer}
            disabled={rejetEnCours}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variante="danger"
            taille="md"
            iconeGauche={<XCircle className="w-4 h-4" />}
            chargement={rejetEnCours}
          >
            Confirmer le rejet
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
