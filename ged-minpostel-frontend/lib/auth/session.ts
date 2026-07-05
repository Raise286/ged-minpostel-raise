// ============================================================
// Auth : Session
// CHEMIN : lib/auth/session.ts
// GED-MINPOSTEL — Helpers de gestion de session côté client
//
// ⚠️  RÈGLE DE SÉCURITÉ : Le token JWT n'est JAMAIS manipulé ici.
//     Il est stocké en cookie httpOnly par l'API Route Next.js.
//     Ce fichier gère uniquement les données non-sensibles de session.
// ============================================================

import type { IUtilisateur } from "@/lib/types";

// ----------------------------------------------------------
// Clés de stockage
// ----------------------------------------------------------

const CLE_REDIRECTION = "ged_redirect_apres_login";

// ----------------------------------------------------------
// Redirection post-login
// ----------------------------------------------------------

/**
 * Sauvegarde l'URL de redirection pour après la connexion.
 * Utile quand l'utilisateur est redirigé vers /login depuis une page protégée.
 */
export function sauvegarderRedirection(url: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(CLE_REDIRECTION, url);
}

/**
 * Récupère et supprime l'URL de redirection sauvegardée.
 * Retourne null si aucune redirection n'est en attente.
 */
export function recupererRedirection(): string | null {
  if (typeof window === "undefined") return null;
  const url = sessionStorage.getItem(CLE_REDIRECTION);
  sessionStorage.removeItem(CLE_REDIRECTION);
  return url;
}

// ----------------------------------------------------------
// Utilitaires utilisateur
// ----------------------------------------------------------

/**
 * Retourne les initiales d'un utilisateur (ex: "SM" pour "Samuel MVONDO").
 */
export function getInitiales(utilisateur: IUtilisateur): string {
  return `${utilisateur.prenom[0] ?? ""}${utilisateur.nom[0] ?? ""}`.toUpperCase();
}

/**
 * Retourne le nom complet affiché de l'utilisateur.
 */
export function getNomComplet(utilisateur: IUtilisateur): string {
  return `${utilisateur.prenom} ${utilisateur.nom}`;
}

/**
 * Retourne le libellé d'entité de rattachement ou le rôle si non défini.
 */
export function getEntiteAffichable(utilisateur: IUtilisateur): string {
  return utilisateur.libelleEntiteRattachement ?? utilisateur.role;
}
