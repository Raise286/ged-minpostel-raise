// ============================================================
// Hook : useDossier
// CHEMIN : lib/hooks/useDossier.ts
// GED-MINPOSTEL — Hooks TanStack Query pour les dossiers
// ============================================================

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getDossiers,
  getDossierById,
  enregistrerDossier,
  ajouterAnnotation,
} from "@/lib/api/dossiers.api";
import type { IFiltreDossiers, IFormulaireEnregistrement } from "@/lib/types";

// ----------------------------------------------------------
// Clés de cache TanStack Query
// ----------------------------------------------------------

export const clesDossiers = {
  /** Toutes les requêtes liées aux dossiers */
  tout: ["dossiers"] as const,
  /** Liste avec filtres */
  liste: (filtres: IFiltreDossiers) => ["dossiers", "liste", filtres] as const,
  /** Détail d'un dossier */
  detail: (id: string) => ["dossiers", "detail", id] as const,
};

// ----------------------------------------------------------
// Hook : Liste des dossiers
// ----------------------------------------------------------

export function useDossiers(filtres: IFiltreDossiers = {}) {
  return useQuery({
    queryKey: clesDossiers.liste(filtres),
    queryFn: () => getDossiers(filtres),
    staleTime: 60 * 1000, // 1 minute
    placeholderData: (prev) => prev, // Garde les données précédentes lors du refetch
  });
}

// ----------------------------------------------------------
// Hook : Détail d'un dossier
// ----------------------------------------------------------

export function useDossierDetail(id: string | null) {
  return useQuery({
    queryKey: clesDossiers.detail(id ?? ""),
    queryFn: () => getDossierById(id!),
    enabled: !!id,
    staleTime: 30 * 1000, // 30 secondes
  });
}

// ----------------------------------------------------------
// Hook : Création d'un dossier
// ----------------------------------------------------------

export function useCreerDossier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formulaire: IFormulaireEnregistrement) =>
      enregistrerDossier(formulaire),
    onSuccess: (data) => {
      // Invalide le cache de la liste pour forcer le rechargement
      queryClient.invalidateQueries({ queryKey: clesDossiers.tout });
      toast.success(
        `Dossier enregistré avec succès — Référence : ${data.numeroReference}`,
      );
    },
    onError: () => {
      toast.error("Échec de l'enregistrement du dossier. Veuillez réessayer.");
    },
  });
}

// ----------------------------------------------------------
// Hook : Ajout d'une annotation
// ----------------------------------------------------------

export function useAjouterAnnotation(idDossier: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      contenu,
      visibilite,
    }: {
      contenu: string;
      visibilite?: "ALL" | "HIERARCHY";
    }) => ajouterAnnotation(idDossier, contenu, visibilite),
    onSuccess: () => {
      // Invalide le cache du dossier concerné
      queryClient.invalidateQueries({
        queryKey: clesDossiers.detail(idDossier),
      });
      toast.success("Annotation ajoutée.");
    },
  });
}
