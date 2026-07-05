// ============================================================
// API : Authentification
// CHEMIN : lib/api/auth.api.ts
// GED-MINPOSTEL — Fonctions d'appel API liées à l'auth
// ============================================================

import { get, post } from "@/lib/api/client";
import type {
  ILoginFormData,
  IAuthResponse,
  IUtilisateur,
  IApiResponse,
} from "@/lib/types";

// ----------------------------------------------------------
// Connexion
// ----------------------------------------------------------

/**
 * Authentifie un utilisateur avec son login et mot de passe.
 * Retourne les tokens JWT et les infos utilisateur.
 */
export async function login(
  credentials: ILoginFormData,
): Promise<IAuthResponse> {
  const response = await post<IApiResponse<IAuthResponse>>(
    "/auth/login",
    credentials,
  );
  return response.data;
}

// ----------------------------------------------------------
// Déconnexion
// ----------------------------------------------------------

/**
 * Invalide la session côté serveur.
 * Le cookie httpOnly est supprimé par l'API Route Next.js.
 */
export async function logout(): Promise<void> {
  await post("/auth/logout");
}

// ----------------------------------------------------------
// Profil utilisateur courant
// ----------------------------------------------------------

/**
 * Récupère le profil de l'utilisateur authentifié.
 * Utilisé pour vérifier la validité de la session au chargement.
 */
export async function getMe(): Promise<IUtilisateur> {
  const response = await get<IApiResponse<IUtilisateur>>("/auth/me");
  return response.data;
}

// ----------------------------------------------------------
// Refresh token
// ----------------------------------------------------------

/**
 * Renouvelle l'access token à partir du refresh token.
 * Appelé automatiquement par l'intercepteur Axios sur erreur 401.
 */
export async function refreshToken(): Promise<{ accessToken: string }> {
  const response =
    await post<IApiResponse<{ accessToken: string }>>("/auth/refresh");
  return response.data;
}
