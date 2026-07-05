// ============================================================
// Types : Suivi Terrain
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

/** Enregistrement de suivi terrain d'une entreprise bénéficiaire */
export interface ISuiviTerrain {
  id: string;
  idUsager: string;
  denominationUsager: string;
  idDossierOrigine: string;
  numeroReferenceDossier: string;
  typeAccompagnement: "INSTITUTIONNEL" | "BUDGETAIRE";
  dateProgrammee: string | null;
  dateEffective: string | null;
  idAgentMinpostel: string | null;
  nomAgentMinpostel: string | null;
  observations: string | null;
  rapportUrl: string | null;
  statutSuivi: "A_PLANIFIER" | "PLANIFIE" | "EFFECTUE" | "ANNULE";
  dateCreation: string;
}

/** Payload pour créer/mettre à jour un suivi terrain */
export interface ISuiviTerrainPayload {
  idUsager: string;
  idDossierOrigine: string;
  dateProgrammee?: string;
  idAgentMinpostel?: string;
  observations?: string;
}

// ============================================================
// Types : Réponses API génériques
// ============================================================

/** Enveloppe standard des réponses API Spring Boot */
export interface IApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
  timestamp: string;
}

/** Réponse d'erreur API */
export interface IApiError {
  success: false;
  message: string;
  erreurs: Record<string, string> | null;
  code: number;
  timestamp: string;
}

/** Notification in-app */
export interface INotification {
  id: string;
  idDestinataire: string;
  type:
    | "NOUVEAU_DOSSIER"
    | "VALIDATION_REQUISE"
    | "DOSSIER_REJETE"
    | "DELAI_DEPASSE"
    | "DOSSIER_CLOTURE"
    | "CORRECTION_DEMANDEE"
    | "DOCUMENT_ENVOYE"; // <-- Ajouter cette ligne

  titre: string;
  contenu: string;
  idDossierConcerne: string | null;
  numeroReference: string | null;
  lue: boolean;
  dateCreation: string;
}

/** Message de collaboration dans le module Corrections */
export interface IMessageCorrection {
  id: string;
  idDossier: string;
  idAuteur: string;
  nomAuteur: string;
  roleAuteur: string;
  contenu: string;
  dateEnvoi: string;
  typeMessage: "MESSAGE" | "ETAT_DOCUMENT" | "SNAPSHOT_FIN_SESSION";
}

/** Snapshot d'état d'un document (début/fin de session corrections) */
export interface ISnapshotDocument {
  id: string;
  idDossier: string;
  type: "DEBUT_SESSION" | "FIN_SESSION";
  contenuReponse: string | null;
  idRedacteur: string;
  nomRedacteur: string;
  horodatage: string;
  resume: string;
}
