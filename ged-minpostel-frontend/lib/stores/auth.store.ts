// ============================================================
// Store Zustand — Authentification
// CHEMIN : lib/stores/auth.store.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// RÈGLE DE SÉCURITÉ (non négociable) :
//   - Le token JWT n'est JAMAIS stocké ici ni dans localStorage/sessionStorage.
//   - Il est posé par l'API Route Next.js dans un cookie httpOnly (inaccessible au JS).
//   - Ce store ne conserve que les informations d'affichage non-sensibles
//     (nom, rôle, email) en sessionStorage pour éviter le flash à la navigation.
//
// Compatibilité mode mock (NEXT_PUBLIC_USE_MOCK_API=true) :
//   - MSW intercepte les requêtes /api/v1/auth/*
//   - Le token "fictif" est stocké dans un cookie de session simulé
//     par l'API Route /api/auth/session (voir app/api/auth/session/route.ts)
//   - Le comportement est identique en mode réel et en mode mock.
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { IUtilisateur } from "@/lib/types";

// ----------------------------------------------------------
// Interface du store
// ----------------------------------------------------------

interface IAuthState {
  /** Utilisateur connecté (null si non authentifié) */
  utilisateur: IUtilisateur | null;
  /** Vrai pendant la vérification de session initiale */
  chargement: boolean;
  /** Vrai si l'utilisateur est authentifié */
  estAuthentifie: boolean;

  // Actions
  setUtilisateur: (utilisateur: IUtilisateur) => void;
  deconnecter: () => void;
  setChargement: (chargement: boolean) => void;
}

// ----------------------------------------------------------
// Store avec persistance partielle (données non-sensibles uniquement)
// ----------------------------------------------------------

export const useAuthStore = create<IAuthState>()(
  persist(
    (set) => ({
      utilisateur: null,
      chargement: false,
      estAuthentifie: false,

      /**
       * Enregistre l'utilisateur après connexion ou vérification de session.
       * Appelé après que l'API Route a posé le cookie httpOnly.
       */
      setUtilisateur: (utilisateur) =>
        set({ utilisateur, estAuthentifie: true, chargement: false }),

      /**
       * Vide l'état client après déconnexion.
       * Le cookie httpOnly est supprimé par l'API Route /api/auth/logout.
       */
      deconnecter: () =>
        set({ utilisateur: null, estAuthentifie: false, chargement: false }),

      setChargement: (chargement) => set({ chargement }),
    }),
    {
      name: "ged-minpostel-session",
      // sessionStorage : données effacées à la fermeture de l'onglet.
      // ⚠️ On ne persiste QUE les données d'affichage (jamais un token).
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        // Données non-sensibles : nom, prénom, rôle, email — jamais le JWT
        utilisateur: state.utilisateur,
        estAuthentifie: state.estAuthentifie,
      }),
      onRehydrateStorage: () => (state) => {
        // Après hydration, chargement doit être false
        if (state) {
          state.chargement = false;
        }
      },
    },
  ),
);
