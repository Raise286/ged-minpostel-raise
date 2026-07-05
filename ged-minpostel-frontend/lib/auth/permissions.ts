// ============================================================
// Permissions RBAC — Matrice des droits d'accès
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Implémentation de l'Annexe A du CDC (Matrice des droits).
// Utilisé par le hook usePermissions et les composants de layout.
// ============================================================

import { Role } from "@/lib/types";

/** Identifiants de toutes les actions contrôlées par RBAC */
export type PermissionId =
  | "enregistrer_dossier"
  | "consulter_dossier_complet"
  | "attribuer_direction"
  | "valider_viser_dossier"
  | "rejeter_dossier"
  | "produire_reponse"
  | "voir_stats_complets"
  | "voir_stats_partiels"
  | "gerer_utilisateurs"
  | "exporter_rapports"
  | "suivre_beneficiaires"
  | "journal_audit_complet"
  | "gestion_corrections"
  | "analyse_reponses"
  | "portail_suivi_public"
  | "forcer_reaffectation";

/** Matrice des permissions — alignée sur l'Annexe A du CDC */
const MATRICE_PERMISSIONS: Record<Role, PermissionId[]> = {
  [Role.ADMIN]: [
    "enregistrer_dossier",
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "voir_stats_complets",
    "gerer_utilisateurs",
    "exporter_rapports",
    "suivre_beneficiaires",
    "journal_audit_complet",
    "gestion_corrections",
    "forcer_reaffectation",
  ],
  [Role.COURRIER_CENTRAL]: [
    "enregistrer_dossier",
    "consulter_dossier_complet",
    "voir_stats_partiels",
    "exporter_rapports",
  ],
  [Role.SECRETAIRE_MINISTRE]: [
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "gestion_corrections",
  ],
  [Role.MINISTRE]: [
    "consulter_dossier_complet",
    "attribuer_direction",
    "valider_viser_dossier",
    "rejeter_dossier",
    "voir_stats_complets",
    "exporter_rapports",
    "suivre_beneficiaires",
    "analyse_reponses",
    "gestion_corrections",
  ],
  [Role.SECRETAIRE_GENERAL]: [
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "voir_stats_complets",
    "exporter_rapports",
    "suivre_beneficiaires",
    "analyse_reponses",
    "gestion_corrections",
  ],
  [Role.COURRIER_LIAISON]: ["consulter_dossier_complet"],
  [Role.DIRECTEUR]: [
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "voir_stats_partiels",
    "exporter_rapports",
    "suivre_beneficiaires",
    "analyse_reponses",
    "gestion_corrections",
  ],
  [Role.SOUS_DIRECTEUR]: [
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "gestion_corrections",
  ],
  [Role.CHEF_SERVICE]: [
    "consulter_dossier_complet",
    "valider_viser_dossier",
    "rejeter_dossier",
    "gestion_corrections",
  ],
  [Role.CADRE_TRAITANT]: [
    "consulter_dossier_complet",
    "produire_reponse",
    "gestion_corrections",
  ],
  [Role.USAGER]: ["portail_suivi_public"],
};

/**
 * Vérifie si un rôle possède une permission donnée.
 * @param role - Rôle de l'utilisateur connecté
 * @param permission - Permission à vérifier
 */
export function aLaPermission(role: Role, permission: PermissionId): boolean {
  return MATRICE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Retourne toutes les permissions d'un rôle.
 */
export function getPermissions(role: Role): PermissionId[] {
  return MATRICE_PERMISSIONS[role] ?? [];
}

/**
 * Vérifie si un utilisateur peut accéder à une route donnée.
 * Utilisé dans le middleware Next.js.
 */
export const ROUTES_RESTREINTES: Partial<Record<string, Role[]>> = {
  "/administration": [Role.ADMIN],
  "/journal-audit": [Role.ADMIN, Role.MINISTRE, Role.SECRETAIRE_GENERAL],
  "/analyse-reponses": [
    Role.MINISTRE,
    Role.SECRETAIRE_GENERAL,
    Role.DIRECTEUR,
    Role.ADMIN,
  ],
  "/suivi-beneficiaires": [
    Role.ADMIN,
    Role.MINISTRE,
    Role.SECRETAIRE_GENERAL,
    Role.DIRECTEUR,
  ],
  "/statistiques": [
    Role.ADMIN,
    Role.MINISTRE,
    Role.SECRETAIRE_GENERAL,
    Role.DIRECTEUR,
  ],
  "/a-corriger": [
    Role.ADMIN,
    Role.CHEF_SERVICE,
    Role.SOUS_DIRECTEUR,
    Role.DIRECTEUR,
  ],
};
