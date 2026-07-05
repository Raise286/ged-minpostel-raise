// ============================================================
// Composant : QuotationModal
// CHEMIN    : components/workflow/QuotationModal.tsx
// GED-MINPOSTEL — Délégation nominative Directeur→Sous-Directeur,
// Sous-Directeur→Chef de Service, Chef de Service→Cadre Traitant.
// ============================================================

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, UserCheck, AlertCircle } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useWorkflow, useSubordonnesDirects } from "@/lib/hooks/useWorkflow";
import { useAuth } from "@/lib/hooks/useAuth";
import type { IDefinitionQuotation } from "@/lib/constants/workflow";
import type { IDossier } from "@/lib/types";

// Schéma Zod enrichi
const schemaQuotation = z.object({
  idDestinataire: z.string().min(1, "Veuillez désigner un destinataire."),
  delaiJours: z
    .number({ invalid_type_error: "Entrez un nombre de jours." })
    .int()
    .min(1, "Minimum 1 jour.")
    .max(30, "Maximum 30 jours.")
    .optional(),
  annotation: z.string().max(500, "500 caractères maximum.").optional(),
});

type IQuotationFormData = z.infer<typeof schemaQuotation>;

export interface QuotationModalProps {
  dossier: IDossier;
  definition: IDefinitionQuotation;
  ouverte: boolean;
  onFermer: () => void;
}

export function QuotationModal({
  dossier,
  definition,
  ouverte,
  onFermer,
}: QuotationModalProps) {
  const { utilisateur } = useAuth();
  const { quoter, quotationEnCours } = useWorkflow(dossier.id);
  const {
    data: subordonnes,
    isLoading: chargementSubordonnes,
    isError: erreurSubordonnes,
  } = useSubordonnesDirects(utilisateur?.id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IQuotationFormData>({
    resolver: zodResolver(schemaQuotation),
    defaultValues: { idDestinataire: "", annotation: "" },
  });

  React.useEffect(() => {
    if (!ouverte) reset();
  }, [ouverte, reset]);

  if (!utilisateur) return null;

  // Sécurité d'affichage : ne montrer que les subordonnés du bon rôle
  const candidats = (subordonnes ?? []).filter(
    (u) => u.role === definition.roleDestinataire,
  );

  const onSoumettre = (data: IQuotationFormData) => {
    quoter(
      {
        idDossier: dossier.id,
        idDestinataire: data.idDestinataire,
        annotation: data.annotation || undefined,
        idActeur: utilisateur.id,
        nomActeur: `${utilisateur.prenom} ${utilisateur.nom}`,
        roleActeur: utilisateur.role,
        delaiJours: data.delaiJours, // ← nouveau
      },
      { onSuccess: () => onFermer() },
    );
  };

  return (
    <Dialog
      ouverte={ouverte}
      onFermer={quotationEnCours ? undefined : onFermer}
      titre={definition.libelleAction}
      taille="md"
    >
      <form onSubmit={handleSubmit(onSoumettre)} noValidate>
        <div className="bg-slate-50 rounded-lg p-3 mb-5 border border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="ref-dossier text-xs font-semibold text-minpostel-blue">
              {dossier.numeroReference}
            </span>
            <BadgeStatut statut={dossier.statutActuel} />
          </div>
          <p className="text-sm text-slate-600 line-clamp-2">{dossier.objet}</p>
        </div>

        <div className="mb-4">
          <label htmlFor="destinataire-select" className="label-field">
            {definition.libelleDestinataire}{" "}
            <span className="text-cm-rouge" aria-hidden="true">
              *
            </span>
          </label>

          {chargementSubordonnes && (
            <div className="flex items-center gap-2 py-3 text-sm text-slate-500">
              <LoadingSpinner taille="sm" />
              Chargement des {definition.libelleDestinataire.toLowerCase()}s…
            </div>
          )}

          {erreurSubordonnes && (
            <div className="flex items-center gap-2 py-3 text-sm text-cm-rouge">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Impossible de charger la liste. Veuillez réessayer.
            </div>
          )}

          {!chargementSubordonnes &&
            !erreurSubordonnes &&
            candidats.length === 0 && (
              <p className="text-sm text-slate-500 py-2">
                Aucun {definition.libelleDestinataire.toLowerCase()} rattaché à
                votre entité n&apos;a été trouvé.
              </p>
            )}

          {!chargementSubordonnes &&
            !erreurSubordonnes &&
            candidats.length > 0 && (
              <div className="relative">
                <select
                  id="destinataire-select"
                  className="input-field appearance-none pr-9 cursor-pointer"
                  aria-required="true"
                  {...register("idDestinataire")}
                >
                  <option value="">
                    — Sélectionnez un{" "}
                    {definition.libelleDestinataire.toLowerCase()} —
                  </option>
                  {candidats.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.prenom} {u.nom} — {u.libelleEntiteRattachement}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            )}

          {errors.idDestinataire && (
            <p className="error-field" role="alert">
              {errors.idDestinataire.message}
            </p>
          )}
        </div>

        <div className="mb-6">
          <label htmlFor="annotation-quotation" className="label-field">
            Instruction{" "}
            <span className="text-slate-400 font-normal">(optionnelle)</span>
          </label>
          <div className="mb-4">
            <label htmlFor="delai-quotation" className="label-field">
              Délai imparti{" "}
              <span className="text-slate-400 font-normal">
                (jours ouvrables, optionnel)
              </span>
            </label>
            <input
              id="delai-quotation"
              type="number"
              min={1}
              max={30}
              placeholder="Ex : 5"
              className="input-field w-32"
              {...register("delaiJours", { valueAsNumber: true })}
            />
            {errors.delaiJours && (
              <p className="error-field" role="alert">
                {errors.delaiJours.message}
              </p>
            )}
          </div>
          <textarea
            id="annotation-quotation"
            rows={3}
            placeholder="Orientation particulière, délai prioritaire, point d'attention…"
            className="input-field resize-none"
            {...register("annotation")}
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variante="ghost"
            taille="md"
            onClick={onFermer}
            disabled={quotationEnCours}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variante="primary"
            taille="md"
            iconeGauche={<UserCheck className="w-4 h-4" />}
            chargement={quotationEnCours}
            disabled={
              chargementSubordonnes ||
              erreurSubordonnes ||
              candidats.length === 0
            }
          >
            Confirmer la quotation
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
