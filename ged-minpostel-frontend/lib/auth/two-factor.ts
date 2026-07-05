// ============================================================
// Auth : Double Facteur (2FA)
// CHEMIN : lib/auth/two-factor.ts
// GED-MINPOSTEL — Gestion du second facteur d'authentification
//
// CDC §4.1 : 2FA obligatoire pour Ministre, SG et Directeurs.
// ============================================================

import { post } from "@/lib/api/client";
import { ROLES_2FA_OBLIGATOIRE } from "@/lib/constants/roles";
import type { Role } from "@/lib/types";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface IVerification2FAPayload {
  /** Code à 6 chiffres reçu par SMS ou email */
  code: string;
  /** Token de session temporaire retourné lors du login initial */
  sessionToken: string;
}

export interface IReponse2FA {
  accessToken: string;
  refreshToken: string;
}

// ----------------------------------------------------------
// Fonctions
// ----------------------------------------------------------

/**
 * Vérifie si un rôle nécessite la double authentification.
 * CDC §4.1 : Ministre, Secrétaire Général, Directeurs.
 */
export function roleNecessite2FA(role: Role): boolean {
  return ROLES_2FA_OBLIGATOIRE.includes(role);
}

/**
 * Soumet le code 2FA pour finaliser l'authentification.
 * Retourne les tokens JWT si le code est valide.
 */
export async function verifier2FA(
  payload: IVerification2FAPayload,
): Promise<IReponse2FA> {
  const response = await post<{ data: IReponse2FA }>(
    "/auth/2fa/verify",
    payload,
  );
  return response.data;
}

/**
 * Demande le renvoi du code 2FA.
 */
export async function renvoyer2FA(sessionToken: string): Promise<void> {
  await post("/auth/2fa/renvoyer", { sessionToken });
}

/**
 * Valide le format d'un code 2FA (6 chiffres).
 */
export function validerFormatCode2FA(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}
