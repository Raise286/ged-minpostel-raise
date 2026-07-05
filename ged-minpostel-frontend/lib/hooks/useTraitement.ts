// ============================================================
// Hook : useTraitement
// CHEMIN : lib/hooks/useTraitement.ts
// GED-MINPOSTEL — Module Traitement/Corrections
//
// Centralise toutes les queries et mutations pour :
//   - la liste des dossiers en correction
//   - les documents actifs (note + proposition)
//   - la sauvegarde / soumission de documents
//   - l'historique des versions
//   - les annotations de correction
//   - la demande de correction d'un supérieur
// ============================================================

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getDossiersEnCorrection,
  getDocumentsActifs,
  sauvegarderDocument,
  getVersionsDocument,
  getAnnotationsCorrection,
  demanderCorrection,
} from "@/lib/api/corrections.api";
import { useAuthStore } from "@/lib/stores/auth.store";
import { post, get } from "@/lib/api/client";
import { IUtilisateur, IApiResponse } from "@/lib/types";
import type {
  ISauvegarderDocumentPayload,
  IDemanderCorrectionPayload,
} from "@/lib/types/correction.types";

// ──────────────────────────────────────────────────────────────
// Clés de cache
// ──────────────────────────────────────────────────────────────

export const clesTraitement = {
  /** Liste des dossiers en correction */
  liste: ["corrections", "liste"] as const,
  /** Documents actifs d'un dossier */
  documentsActifs: (idDossier: string) =>
    ["corrections", idDossier, "documents-actifs"] as const,
  /** Historique des versions */
  versions: (idDossier: string) =>
    ["corrections", idDossier, "versions"] as const,
  /** Annotations de correction */
  annotations: (idDossier: string) =>
    ["corrections", idDossier, "annotations"] as const,
};

// ──────────────────────────────────────────────────────────────
// Hook liste : dossiers en cours de correction
//
// Le mock (GET /api/v1/corrections) retourne TOUS les dossiers
// éligibles à une correction, tous rôles confondus — voir le
// commentaire dans corrections.handlers.ts. Ce hook ne garde donc,
// côté client, que les dossiers dont l'utilisateur CONNECTÉ est le
// correcteur désigné (idValideur === utilisateur.id). Sans ce filtre,
// n'importe quel acteur voit les dossiers en attente chez tout le
// monde, quel que soit son propre niveau hiérarchique.
// ──────────────────────────────────────────────────────────────

export function useDossiersEnCorrection() {
  const utilisateur = useAuthStore((s) => s.utilisateur);

  return useQuery({
    queryKey: [...clesTraitement.liste, utilisateur?.id],
    queryFn: getDossiersEnCorrection,
    select: (dossiers) =>
      utilisateur
        ? dossiers.filter((d) => d.idValideur === utilisateur.id)
        : [],
    enabled: Boolean(utilisateur),
    staleTime: 30_000,
  });
}

// ──────────────────────────────────────────────────────────────
// Hook détail : données d'un dossier en cours de traitement
// ──────────────────────────────────────────────────────────────

export function useTraitement(idDossier: string) {
  const queryClient = useQueryClient();

  // Documents actifs (note + proposition)
  const {
    data: documentsActifs,
    isLoading: chargementDocuments,
    isError: erreurDocuments,
  } = useQuery({
    queryKey: clesTraitement.documentsActifs(idDossier),
    queryFn: () => getDocumentsActifs(idDossier),
    enabled: Boolean(idDossier),
  });
 
  const utilisateur = useAuthStore((s) => s.utilisateur);
  const { data: superieurs, isLoading: chargementSuperieurs } = useQuery({
    queryKey: ["utilisateurs", "superieurs", utilisateur?.id],
    queryFn: async () => {
      const res = await get<IApiResponse<IUtilisateur[]>>(`/utilisateurs/superieurs/${utilisateur?.id}`);
      return res.data;
    },
    enabled: Boolean(utilisateur?.id),
  });

  // Historique des versions
  const { data: versions, isLoading: chargementVersions } = useQuery({
    queryKey: clesTraitement.versions(idDossier),
    queryFn: () => getVersionsDocument(idDossier),
    enabled: Boolean(idDossier),
  });

  // Annotations de correction
  const { data: annotations, isLoading: chargementAnnotations } = useQuery({
    queryKey: clesTraitement.annotations(idDossier),
    queryFn: () => getAnnotationsCorrection(idDossier),
    enabled: Boolean(idDossier),
  });

  // ── Mutation : sauvegarder un document (brouillon ou soumission) ──

  const { mutate: sauvegarder, isPending: sauvegardeEnCours } = useMutation({
    mutationFn: (payload: ISauvegarderDocumentPayload) =>
      sauvegarderDocument(idDossier, payload),
    onSuccess: (_data, variables) => {
      // Invalider les deux queries impactées
      queryClient.invalidateQueries({
        queryKey: clesTraitement.documentsActifs(idDossier),
      });
      queryClient.invalidateQueries({
        queryKey: clesTraitement.versions(idDossier),
      });
      // Invalider la liste pour mettre à jour la dernière version affichée
      queryClient.invalidateQueries({ queryKey: clesTraitement.liste });

      toast.success(
        variables.soumettre
          ? "Document soumis au supérieur hiérarchique."
          : "Brouillon sauvegardé.",
      );
    },
    onError: () => {
      toast.error("Impossible de sauvegarder le document. Veuillez réessayer.");
    },
  });

  // ── Mutation : demander des corrections (supérieur → inférieur) ──

  const { mutate: demanderCorrections, isPending: correctionEnCours } =
    useMutation({
      mutationFn: (payload: IDemanderCorrectionPayload) =>
        demanderCorrection(idDossier, payload),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: clesTraitement.annotations(idDossier),
        });
        queryClient.invalidateQueries({ queryKey: clesTraitement.liste });
        // Invalider aussi le dossier pour mettre à jour son statut
        queryClient.invalidateQueries({ queryKey: ["dossiers", idDossier] });
        toast.success("Corrections demandées. Le dossier a été renvoyé.");
      },
      onError: () => {
        toast.error(
          "Impossible d'envoyer les corrections. Veuillez réessayer.",
        );
      },
    });
  
    const { mutate: soumettreGlobal, isPending: soumissionEnCours } =
      useMutation({
        mutationFn: (idSuperieur: string) =>
          post(`/corrections/${idDossier}/soumettre-global`, {
            idSuperieur,
            idActeur: utilisateur?.id,
          }),
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: clesTraitement.liste });
          queryClient.invalidateQueries({ queryKey: ["dossiers", idDossier] });
          toast.success("Document soumis en correction avec succès.");
          // Optionnel : rediriger vers la liste des dossiers à traiter après succès
          window.location.href = "/dossiers/a-traiter";
        },
        onError: () => {
          toast.error(
            "Impossible de soumettre le document. Vérifiez que vous avez bien enregistré vos brouillons.",
          );
        },
      });

  return {
    // Données
    noteInterne: documentsActifs?.noteInterne ?? null,
    propositionReponse: documentsActifs?.propositionReponse ?? null,
    versions: versions ?? [],
    annotations: annotations ?? [],
    // États
    chargement:
      chargementDocuments || chargementVersions || chargementAnnotations,
    erreur: erreurDocuments,
    // Actions
    sauvegarder,
    sauvegardeEnCours,
    demanderCorrections,
    correctionEnCours,
    superieurs,
    chargementSuperieurs,
    soumettreGlobal,
    soumissionEnCours
  };
}
