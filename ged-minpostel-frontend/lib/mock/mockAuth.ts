// ============================================================
// Logique d'authentification mock — appel direct (sans HTTP)
// CHEMIN : lib/mock/mockAuth.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// PROBLÈME RÉSOLU :
// En mode NEXT_PUBLIC_USE_MOCK_API=true, les API Routes Next.js
// (app/api/auth/login/route.ts, .../me/route.ts, .../refresh/route.ts)
// faisaient un `fetch()` SERVER-SIDE vers
// http://localhost:3000/api/v1/auth/... pour être "intercepté par MSW".
//
// Or MSW Browser (lib/mock/browser.ts) ne tourne QUE dans le
// navigateur : il ne peut PAS intercepter un fetch émis côté
// Node par une Route Handler. Et MSW Node (lib/mock/server.ts),
// même correctement démarré via instrumentation.ts, ajoute une
// fragilité supplémentaire (interception d'un fetch vers son
// propre serveur Next.js — risque de boucle / 404 / parsing JSON
// d'une page HTML d'erreur → backendResponse.json() lève une
// exception → 500).
//
// C'est exactement le symptôme observé :
//   POST /api/auth/login → 500 (Internal Server Error)
//   [MSW] Warning: intercepted a request without a matching
//   request handler: POST /api/auth/login
//
// SOLUTION : en mode mock, les Route Handlers appellent
// DIRECTEMENT ces fonctions (même logique que les handlers MSW),
// sans passer par le réseau. Aucune dépendance à MSW côté serveur.
// ============================================================

import {
  MOCK_CREDENTIALS,
  MOCK_UTILISATEURS,
} from "@/lib/mock/data/referentiel";
import type { IUtilisateur } from "@/lib/types";

export interface IMockAuthResult {
  accessToken: string;
  refreshToken: string;
  utilisateur: IUtilisateur | undefined;
  deuxFacteursRequis: boolean;
}

/**
 * Authentifie un login/mot de passe contre MOCK_CREDENTIALS.
 * Retourne `null` si les identifiants sont incorrects.
 */
export function mockLogin(
  login: string,
  motDePasse: string,
): IMockAuthResult | null {
  const credential = MOCK_CREDENTIALS.find(
    (c) => c.login === login && c.motDePasse === motDePasse,
  );

  if (!credential) return null;

  const utilisateur = MOCK_UTILISATEURS.find(
    (u) => u.id === credential.idUtilisateur,
  );

  return {
    accessToken: `mock-jwt-token-${utilisateur?.id}-${Date.now()}`,
    refreshToken: `mock-refresh-${utilisateur?.id}`,
    utilisateur,
    deuxFacteursRequis: false,
  };
}

/**
 * Retrouve l'utilisateur correspondant à un access token mock.
 * Le format du token mock est "mock-jwt-token-<idUtilisateur>-<timestamp>".
 * Retourne `null` si le token est invalide ou ne correspond à
 * aucun utilisateur connu.
 */
export function mockGetUtilisateurFromToken(
  accessToken: string,
): IUtilisateur | null {
  const correspondance = accessToken.match(/^mock-jwt-token-(.+)-\d+$/);
  if (!correspondance) return null;

  const idUtilisateur = correspondance[1];
  const utilisateur = MOCK_UTILISATEURS.find((u) => u.id === idUtilisateur);
  return utilisateur ?? null;
}

/**
 * Renouvelle un access token à partir d'un refresh token mock.
 * Le format du refresh token mock est "mock-refresh-<idUtilisateur>".
 * Retourne `null` si le refresh token est invalide.
 */
export function mockRefreshToken(refreshToken: string): string | null {
  const correspondance = refreshToken.match(/^mock-refresh-(.+)$/);
  if (!correspondance) return null;

  const idUtilisateur = correspondance[1];
  const utilisateur = MOCK_UTILISATEURS.find((u) => u.id === idUtilisateur);
  if (!utilisateur) return null;

  return `mock-jwt-token-${idUtilisateur}-${Date.now()}`;
}
