// ============================================================
// Données mockées — Référentiel MINPOSTEL
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Ces données sont utilisées UNIQUEMENT en mode mock
// (NEXT_PUBLIC_USE_MOCK_API=true).
// Elles simulent les réponses de l'API Spring Boot.
// ============================================================

import {
  Role,
  StatutDossier,
  TypeUsager,
  TypeDemande,
  TypeReponse,
  ActionCircuit,
} from "@/lib/types";
import type {
  IUtilisateur,
  IDirection,
  IUsager,
  IDossier,
  IDossierResume,
  INotification,
  IEtapeCircuit,
} from "@/lib/types";

// ----------------------------------------------------------
// Directions du MINPOSTEL
// ----------------------------------------------------------

export const MOCK_DIRECTIONS: IDirection[] = [
  {
    id: "dir-drp",
    sigle: "DRP",
    intituleComplet: "Direction de la Réglementation P&T/TIC",
    idDirecteurActuel: "user-dir-drp",
    nomDirecteurActuel: "M. Jean-Baptiste OWONA",
    actif: true,
  },
  {
    id: "dir-dier",
    sigle: "DIER",
    intituleComplet: "Direction des Infrastructures et Réseaux Postaux",
    idDirecteurActuel: "user-dir-dier",
    nomDirecteurActuel: "Mme Clarisse MBARGA",
    actif: true,
  },
  {
    id: "dir-drpt",
    sigle: "DRPT",
    intituleComplet: "Direction des Réseaux et Plateformes Télécom",
    idDirecteurActuel: "user-dir-drpt",
    nomDirecteurActuel: "M. Paul NKOULOU",
    actif: true,
  },
  {
    id: "dir-dir",
    sigle: "DIR",
    intituleComplet: "Direction des Infrastructures et Réseaux TIC",
    idDirecteurActuel: "user-dir-dir",
    nomDirecteurActuel: "M. Serge ATANGANA",
    actif: true,
  },
  {
    id: "dir-dsr",
    sigle: "DSR",
    intituleComplet: "Direction de la Sécurité des Réseaux et SI",
    idDirecteurActuel: "user-dir-dsr",
    nomDirecteurActuel: "Mme Hélène ABENA",
    actif: true,
  },
  {
    id: "dir-dag",
    sigle: "DAG",
    intituleComplet: "Direction des Affaires Générales",
    idDirecteurActuel: "user-dir-dag",
    nomDirecteurActuel: "M. François ESSOMBA",
    actif: true,
  },
  {
    id: "dir-dpep",
    sigle: "DPEP",
    intituleComplet: "Direction de la Promotion de l'Économie Postale",
    idDirecteurActuel: "user-dir-dpep",
    nomDirecteurActuel: "M. Albert TCHOUAMOU",
    actif: true,
  },
  {
    id: "dir-daj",
    sigle: "DAJ",
    intituleComplet: "Direction des Affaires Juridiques",
    idDirecteurActuel: "user-dir-daj",
    nomDirecteurActuel: "Mme Sophie NGONO",
    actif: true,
  },
  {
    id: "dir-dci",
    sigle: "DCI",
    intituleComplet: "Direction de la Coopération Internationale",
    idDirecteurActuel: "user-dir-dci",
    nomDirecteurActuel: "M. Thierry ZANG",
    actif: true,
  },
];

// ----------------------------------------------------------
// Utilisateurs du système (un par rôle pour les tests)
// ----------------------------------------------------------

export const MOCK_UTILISATEURS: IUtilisateur[] = [
  {
    id: "user-admin",
    idSuperieurHierarchique: null,
    nom: "NDOUMBE",
    prenom: "Eric",
    login: "admin",
    email: "admin@minpostel.gov.cm",
    role: Role.ADMIN,
    idEntiteRattachement: null,
    libelleEntiteRattachement: "Direction Informatique",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-08T08:30:00Z",
    avatarUrl: null,
  },
  {
    id: "user-chef-courrier-central",
    idSuperieurHierarchique: null,
    nom: "NDOUMBE",
    prenom: "Eric",
    login: "admin",
    email: "chef-courrier@minpostel.gov.cm",
    role: Role.CHEF_COURRIER_CENTRAL,
    idEntiteRattachement: null,
    libelleEntiteRattachement: "Courrier central ",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-08T08:30:00Z",
    avatarUrl: null,
  },
  {
    id: "user-courrier",
    idSuperieurHierarchique: "user-chef-courrier-central",
    nom: "MVONDO",
    prenom: "Samuel",
    login: "s.mvondo",
    email: "s.mvondo@minpostel.gov.cm",
    role: Role.COURRIER_CENTRAL,
    idEntiteRattachement: "courrier-central",
    libelleEntiteRattachement: "Courrier Central",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T07:15:00Z",
    avatarUrl: null,
  },
  {
    id: "user-sec-min",
    idSuperieurHierarchique: "user-ministre",
    nom: "BIYONG",
    prenom: "Marie-Claire",
    login: "mc.biyong",
    email: "mc.biyong@minpostel.gov.cm",
    role: Role.SECRETAIRE_MINISTRE,
    idEntiteRattachement: "cabinet",
    libelleEntiteRattachement: "Secrétariat du Ministre",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T08:00:00Z",
    avatarUrl: null,
  },
  {
    id: "user-ministre",
    idSuperieurHierarchique: null,
    nom: "MINPOSTEL",
    prenom: "Ministre",
    login: "ministre",
    email: "ministre@minpostel.gov.cm",
    role: Role.MINISTRE,
    idEntiteRattachement: "cabinet",
    libelleEntiteRattachement: "Cabinet du Ministre",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T09:00:00Z",
    avatarUrl: null,
  },
  {
    id: "user-sg",
    idSuperieurHierarchique: "user-ministre",
    nom: "OBAMA",
    prenom: "Jean-Pierre",
    login: "jp.obama",
    email: "sg@minpostel.gov.cm",
    role: Role.SECRETAIRE_GENERAL,
    idEntiteRattachement: "sg",
    libelleEntiteRattachement: "Secrétariat Général",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T08:45:00Z",
    avatarUrl: null,
  },
  {
    id: "user-dir-DIR",
    idSuperieurHierarchique: "user-ministre",
    nom: "OWONA",
    prenom: "Jean-Baptiste",
    login: "jb.owona",
    email: "jb.owona@minpostel.gov.cm",
    role: Role.DIRECTEUR,
    idEntiteRattachement: "dir-drp",
    libelleEntiteRattachement:
      "DRP — Direction des infrastructures et des reseaux  ",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-08T16:00:00Z",
    avatarUrl: null,
  },
  {
    id: "user-sous-dir-DIR",
    idSuperieurHierarchique: "user-dir-DIR",
    nom: "EKANI",
    prenom: "Brigitte",
    login: "b.ekani",
    email: "b.ekani@minpostel.gov.cm",
    role: Role.SOUS_DIRECTEUR,
    idEntiteRattachement: "dir-drp",
    libelleEntiteRattachement: "DRP — Sous-Direction Réglementation Télécom",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T08:10:00Z",
    avatarUrl: null,
  },
  {
    id: "user-chef-service-DIR",
    idSuperieurHierarchique: "user-sous-dir-DIR",
    nom: "NGUEMA",
    prenom: "Patrick",
    login: "p.nguema",
    email: "p.nguema@minpostel.gov.cm",
    role: Role.CHEF_SERVICE,
    idEntiteRattachement: "dir-drp",
    libelleEntiteRattachement: "Direction de la Réglementation P&T/TIC",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T07:50:00Z",
    avatarUrl: null,
  },
  {
    id: "user-cadre-DIR",
    nom: "TALLA",
    prenom: "Rosaline",
    login: "r.talla",
    email: "r.talla@minpostel.gov.cm",
    role: Role.CADRE_TRAITANT,
    idEntiteRattachement: "dir-drp",
    libelleEntiteRattachement: "DRP — Service Autorisation et Licences",
    statutCompte: "ACTIF",
    derniereConnexion: "2026-06-09T08:05:00Z",
    avatarUrl: null,
    idSuperieurHierarchique: "user-chef-service-DIR",
  },
];

// ----------------------------------------------------------
// Usagers du référentiel
// ----------------------------------------------------------

export const MOCK_USAGERS: IUsager[] = [
  {
    id: "usager-001",
    typeUsager: TypeUsager.STARTUP,
    raisonSociale: "TechCam Solutions SARL",
    nomPrenom: null,
    denominationAffichable: "TechCam Solutions SARL",
    numImmatriculation: "RC/DLA/2024/B/1234",
    secteurActivite: "Technologies de l'Information et de la Communication",
    representantLegal: "M. Kevin MBASSI",
    email: "contact@techcam.cm",
    telephone: "+237 690 123 456",
    adresse: "Rue Joffre, Akwa, Douala",
    dateCreation: "2026-01-15T10:30:00Z",
    nombreDossiers: 2,
  },
  {
    id: "usager-002",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "Cameroun Teleservices SA",
    nomPrenom: null,
    denominationAffichable: "Cameroun Teleservices SA",
    numImmatriculation: "RC/YDE/2019/B/5678",
    secteurActivite: "Télécommunications",
    representantLegal: "Mme Astride FOUDA",
    email: "dg@camteleservices.cm",
    telephone: "+237 699 987 654",
    adresse: "Avenue Kennedy, Bastos, Yaoundé",
    dateCreation: "2025-11-20T09:00:00Z",
    nombreDossiers: 3,
  },
  {
    id: "usager-003",
    typeUsager: TypeUsager.PARTICULIER,
    raisonSociale: null,
    nomPrenom: "M. Dieudonné KAMENI",
    denominationAffichable: "M. Dieudonné KAMENI",
    numImmatriculation: null,
    secteurActivite: null,
    representantLegal: null,
    email: "d.kameni@gmail.com",
    telephone: "+237 677 456 789",
    adresse: "Quartier Nlongkak, Yaoundé",
    dateCreation: "2026-03-10T14:00:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-004",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "Coopérative Agricole de Ngaoundéré",
    nomPrenom: null,
    denominationAffichable: "Coopérative Agricole de Ngaoundéré",
    numImmatriculation: "RC/NGA/2023/A/0456",
    secteurActivite: "Agriculture et coopératives",
    representantLegal: "M. Abdoulaye HAMAN",
    email: "contact@coop-ngaoundere.cm",
    telephone: "+237 698 765 432",
    adresse: "Quartier Baladji, Ngaoundéré",
    dateCreation: "2026-06-10T08:30:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-005",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "MobiPay Cameroun SA",
    nomPrenom: null,
    denominationAffichable: "MobiPay Cameroun SA",
    numImmatriculation: "RC/YDE/2022/B/0789",
    secteurActivite: "Services financiers mobiles",
    representantLegal: "Mme Aïcha NDONGO",
    email: "contact@mobipay.cm",
    telephone: "+237 677 234 567",
    adresse: "Avenue Kennedy, Bastos, Yaoundé",
    dateCreation: "2026-06-08T09:15:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-006",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "RadioCom Cameroun",
    nomPrenom: null,
    denominationAffichable: "RadioCom Cameroun",
    numImmatriculation: "RC/DLA/2021/C/0234",
    secteurActivite: "Radiodiffusion et télécommunications",
    representantLegal: "M. Étienne FOTSO",
    email: "contact@radiocom.cm",
    telephone: "+237 699 345 678",
    adresse: "Bonanjo, Douala",
    dateCreation: "2026-05-28T10:00:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-007",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "ImportTech Douala",
    nomPrenom: null,
    denominationAffichable: "ImportTech Douala",
    numImmatriculation: "RC/DLA/2020/D/0567",
    secteurActivite: "Importation d'équipements électroniques",
    representantLegal: "M. Joseph EYENGA",
    email: "contact@importtech.cm",
    telephone: "+237 655 456 789",
    adresse: "Zone Industrielle Bassa, Douala",
    dateCreation: "2026-05-20T11:30:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-008",
    typeUsager: TypeUsager.AUTRE,
    raisonSociale: "Mairie de Kousséri",
    nomPrenom: null,
    denominationAffichable: "Mairie de Kousséri",
    numImmatriculation: null,
    secteurActivite: "Administration territoriale",
    representantLegal: "M. le Maire de Kousséri",
    email: "mairie.kousseri@minpostel.gov.cm",
    telephone: "+237 699 567 890",
    adresse: "Centre administratif, Kousséri",
    dateCreation: "2026-05-12T14:00:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-009",
    typeUsager: TypeUsager.AUTRE,
    raisonSociale: "Institut Africain d'Informatique",
    nomPrenom: null,
    denominationAffichable: "Institut Africain d'Informatique",
    numImmatriculation: "RC/YDE/2019/E/0890",
    secteurActivite: "Formation et enseignement supérieur",
    representantLegal: "Pr. Sylvie ATEBA",
    email: "contact@iai-cameroun.com",
    telephone: "+237 696 678 901",
    adresse: "Quartier Mendong, Yaoundé",
    dateCreation: "2026-05-02T08:45:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-010",
    typeUsager: TypeUsager.ENTREPRISE,
    raisonSociale: "NetAccess Cameroun SA",
    nomPrenom: null,
    denominationAffichable: "NetAccess Cameroun SA",
    numImmatriculation: "RC/DLA/2023/F/0123",
    secteurActivite: "Fournisseur d'accès Internet",
    representantLegal: "M. Bruno TCHANA",
    email: "contact@netaccess.cm",
    telephone: "+237 670 789 012",
    adresse: "Akwa Nord, Douala",
    dateCreation: "2026-04-22T13:20:00Z",
    nombreDossiers: 1,
  },
  {
    id: "usager-011",
    typeUsager: TypeUsager.STARTUP,
    raisonSociale: "PaySecure Afrique SARL",
    nomPrenom: null,
    denominationAffichable: "PaySecure Afrique SARL",
    numImmatriculation: "RC/YDE/2024/G/0345",
    secteurActivite: "Sécurité des paiements électroniques",
    representantLegal: "Mme Carine NJOYA",
    email: "contact@paysecure-afrique.com",
    telephone: "+237 678 890 123",
    adresse: "Quartier Bastos, Yaoundé",
    dateCreation: "2026-04-10T09:00:00Z",
    nombreDossiers: 1,
  },
];

// ----------------------------------------------------------
// Dossiers (résumés pour les listes)
// ----------------------------------------------------------

export const MOCK_DOSSIERS_RESUME: IDossierResume[] = [
  {
    id: "dossier-001",
    numeroReference: "CC-2026-00001",
    dateEnregistrement: "2026-01-15T10:35:00Z",
    objet:
      "Demande d'accompagnement institutionnel pour le développement d'une solution e-gouvernement",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.CLOTURE_FAV,
    usager: {
      id: "usager-001",
      denominationAffichable: "TechCam Solutions SARL",
      typeUsager: TypeUsager.STARTUP,
    },
    directionAssignee: {
      id: "dir-drp",
      sigle: "DRP",
      intituleComplet: "Direction de la Réglementation P&T/TIC",
    },
    delaiDepasse: false,
    dateCloture: "2026-02-28T16:00:00Z",
    typeReponse: TypeReponse.FAVORABLE,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-002",
    numeroReference: "CC-2026-00002",
    dateEnregistrement: "2026-01-20T09:00:00Z",
    objet:
      "Demande d'accompagnement budgetaire pour le déploiement d'infrastructure fibre optique",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_BUDGETAIRE,
    statutActuel: StatutDossier.EN_TRAITEMENT,
    usager: {
      id: "usager-002",
      denominationAffichable: "Cameroun Teleservices SA",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drpt",
      sigle: "DRPT",
      intituleComplet: "Direction des Réseaux et Plateformes Télécom",
    },
    delaiDepasse: true,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-003",
    numeroReference: "CC-2026-00003",
    dateEnregistrement: "2026-03-10T14:05:00Z",
    objet:
      "Demande d'information sur les conditions d'accès au service postal universel",
    typeDemande: TypeDemande.AUTRE,
    statutActuel: StatutDossier.CABINET,
    usager: {
      id: "usager-003",
      denominationAffichable: "M. Dieudonné KAMENI",
      typeUsager: TypeUsager.PARTICULIER,
    },
    directionAssignee: null,
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-004",
    numeroReference: "CC-2026-00004",
    dateEnregistrement: "2026-04-05T11:00:00Z",
    objet: "Demande d'autorisation d'exploitation d'un réseau télécom privé",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.REPONSE_PRODUITE,
    usager: {
      id: "usager-002",
      denominationAffichable: "Cameroun Teleservices SA",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drp",
      sigle: "DRP",
      intituleComplet: "Direction de la Réglementation P&T/TIC",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  // ============================================================
  // PATCH : lib/mock/data/referentiel.ts
  // GED-MINPOSTEL — Dossiers de démo supplémentaires
  //
  // Les 4 dossiers existants (dossier-001 à dossier-004) ne couvrent
  // que 4 statuts (CLOTURE_FAV, EN_TRAITEMENT, CABINET, REPONSE_PRODUITE).
  // La plupart des rôles n'avaient donc AUCUN dossier sur lequel
  // "Actions disponibles" pouvait s'afficher.
  //
  // AJOUT : dossiers 005 à 012, un par statut clé du circuit, pour
  // que CHAQUE rôle ait au moins un dossier actionnable :
  //
  //   dossier-005  ENREG              → Courrier Central (valider → transmet)
  //   dossier-006  TRANS_SM           → Secrétaire du Ministre (valider → Cabinet)
  //   dossier-007  SERVICE_RECEPTION  → Chef de Service (valider → assigne cadre)
  //   dossier-008  VALID_CHEF_SVC     → Sous-Directeur (valider/rejeter)
  //   dossier-009  VALID_SSDIR        → Directeur (valider/rejeter)
  //   dossier-010  VALID_DIR          → Secrétaire Général (valider/rejeter)
  //   dossier-011  VALID_SG           → Ministre (valider/rejeter — validation finale)
  //   dossier-012  VALID_MINISTRE     → Courrier Central (expédier / clôturer)
  //
  // ============================================================
  // À INSÉRER : dans le tableau MOCK_DOSSIERS_RESUME, juste avant
  // le crochet de fermeture final `];` (après dossier-004).
  // ============================================================

  {
    id: "dossier-005",
    numeroReference: "CC-2026-00005",
    dateEnregistrement: "2026-06-10T08:30:00Z",
    objet: "Demande de création d'un point de présence postal en zone rurale",
    typeDemande: TypeDemande.AUTRE,
    statutActuel: StatutDossier.ENREG,
    usager: {
      id: "usager-004",
      denominationAffichable: "Coopérative Agricole de Ngaoundéré",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: null,
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-006",
    numeroReference: "CC-2026-00006",
    dateEnregistrement: "2026-06-08T09:15:00Z",
    objet:
      "Demande d'agrément pour l'exploitation d'un service de transfert d'argent par mobile",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.TRANS_SM,
    usager: {
      id: "usager-005",
      denominationAffichable: "MobiPay Cameroun SA",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: null,
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-007",
    numeroReference: "CC-2026-00007",
    dateEnregistrement: "2026-05-28T10:00:00Z",
    objet:
      "Demande de renouvellement de licence d'exploitation de réseau radioélectrique",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.SERVICE_RECEPTION,
    usager: {
      id: "usager-006",
      denominationAffichable: "RadioCom Cameroun",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drp",
      sigle: "DRP",
      intituleComplet: "Direction de la Réglementation P&T/TIC",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-008",
    numeroReference: "CC-2026-00008",
    dateEnregistrement: "2026-05-20T11:30:00Z",
    objet: "Demande d'homologation d'équipements de télécommunication importés",
    typeDemande: TypeDemande.AUTRE,
    statutActuel: StatutDossier.VALID_CHEF_SVC,
    usager: {
      id: "usager-007",
      denominationAffichable: "ImportTech Douala",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-dsr",
      sigle: "DSR",
      intituleComplet: "Direction de la Sécurité des Réseaux et SI",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-009",
    numeroReference: "CC-2026-00009",
    dateEnregistrement: "2026-05-12T14:00:00Z",
    objet:
      "Demande de subvention pour l'extension du réseau postal en zone frontalière",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_BUDGETAIRE,
    statutActuel: StatutDossier.VALID_SSDIR,
    usager: {
      id: "usager-008",
      denominationAffichable: "Mairie de Kousséri",
      typeUsager: TypeUsager.AUTRE,
    },
    directionAssignee: {
      id: "dir-dier",
      sigle: "DIER",
      intituleComplet: "Direction des Infrastructures et Réseaux Postaux",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-010",
    numeroReference: "CC-2026-00010",
    dateEnregistrement: "2026-05-02T08:45:00Z",
    objet:
      "Demande d'autorisation de partenariat international pour la formation aux métiers du numérique",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.VALID_DIR,
    usager: {
      id: "usager-009",
      denominationAffichable: "Institut Africain d'Informatique",
      typeUsager: TypeUsager.AUTRE,
    },
    directionAssignee: {
      id: "dir-dci",
      sigle: "DCI",
      intituleComplet: "Direction de la Coopération Internationale",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-011",
    numeroReference: "CC-2026-00011",
    dateEnregistrement: "2026-04-22T13:20:00Z",
    objet:
      "Demande d'attribution de fréquences pour un nouveau fournisseur d'accès Internet",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.VALID_SG,
    usager: {
      id: "usager-010",
      denominationAffichable: "NetAccess Cameroun SA",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drpt",
      sigle: "DRPT",
      intituleComplet: "Direction des Réseaux et Plateformes Télécom",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },

  {
    id: "dossier-012",
    numeroReference: "CC-2026-00012",
    dateEnregistrement: "2026-06-10T09:00:00Z",
    objet:
      "Demande d'autorisation d'exploitation de service de téléphonie VoIP",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.DIR_RECEPTION,
    usager: {
      id: "usager-003",
      denominationAffichable: "VoipNet Cameroun SA",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drp",
      sigle: "DRP",
      intituleComplet: "Direction des infrastructures et des réseaux",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
  {
    id: "dossier-013",
    numeroReference: "CC-2026-00013",
    dateEnregistrement: "2026-06-12T11:00:00Z",
    objet: "Demande de révision des conditions tarifaires d'interconnexion",
    typeDemande: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    statutActuel: StatutDossier.SSDIR_RECEPTION,
    usager: {
      id: "usager-004",
      denominationAffichable: "Interconnect Africa SARL",
      typeUsager: TypeUsager.ENTREPRISE,
    },
    directionAssignee: {
      id: "dir-drp",
      sigle: "DRP",
      intituleComplet: "Direction des infrastructures et des réseaux",
    },
    delaiDepasse: false,
    dateCloture: null,
    typeReponse: null,
    reference: "",
    passageTraitementInterne: 1,
    passageValidation: 1,
  },
];

// ----------------------------------------------------------
// Notifications mockées
// ----------------------------------------------------------

export const MOCK_NOTIFICATIONS: INotification[] = [
  {
    id: "notif-001",
    idDestinataire: "user-cadre",
    type: "VALIDATION_REQUISE",
    titre: "Nouveau dossier à traiter",
    contenu:
      "Le dossier CC-2026-00004 (Cameroun Teleservices SA) vous a été assigné pour instruction.",
    idDossierConcerne: "dossier-004",
    numeroReference: "CC-2026-00004",
    lue: false,
    dateCreation: "2026-04-05T14:30:00Z",
  },
  {
    id: "notif-002",
    idDestinataire: "user-cadre",
    type: "DELAI_DEPASSE",
    titre: "Délai dépassé — CC-2026-00002",
    contenu:
      "Le délai de traitement du dossier CC-2026-00002 est dépassé. Veuillez traiter ce dossier en priorité.",
    idDossierConcerne: "dossier-002",
    numeroReference: "CC-2026-00002",
    lue: false,
    dateCreation: "2026-04-10T08:00:00Z",
  },
  {
    id: "notif-003",
    idDestinataire: "user-ministre",
    type: "VALIDATION_REQUISE",
    titre: "Dossier en attente de votre validation",
    contenu:
      "La réponse au dossier CC-2026-00001 (TechCam Solutions SARL) est soumise à votre validation.",
    idDossierConcerne: "dossier-001",
    numeroReference: "CC-2026-00001",
    lue: true,
    dateCreation: "2026-02-25T10:00:00Z",
  },
];

// ----------------------------------------------------------
// Crédentiels de test (mode mock uniquement)
// ----------------------------------------------------------

/**
 * Table des identifiants de test.
 * Format : login / mot de passe (en clair — mock uniquement)
 */
export const MOCK_CREDENTIALS: Array<{
  login: string;
  motDePasse: string;
  idUtilisateur: string;
  label: string;
}> = [
  {
    login: "admin",
    motDePasse: "admin123",
    idUtilisateur: "user-admin",
    label: "Administrateur",
  },
  {
    login: "s.mvondo",
    motDePasse: "courrier123",
    idUtilisateur: "user-courrier",
    label: "Courrier Central",
  },
  {
    login: "mc.biyong",
    motDePasse: "secmin123",
    idUtilisateur: "user-sec-min",
    label: "Secrétaire du Ministre",
  },
  {
    login: "ministre",
    motDePasse: "ministre123",
    idUtilisateur: "user-ministre",
    label: "Ministre",
  },
  {
    login: "jp.obama",
    motDePasse: "secretaire-general-123",
    idUtilisateur: "user-sg",
    label: "Secrétaire Général",
  },
  {
    login: "jb.owona",
    motDePasse: "dir123",
    idUtilisateur: "user-dir-DIR",
    label: "Directeur DRP",
  },
  {
    login: "b.ekani",
    motDePasse: "ssdir123",
    idUtilisateur: "user-sous-dir-DIR",
    label: "Sous-Directeur",
  },
  {
    login: "p.nguema",
    motDePasse: "chefsvc123",
    idUtilisateur: "user-chef-service-DIR",
    label: "Chef de Service",
  },
  {
    login: "r.talla",
    motDePasse: "cadre123",
    idUtilisateur: "user-cadre-DIR",
    label: "Cadre Traitant",
  },
];
// ============================================================
// SECTION À AJOUTER À LA FIN DE : lib/mock/data/referentiel.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Reconstitue l'historique COMPLET d'un dossier (les 17 positions
// du circuit, alignées sur CircuitProgressBar) en fonction de son
// statut actuel. Permet à HistoriqueTimeline d'afficher TOUTES les
// actions menées : Courrier Central → Secrétariat Général →
// Secrétariat du Ministre → Cabinet du Ministre → (retour)
// Secrétariat du Ministre → Secrétariat Général → Courrier Central
// → Direction assignée → ... → retour → Cabinet du Ministre →
// Courrier Central (expédition / clôture).
//
// NOTE IMPORT : ajouter `IEtapeCircuit` à l'import `import type {...}`
// existant en haut du fichier referentiel.ts
// (ActionCircuit, StatutDossier, IDossierResume sont déjà importés).
// ============================================================

/**
 * Position (0-16) atteinte dans le circuit pour un statut donné.
 * Doit rester cohérent avec STATUT_VERS_NOEUD de CircuitProgressBar.
 */
const STATUT_VERS_POSITION: Record<StatutDossier, number> = {
  [StatutDossier.ENREG]: 0,
  [StatutDossier.TRANS_SM]: 1,
  [StatutDossier.SG_RECEPTION]: 1,
  [StatutDossier.CABINET]: 3,
  [StatutDossier.ATTRIB]: 3,
  [StatutDossier.DIR_RECEPTION]: 7,
  [StatutDossier.SSDIR_RECEPTION]: 8,
  [StatutDossier.SERVICE_RECEPTION]: 9,
  [StatutDossier.EN_TRAITEMENT]: 10,
  [StatutDossier.REPONSE_PRODUITE]: 11,
  [StatutDossier.VALID_CHEF_SVC]: 11,
  [StatutDossier.VALID_SSDIR]: 12,
  [StatutDossier.VALID_DIR]: 13,
  [StatutDossier.VALID_SG]: 14,
  [StatutDossier.VALID_MINISTRE]: 15,
  [StatutDossier.REJETE_MINISTRE]: 15,
  [StatutDossier.REJETE_PARTIEL]: 12,
  [StatutDossier.EXPEDIE]: 16,
  [StatutDossier.CLOTURE_FAV]: 16,
  [StatutDossier.CLOTURE_DEF]: 16,
  [StatutDossier.ARCHIVE]: 16,
  [StatutDossier.RETOUR_SEC_MIN_P1]: 0,
  [StatutDossier.RETOUR_SG_P1]: 0,
  [StatutDossier.VAL_CC]: 0,
  [StatutDossier.VAL_SG_ALLER]: 0,
  [StatutDossier.RETOUR_SEC_MIN_VAL]: 0,
  [StatutDossier.RETOUR_SG_VAL]: 0,
};

/**
 * Acteur générique attaché à chaque position du circuit (mock).
 * En production, ces informations viennent du backend (acteur réel
 * ayant effectué l'action).
 */
interface IActeurNoeud {
  idActeur: string;
  nomActeur: string;
  roleActeur: string;
}

const ACTEUR_COURRIER_CENTRAL: IActeurNoeud = {
  idActeur: "user-courrier",
  nomActeur: "Samuel MVONDO",
  roleActeur: "COURRIER_CENTRAL",
};
const ACTEUR_SECRETAIRE_GENERAL: IActeurNoeud = {
  idActeur: "user-sg",
  nomActeur: "Jean-Pierre OBAMA",
  roleActeur: "SECRETAIRE_GENERAL",
};
const ACTEUR_SECRETAIRE_MINISTRE: IActeurNoeud = {
  idActeur: "user-sec-min",
  nomActeur: "Marie-Claire BIYONG",
  roleActeur: "SECRETAIRE_MINISTRE",
};
const ACTEUR_MINISTRE: IActeurNoeud = {
  idActeur: "user-ministre",
  nomActeur: "Le Ministre",
  roleActeur: "MINISTRE",
};

/** Acteurs de la direction assignée (variable selon le dossier) */
function acteurDirecteur(dir: { sigle: string }): IActeurNoeud {
  switch (dir.sigle) {
    case "DRP":
      return {
        idActeur: "user-dir-drp",
        nomActeur: "Jean-Baptiste OWONA",
        roleActeur: "DIRECTEUR",
      };
    default:
      return {
        idActeur: "user-directeur",
        nomActeur: "Le Directeur",
        roleActeur: "DIRECTEUR",
      };
  }
}
const ACTEUR_SOUS_DIRECTEUR: IActeurNoeud = {
  idActeur: "user-sous-dir",
  nomActeur: "Brigitte EKANI",
  roleActeur: "SOUS_DIRECTEUR",
};
const ACTEUR_CHEF_SERVICE: IActeurNoeud = {
  idActeur: "user-chef-svc",
  nomActeur: "Patrick NGUEMA",
  roleActeur: "CHEF_SERVICE",
};
const ACTEUR_CADRE: IActeurNoeud = {
  idActeur: "user-cadre",
  nomActeur: "Rosaline TALLA",
  roleActeur: "CADRE_TRAITANT",
};

/**
 * Décrit, pour chaque position (0-16) du circuit, l'action effectuée
 * et l'acteur correspondant, ainsi qu'un libellé d'annotation
 * contextualisé (facultatif).
 */
interface IDefinitionEtape {
  position: number;
  ordreEtape: number;
  action: ActionCircuit;
  acteur: (dir: { sigle: string }) => IActeurNoeud;
  annotations?: string;
}

const DEFINITIONS_ETAPES: IDefinitionEtape[] = [
  {
    position: 0,
    ordreEtape: 1,
    action: ActionCircuit.ENREGISTREMENT,
    acteur: () => ACTEUR_COURRIER_CENTRAL,
    annotations: "Enregistrement initial du dossier au Courrier Central.",
  },
  {
    position: 1,
    ordreEtape: 2,
    action: ActionCircuit.RECEPTION,
    acteur: () => ACTEUR_SECRETAIRE_GENERAL,
    annotations:
      "Réception au Secrétariat Général — transmission pour avis et acheminement vers le Cabinet.",
  },
  {
    position: 2,
    ordreEtape: 3,
    action: ActionCircuit.RECEPTION,
    acteur: () => ACTEUR_SECRETAIRE_MINISTRE,
    annotations:
      "Réception au Secrétariat du Ministre — inscription à l'ordre du jour du Cabinet.",
  },
  {
    position: 3,
    ordreEtape: 4,
    action: ActionCircuit.ATTRIBUTION_DIRECTION,
    acteur: () => ACTEUR_MINISTRE,
    annotations:
      "Examen par le Cabinet du Ministre et attribution du dossier à la direction technique compétente.",
  },
  {
    position: 4,
    ordreEtape: 5,
    action: ActionCircuit.EXPEDITION,
    acteur: () => ACTEUR_SECRETAIRE_MINISTRE,
    annotations:
      "Retour au Secrétariat du Ministre — expédition de la décision d'attribution vers le Secrétariat Général.",
  },
  {
    position: 5,
    ordreEtape: 6,
    action: ActionCircuit.DELEGATION,
    acteur: () => ACTEUR_SECRETAIRE_GENERAL,
    annotations:
      "Retour au Secrétariat Général — délégation du dossier au Courrier Central pour acheminement vers la direction assignée.",
  },
  {
    position: 6,
    ordreEtape: 7,
    action: ActionCircuit.EXPEDITION,
    acteur: () => ACTEUR_COURRIER_CENTRAL,
    annotations:
      "Retour au Courrier Central — expédition physique du dossier vers la direction assignée.",
  },
  {
    position: 7,
    ordreEtape: 8,
    action: ActionCircuit.ASSIGNATION,
    acteur: (dir) => acteurDirecteur(dir),
    annotations:
      "Réception à la Direction assignée et assignation à la Sous-Direction compétente.",
  },
  {
    position: 8,
    ordreEtape: 9,
    action: ActionCircuit.DELEGATION,
    acteur: () => ACTEUR_SOUS_DIRECTEUR,
    annotations: "Délégation du dossier au Chef de Service concerné.",
  },
  {
    position: 9,
    ordreEtape: 10,
    action: ActionCircuit.ASSIGNATION,
    acteur: () => ACTEUR_CHEF_SERVICE,
    annotations: "Assignation du dossier au Cadre Traitant pour instruction.",
  },
  {
    position: 10,
    ordreEtape: 11,
    action: ActionCircuit.INSTRUCTION,
    acteur: () => ACTEUR_CADRE,
    annotations: "Instruction du dossier et rédaction du projet de réponse.",
  },
  {
    position: 11,
    ordreEtape: 12,
    action: ActionCircuit.VALIDATION,
    acteur: () => ACTEUR_CHEF_SERVICE,
    annotations: "Validation du projet de réponse par le Chef de Service.",
  },
  {
    position: 12,
    ordreEtape: 13,
    action: ActionCircuit.VALIDATION,
    acteur: () => ACTEUR_SOUS_DIRECTEUR,
    annotations: "Validation du projet de réponse par le Sous-Directeur.",
  },
  {
    position: 13,
    ordreEtape: 14,
    action: ActionCircuit.VALIDATION,
    acteur: (dir) => acteurDirecteur(dir),
    annotations:
      "Validation du projet de réponse par le Directeur et retour vers le Secrétariat Général.",
  },
  {
    position: 14,
    ordreEtape: 15,
    action: ActionCircuit.VALIDATION,
    acteur: () => ACTEUR_SECRETAIRE_GENERAL,
    annotations:
      "Visa du Secrétaire Général et transmission au Cabinet du Ministre pour validation finale.",
  },
  {
    position: 15,
    ordreEtape: 16,
    action: ActionCircuit.VALIDATION,
    acteur: () => ACTEUR_MINISTRE,
    annotations: "Validation finale de la réponse par le Ministre.",
  },
  {
    position: 16,
    ordreEtape: 17,
    action: ActionCircuit.EXPEDITION_USAGER,
    acteur: () => ACTEUR_COURRIER_CENTRAL,
    annotations:
      "Réception au Courrier Central et expédition de la réponse officielle à l'usager.",
  },
];

/** Étape additionnelle de clôture/archivage (après expédition) */
const DEFINITION_CLOTURE: IDefinitionEtape = {
  position: 16,
  ordreEtape: 18,
  action: ActionCircuit.CLOTURE,
  acteur: () => ACTEUR_COURRIER_CENTRAL,
  annotations: "Clôture du dossier après accusé de réception de l'usager.",
};

/**
 * Calcule une date d'action en ajoutant un nombre de jours ouvrables
 * approximatif (week-ends ignorés pour simplifier le mock) à la date
 * d'enregistrement.
 */
function dateEtape(
  dateEnregistrement: string,
  joursOuvrablesEcoules: number,
): string {
  const date = new Date(dateEnregistrement);
  date.setDate(date.getDate() + joursOuvrablesEcoules);
  date.setHours(
    8 + (joursOuvrablesEcoules % 6),
    30 + ((joursOuvrablesEcoules * 7) % 30),
    0,
    0,
  );
  return date.toISOString();
}

/**
 * Génère la liste complète des étapes du circuit documentaire
 * (IEtapeCircuit[]) pour un dossier, en fonction de son statut actuel
 * et de la direction qui lui est assignée.
 *
 * - Toutes les positions déjà franchies (position < positionActuelle)
 *   sont marquées "EFFECTUEE".
 * - La position actuelle est marquée "EFFECTUEE" si le dossier est
 *   clôturé/archivé/rejeté, sinon "EN_ATTENTE" (action en cours,
 *   pas encore réalisée par l'acteur courant).
 * - Les positions suivantes ne sont pas incluses (pas encore
 *   atteintes par le dossier).
 */
export function genererEtapesCircuit(
  dossier: Pick<
    IDossierResume,
    | "id"
    | "statutActuel"
    | "dateEnregistrement"
    | "directionAssignee"
    | "typeReponse"
  >,
): IEtapeCircuit[] {
  const positionActuelle = STATUT_VERS_POSITION[dossier.statutActuel] ?? 0;
  const estRejet =
    dossier.statutActuel === StatutDossier.REJETE_MINISTRE ||
    dossier.statutActuel === StatutDossier.REJETE_PARTIEL;
  const estTerminal =
    dossier.statutActuel === StatutDossier.CLOTURE_FAV ||
    dossier.statutActuel === StatutDossier.CLOTURE_DEF ||
    dossier.statutActuel === StatutDossier.ARCHIVE ||
    dossier.statutActuel === StatutDossier.EXPEDIE;

  const directionRef = dossier.directionAssignee ?? { sigle: "—" };

  const etapes: IEtapeCircuit[] = [];

  for (const def of DEFINITIONS_ETAPES) {
    // On n'inclut que les positions déjà atteintes (ou la position
    // actuelle elle-même).
    if (def.position > positionActuelle) break;

    // Les positions du module "Direction assignée" (7 à 15) n'existent
    // que si une direction a effectivement été désignée par le Cabinet.
    if (def.position >= 7 && !dossier.directionAssignee) break;

    const acteur = def.acteur(directionRef);

    let statutEtape: IEtapeCircuit["statutEtape"] = "EFFECTUEE";
    let action = def.action;
    let motifRejet: string | null = null;

    if (def.position === positionActuelle) {
      if (estRejet) {
        action = ActionCircuit.REJET;
        statutEtape = "EFFECTUEE";
        motifRejet =
          dossier.statutActuel === StatutDossier.REJETE_MINISTRE
            ? "Réponse rejetée par le Ministre — révision complète demandée."
            : "Réponse partiellement rejetée — compléments demandés à la direction.";
      } else if (estTerminal) {
        statutEtape = "EFFECTUEE";
      } else {
        // Action en cours, pas encore validée par l'acteur courant
        statutEtape = "EN_ATTENTE";
      }
    }

    etapes.push({
      id: `etape-${dossier.id}-${def.ordreEtape}`,
      idDossier: dossier.id,
      ordreEtape: def.ordreEtape,
      roleActeur: acteur.roleActeur,
      idActeur: acteur.idActeur,
      nomActeur: acteur.nomActeur,
      actionEffectuee: action,
      dateAction: dateEtape(dossier.dateEnregistrement, def.ordreEtape - 1),
      annotations:
        statutEtape === "EFFECTUEE" ? (def.annotations ?? null) : null,
      motifRejet,
      statutEtape,
    });
  }

  // Étape de clôture finale, si le dossier est effectivement clôturé/archivé
  if (
    dossier.statutActuel === StatutDossier.CLOTURE_FAV ||
    dossier.statutActuel === StatutDossier.CLOTURE_DEF ||
    dossier.statutActuel === StatutDossier.ARCHIVE
  ) {
    etapes.push({
      id: `etape-${dossier.id}-${DEFINITION_CLOTURE.ordreEtape}`,
      idDossier: dossier.id,
      ordreEtape: DEFINITION_CLOTURE.ordreEtape,
      roleActeur: ACTEUR_COURRIER_CENTRAL.roleActeur,
      idActeur: ACTEUR_COURRIER_CENTRAL.idActeur,
      nomActeur: ACTEUR_COURRIER_CENTRAL.nomActeur,
      actionEffectuee:
        dossier.statutActuel === StatutDossier.ARCHIVE
          ? ActionCircuit.ARCHIVAGE
          : ActionCircuit.CLOTURE,
      dateAction: dateEtape(
        dossier.dateEnregistrement,
        DEFINITION_CLOTURE.ordreEtape - 1,
      ),
      annotations: DEFINITION_CLOTURE.annotations ?? null,
      motifRejet: null,
      statutEtape: "EFFECTUEE",
    });
  }

  return etapes;
}
