// ============================================================
// Types : Dossiers et Circuit Documentaire
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// CHANGEMENTS v2 :
//  - StatutDossier : ajout des statuts de transit manquants
//    (CABINET, RETOUR_SEC_MIN_P1, RETOUR_SG_P1, VAL_CC, VAL_SG_ALLER,
//     RETOUR_SEC_MIN_VAL, RETOUR_SG_VAL) pour représenter chaque
//    position réelle du dossier dans les 3 phases du circuit.
//  - IDossierResume : ajout de passageTraitementInterne et
//    passageValidation pour numéroter les boucles répétables.
// ============================================================

/** Statuts possibles d'un dossier */
export enum StatutDossier {
  // ──────────────────────────────────────────────────────────
  // PHASE 1 — ENREGISTREMENT / ASSIGNATION (non répétable)
  // Circuit : CC → SG → SecMin → Ministre → SecMin → SG → CC
  // ──────────────────────────────────────────────────────────

  /** Courrier Central — Enregistrement (Aller P1) */
  ENREG = "ENREG",
  TRANS_SG="TRANS_SG",
  /** Secrétariat Général — Transit vers Sec. Ministre (Aller P1) */
  TRANS_SM = "TRANS_SM",

  /** Secrétariat du Ministre — Reçu, en attente de présentation au Cabinet (Aller P1) */
  CABINET = "CABINET",

  /** Cabinet du Ministre — Direction attribuée, redescend vers Sec. Ministre (Retour P1) */
  ATTRIB = "ATTRIB",

  /** Secrétariat du Ministre — Transit retour vers SG (Retour P1) */
  RETOUR_SEC_MIN_P1 = "RETOUR_SEC_MIN_P1",

  /** Secrétariat Général — Transit retour vers Courrier Central (Retour P1) */
  RETOUR_SG_P1 = "RETOUR_SG_P1",

  // ──────────────────────────────────────────────────────────
  // PHASE 2 — TRAITEMENT INTERNE (répétable N fois)
  // Aller  : CC → Directeur → Sous-Dir → Chef Svc → Cadre
  // Retour : Cadre → Chef Svc → Sous-Dir → Directeur → CC
  // Le numéro de passage est dans passageTraitementInterne.
  // ──────────────────────────────────────────────────────────

  /** Courrier Central → Direction assignée (Aller Px traitement) */
  DIR_RECEPTION = "DIR_RECEPTION",

  /** Direction → Sous-Direction (Aller Px traitement) */
  SSDIR_RECEPTION = "SSDIR_RECEPTION",

  /** Sous-Direction → Chef de Service (Aller Px traitement) */
  SERVICE_RECEPTION = "SERVICE_RECEPTION",

  /** Chef de Service → Cadre Traitant — En instruction (Aller Px traitement) */
  EN_TRAITEMENT = "EN_TRAITEMENT",

  /** Cadre → Chef de Service — Réponse produite (Retour Px traitement) */
  REPONSE_PRODUITE = "REPONSE_PRODUITE",

  /** Chef de Service → Sous-Direction — Validé (Retour Px traitement) */
  VALID_CHEF_SVC = "VALID_CHEF_SVC",

  /** Sous-Direction → Direction — Validé (Retour Px traitement) */
  VALID_SSDIR = "VALID_SSDIR",

  /** Direction → Courrier Central — Validé (Retour Px traitement) */
  VALID_DIR = "VALID_DIR",

  // ──────────────────────────────────────────────────────────
  // PHASE 3 — VALIDATION (répétable N fois)
  // Aller  : CC → SG → SecMin → Ministre
  // Retour : Ministre → SecMin → SG → CC [→ clôture si OK]
  // Le numéro de passage est dans passageValidation.
  // ──────────────────────────────────────────────────────────

  /** Courrier Central → SG (Aller Px validation) */
  VAL_CC = "VAL_CC",

  /** Secrétariat Général → Sec. Ministre (Aller Px validation) */
  VAL_SG_ALLER = "VAL_SG_ALLER",

  /** Secrétariat du Ministre → Ministre (Aller Px validation) */
  VALID_SG = "VALID_SG",

  /** Ministre a validé → Sec. Ministre (Retour Px validation) */
  VALID_MINISTRE = "VALID_MINISTRE",

  /** Sec. Ministre → SG (Retour Px validation, si corrections demandées) */
  RETOUR_SEC_MIN_VAL = "RETOUR_SEC_MIN_VAL",

  /** SG → Courrier Central (Retour Px validation) */
  RETOUR_SG_VAL = "RETOUR_SG_VAL",

  // ──────────────────────────────────────────────────────────
  // REJETS
  // ──────────────────────────────────────────────────────────

  /**
   * Ministre refuse la réponse → déclenche un nouveau passage
   * de traitement interne (passageTraitementInterne + 1).
   * Le dossier repart de RETOUR_SEC_MIN_VAL vers DIR_RECEPTION.
   */
  REJETE_MINISTRE = "REJETE_MINISTRE",

  /**
   * Rejet hiérarchique partiel en cours de remontée interne
   * (Sous-Dir ou Direction demande des compléments).
   */
  REJETE_PARTIEL = "REJETE_PARTIEL",

  // ──────────────────────────────────────────────────────────
  // TERMINAUX
  // ──────────────────────────────────────────────────────────

  /** Courrier Central — Expédié à l'usager (Retour Px validation, clôture imminente) */
  EXPEDIE = "EXPEDIE",

  /** Clôturé favorablement */
  CLOTURE_FAV = "CLOTURE_FAV",

  /** Clôturé défavorablement */
  CLOTURE_DEF = "CLOTURE_DEF",

  /** Archivé */
  ARCHIVE = "ARCHIVE",
  SG_RECEPTION = "SG_RECEPTION",
}

/** Délégation nominative d'un dossier d'un niveau hiérarchique au suivant */
export interface IQuotation {
  idQuoteur: string;
  nomQuoteur: string;
  roleQuoteur: string;
  idDestinataire: string;
  nomDestinataire: string;
  roleDestinataire: string;
  dateQuotation: string;
  annotation: string | null;
  /** Statut du dossier au moment de la quotation (ex: DIR_RECEPTION) */
  statutOrigine: StatutDossier;
}


/** Prise en charge personnelle d'un dossier par l'acteur en poste (Directeur, Sous-Directeur, Chef de Service) */
export interface IPriseEnCharge {
  idActeur: string;
  nomActeur: string;
  roleActeur: string;
  dateAction: string;
}

/** Types d'usager */
export enum TypeUsager {
  ENTREPRISE = "ENTREPRISE",
  STARTUP = "STARTUP",
  PARTICULIER = "PARTICULIER",
  AUTRE = "AUTRE",
}

/** Types de demande */
export enum TypeDemande {
  ACCOMPAGNEMENT_INSTITUTIONNEL = "ACCOMPAGNEMENT_INSTITUTIONNEL",
  ACCOMPAGNEMENT_BUDGETAIRE = "ACCOMPAGNEMENT_BUDGETAIRE",
  AUTRE = "AUTRE",
}

/** Type de réponse finale du Ministre */
export enum TypeReponse {
  FAVORABLE = "FAVORABLE",
  DEFAVORABLE = "DEFAVORABLE",
}

/** Profil d'un usager dans le référentiel */
export interface IUsager {
  id: string;
  typeUsager: TypeUsager;
  raisonSociale: string | null;
  nomPrenom: string | null;
  /** Dénomination affichable (raisonSociale ou nomPrenom selon le type) */
  denominationAffichable: string;
  numImmatriculation: string | null;
  secteurActivite: string | null;
  representantLegal: string | null;
  email: string | null;
  telephone: string;
  adresse: string | null;
  dateCreation: string;
  nombreDossiers: number;
}

/** Résumé léger d'un dossier (utilisé dans les listes/tableaux) */
export interface IDossierResume {
  reference: string;
  id: string;
  numeroReference: string;
  dateEnregistrement: string;
  objet: string;
  typeDemande: TypeDemande;
  statutActuel: StatutDossier;
  usager: {
    id: string;
    denominationAffichable: string;
    typeUsager: TypeUsager;
  };
  directionAssignee: {
    id: string;
    sigle: string;
    intituleComplet: string;
  } | null;
  delaiDepasse: boolean;
  dateCloture: string | null;
  typeReponse: TypeReponse | null;
  /**
   * Numéro du passage en cours de la Phase 2 (Traitement interne).
   * Commence à 1. Incrémenté à chaque REJETE_MINISTRE suivi d'un
   * retour vers DIR_RECEPTION.
   */
  passageTraitementInterne: number;
  /**
   * Numéro du passage en cours de la Phase 3 (Validation).
   * Commence à 1. Incrémenté à chaque nouveau cycle VAL_CC → Ministre.
   */
  passageValidation: number;
  /** Historique des délégations (Directeur→Sous-Directeur, etc.) */
  quotations?: IQuotation[];

  /**
   * Renseigné UNIQUEMENT quand l'acteur en poste a cliqué sur
   * "Traiter le dossier" (plutôt que "Quoter"). Tant que ce champ
   * est null/absent, le dossier est juste "reçu, en attente de
   * décision" et NE DOIT PAS apparaître dans /dossiers/a-traiter.
   */
  priseEnCharge?: IPriseEnCharge | null;
}

/** Dossier complet avec tout son historique */
export interface IDossier extends IDossierResume {
  usagerComplet: IUsager;
  documents: IDocument[];
  etapesCircuit: IEtapeCircuit[];
  annotations: IAnnotation[];
}

/** Document attaché à un dossier */
export interface IDocument {
  id: string;
  idDossier: string;
  typeDocument: "ORIGINAL" | "REPONSE" | "ANNEXE";
  nomFichier: string;
  cheminFichier: string;
  taille: number;
  dateUpload: string;
  idActeurUpload: string;
  nomActeurUpload: string;
}

/** Étape du circuit documentaire (entrée dans le journal de circulation) */
export interface IEtapeCircuit {
  id: string;
  idDossier: string;
  ordreEtape: number;
  roleActeur: string;
  idActeur: string;
  nomActeur: string;
  actionEffectuee: ActionCircuit;
  dateAction: string;
  annotations: string | null;
  motifRejet: string | null;
  statutEtape: "EFFECTUEE" | "EN_ATTENTE" | "IGNOREE";
}

/** Actions possibles dans le circuit */
export enum ActionCircuit {
  ENREGISTREMENT = "ENREGISTREMENT",
  EXPEDITION = "EXPEDITION",
  RECEPTION = "RECEPTION",
  VISA = "VISA",
  ATTRIBUTION_DIRECTION = "ATTRIBUTION_DIRECTION",
  DELEGATION = "DELEGATION",
  ASSIGNATION = "ASSIGNATION",
  INSTRUCTION = "INSTRUCTION",
  PRODUCTION_REPONSE = "PRODUCTION_REPONSE",
  VALIDATION = "VALIDATION",
  REJET = "REJET",
  CORRECTION = "CORRECTION",
  EXPEDITION_USAGER = "EXPEDITION_USAGER",
  CLOTURE = "CLOTURE",
  ARCHIVAGE = "ARCHIVAGE",
}

/** Annotation sur un dossier */
export interface IAnnotation {
  id: string;
  idDossier: string;
  idActeur: string;
  nomActeur: string;
  roleActeur: string;
  contenu: string;
  dateCreation: string;
  /** Visibilité : ALL = tous les acteurs du circuit, HIERARCHY = supérieurs uniquement */
  visibilite: "ALL" | "HIERARCHY";
}

/** Données du formulaire d'enregistrement au Courrier Central */
export interface IFormulaireEnregistrement {
  typeUsager: TypeUsager;
  raisonSociale?: string;
  nomPrenom?: string;
  numImmatriculation?: string;
  secteurActivite?: string;
  representantLegal?: string;
  telephone: string;
  email?: string;
  adresse?: string;
  objetDemande: string;
  typeDemande: TypeDemande;
  observationsEnregistrement?: string;
  /** Fichiers : document principal + pièces jointes */
  documentPrincipal: File;
  piecesJointes?: File[];
}

/** Paramètres de recherche/filtrage des dossiers */
export interface IFiltreDossiers {
  numeroReference?: string;
  nomUsager?: string;
  objet?: string;
  typeDemande?: TypeDemande;
  statut?: StatutDossier;
  dateDebut?: string;
  dateFin?: string;
  idDirection?: string;
  idActeur?: string;
  page?: number;
  pageSize?: number;
  tri?: string;
  ordre?: "ASC" | "DESC";
}

/** Réponse paginée générique */
export interface IPageResponse<T> {
  contenu: T[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  dernierePage: boolean;
}
