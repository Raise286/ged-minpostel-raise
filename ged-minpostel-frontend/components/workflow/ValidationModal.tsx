// ============================================================
// Composant : ValidationModal
// CHEMIN    : components/workflow/ValidationModal.tsx
// GED-MINPOSTEL — Modale de validation d'une étape du circuit
//
// Affiche un formulaire permettant à l'acteur concerné de
// valider l'étape courante du circuit documentaire, avec
// annotation optionnelle.
// ============================================================

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { useWorkflow } from "@/lib/hooks/useWorkflow";
import {
  schemaValidation,
  type IValidationFormData,
} from "@/lib/utils/validators";
import type { IDossier } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface ValidationModalProps {
  dossier: IDossier;
  ouverte: boolean;
  onFermer: () => void;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function ValidationModal({
  dossier,
  ouverte,
  onFermer,
}: ValidationModalProps) {
  const { valider, validationEnCours } = useWorkflow(dossier.id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IValidationFormData>({
    resolver: zodResolver(schemaValidation),
    defaultValues: { annotation: "" },
  });

  // Réinitialise le formulaire à la fermeture
  React.useEffect(() => {
    if (!ouverte) reset();
  }, [ouverte, reset]);

  // ----------------------------------------------------------
  // Soumission
  // ----------------------------------------------------------

  const onSoumettre = (data: IValidationFormData) => {
    valider(
      {
        idDossier: dossier.id,
        annotation: data.annotation || undefined,
      },
      {
        onSuccess: () => onFermer(),
      },
    );
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <Dialog
      ouverte={ouverte}
      onFermer={validationEnCours ? undefined : onFermer}
      titre="Valider et transmettre"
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
          <p className="text-xs text-slate-400 mt-1">
            {dossier.usager.denominationAffichable}
          </p>
        </div>

        {/* ── Message d'information ── */}
        <div className="flex items-start gap-2.5 p-3 bg-cm-vert/5 border border-cm-vert/20 rounded-lg mb-5">
          <CheckCircle2
            className="w-4 h-4 text-cm-vert shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm text-slate-700">
            En validant, vous transmettez ce dossier à l&apos;étape suivante du
            circuit documentaire. Cette action est enregistrée dans le journal
            d&apos;audit.
          </p>
        </div>

        {/* ── Annotation (optionnelle) ── */}
        <div className="mb-6">
          <label htmlFor="annotation-validation" className="label-field">
            Annotation{" "}
            <span className="text-slate-400 font-normal">(optionnelle)</span>
          </label>
          <textarea
            id="annotation-validation"
            rows={4}
            placeholder="Observations, instructions pour l'étape suivante…"
            className="input-field resize-none"
            {...register("annotation")}
            aria-describedby={errors.annotation ? "err-annotation" : undefined}
          />
          {errors.annotation && (
            <p id="err-annotation" className="error-field" role="alert">
              {errors.annotation.message}
            </p>
          )}
        </div>

        {/* ── Boutons ── */}
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variante="ghost"
            taille="md"
            onClick={onFermer}
            disabled={validationEnCours}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variante="primary"
            taille="md"
            iconeGauche={<CheckCircle2 className="w-4 h-4" />}
            chargement={validationEnCours}
          >
            Confirmer la validation
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
