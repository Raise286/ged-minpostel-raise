// ============================================================
// Hook : useNotifications
// CHEMIN : lib/hooks/useNotifications.ts
// GED-MINPOSTEL — Notifications in-app avec polling automatique
//
// Stratégie : polling toutes les 30 secondes (fallback SSE).
// Le hook synchronise le store Zustand avec TanStack Query.
// ============================================================

"use client";

import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getNotifications,
  marquerNotificationLue,
  marquerToutesLues,
} from "@/lib/api/notifications.api";
import { useNotificationsStore } from "@/lib/stores/notifications.store";
import type { INotification } from "@/lib/types";

// ----------------------------------------------------------
// Clés de cache TanStack Query
// ----------------------------------------------------------

export const clesNotifications = {
  tout: ["notifications"] as const,
  liste: () => ["notifications", "liste"] as const,
};

// ----------------------------------------------------------
// Délai de polling (30 secondes)
// ----------------------------------------------------------

const INTERVALLE_POLLING_MS = 30_000;

// ----------------------------------------------------------
// Hook principal : useNotifications
// ----------------------------------------------------------

/**
 * Hook centralisant toutes les opérations sur les notifications.
 * Effectue un polling automatique toutes les 30 secondes et synchronise
 * les données avec le store Zustand (pour affichage dans le Header).
 *
 * @example
 * const { notifications, nombreNonLues, marquerLue } = useNotifications();
 */
export function useNotifications() {
  const queryClient = useQueryClient();
  const { setNotifications, marquerCommeLue, marquerToutesCommeLues } =
    useNotificationsStore();

  // ----------------------------------------------------------
  // Requête : Récupération des notifications avec polling
  // ----------------------------------------------------------

  const { data, isLoading, isError } = useQuery({
    queryKey: clesNotifications.liste(),
    queryFn: getNotifications,
    // Polling toutes les 30 secondes en arrière-plan
    refetchInterval: INTERVALLE_POLLING_MS,
    // Continuer le polling même si la fenêtre est inactive
    refetchIntervalInBackground: false,
    // Données périmées après 1 minute
    staleTime: 60_000,
  });

  // Synchronisation avec le store Zustand à chaque mise à jour
  useEffect(() => {
    if (data) {
      setNotifications(data.contenu, data.nonLues);
    }
  }, [data, setNotifications]);

  // ----------------------------------------------------------
  // Mutation : Marquer une notification comme lue
  // ----------------------------------------------------------

  const { mutate: marquerLue } = useMutation({
    mutationFn: (id: string) => marquerNotificationLue(id),
    onMutate: (id) => {
      // Optimistic update : mise à jour immédiate du store
      marquerCommeLue(id);
    },
    onError: (_, id) => {
      // En cas d'erreur, on re-synchronise depuis le cache
      queryClient.invalidateQueries({ queryKey: clesNotifications.liste() });
      console.error(`[GED-MINPOSTEL] Erreur marquage notification ${id}`);
    },
    onSuccess: () => {
      // Invalide le cache pour refetch propre
      queryClient.invalidateQueries({ queryKey: clesNotifications.liste() });
    },
  });

  // ----------------------------------------------------------
  // Mutation : Marquer toutes les notifications comme lues
  // ----------------------------------------------------------

  const { mutate: marquerToutes, isPending: marquageEnCours } = useMutation({
    mutationFn: marquerToutesLues,
    onMutate: () => {
      // Optimistic update
      marquerToutesCommeLues();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clesNotifications.liste() });
      toast.success("Toutes les notifications ont été marquées comme lues.");
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: clesNotifications.liste() });
      toast.error(
        "Impossible de marquer les notifications. Veuillez réessayer.",
      );
    },
  });

  // ----------------------------------------------------------
  // Retour du hook
  // ----------------------------------------------------------

  const notifications: INotification[] = data?.contenu ?? [];
  const nombreNonLues: number = data?.nonLues ?? 0;

  return {
    notifications,
    nombreNonLues,
    chargement: isLoading,
    erreur: isError,
    marquerLue,
    marquerToutes,
    marquageEnCours,
    /** Force un rechargement immédiat (ex: focus fenêtre) */
    rafraichir: () =>
      queryClient.invalidateQueries({ queryKey: clesNotifications.liste() }),
  };
}
