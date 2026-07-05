// ============================================================
// Hook : useAuth
// CHEMIN : lib/hooks/useAuth.ts
// GED-MINPOSTEL — Gestion de l'authentification
//
// Architecture sécurisée :
//   - login  → POST /api/auth/login  (API Route Next.js → pose le cookie httpOnly)
//   - logout → POST /api/auth/logout (API Route Next.js → supprime le cookie httpOnly)
//   - me     → GET  /api/auth/me     (API Route Next.js → lit le cookie httpOnly)
//
// Compatibilité mock :
//   Les API Routes Next.js transmettent les requêtes vers /api/v1/* (MSW)
//   ou vers le Spring Boot réel selon NEXT_PUBLIC_USE_MOCK_API.
// ============================================================

"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuthStore } from "@/lib/stores/auth.store";
import type { ILoginFormData, IUtilisateur } from "@/lib/types";
import { ROUTE_APRES_CONNEXION, ROUTE_NON_AUTHENTIFIE } from "@/lib/constants";

// ----------------------------------------------------------
// Fonctions d'appel vers les API Routes (pas vers le backend direct)
// ----------------------------------------------------------

/** Appelle /api/auth/login — gère le cookie httpOnly côté serveur Next.js */
async function appelLoginProxy(
  credentials: ILoginFormData,
): Promise<{ utilisateur: IUtilisateur; deuxFacteursRequis: boolean }> {
  const response = await axios.post("/api/auth/login", credentials, {
    withCredentials: true,
  });
  return response.data.data;
}

/** Appelle /api/auth/logout — supprime les cookies httpOnly */
async function appelLogoutProxy(): Promise<void> {
  await axios.post("/api/auth/logout", {}, { withCredentials: true });
}

/** Appelle /api/auth/me — vérifie la session via le cookie httpOnly */
async function appelMeProxy(): Promise<IUtilisateur> {
  const response = await axios.get("/api/auth/me", { withCredentials: true });
  return response.data.data;
}

// ----------------------------------------------------------
// Hook principal
// ----------------------------------------------------------

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    utilisateur,
    estAuthentifie,
    chargement,
    setUtilisateur,
    deconnecter,
  } = useAuthStore();

  // ----------------------------------------------------------
  // Vérification de session au chargement de l'application
  // Désactivé si l'utilisateur est déjà restauré depuis sessionStorage.
  // ----------------------------------------------------------

  const { data: meData, isError: meError } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: appelMeProxy,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    // Vérification uniquement si pas déjà en mémoire
    enabled: !utilisateur,
  });

  useEffect(() => {
    if (meData) {
      setUtilisateur(meData);
    }
  }, [meData, setUtilisateur]);

  useEffect(() => {
    if (meError) {
      deconnecter();
    }
  }, [meError, deconnecter]);

  // ----------------------------------------------------------
  // Mutation : Connexion
  // ----------------------------------------------------------

  const connexionMutation = useMutation({
    mutationFn: appelLoginProxy,
    onSuccess: ({ utilisateur: user, deuxFacteursRequis }) => {
      if (deuxFacteursRequis) {
        toast.success(`Code de vérification envoyé à ${user.email}`);
        return;
      }

      setUtilisateur(user);
      toast.success(`Bienvenue, ${user.prenom} ${user.nom} !`);
      router.push(ROUTE_APRES_CONNEXION);
    },
    onError: () => {
      // Le toast d'erreur est déjà géré par l'intercepteur Axios de client.ts
    },
  });

  // ----------------------------------------------------------
  // Mutation : Déconnexion
  // ----------------------------------------------------------

  const deconnexionMutation = useMutation({
    mutationFn: appelLogoutProxy,
    onSettled: () => {
      // Nettoyage du cache TanStack Query
      queryClient.clear();
      // Nettoyage du store
      deconnecter();
      toast.success("Vous avez été déconnecté.");
      router.push(ROUTE_NON_AUTHENTIFIE);
    },
  });

  return {
    utilisateur,
    estAuthentifie,
    chargement,
    connecter: connexionMutation.mutate,
    connexionEnCours: connexionMutation.isPending,
    deconnecter: deconnexionMutation.mutate,
    deconnexionEnCours: deconnexionMutation.isPending,
    erreurConnexion: connexionMutation.error,
  };
}
