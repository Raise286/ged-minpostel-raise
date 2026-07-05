// ============================================================
// Handlers MSW — Simulation de l'API Spring Boot
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Ces handlers interceptent les requêtes HTTP en mode mock
// et retournent des données de test réalistes.
// En mode réel (NEXT_PUBLIC_USE_MOCK_API=false), ce fichier
// n'est pas importé.
// ============================================================

import { http, HttpResponse, delay } from "msw";
import {
  MOCK_CREDENTIALS,
  MOCK_UTILISATEURS,
  MOCK_DOSSIERS_RESUME,
  MOCK_USAGERS,
  MOCK_DIRECTIONS,
  MOCK_NOTIFICATIONS,
} from "@/lib/mock/data/referentiel";
import { StatutDossier } from "@/lib/types";

/** Délai simulé pour imiter la latence réseau (ms) */
const LATENCE_MOCK = 400;

// ----------------------------------------------------------
// Helper : Enveloppe réponse succès
// ----------------------------------------------------------
const ok = <T>(data: T, message = "Opération réussie") =>
  HttpResponse.json({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  });

// ----------------------------------------------------------
// Helper : Enveloppe réponse erreur
// ----------------------------------------------------------
const err = (message: string, code: number, erreurs?: Record<string, string>) =>
  HttpResponse.json(
    {
      success: false,
      message,
      erreurs: erreurs ?? null,
      code,
      timestamp: new Date().toISOString(),
    },
    { status: code },
  );

// ----------------------------------------------------------
// Handlers d'authentification
// ----------------------------------------------------------

const authHandlers = [
  /** POST /api/v1/auth/login */
  http.post("/api/v1/auth/login", async ({ request }) => {
    await delay(LATENCE_MOCK);
    const body = (await request.json()) as {
      login: string;
      motDePasse: string;
    };

    const credential = MOCK_CREDENTIALS.find(
      (c) => c.login === body.login && c.motDePasse === body.motDePasse,
    );

    if (!credential) {
      return err(
        "Identifiants incorrects. Vérifiez votre login et mot de passe.",
        401,
      );
    }

    const utilisateur = MOCK_UTILISATEURS.find(
      (u) => u.id === credential.idUtilisateur,
    );

    return ok({
      accessToken: `mock-jwt-token-${utilisateur?.id}-${Date.now()}`,
      refreshToken: `mock-refresh-${utilisateur?.id}`,
      utilisateur,
      deuxFacteursRequis: false, // Simplifié en mode mock
    });
  }),

  /** POST /api/v1/auth/logout */
  http.post("/api/v1/auth/logout", async () => {
    await delay(200);
    return ok(null, "Déconnexion effectuée");
  }),

  /** POST /api/v1/auth/refresh */
  http.post("/api/v1/auth/refresh", async () => {
    await delay(200);
    return ok({ accessToken: `mock-jwt-refreshed-${Date.now()}` });
  }),

  /** GET /api/v1/auth/me */
  http.get("/api/v1/auth/me", async () => {
    await delay(LATENCE_MOCK);
    // Retourne le premier utilisateur par défaut en mode mock
    return ok(MOCK_UTILISATEURS[0]);
  }),
];

// ----------------------------------------------------------
// Handlers des dossiers
// ----------------------------------------------------------

const dossiersHandlers = [
  /** GET /api/v1/dossiers — Liste paginée avec filtres */
  http.get("/api/v1/dossiers", async ({ request }) => {
    await delay(LATENCE_MOCK);
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") ?? "0");
    const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10");
    const statut = url.searchParams.get("statut") as StatutDossier | null;

    let dossiers = [...MOCK_DOSSIERS_RESUME];

    // Filtre par statut
    if (statut) {
      dossiers = dossiers.filter((d) => d.statutActuel === statut);
    }

    const totalElements = dossiers.length;
    const contenu = dossiers.slice(page * pageSize, (page + 1) * pageSize);

    return ok({
      contenu,
      page,
      pageSize,
      totalElements,
      totalPages: Math.ceil(totalElements / pageSize),
      dernierePage: (page + 1) * pageSize >= totalElements,
    });
  }),

  /** GET /api/v1/dossiers/:id — Détail d'un dossier */
  http.get("/api/v1/dossiers/:id", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const dossierResume = MOCK_DOSSIERS_RESUME.find((d) => d.id === params.id);

    if (!dossierResume) {
      return err("Dossier introuvable", 404);
    }

    const usager = MOCK_USAGERS.find((u) => u.id === dossierResume.usager.id);

    return ok({
      ...dossierResume,
      usagerComplet: usager,
      documents: [
        {
          id: "doc-001",
          idDossier: dossierResume.id,
          typeDocument: "ORIGINAL",
          nomFichier: "demande_originale.pdf",
          cheminFichier: "/mock/documents/demande_originale.pdf",
          taille: 245760,
          dateUpload: dossierResume.dateEnregistrement,
          idActeurUpload: "user-courrier",
          nomActeurUpload: "Samuel MVONDO",
        },
      ],
      etapesCircuit: [
        {
          id: "etape-001",
          idDossier: dossierResume.id,
          ordreEtape: 1,
          roleActeur: "COURRIER_CENTRAL",
          idActeur: "user-courrier",
          nomActeur: "Samuel MVONDO",
          actionEffectuee: "ENREGISTREMENT",
          dateAction: dossierResume.dateEnregistrement,
          annotations: null,
          motifRejet: null,
          statutEtape: "EFFECTUEE",
        },
      ],
      annotations: [],
    });
  }),

  /** POST /api/v1/dossiers — Créer un nouveau dossier */
  http.post("/api/v1/dossiers", async () => {
    await delay(LATENCE_MOCK * 2);
    const newId = `dossier-${Date.now()}`;
    const refNumber = `CC-2026-${String(MOCK_DOSSIERS_RESUME.length + 1).padStart(5, "0")}`;

    return ok(
      {
        id: newId,
        numeroReference: refNumber,
        message: "Dossier enregistré avec succès",
      },
      "Dossier créé avec succès",
    );
  }),
];

// ----------------------------------------------------------
// Handlers des usagers
// ----------------------------------------------------------

const usagersHandlers = [
  /** GET /api/v1/usagers */
  http.get("/api/v1/usagers", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      contenu: MOCK_USAGERS,
      page: 0,
      pageSize: 10,
      totalElements: MOCK_USAGERS.length,
      totalPages: 1,
      dernierePage: true,
    });
  }),

  /** GET /api/v1/usagers/:id */
  http.get("/api/v1/usagers/:id", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const usager = MOCK_USAGERS.find((u) => u.id === params.id);
    if (!usager) return err("Usager introuvable", 404);
    return ok(usager);
  }),
];

// ----------------------------------------------------------
// Handlers des directions
// ----------------------------------------------------------

const directionsHandlers = [
  /** GET /api/v1/directions */
  http.get("/api/v1/directions", async () => {
    await delay(LATENCE_MOCK);
    return ok(MOCK_DIRECTIONS);
  }),
];

// ----------------------------------------------------------
// Handlers des notifications
// ----------------------------------------------------------

const notificationsHandlers = [
  /** GET /api/v1/notifications */
  http.get("/api/v1/notifications", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      contenu: MOCK_NOTIFICATIONS,
      nonLues: MOCK_NOTIFICATIONS.filter((n) => !n.lue).length,
    });
  }),

  /** PATCH /api/v1/notifications/:id/lue */
  http.patch("/api/v1/notifications/:id/lue", async () => {
    await delay(200);
    return ok(null, "Notification marquée comme lue");
  }),
];

// ----------------------------------------------------------
// Handlers des statistiques
// ----------------------------------------------------------

const statistiquesHandlers = [
  /** GET /api/v1/statistiques/kpi */
  http.get("/api/v1/statistiques/kpi", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      totalDossiers: 47,
      dossiersCeMois: 12,
      dossiersEnCours: 18,
      dossiersClotures: 24,
      dossiersEnRetard: 3,
      tauxReponseFavorable: 78.3,
      delaiMoyenTraitementJours: 14.2,
    });
  }),

  /** GET /api/v1/statistiques/evolution */
  http.get("/api/v1/statistiques/evolution", async () => {
    await delay(LATENCE_MOCK);
    return ok([
      { periode: "Jan 2026", enregistres: 8, clotures: 5, favorables: 4 },
      { periode: "Fév 2026", enregistres: 11, clotures: 7, favorables: 6 },
      { periode: "Mar 2026", enregistres: 9, clotures: 6, favorables: 5 },
      { periode: "Avr 2026", enregistres: 12, clotures: 3, favorables: 2 },
      { periode: "Mai 2026", enregistres: 7, clotures: 3, favorables: 3 },
    ]);
  }),

  /** GET /api/v1/statistiques/repartition-usagers */
  http.get("/api/v1/statistiques/repartition-usagers", async () => {
    await delay(LATENCE_MOCK);
    return ok([
      { type: "Entreprise", count: 22, pourcentage: 46.8 },
      { type: "Startup", count: 15, pourcentage: 31.9 },
      { type: "Particulier", count: 8, pourcentage: 17.0 },
      { type: "Autre", count: 2, pourcentage: 4.3 },
    ]);
  }),
];

// ----------------------------------------------------------
// Export de tous les handlers
// ----------------------------------------------------------

export const handlers = [
  ...authHandlers,
  ...dossiersHandlers,
  ...usagersHandlers,
  ...directionsHandlers,
  ...notificationsHandlers,
  ...statistiquesHandlers,
];
