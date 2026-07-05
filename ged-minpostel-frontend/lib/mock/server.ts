// ============================================================
// MSW Node Setup — Interception des requêtes côté serveur
// CHEMIN : lib/mock/server.ts
// GED-MINPOSTEL
//
// Ce fichier démarre un serveur MSW basé sur "msw/node" qui
// intercepte les appels `fetch` effectués CÔTÉ NODE (donc dans
// les API Routes Next.js comme app/api/auth/login/route.ts).
//
// Il réutilise EXACTEMENT les mêmes handlers que le mock
// navigateur (lib/mock/browser.ts) — aucune duplication de
// logique métier mock.
//
// Activation : voir instrumentation.ts (démarré une seule fois
// au boot du serveur Next.js, uniquement si
// NEXT_PUBLIC_USE_MOCK_API=true).
// ============================================================

import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/** Serveur MSW pour les requêtes émises côté Node (API Routes, SSR) */
export const server = setupServer(...handlers);

/**
 * Démarre l'interception MSW côté serveur.
 * À appeler une seule fois au démarrage du serveur Next.js.
 */
export function demarrerMockApiServeur(): void {
  server.listen({
    onUnhandledRequest: "bypass", // Laisse passer les requêtes non mockées (ex: appels externes)
  });

  console.info(
    "[GED-MINPOSTEL] Mode MOCK (serveur) activé — MSW Node intercepte les appels fetch des API Routes",
  );
}
