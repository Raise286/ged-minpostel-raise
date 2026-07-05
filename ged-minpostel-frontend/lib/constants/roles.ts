// ============================================================
// Constantes : Rôles
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

import { Role } from "@/lib/types";

/** Métadonnées d'affichage pour chaque rôle */
export const ROLE_META: Record<
  Role,
  {
    libelle: string;
    libelleAbrege: string;
    description: string;
    couleur: string;
  }
> = {
  [Role.ADMIN]: {
    libelle: "Administrateur Système",
    libelleAbrege: "Admin",
    description: "Responsable informatique MINPOSTEL",
    couleur: "#4A5568",
  },
  [Role.COURRIER_CENTRAL]: {
    libelle: "Agent Courrier Central",
    libelleAbrege: "Courrier Central",
    description: "Enregistrement et expédition des dossiers",
    couleur: "#1A4A8A",
  },
  [Role.CHEF_COURRIER_CENTRAL]: {
    libelle: "Chef Courrier Central",
    libelleAbrege: "Courrier Central",
    description: "Supervision des agents du courrier central ",
    couleur: "#1A4A8A",
  },
  [Role.SECRETAIRE_MINISTRE]: {
    libelle: "Secrétaire du Ministre",
    libelleAbrege: "Sec. Ministre",
    description: "Gestion du courrier du Cabinet ministériel",
    couleur: "#0D2B5E",
  },
  [Role.MINISTRE]: {
    libelle: "Ministre",
    libelleAbrege: "Ministre",
    description: "Ministre des Postes et Télécommunications",
    couleur: "#007A5E",
  },
  [Role.SECRETAIRE_GENERAL]: {
    libelle: "Secrétaire Général",
    libelleAbrege: "SG",
    description: "Coordination administrative MINPOSTEL",
    couleur: "#007A5E",
  },
  [Role.COURRIER_LIAISON]: {
    libelle: "Courrier de Liaison",
    libelleAbrege: "C. Liaison",
    description: "Acheminement électronique entre services",
    couleur: "#718096",
  },
  [Role.DIRECTEUR]: {
    libelle: "Directeur",
    libelleAbrege: "Directeur",
    description: "Chef d'une Direction sectorielle",
    couleur: "#1A4A8A",
  },
  [Role.SOUS_DIRECTEUR]: {
    libelle: "Sous-Directeur",
    libelleAbrege: "S-Directeur",
    description: "Chef d'une sous-direction",
    couleur: "#1A4A8A",
  },
  [Role.CHEF_SERVICE]: {
    libelle: "Chef de Service",
    libelleAbrege: "Chef Svc.",
    description: "Responsable d'un service",
    couleur: "#2D6A4F",
  },
  [Role.CADRE_TRAITANT]: {
    libelle: "Cadre Traitant",
    libelleAbrege: "Cadre",
    description: "Expert thématique chargé du traitement",
    couleur: "#2D6A4F",
  },
  [Role.USAGER]: {
    libelle: "Usager",
    libelleAbrege: "Usager",
    description: "Entreprise, startup ou particulier",
    couleur: "#718096",
  },
};

/**
 * Rôles soumis à l'authentification à deux facteurs (2FA).
 * CDC §4.1 : Ministre, SG et Directeurs.
 */
export const ROLES_2FA_OBLIGATOIRE: Role[] = [
  Role.MINISTRE,
  Role.SECRETAIRE_GENERAL,
  Role.DIRECTEUR,
];

/** Rôles ayant accès au tableau de bord avec statistiques complètes */
export const ROLES_STATS_COMPLETS: Role[] = [
  Role.ADMIN,
  Role.MINISTRE,
  Role.SECRETAIRE_GENERAL,
];

/** Rôles pouvant accéder au module Analyse des Réponses (§3.8) */
export const ROLES_ANALYSE_REPONSES: Role[] = [
  Role.MINISTRE,
  Role.SECRETAIRE_GENERAL,
  Role.DIRECTEUR,
];

/** Rôles pouvant exporter des rapports */
export const ROLES_EXPORT: Role[] = [
  Role.ADMIN,
  Role.MINISTRE,
  Role.SECRETAIRE_GENERAL,
  Role.DIRECTEUR,
];
