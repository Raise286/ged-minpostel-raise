// ============================================================
// lib/constants/statuts.ts
// GED-MINPOSTEL — Métadonnées d'affichage des statuts
//
// Les libellés reflètent exactement la position physique du
// dossier dans le circuit à 3 phases :
//
//   Phase 1 — Enregistrement/Assignation (non répétable)
//     Aller  : CC → SG → SecMin → Ministre
//     Retour : Ministre → SecMin → SG → CC
//
//   Phase 2 — Traitement interne (répétable, N passages)
//     Aller  : CC → Directeur → Sous-Dir → Chef Svc → Cadre
//     Retour : Cadre → Chef Svc → Sous-Dir → Directeur → CC
//
//   Phase 3 — Validation (répétable, N passages)
//     Aller  : CC → SG → SecMin → Ministre
//     Retour : Ministre → SecMin → SG → CC [clôture si validé]
//
// Le numéro de passage ("Px") est résolu dynamiquement par
// la fonction libelleStatutDynamique() ci-dessous, qui combine
// STATUT_META[statut].libelleBase avec passageTraitementInterne
// ou passageValidation provenant du dossier.
//
// BadgeStatut, DossierTable, DossierCard, CircuitProgressBar
// doivent appeler libelleStatutDynamique(dossier) au lieu de
// STATUT_META[statut].libelle pour les statuts des phases 2 et 3.
// ============================================================

import { StatutDossier } from "@/lib/types";
import type { IDossierResume } from "@/lib/types";

// ──────────────────────────────────────────────────────────────
// Utilitaire : numéro ordinal en français
// ──────────────────────────────────────────────────────────────

function ordinal(n: number): string {
  if (n === 1) return "1er";
  return `${n}e`;
}

// ──────────────────────────────────────────────────────────────
// Métadonnées statiques par statut
// ──────────────────────────────────────────────────────────────

export const STATUT_META: Record<
  StatutDossier,
  {
    /**
     * Libellé court affiché dans les badges et listes.
     * Pour les statuts des phases 2 et 3 (répétables), le "Px"
     * sera remplacé dynamiquement par libelleStatutDynamique().
     */
    libelle: string;
    description: string;
    couleurBg: string;
    couleurTexte: string;
    couleurHex: string;
    /** Phase du circuit à laquelle appartient ce statut */
    phase:
      | "PHASE1"
      | "PHASE2_ALLER"
      | "PHASE2_RETOUR"
      | "PHASE3_ALLER"
      | "PHASE3_RETOUR"
      | "REJET"
      | "CLOTURE";
  }
> = {
  // ── Phase 1 — Enregistrement / Assignation ──────────────────

  [StatutDossier.ENREG]: {
    libelle: "Courrier Central — Aller (P1, Enregistrement)",
    description:
      "Le dossier vient d'être enregistré au Courrier Central. Il s'achemine vers le Secrétariat Général.",
    couleurBg: "blue-100",
    couleurTexte: "blue-800",
    couleurHex: "#1A4A8A",
    phase: "PHASE1",
  },
  [StatutDossier.TRANS_SM]: {
    libelle: "Secrétariat Général — Aller (P1, Assignation)",
    description:
      "Le dossier transite au Secrétariat Général avant d'être acheminé vers le Secrétariat du Ministre.",
    couleurBg: "blue-100",
    couleurTexte: "blue-700",
    couleurHex: "#1A4A8A",
    phase: "PHASE1",
  },
  [StatutDossier.CABINET]: {
    libelle: "Secrétariat du Ministre — Aller (P1, Assignation)",
    description:
      "Le dossier est au Secrétariat du Ministre, en attente de présentation au Cabinet.",
    couleurBg: "indigo-100",
    couleurTexte: "indigo-800",
    couleurHex: "#0D2B5E",
    phase: "PHASE1",
  },
  [StatutDossier.ATTRIB]: {
    libelle: "Cabinet du Ministre — Direction attribuée (P1)",
    description:
      "Le Ministre a désigné la direction compétente. Le dossier redescend vers le Secrétariat du Ministre.",
    couleurBg: "purple-100",
    couleurTexte: "purple-800",
    couleurHex: "#553C9A",
    phase: "PHASE1",
  },
  [StatutDossier.RETOUR_SEC_MIN_P1]: {
    libelle: "Secrétariat du Ministre — Retour (P1, Assignation)",
    description:
      "Le dossier repasse au Secrétariat du Ministre après attribution, avant de rejoindre le Secrétariat Général.",
    couleurBg: "violet-100",
    couleurTexte: "violet-800",
    couleurHex: "#6D28D9",
    phase: "PHASE1",
  },
  [StatutDossier.RETOUR_SG_P1]: {
    libelle: "Secrétariat Général — Retour (P1, Assignation)",
    description:
      "Le dossier repasse au Secrétariat Général avant d'être transmis au Courrier Central pour acheminement vers la direction.",
    couleurBg: "violet-100",
    couleurTexte: "violet-700",
    couleurHex: "#7C3AED",
    phase: "PHASE1",
  },

  // ── Phase 2 — Traitement interne (Aller) ────────────────────

  [StatutDossier.DIR_RECEPTION]: {
    libelle: "Direction assignée — Aller (Px, Traitement)",
    description:
      "Le dossier est arrivé à la direction technique désignée par le Ministre.",
    couleurBg: "cyan-100",
    couleurTexte: "cyan-800",
    couleurHex: "#0E7490",
    phase: "PHASE2_ALLER",
  },
  [StatutDossier.SSDIR_RECEPTION]: {
    libelle: "Sous-Direction — Aller (Px, Traitement)",
    description:
      "Le Directeur a délégué le dossier à la Sous-Direction compétente.",
    couleurBg: "teal-100",
    couleurTexte: "teal-800",
    couleurHex: "#0F766E",
    phase: "PHASE2_ALLER",
  },
  [StatutDossier.SERVICE_RECEPTION]: {
    libelle: "Chef de Service — Aller (Px, Traitement)",
    description:
      "Le dossier est au Chef de Service, en attente d'assignation au Cadre Traitant.",
    couleurBg: "emerald-100",
    couleurTexte: "emerald-800",
    couleurHex: "#047857",
    phase: "PHASE2_ALLER",
  },
  [StatutDossier.EN_TRAITEMENT]: {
    libelle: "Cadre Traitant — En instruction (Px, Traitement)",
    description:
      "Le Cadre Traitant instruit le dossier et prépare le projet de réponse.",
    couleurBg: "yellow-100",
    couleurTexte: "yellow-800",
    couleurHex: "#FCD116",
    phase: "PHASE2_ALLER",
  },

  // ── Phase 2 — Traitement interne (Retour) ───────────────────

  [StatutDossier.REPONSE_PRODUITE]: {
    libelle: "Chef de Service — Retour (Px, Traitement)",
    description:
      "Le projet de réponse remonte vers le Chef de Service pour validation.",
    couleurBg: "amber-100",
    couleurTexte: "amber-800",
    couleurHex: "#D97706",
    phase: "PHASE2_RETOUR",
  },
  [StatutDossier.VALID_CHEF_SVC]: {
    libelle: "Sous-Direction — Retour (Px, Traitement)",
    description:
      "La réponse validée par le Chef de Service remonte vers le Sous-Directeur.",
    couleurBg: "lime-100",
    couleurTexte: "lime-800",
    couleurHex: "#65A30D",
    phase: "PHASE2_RETOUR",
  },
  [StatutDossier.VALID_SSDIR]: {
    libelle: "Direction assignée — Retour (Px, Traitement)",
    description:
      "La réponse validée par le Sous-Directeur remonte vers le Directeur.",
    couleurBg: "green-100",
    couleurTexte: "green-800",
    couleurHex: "#15803D",
    phase: "PHASE2_RETOUR",
  },
  [StatutDossier.VALID_DIR]: {
    libelle: "Courrier Central — Retour (Px, Traitement)",
    description:
      "La réponse validée par le Directeur est transmise au Courrier Central pour envoi en phase de validation.",
    couleurBg: "green-100",
    couleurTexte: "green-700",
    couleurHex: "#16A34A",
    phase: "PHASE2_RETOUR",
  },

  // ── Phase 3 — Validation (Aller) ────────────────────────────

  [StatutDossier.VAL_CC]: {
    libelle: "Courrier Central — Aller (Px, Validation)",
    description:
      "Le dossier repart du Courrier Central vers le Secrétariat Général pour la phase de validation.",
    couleurBg: "sky-100",
    couleurTexte: "sky-800",
    couleurHex: "#0284C7",
    phase: "PHASE3_ALLER",
  },
  [StatutDossier.VAL_SG_ALLER]: {
    libelle: "Secrétariat Général — Aller (Px, Validation)",
    description:
      "Le Secrétariat Général achemine le dossier vers le Secrétariat du Ministre pour validation finale.",
    couleurBg: "sky-100",
    couleurTexte: "sky-700",
    couleurHex: "#0369A1",
    phase: "PHASE3_ALLER",
  },
  [StatutDossier.VALID_SG]: {
    libelle: "Secrétariat du Ministre — Aller (Px, Validation)",
    description:
      "Le Secrétariat du Ministre présente le dossier et la réponse au Ministre pour validation finale.",
    couleurBg: "indigo-100",
    couleurTexte: "indigo-700",
    couleurHex: "#4338CA",
    phase: "PHASE3_ALLER",
  },

  // ── Phase 3 — Validation (Retour) ───────────────────────────

  [StatutDossier.VALID_MINISTRE]: {
    libelle: "Secrétariat du Ministre — Retour (Px, Validation)",
    description:
      "Le Ministre a validé la réponse. Le dossier redescend vers le Secrétariat du Ministre.",
    couleurBg: "emerald-100",
    couleurTexte: "emerald-700",
    couleurHex: "#059669",
    phase: "PHASE3_RETOUR",
  },
  [StatutDossier.RETOUR_SEC_MIN_VAL]: {
    libelle: "Secrétariat Général — Retour (Px, Validation)",
    description:
      "Le Secrétariat du Ministre retransmet vers le Secrétariat Général.",
    couleurBg: "emerald-100",
    couleurTexte: "emerald-800",
    couleurHex: "#047857",
    phase: "PHASE3_RETOUR",
  },
  [StatutDossier.RETOUR_SG_VAL]: {
    libelle: "Courrier Central — Retour (Px, Validation)",
    description:
      "Le Secrétariat Général retransmet au Courrier Central. Le dossier sera expédié à l'usager ou renvoyé en traitement selon la décision du Ministre.",
    couleurBg: "green-100",
    couleurTexte: "green-900",
    couleurHex: "#007A5E",
    phase: "PHASE3_RETOUR",
  },

  // ── Rejets ──────────────────────────────────────────────────

  [StatutDossier.REJETE_MINISTRE]: {
    libelle: "Cabinet du Ministre — Corrections demandées",
    description:
      "Le Ministre a demandé des corrections. Le dossier repart vers la direction pour un nouveau cycle de traitement interne.",
    couleurBg: "red-100",
    couleurTexte: "red-800",
    couleurHex: "#CE1126",
    phase: "REJET",
  },
  [StatutDossier.REJETE_PARTIEL]: {
    libelle: "Rejet partiel — Compléments demandés",
    description:
      "Un acteur hiérarchique a demandé des compléments. Le dossier repart en traitement interne.",
    couleurBg: "orange-100",
    couleurTexte: "orange-800",
    couleurHex: "#EA580C",
    phase: "REJET",
  },

  // ── Terminaux ───────────────────────────────────────────────

  [StatutDossier.EXPEDIE]: {
    libelle: "Courrier Central — Expédié à l'usager",
    description:
      "La réponse officielle a été expédiée à l'usager. En attente de clôture administrative.",
    couleurBg: "sky-100",
    couleurTexte: "sky-900",
    couleurHex: "#075985",
    phase: "CLOTURE",
  },
  [StatutDossier.CLOTURE_FAV]: {
    libelle: "Clôturé — Favorable",
    description:
      "Le dossier est clôturé : la réponse favorable a été transmise à l'usager.",
    couleurBg: "green-100",
    couleurTexte: "green-800",
    couleurHex: "#007A5E",
    phase: "CLOTURE",
  },
  [StatutDossier.CLOTURE_DEF]: {
    libelle: "Clôturé — Défavorable",
    description:
      "Le dossier est clôturé : la réponse défavorable a été transmise à l'usager.",
    couleurBg: "red-100",
    couleurTexte: "red-700",
    couleurHex: "#CE1126",
    phase: "CLOTURE",
  },
  [StatutDossier.ARCHIVE]: {
    libelle: "Archivé",
    description: "Dossier classé définitivement.",
    couleurBg: "gray-100",
    couleurTexte: "gray-600",
    couleurHex: "#718096",
    phase: "CLOTURE",
  },
};

// ──────────────────────────────────────────────────────────────
// Libellé dynamique avec numéro de passage
//
// À utiliser partout à la place de STATUT_META[statut].libelle
// pour les statuts des phases 2 et 3.
// ──────────────────────────────────────────────────────────────

/**
 * Retourne le libellé complet et contextualisé d'un statut,
 * en injectant le bon numéro de passage pour les phases 2 et 3.
 *
 * Exemple :
 *   dossier.statutActuel = DIR_RECEPTION, passageTraitementInterne = 2
 *   → "Direction assignée — Aller (2e passage, Traitement interne)"
 */
export function libelleStatutDynamique(
  dossier: Pick<
    IDossierResume,
    "statutActuel" | "passageTraitementInterne" | "passageValidation"
  >,
): string {
  const { statutActuel, passageTraitementInterne, passageValidation } = dossier;
  const meta = STATUT_META[statutActuel];
  if (!meta) return "Statut inconnu";

  const base = meta.libelle;

  switch (meta.phase) {
    case "PHASE2_ALLER":
    case "PHASE2_RETOUR":
      return base.replace("Px", ordinal(passageTraitementInterne ?? 1));

    case "PHASE3_ALLER":
    case "PHASE3_RETOUR":
      return base.replace("Px", ordinal(passageValidation ?? 1));

    default:
      // Phase 1, rejets, terminaux → libellé statique
      return base;
  }
}

/**
 * Version courte pour les badges et colonnes compactes.
 * Même logique mais sans la parenthèse de phase.
 *
 * Exemple :
 *   dossier.statutActuel = DIR_RECEPTION, passageTraitementInterne = 2
 *   → "Direction assignée — Aller 2e"
 */
export function libelleStatutCourt(
  dossier: Pick<
    IDossierResume,
    "statutActuel" | "passageTraitementInterne" | "passageValidation"
  >,
): string {
  const plein = libelleStatutDynamique(dossier);
  // Retire la parenthèse de phase si présente : " (Xe passage, ...)"
  return plein.replace(/\s*\([^)]+\)$/, "");
}
