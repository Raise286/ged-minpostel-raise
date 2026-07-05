// ============================================================
// Constantes : Workflow — Circuit documentaire
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

import { Role, StatutDossier } from "@/lib/types";
import type { IPriseEnCharge, IQuotation } from "@/lib/types";

/** Définition d'une étape du circuit documentaire */
export interface IDefinitionEtapeCircuit {
  ordre: number;
  libelle: string;
  libelleAbrege: string;
  roleActeur: Role;
  statutEntree: StatutDossier;
  statutSortie: StatutDossier;
  delaiMaxJoursOuvrables: number;
  sens: "DESCENTE" | "REMONTEE";
}

export interface IDefinitionQuotation {
  statutEntree: StatutDossier;
  roleQuoteur: Role;
  roleDestinataire: Role;
  statutSortie: StatutDossier;
  libelleAction: string;
  libelleDestinataire: string;
}

/**
 * Les 3 paliers de quotation nominative du circuit documentaire.
 */
export const ETAPES_QUOTATION: IDefinitionQuotation[] = [
  {
    statutEntree: StatutDossier.DIR_RECEPTION,
    roleQuoteur: Role.DIRECTEUR,
    roleDestinataire: Role.SOUS_DIRECTEUR,
    statutSortie: StatutDossier.SSDIR_RECEPTION,
    libelleAction: "Quoter à un Sous-Directeur",
    libelleDestinataire: "Sous-Directeur",
  },
  {
    statutEntree: StatutDossier.SSDIR_RECEPTION,
    roleQuoteur: Role.SOUS_DIRECTEUR,
    roleDestinataire: Role.CHEF_SERVICE,
    statutSortie: StatutDossier.SERVICE_RECEPTION,
    libelleAction: "Quoter à un Chef de Service",
    libelleDestinataire: "Chef de Service",
  },
  {
    statutEntree: StatutDossier.SERVICE_RECEPTION,
    roleQuoteur: Role.CHEF_SERVICE,
    roleDestinataire: Role.CADRE_TRAITANT,
    statutSortie: StatutDossier.EN_TRAITEMENT,
    libelleAction: "Quoter à un Cadre Traitant",
    libelleDestinataire: "Cadre Traitant",
  },
];

/** Retrouve la définition de quotation applicable pour un rôle + statut */
export function trouverDefinitionQuotation(
  role: Role,
  statut: StatutDossier,
): IDefinitionQuotation | null {
  return (
    ETAPES_QUOTATION.find(
      (e) => e.roleQuoteur === role && e.statutEntree === statut,
    ) ?? null
  );
}

// ──────────────────────────────────────────────────────────────
// Statuts de "phase de traitement interne" où l'acteur en poste
// a un VRAI CHOIX entre deux actions :
//   - Traiter le dossier lui-même   → dossier.priseEnCharge renseigné
//   - Quoter à son subordonné direct → le dossier avance, sans jamais
//                                       entrer dans une liste "à traiter"
// C'est uniquement à CES statuts que les 2 boutons Traiter/Quoter
// doivent apparaître (jamais aux statuts de simple enregistrement
// ou de validation hiérarchique).
// ──────────────────────────────────────────────────────────────
export const STATUTS_PRISE_EN_CHARGE: StatutDossier[] = [
  StatutDossier.DIR_RECEPTION,
  StatutDossier.SSDIR_RECEPTION,
  StatutDossier.SERVICE_RECEPTION,
];

// ──────────────────────────────────────────────────────────────
// Statuts pour lesquels chaque rôle peut faire un "Valider et
// transmettre" générique (étapes de simple passage : enregistrement,
// transit, validation hiérarchique — jamais les statuts de
// STATUTS_PRISE_EN_CHARGE, qui passent par Traiter/Quoter).
//
// Déplacé ici depuis ActionsWorkflowPanel.tsx pour éviter l'import
// circulaire (ActionsWorkflowPanel important depuis workflow.ts et
// vice-versa).
// ──────────────────────────────────────────────────────────────
export const STATUTS_VALIDABLES_PAR_ROLE: Record<Role, StatutDossier[]> = {
  [Role.ADMIN]: Object.values(StatutDossier), // Admin : convenance démo/tests
  [Role.COURRIER_CENTRAL]: [StatutDossier.ENREG],
  [Role.SECRETAIRE_MINISTRE]: [StatutDossier.TRANS_SM],
  [Role.MINISTRE]: [StatutDossier.VALID_SG],
  [Role.SECRETAIRE_GENERAL]: [StatutDossier.VALID_DIR],
  [Role.COURRIER_LIAISON]: [],
  [Role.DIRECTEUR]: [StatutDossier.VALID_SSDIR],
  [Role.SOUS_DIRECTEUR]: [StatutDossier.VALID_CHEF_SVC],
  [Role.CHEF_SERVICE]: [StatutDossier.REPONSE_PRODUITE],
  [Role.CADRE_TRAITANT]: [StatutDossier.EN_TRAITEMENT],
  [Role.USAGER]: [],
  [Role.CHEF_COURRIER_CENTRAL]: [],
};

export const STATUTS_REJETABLES_PAR_ROLE: Record<Role, StatutDossier[]> = {
  [Role.ADMIN]: [
    StatutDossier.VALID_CHEF_SVC,
    StatutDossier.VALID_SSDIR,
    StatutDossier.VALID_DIR,
    StatutDossier.VALID_SG,
    StatutDossier.VALID_MINISTRE,
  ],
  [Role.COURRIER_CENTRAL]: [],
  [Role.SECRETAIRE_MINISTRE]: [],
  [Role.MINISTRE]: [StatutDossier.VALID_SG],
  [Role.SECRETAIRE_GENERAL]: [StatutDossier.VALID_DIR],
  [Role.COURRIER_LIAISON]: [],
  [Role.DIRECTEUR]: [StatutDossier.VALID_SSDIR],
  [Role.SOUS_DIRECTEUR]: [StatutDossier.VALID_CHEF_SVC],
  [Role.CHEF_SERVICE]: [StatutDossier.REPONSE_PRODUITE],
  [Role.CADRE_TRAITANT]: [],
  [Role.USAGER]: [],
  [Role.CHEF_COURRIER_CENTRAL]: [],
};

/** Statuts qui exigent une quotation (et non une simple "validation") */
export const STATUTS_QUOTATION: StatutDossier[] = ETAPES_QUOTATION.map(
  (e) => e.statutEntree,
);

/** Les 9 phases du circuit documentaire MINPOSTEL. */
export const CIRCUIT_DOCUMENTAIRE: IDefinitionEtapeCircuit[] = [
  {
    ordre: 1,
    libelle: "Courrier Central",
    libelleAbrege: "Courrier C.",
    roleActeur: Role.COURRIER_CENTRAL,
    statutEntree: StatutDossier.ENREG,
    statutSortie: StatutDossier.TRANS_SM,
    delaiMaxJoursOuvrables: 1,
    sens: "DESCENTE",
  },
  {
    ordre: 2,
    libelle: "Secrétariat du Ministre",
    libelleAbrege: "Sec. Ministre",
    roleActeur: Role.SECRETAIRE_MINISTRE,
    statutEntree: StatutDossier.TRANS_SM,
    statutSortie: StatutDossier.CABINET,
    delaiMaxJoursOuvrables: 1,
    sens: "DESCENTE",
  },
  {
    ordre: 3,
    libelle: "Cabinet du Ministre",
    libelleAbrege: "Ministre",
    roleActeur: Role.MINISTRE,
    statutEntree: StatutDossier.CABINET,
    statutSortie: StatutDossier.ATTRIB,
    delaiMaxJoursOuvrables: 3,
    sens: "DESCENTE",
  },
  {
    ordre: 4,
    libelle: "Secrétariat Général",
    libelleAbrege: "SG",
    roleActeur: Role.SECRETAIRE_GENERAL,
    statutEntree: StatutDossier.ATTRIB,
    statutSortie: StatutDossier.DIR_RECEPTION,
    delaiMaxJoursOuvrables: 2,
    sens: "DESCENTE",
  },
  {
    ordre: 5,
    libelle: "Direction",
    libelleAbrege: "Direction",
    roleActeur: Role.DIRECTEUR,
    statutEntree: StatutDossier.DIR_RECEPTION,
    statutSortie: StatutDossier.SSDIR_RECEPTION,
    delaiMaxJoursOuvrables: 2,
    sens: "DESCENTE",
  },
  {
    ordre: 6,
    libelle: "Sous-Direction",
    libelleAbrege: "Sous-Direction",
    roleActeur: Role.SOUS_DIRECTEUR,
    statutEntree: StatutDossier.SSDIR_RECEPTION,
    statutSortie: StatutDossier.SERVICE_RECEPTION,
    delaiMaxJoursOuvrables: 2,
    sens: "DESCENTE",
  },
  {
    ordre: 7,
    libelle: "Service / Cadre traitant",
    libelleAbrege: "Cadre",
    roleActeur: Role.CADRE_TRAITANT,
    statutEntree: StatutDossier.SERVICE_RECEPTION,
    statutSortie: StatutDossier.REPONSE_PRODUITE,
    delaiMaxJoursOuvrables: 5,
    sens: "DESCENTE",
  },
  {
    ordre: 8,
    libelle: "Validation hiérarchique",
    libelleAbrege: "Validation",
    roleActeur: Role.MINISTRE,
    statutEntree: StatutDossier.REPONSE_PRODUITE,
    statutSortie: StatutDossier.VALID_MINISTRE,
    delaiMaxJoursOuvrables: 5,
    sens: "REMONTEE",
  },
  {
    ordre: 9,
    libelle: "Expédition & Clôture",
    libelleAbrege: "Expédition",
    roleActeur: Role.COURRIER_CENTRAL,
    statutEntree: StatutDossier.VALID_MINISTRE,
    statutSortie: StatutDossier.CLOTURE_FAV,
    delaiMaxJoursOuvrables: 1,
    sens: "REMONTEE",
  },
];

/** Statuts terminaux (dossier ne peut plus évoluer) */
export const STATUTS_TERMINAUX: StatutDossier[] = [
  StatutDossier.CLOTURE_FAV,
  StatutDossier.CLOTURE_DEF,
  StatutDossier.ARCHIVE,
];

/** Statuts indiquant un rejet (dossier bloqué temporairement) */
export const STATUTS_REJET: StatutDossier[] = [
  StatutDossier.REJETE_MINISTRE,
  StatutDossier.REJETE_PARTIEL,
];

// ──────────────────────────────────────────────────────────────
// Traitement (rédaction) vs Correction (relecture par le supérieur direct)
// ──────────────────────────────────────────────────────────────

export const STATUT_VERS_ROLE_CORRECTEUR: Partial<Record<StatutDossier, Role>> =
  {
    [StatutDossier.REPONSE_PRODUITE]: Role.CHEF_SERVICE,
    [StatutDossier.VALID_CHEF_SVC]: Role.SOUS_DIRECTEUR,
    [StatutDossier.VALID_SSDIR]: Role.DIRECTEUR,
  };

export const STATUT_VERS_ROLE_SOUMETTEUR: Partial<Record<StatutDossier, Role>> =
  {
    [StatutDossier.REPONSE_PRODUITE]: Role.CADRE_TRAITANT,
    [StatutDossier.VALID_CHEF_SVC]: Role.CHEF_SERVICE,
    [StatutDossier.VALID_SSDIR]: Role.SOUS_DIRECTEUR,
  };

export const STATUTS_EN_CORRECTION: StatutDossier[] = Object.keys(
  STATUT_VERS_ROLE_CORRECTEUR,
) as StatutDossier[];

export function dossierAttendCorrectionDe(
  role: Role,
  statut: StatutDossier,
): boolean {
  return STATUT_VERS_ROLE_CORRECTEUR[statut] === role;
}

// ──────────────────────────────────────────────────────────────
// dossierNecessiteActionDe — SOURCE UNIQUE DE VÉRITÉ pour la page
// /dossiers/a-traiter.
//
// ⚠️ NE PLUS jamais utiliser trouverDefinitionQuotation() ni
// STATUTS_VALIDABLES_PAR_ROLE ici : "je peux valider" ou "je peux
// quoter" ne veut PAS dire "je suis en train de traiter moi-même".
//
// Un dossier n'apparaît dans "à traiter" que dans 2 cas précis :
//
//  1. Statut de phase de traitement interne (DIR_RECEPTION,
//     SSDIR_RECEPTION, SERVICE_RECEPTION) ET l'acteur connecté a
//     explicitement cliqué "Traiter le dossier"
//     (dossier.priseEnCharge.idActeur === utilisateur.id).
//     Tant qu'il n'a pas cliqué, le dossier reste "reçu, en attente
//     de décision" et vit uniquement dans /dossiers (liste générale).
//
//  2. Statut EN_TRAITEMENT (ou REJETE_PARTIEL) pour le Cadre Traitant
//     précisément désigné par la dernière quotation reçue — lui n'a
//     pas de choix (il ne peut pas quoter), donc pas besoin de clic
//     "Traiter" : il est automatiquement le rédacteur désigné.
// ──────────────────────────────────────────────────────────────

export interface IDossierPourFiltrageATraiter {
  statutActuel: StatutDossier;
  priseEnCharge?: IPriseEnCharge | null;
  quotations?: IQuotation[];
}

export function dossierNecessiteActionDe(
  utilisateur: { id: string; role: Role },
  dossier: IDossierPourFiltrageATraiter,
): boolean {
  if (STATUTS_TERMINAUX.includes(dossier.statutActuel)) return false;

  // 1. Phase de traitement interne : uniquement si pris en charge PAR MOI
  if (STATUTS_PRISE_EN_CHARGE.includes(dossier.statutActuel)) {
    return dossier.priseEnCharge?.idActeur === utilisateur.id;
  }

  // 2. Cadre Traitant désigné par la dernière quotation reçue
  if (
    (dossier.statutActuel === StatutDossier.EN_TRAITEMENT ||
      dossier.statutActuel === StatutDossier.REJETE_PARTIEL) &&
    utilisateur.role === Role.CADRE_TRAITANT
  ) {
    const quotations = dossier.quotations ?? [];
    const derniereQuotation = quotations[quotations.length - 1];
    return derniereQuotation?.idDestinataire === utilisateur.id;
  }

  return false;
}

/**
 * Un dossier n'est dans le périmètre de l'utilisateur que si, pour
 * les rôles rattachés à une direction précise, la direction assignée
 * au dossier correspond à celle de l'utilisateur.
 */
export function dossierEstDansPerimetre(
  utilisateur: { role: Role; idEntiteRattachement: string | null },
  dossier: { directionAssignee: { id: string } | null },
): boolean {
  const ROLES_LIES_A_UNE_DIRECTION: Role[] = [
    Role.DIRECTEUR,
    Role.SOUS_DIRECTEUR,
    Role.CHEF_SERVICE,
    Role.CADRE_TRAITANT,
  ];
  if (!ROLES_LIES_A_UNE_DIRECTION.includes(utilisateur.role)) return true;
  if (!utilisateur.idEntiteRattachement || !dossier.directionAssignee) {
    return false; // ⚠️ jamais de match par "null === null"
  }
  return dossier.directionAssignee.id === utilisateur.idEntiteRattachement;
}
