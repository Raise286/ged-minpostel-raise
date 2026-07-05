// ============================================================
// Types : Module Traitement documentaire (Corrections)
// CHEMIN : lib/types/corrections.types.ts
// GED-MINPOSTEL
//
// Ce module couvre deux réalités complémentaires :
//
//  1. Le TRAITEMENT d'un dossier par les acteurs de la phase 2
//     (Directeur, Sous-Directeur, Chef de Service, Cadre Traitant) :
//     rédaction de la note interne et de la proposition de réponse
//     du Ministre, sauvegardées sous forme de versions horodatées.
//
//  2. La CORRECTION demandée par un supérieur hiérarchique quand
//     il estime que la réponse soumise est insuffisante : il laisse
//     des annotations, et le destinataire doit réviser sa rédaction.
//
// Les deux flux partagent les mêmes structures de données.
// ============================================================

import type { StatutDossier } from "./dossier.types";

// ──────────────────────────────────────────────────────────────
// Document de traitement
//
// Chaque dossier en phase 2 porte deux documents rédactionnels :
//   - La note interne  : synthèse technique, observations, avis
//   - La proposition de réponse du Ministre : projet de courrier officiel
//
// Ces deux documents sont versionnés. À chaque "Soumettre au
// supérieur", une nouvelle version est créée.
// ──────────────────────────────────────────────────────────────

/** Type de document rédactionnel dans un dossier */
export type TypeDocumentTraitement = "NOTE_INTERNE" | "PROPOSITION_REPONSE";

/**
 * Version horodatée d'un document rédactionnel.
 * Chaque soumission au supérieur crée une nouvelle version.
 */
export interface IVersionDocument {
  id: string;
  idDossier: string;
  typeDocument: TypeDocumentTraitement;
  /**
   * Contenu HTML riche (produit par l'éditeur).
   * Le backend stocke le HTML sanitisé côté serveur.
   */
  contenuHtml: string;
  /** Résumé en texte brut (extrait automatiquement du HTML) */
  resume: string;
  idRedacteur: string;
  nomRedacteur: string;
  roleRedacteur: string;
  /** Statut du dossier au moment de la sauvegarde */
  statutDossierSnapshot: StatutDossier;
  horodatage: string;
  /** true = version soumise au supérieur, false = brouillon */
  estSoumise: boolean;
  /** Numéro de version (1, 2, 3…) */
  numeroVersion: number;
}

/**
 * Paire (note + proposition) active pour un dossier.
 * C'est ce que retourne GET /corrections/:idDossier/documents/actifs.
 */
export interface IDocumentsActifs {
  noteInterne: IVersionDocument | null;
  propositionReponse: IVersionDocument | null;
}

// ──────────────────────────────────────────────────────────────
// Annotation de correction
//
// Quand un supérieur soumet le dossier avec des corrections à
// apporter, il laisse une annotation structurée qui liste les
// points à reprendre. L'inférieur voit ces annotations en
// contexte dans l'éditeur.
// ──────────────────────────────────────────────────────────────

/**
 * Annotation de correction laissée par un supérieur hiérarchique.
 * Visible uniquement par les acteurs de la chaîne de traitement.
 */
export interface IAnnotationCorrection {
  id: string;
  idDossier: string;
  idAuteur: string;
  nomAuteur: string;
  roleAuteur: string;
  /** Points à corriger (liste libre) */
  pointsACorrection: string[];
  /** Commentaire général optionnel */
  commentaireGeneral: string | null;
  /** Statut du dossier au moment de l'annotation */
  statutDossierSnapshot: StatutDossier;
  horodatage: string;
  /** true = pris en compte par le destinataire */
  estTraite: boolean;
  /** Document précis visé par la critique (Note interne ou Proposition) */
  typeDocument: TypeDocumentTraitement;
}

// ──────────────────────────────────────────────────────────────
// Payloads API
// ──────────────────────────────────────────────────────────────

/** Payload pour sauvegarder un brouillon ou soumettre un document */
export interface ISauvegarderDocumentPayload {
  typeDocument: TypeDocumentTraitement;
  contenuHtml: string;
  resume: string;
  soumettre: boolean;
  idDestinataire?: string; // <-- Ajouter
  idExpediteur?: string; // <-- Ajouter
}

/** Payload pour soumettre avec des corrections demandées */
export interface IDemanderCorrectionPayload {
  pointsACorrection: string[];
  commentaireGeneral?: string;
  typeDocument: TypeDocumentTraitement;
}

// ──────────────────────────────────────────────────────────────
// Vue liste : dossier en correction (pour la page liste)
// ──────────────────────────────────────────────────────────────

/**
 * Résumé d'un dossier affiché dans la liste "Corrections".
 * Enrichi avec les informations sur la dernière version et
 * les annotations en attente.
 */
export interface IDossierEnCorrection {
  idDossier: string;
  numeroReference: string;
  objet: string;
  directionAssignee: string | null;
  statutActuel: StatutDossier;
  /** Qui a soumis (l'inférieur qui a produit la réponse) */
  idSoumetteur: string;
  nomSoumetteur: string;
  roleSoumetteur: string;
  /** Qui doit valider ou corriger (le supérieur actuel) */
  idValideur: string;
  nomValideur: string;
  roleValideur: string;
  datesoumission: string;
  /** Nombre d'annotations de correction non traitées */
  annotationsEnAttente: number;
  /** Dernière version soumise */
  derniereVersion: IVersionDocument | null;
}
