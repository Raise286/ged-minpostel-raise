// ============================================================
// Types : Workflow
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

import type { StatutDossier } from "./dossier.types";

/** Payload pour attribuer un dossier à une Direction (action Ministre) */
export interface IAttributionDirectionPayload {
  idDossier: string;
  idDirection: string;
  annotationMinistre?: string;
}



/** Payload pour la quotation (Directeur→Sous-Directeur, Sous-Directeur→Chef de Service, Chef de Service→Cadre) */
export interface IQuotationPayload {
  idDossier: string;
  idDestinataire: string;
  annotation?: string;
  delaiJours?: number; // ← nouveau
  idActeur: string;
  nomActeur: string;
  roleActeur: string;
}

/** Payload pour "Traiter le dossier" (prise en charge personnelle) */
export interface ITraiterPayload {
  idDossier: string;
  idActeur: string;
  nomActeur: string;
  roleActeur: string;
}
/** Payload pour valider ou rejeter une étape du circuit */
export interface IValidationPayload {
  idDossier: string;
  annotation?: string;
}

export interface IRejetPayload {
  idDossier: string;
  motifRejet: string;
}

/** Direction du MINPOSTEL */
export interface IDirection {
  id: string;
  sigle: string;
  intituleComplet: string;
  idDirecteurActuel: string | null;
  nomDirecteurActuel: string | null;
  actif: boolean;
}

/** Nœud du circuit pour la visualisation du progress bar */
export interface INoeudCircuit {
  ordre: number;
  libelle: string;
  roleActeur: string;
  statut: "VALIDE" | "EN_COURS" | "EN_ATTENTE" | "REJETE" | "IGNORE";
  dateAction: string | null;
  nomActeur: string | null;
  annotation: string | null;
  motifRejet: string | null;
}
