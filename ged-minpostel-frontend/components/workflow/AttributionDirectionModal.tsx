// ============================================================
// Composant : AttributionDirectionModal
// CHEMIN    : components/workflow/AttributionDirectionModal.tsx
// GED-MINPOSTEL — Modale d'attribution d'une direction (Ministre)
//
// Permet au Ministre de désigner la Direction compétente
// pour traiter un dossier (étape 3 du circuit documentaire).
// Charge la liste des directions depuis l'API.
// ============================================================

"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, AlertCircle, ChevronDown } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useWorkflow, useDirections } from "@/lib/hooks/useWorkflow";
import {
  schemaAttribution,
  type IAttributionFormData,
} from "@/lib/utils/validators";
import type { IDossier } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface AttributionDirectionModalProps {
  dossier: IDossier;
  ouverte: boolean;
  onFermer: () => void;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function AttributionDirectionModal({
  dossier,
  ouverte,
  onFermer,
}: AttributionDirectionModalProps) {
  const { attribuer, attributionEnCours } = useWorkflow(dossier.id);
  const {
    data: directions,
    isLoading: directionsEnChargement,
    isError: erreurDirections,
  } = useDirections();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors },
  } = useForm<IAttributionFormData>({
    resolver: zodResolver(schemaAttribution),
    defaultValues: { idDirection: "", annotationMinistre: "" },
  });

  const idDirectionSelectionnee = watch("idDirection");
  const directionSelectionnee = directions?.find(
    (d) => d.id === idDirectionSelectionnee,
  );

  // Réinitialise à la fermeture
  React.useEffect(() => {
    if (!ouverte) reset();
  }, [ouverte, reset]);

  // ----------------------------------------------------------
  // Soumission
  // ----------------------------------------------------------

  const onSoumettre = (data: IAttributionFormData) => {
    attribuer(
      {
        idDossier: dossier.id,
        idDirection: data.idDirection,
        annotationMinistre: data.annotationMinistre || undefined,
      },
      { onSuccess: () => onFermer() },
    );
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <Dialog
      ouverte={ouverte}
      onFermer={attributionEnCours ? undefined : onFermer}
      titre="Attribuer à une direction"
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
            Usager : {dossier.usager.denominationAffichable}
          </p>
        </div>

        {/* ── Sélection de la direction ── */}
        <div className="mb-4">
          <label htmlFor="direction-select" className="label-field">
            Direction compétente{" "}
            <span className="text-cm-rouge" aria-hidden="true">
              *
            </span>
          </label>

          {/* Chargement des directions */}
          {directionsEnChargement && (
            <div className="flex items-center gap-2 py-3 text-sm text-slate-500">
              <LoadingSpinner taille="sm" />
              Chargement des directions…
            </div>
          )}

          {/* Erreur de chargement */}
          {erreurDirections && (
            <div className="flex items-center gap-2 py-3 text-sm text-cm-rouge">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Impossible de charger les directions. Veuillez réessayer.
            </div>
          )}

          {/* Select des directions */}
          {!directionsEnChargement && !erreurDirections && (
            <div className="relative">
              <Controller
                name="idDirection"
                control={control}
                render={({ field }) => (
                  <select
                    id="direction-select"
                    className="input-field appearance-none pr-9 cursor-pointer"
                    aria-required="true"
                    aria-describedby={
                      errors.idDirection ? "err-direction" : undefined
                    }
                    {...field}
                  >
                    <option value="">— Sélectionnez une direction —</option>
                    {directions
                      ?.filter((d) => d.actif)
                      .map((direction) => (
                        <option key={direction.id} value={direction.id}>
                          {direction.sigle} — {direction.intituleComplet}
                        </option>
                      ))}
                  </select>
                )}
              />
              <ChevronDown
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          )}

          {errors.idDirection && (
            <p id="err-direction" className="error-field" role="alert">
              {errors.idDirection.message}
            </p>
          )}
        </div>

        {/* ── Informations sur la direction sélectionnée ── */}
        {directionSelectionnee && (
          <div className="bg-minpostel-blue/5 border border-minpostel-blue/15 rounded-lg p-3 mb-4">
            <div className="flex items-start gap-2">
              <Building2
                className="w-4 h-4 text-minpostel-blue shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-minpostel-navy">
                  {directionSelectionnee.sigle}
                </p>
                <p className="text-xs text-slate-600">
                  {directionSelectionnee.intituleComplet}
                </p>
                {directionSelectionnee.nomDirecteurActuel && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Directeur : {directionSelectionnee.nomDirecteurActuel}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Annotation du Ministre (optionnelle) ── */}
        <div className="mb-6">
          <label htmlFor="annotation-ministre" className="label-field">
            Instruction du Ministre{" "}
            <span className="text-slate-400 font-normal">(optionnelle)</span>
          </label>
          <textarea
            id="annotation-ministre"
            rows={3}
            placeholder="Orientation particulière, délai prioritaire, point d'attention…"
            className="input-field resize-none"
            {...register("annotationMinistre")}
            aria-describedby={
              errors.annotationMinistre ? "err-annotation-ministre" : undefined
            }
          />
          {errors.annotationMinistre && (
            <p
              id="err-annotation-ministre"
              className="error-field"
              role="alert"
            >
              {errors.annotationMinistre.message}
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
            disabled={attributionEnCours}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variante="primary"
            taille="md"
            iconeGauche={<Building2 className="w-4 h-4" />}
            chargement={attributionEnCours}
            disabled={directionsEnChargement || erreurDirections}
          >
            Confirmer l&apos;attribution
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
