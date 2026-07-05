// ============================================================
// Hook : useWorkflow
// CHEMIN : lib/hooks/useWorkflow.ts
// GED-MINPOSTEL — Actions du circuit documentaire
//
// Centralise les mutations de workflow :
//  - Validation d'étape
//  - Rejet d'étape
//  - Attribution de direction (Ministre)
//  - Expédition réponse (Courrier Central)
//  - Clôture dossier
// ============================================================

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  validerEtape,
  rejeterEtape,
  attribuerDirection,
  expedierReponse,
  cloturerDossier,
  getDirections,
} from "@/lib/api/workflow.api";
import { clesDossiers } from "@/lib/hooks/useDossier";
import type {
  IValidationPayload,
  IRejetPayload,
  IAttributionDirectionPayload,
  IDirection,
} from "@/lib/types";
import { quoterDossier, getSubordonnesDirects } from "@/lib/api/workflow.api";
import type { IQuotationPayload, IUtilisateur } from "@/lib/types";
import { traiterDossier } from "@/lib/api/workflow.api";
import type { ITraiterPayload } from "@/lib/types";
// ----------------------------------------------------------
// Hook : Récupération des directions disponibles
// ----------------------------------------------------------

/**
 * Récupère la liste des directions du MINPOSTEL.
 * Utilisée dans la modale d'attribution du Ministre.
 */
export function useDirections() {
  return useQuery<IDirection[]>({
    queryKey: ["directions"],
    queryFn: getDirections,
    // Les directions changent rarement — cache de 10 minutes
    staleTime: 10 * 60 * 1000,
  });
}

// ----------------------------------------------------------
// Hook principal : useWorkflow
// ----------------------------------------------------------

/**
 * Hook fournissant toutes les mutations du circuit documentaire
 * pour un dossier donné.
 *
 * Après chaque mutation réussie, le cache TanStack Query du dossier
 * est invalidé pour forcer le rechargement du statut et de l'historique.
 *
 * @param idDossier - Identifiant du dossier concerné
 *
 * @example
 * const { valider, rejeter, attribuer } = useWorkflow("dossier-123");
 * valider({ idDossier: "dossier-123", annotation: "Validé" });
 */
export function useWorkflow(idDossier: string) {
  const queryClient = useQueryClient();

  /** Invalide le cache du dossier et de la liste après une action */
  const invaliderCacheDossier = () => {
    queryClient.invalidateQueries({
      queryKey: clesDossiers.detail(idDossier),
    });
    queryClient.invalidateQueries({ queryKey: clesDossiers.tout });
  };

  // ----------------------------------------------------------
  // Mutation : Valider l'étape courante
  // ----------------------------------------------------------

  const { mutate: valider, isPending: validationEnCours } = useMutation({
    mutationFn: (payload: IValidationPayload) => validerEtape(payload),
    onSuccess: () => {
      invaliderCacheDossier();
      toast.success("Étape validée avec succès.");
    },
    onError: () => {
      toast.error("Impossible de valider l'étape. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Mutation : Rejeter l'étape courante
  // ----------------------------------------------------------

  const { mutate: rejeter, isPending: rejetEnCours } = useMutation({
    mutationFn: (payload: IRejetPayload) => rejeterEtape(payload),
    onSuccess: () => {
      invaliderCacheDossier();
      toast.success("Étape rejetée. Le motif a été enregistré.");
    },
    onError: () => {
      toast.error("Impossible d'enregistrer le rejet. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Mutation : Attribution d'une direction (Ministre)
  // ----------------------------------------------------------

  const { mutate: attribuer, isPending: attributionEnCours } = useMutation({
    mutationFn: (payload: IAttributionDirectionPayload) =>
      attribuerDirection(payload),
    onSuccess: () => {
      invaliderCacheDossier();
      toast.success("Direction assignée avec succès.");
    },
    onError: () => {
      toast.error("Impossible d'assigner la direction. Veuillez réessayer.");
    },
  });

  const { mutate: quoter, isPending: quotationEnCours } = useMutation({
    mutationFn: (payload: IQuotationPayload) => quoterDossier(payload),
    onSuccess: () => {
      invaliderCacheDossier();
      toast.success("Dossier quoté avec succès.");
    },
    onError: () => {
      toast.error("Impossible de quoter le dossier. Veuillez réessayer.");
    },
  });


  // ----------------------------------------------------------
  // Mutation : Expédition de la réponse (Courrier Central)
  // ----------------------------------------------------------

  const { mutate: expedier, isPending: expeditionEnCours } = useMutation({
    mutationFn: () => expedierReponse(idDossier),
    onSuccess: () => {
      invaliderCacheDossier();
      toast.success("Réponse expédiée à l'usager.");
    },
    onError: () => {
      toast.error("Impossible d'expédier la réponse. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Mutation : Clôture du dossier
  // ----------------------------------------------------------

  const { mutate: cloturer, isPending: clotureEnCours } = useMutation({
    mutationFn: (typeReponse: "FAVORABLE" | "DEFAVORABLE") =>
      cloturerDossier(idDossier, typeReponse),
    onSuccess: (_, typeReponse) => {
      invaliderCacheDossier();
      const message =
        typeReponse === "FAVORABLE"
          ? "Dossier clôturé favorablement."
          : "Dossier clôturé défavorablement.";
      toast.success(message);
    },
    onError: () => {
      toast.error("Impossible de clôturer le dossier. Veuillez réessayer.");
    },
  });
  const { mutate: traiter, isPending: priseEnChargeEnCours } = useMutation({
    mutationFn: (payload: ITraiterPayload) => traiterDossier(payload),
    onSuccess: () => {
      invaliderCacheDossier();
      queryClient.invalidateQueries({ queryKey: ["dossiers", "a-traiter"] });
      toast.success(
        "Dossier pris en charge. Il apparaît désormais dans vos dossiers à traiter.",
      );
    },
    onError: () => {
      toast.error(
        "Impossible de prendre en charge ce dossier. Veuillez réessayer.",
      );
    },
  });

  // ----------------------------------------------------------
  // Retour du hook
  // ----------------------------------------------------------

  return {
    valider,
    validationEnCours,
    rejeter,
    rejetEnCours,
    attribuer,
    attributionEnCours,
    quoter,
    quotationEnCours, // ← ajouté
    expedier,
    expeditionEnCours,
    cloturer,
    clotureEnCours,
    traiter,
    priseEnChargeEnCours,
    actionEnCours:
      validationEnCours ||
      rejetEnCours ||
      attributionEnCours ||
      quotationEnCours ||
      expeditionEnCours ||
      clotureEnCours||
      priseEnChargeEnCours,
    
  };
}




/** Subordonnés directs d'un Directeur/Sous-Directeur/Chef de Service */
export function useSubordonnesDirects(idSuperieur: string | undefined) {
  return useQuery<IUtilisateur[]>({
    queryKey: ["utilisateurs", "subordonnes", idSuperieur],
    queryFn: () => getSubordonnesDirects(idSuperieur as string),
    enabled: Boolean(idSuperieur),
    staleTime: 5 * 60 * 1000,
  });
}
