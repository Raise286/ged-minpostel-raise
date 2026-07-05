// ============================================================
// Hook : useAnalyseReponses
// CHEMIN : lib/hooks/useAnalyseReponses.ts
// GED-MINPOSTEL — TanStack Query pour le module Analyse §3.8
// ============================================================

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getDossiersFavorables } from "@/lib/api/analyse-reponses.api";
import {
  getSuivisTerrain,
  proposerSuiviTerrain,
  mettreAJourSuivi,
  getBeneficiairesEligibles,
} from "@/lib/api/suivi-terrain.api";
import type { IFiltreAnalyseReponses } from "@/lib/api/analyse-reponses.api";
import type { IFiltreSuiviTerrain } from "@/lib/api/suivi-terrain.api";
import type { ISuiviTerrainPayload } from "@/lib/types";

// ----------------------------------------------------------
// Clés de cache TanStack Query
// ----------------------------------------------------------

export const QUERY_KEYS = {
  analyseReponses: (filtres: IFiltreAnalyseReponses) =>
    ["analyse-reponses", "list", filtres] as const,
  suivisTerrain: (filtres: IFiltreSuiviTerrain) =>
    ["suivi-terrain", "list", filtres] as const,
  beneficiairesEligibles: () => ["suivi-terrain", "eligibles"] as const,
};

// ----------------------------------------------------------
// Hook : liste des dossiers favorables (Analyse Réponses)
// ----------------------------------------------------------

export function useAnalyseReponses(filtres: IFiltreAnalyseReponses = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.analyseReponses(filtres),
    queryFn: () => getDossiersFavorables(filtres),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// ----------------------------------------------------------
// Hook : liste des suivis terrain
// ----------------------------------------------------------

export function useSuivisTerrain(filtres: IFiltreSuiviTerrain = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.suivisTerrain(filtres),
    queryFn: () => getSuivisTerrain(filtres),
    staleTime: 2 * 60 * 1000,
  });
}

// ----------------------------------------------------------
// Hook : bénéficiaires éligibles au suivi terrain
// ----------------------------------------------------------

export function useBeneficiairesEligibles() {
  return useQuery({
    queryKey: QUERY_KEYS.beneficiairesEligibles(),
    queryFn: getBeneficiairesEligibles,
    staleTime: 5 * 60 * 1000,
  });
}

// ----------------------------------------------------------
// Mutation : proposer un suivi terrain
// ----------------------------------------------------------

export function useProposerSuiviTerrain() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ISuiviTerrainPayload) =>
      proposerSuiviTerrain(payload),
    onSuccess: () => {
      toast.success("Suivi terrain proposé avec succès.");
      queryClient.invalidateQueries({ queryKey: ["suivi-terrain"] });
    },
    onError: () => {
      toast.error(
        "Impossible de proposer le suivi terrain. Veuillez réessayer.",
      );
    },
  });
}

// ----------------------------------------------------------
// Mutation : mettre à jour un suivi terrain
// ----------------------------------------------------------

export function useMettreAJourSuivi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<ISuiviTerrainPayload>;
    }) => mettreAJourSuivi(id, payload),
    onSuccess: () => {
      toast.success("Suivi terrain mis à jour.");
      queryClient.invalidateQueries({ queryKey: ["suivi-terrain"] });
    },
    onError: () => {
      toast.error("Impossible de mettre à jour le suivi. Veuillez réessayer.");
    },
  });
}
