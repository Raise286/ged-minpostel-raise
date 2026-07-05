// ============================================================
// Hook : useCorrections
// CHEMIN : lib/hooks/useCorrections.ts
// GED-MINPOSTEL — Module Corrections (Section 3.7 du CDC)
//
// Centralise l'accès aux messages de collaboration et aux
// snapshots d'état du document pour un dossier donné.
// Polling léger sur les messages pour simuler le temps réel
// en l'absence de WebSocket côté backend.
// ============================================================

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getMessagesCorrection,
  envoyerMessageCorrection,
  getSnapshots,
  creerSnapshot,
  type IMessageCorrectionPayload,
  type ISnapshotPayload,
} from "@/lib/api/corrections.api";

// Intervalle de rafraîchissement des messages (simulateur de temps réel)
const INTERVALLE_POLLING_MS = 8000;

/**
 * Hook principal du module Corrections pour un dossier précis.
 * Fournit : messages, snapshots, état de chargement, et mutations.
 */
export function useCorrections(idDossier: string) {
  const queryClient = useQueryClient();

  // ----------------------------------------------------------
  // Lecture : messages de la session de correction
  // ----------------------------------------------------------
  const {
    data: donneesMessages,
    isLoading: chargementMessages,
    isError: erreurMessages,
  } = useQuery({
    queryKey: ["corrections", idDossier, "messages"],
    queryFn: () => getMessagesCorrection(idDossier),
    enabled: Boolean(idDossier),
    refetchInterval: INTERVALLE_POLLING_MS,
  });

  // ----------------------------------------------------------
  // Lecture : snapshots d'état du document (début/fin de session)
  // ----------------------------------------------------------
  const {
    data: snapshots,
    isLoading: chargementSnapshots,
    isError: erreurSnapshots,
  } = useQuery({
    queryKey: ["corrections", idDossier, "snapshots"],
    queryFn: () => getSnapshots(idDossier),
    enabled: Boolean(idDossier),
  });

  // ----------------------------------------------------------
  // Mutation : envoyer un message
  // ----------------------------------------------------------
  const { mutate: envoyerMessage, isPending: envoiEnCours } = useMutation({
    mutationFn: (payload: IMessageCorrectionPayload) =>
      envoyerMessageCorrection(idDossier, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["corrections", idDossier, "messages"],
      });
    },
    onError: () => {
      toast.error("Impossible d'envoyer le message. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Mutation : créer un snapshot (début ou fin de session)
  // ----------------------------------------------------------
  const { mutate: enregistrerSnapshot, isPending: snapshotEnCours } =
    useMutation({
      mutationFn: (payload: ISnapshotPayload) =>
        creerSnapshot(idDossier, payload),
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({
          queryKey: ["corrections", idDossier, "snapshots"],
        });
        toast.success(
          variables.type === "DEBUT_SESSION"
            ? "État initial du document enregistré"
            : "Résumé de fin de session enregistré",
        );
      },
      onError: () => {
        toast.error("Impossible d'enregistrer l'état du document.");
      },
    });

  return {
    messages: donneesMessages?.messages ?? [],
    totalMessages: donneesMessages?.totalMessages ?? 0,
    snapshots: snapshots ?? [],
    chargement: chargementMessages || chargementSnapshots,
    erreur: erreurMessages || erreurSnapshots,
    envoyerMessage,
    envoiEnCours,
    enregistrerSnapshot,
    snapshotEnCours,
  };
}
