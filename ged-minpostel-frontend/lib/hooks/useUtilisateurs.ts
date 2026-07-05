// ============================================================
// Hook : useUtilisateurs
// CHEMIN : lib/hooks/useUtilisateurs.ts
// GED-MINPOSTEL — Module Administration : gestion des comptes
//
// Centralise :
//  - La liste paginée des utilisateurs (avec filtres)
//  - Les mutations : création, modification, changement de
//    statut, réinitialisation de mot de passe
// ============================================================

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import {
  getUtilisateurs,
  creerUtilisateur,
  mettreAJourUtilisateur,
  changerStatutCompte,
  reinitialiserMotDePasse,
  type IFiltreUtilisateurs,
  type ICreerUtilisateurPayload,
  type IModifierUtilisateurPayload,
} from "@/lib/api/utilisateurs.api";
import type { IUtilisateur } from "@/lib/types";

// ----------------------------------------------------------
// Clés de cache TanStack Query
// ----------------------------------------------------------

export const clesUtilisateurs = {
  tout: ["utilisateurs"] as const,
  liste: (filtres: IFiltreUtilisateurs) =>
    ["utilisateurs", "list", filtres] as const,
  detail: (id: string) => ["utilisateurs", "detail", id] as const,
};

// ----------------------------------------------------------
// Hook : Liste paginée
// ----------------------------------------------------------

export function useUtilisateursListe(filtres: IFiltreUtilisateurs) {
  return useQuery({
    queryKey: clesUtilisateurs.liste(filtres),
    queryFn: () => getUtilisateurs(filtres),
    staleTime: 30 * 1000,
  });
}

// ----------------------------------------------------------
// Hook principal : mutations CRUD
// ----------------------------------------------------------

/**
 * Fournit toutes les mutations du module Administration > Utilisateurs.
 *
 * @example
 * const { creer, creationEnCours } = useUtilisateurs();
 * creer(payload, { onSuccess: (u) => setMotDePasseGenere(u.motDePasseTemporaire) });
 */
export function useUtilisateurs() {
  const queryClient = useQueryClient();

  /** Invalide toutes les listes en cache après une mutation */
  const invaliderListe = () => {
    queryClient.invalidateQueries({ queryKey: clesUtilisateurs.tout });
  };

  // --- Création -------------------------------------------------

  const { mutate: creer, isPending: creationEnCours } = useMutation({
    mutationFn: (payload: ICreerUtilisateurPayload) =>
      creerUtilisateur(payload),
    onSuccess: () => {
      invaliderListe();
      toast.success("Utilisateur créé avec succès.");
    },
    onError: () => {
      toast.error("Impossible de créer l'utilisateur. Veuillez réessayer.");
    },
  });

  // --- Modification ----------------------------------------------

  const { mutate: modifier, isPending: modificationEnCours } = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: IModifierUtilisateurPayload;
    }) => mettreAJourUtilisateur(id, payload),
    onSuccess: () => {
      invaliderListe();
      toast.success("Utilisateur mis à jour avec succès.");
    },
    onError: () => {
      toast.error("Impossible de mettre à jour l'utilisateur.");
    },
  });

  // --- Changement de statut (suspendre / réactiver) ---------------

  const { mutate: changerStatut, isPending: changementStatutEnCours } =
    useMutation({
      mutationFn: ({
        id,
        statutCompte,
      }: {
        id: string;
        statutCompte: IUtilisateur["statutCompte"];
      }) => changerStatutCompte(id, statutCompte),
      onSuccess: (_, { statutCompte }) => {
        invaliderListe();
        toast.success(
          statutCompte === "SUSPENDU" ? "Compte suspendu." : "Compte réactivé.",
        );
      },
      onError: () => {
        toast.error("Impossible de modifier le statut du compte.");
      },
    });

  // --- Réinitialisation du mot de passe ---------------------------

  const { mutate: reinitialiserMdp, isPending: reinitialisationEnCours } =
    useMutation({
      mutationFn: (id: string) => reinitialiserMotDePasse(id),
      onSuccess: () => {
        toast.success("Mot de passe réinitialisé avec succès.");
      },
      onError: () => {
        toast.error("Impossible de réinitialiser le mot de passe.");
      },
    });

  return {
    creer,
    creationEnCours,
    modifier,
    modificationEnCours,
    changerStatut,
    changementStatutEnCours,
    reinitialiserMdp,
    reinitialisationEnCours,
    /** Indique qu'une mutation est en cours (désactive les actions de ligne) */
    actionEnCours:
      creationEnCours ||
      modificationEnCours ||
      changementStatutEnCours ||
      reinitialisationEnCours,
  };
}
