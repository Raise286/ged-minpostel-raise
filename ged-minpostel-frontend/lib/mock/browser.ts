// ============================================================
// MSW Browser Setup — Initialisation côté client
// GED-MINPOSTEL
//
// Ce fichier est chargé uniquement en mode mock côté navigateur.
// Il démarre le Service Worker MSW qui intercepte les requêtes HTTP.
// ============================================================

import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

/** Worker MSW pour le navigateur */
export const worker = setupWorker(...handlers);

/**
 * Démarre le worker MSW en mode développement mock.
 * À appeler une seule fois dans le point d'entrée de l'application.
 */
export async function demarrerMockApi(): Promise<void> {
  if (typeof window === "undefined") return; // Côté serveur : rien à faire

  await worker.start({
    onUnhandledRequest(request, print) {
      // Ignorer tout ce qui n'est pas un appel /api/v1/
      // (navigation Next.js, assets, stack frames dev, etc.)
      if (!request.url.includes("/api/v1/")) return;
      print.warning();
    },
    serviceWorker: {
      url: "/mockServiceWorker.js",
    },
  });

  console.info(
    "%c[GED-MINPOSTEL] Mode MOCK activé — Les appels API sont simulés par MSW",
    "background: #FCD116; color: #0D2B5E; font-weight: bold; padding: 4px 8px; border-radius: 3px;",
  );
}
