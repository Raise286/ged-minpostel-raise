// ============================================================
// Constantes : Routes de l'application
// CHEMIN : lib/constants/routes.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

export const ROUTES = {
  // Auth
  LOGIN: "/login",
  PORTAIL_PUBLIC: "/portail-public",

  // Dashboard
  TABLEAU_DE_BORD: "/tableau-de-bord",

  // Dossiers
  DOSSIERS: "/dossiers",
  NOUVEAU_DOSSIER: "/dossiers/nouveau",
  DOSSIER_DETAIL: (id: string) => `/dossiers/${id}`,
  DOSSIER_HISTORIQUE: (id: string) => `/dossiers/${id}/historique`,
  DOSSIER_REPONSE: (id: string) => `/dossiers/${id}/reponse`,
  DOSSIER_NOUVEAU: "/dossiers/nouveau",
  DOSSIERS_A_TRAITER: "/dossiers/a-traiter",
  DOSSIER_TRAITEMENT: (id: string) => `/dossiers/${id}/traitement`,
  // Corrections / Traitement documentaire
  /** Liste des dossiers en cours de correction/traitement */
  A_CORRIGER: "/a-corriger",
  A_CORRIGER_DOSSIER: (idDossier: string) => `/a-corriger/${idDossier}`,

  // Usagers
  USAGERS: "/usagers",
  USAGER_DETAIL: (id: string) => `/usagers/${id}`,

  // Administration
  STATISTIQUES: "/statistiques",
  NOTIFICATIONS: "/notifications",
  JOURNAL_AUDIT: "/journal-audit",
  ADMINISTRATION_UTILISATEURS: "/administration/utilisateurs",
  ADMINISTRATION_PARAMETRES: "/administration/parametres",
  SUIVI_BENEFICIAIRES: "/suivi-beneficiaires",
  ANALYSE_REPONSES: "/analyse-reponses",
} as const;

/** Routes accessibles sans authentification */
export const ROUTES_PUBLIQUES = [ROUTES.LOGIN, ROUTES.PORTAIL_PUBLIC];

/** Route de redirection par défaut après connexion */
export const ROUTE_APRES_CONNEXION = ROUTES.TABLEAU_DE_BORD;

/** Route de redirection si non authentifié */
export const ROUTE_NON_AUTHENTIFIE = ROUTES.LOGIN;
