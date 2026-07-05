// ============================================================
// Instrumentation Next.js
// CHEMIN : instrumentation.ts (racine du projet)
// GED-MINPOSTEL
//
// Next.js appelle automatiquement la fonction `register()` une
// seule fois, au démarrage du serveur (avant de traiter toute
// requête). C'est le point d'entrée officiel pour initialiser
// des services côté serveur — ici, MSW Node en mode mock.
//
// Documentation Next.js : "Instrumentation"
// (auto-détecté depuis Next.js 15, aucune option de config requise)
// ============================================================

export async function register() {
  // Log de diagnostic — à retirer une fois le setup validé
  console.log(
    "[instrumentation.ts] register() appelé — NEXT_RUNTIME =",
    process.env.NEXT_RUNTIME,
    "| NEXT_PUBLIC_USE_MOCK_API =",
    process.env.NEXT_PUBLIC_USE_MOCK_API,
  );

  // N'active MSW Node QUE :
  // - côté serveur Node.js (pas dans le runtime Edge)
  // - si le mode mock est activé
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PUBLIC_USE_MOCK_API === "true"
  ) {
    const { demarrerMockApiServeur } = await import("./lib/mock/server");
    demarrerMockApiServeur();
  }
}
