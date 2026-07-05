// ============================================================
// Types : Statistiques et Reporting
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

/** KPI global pour le tableau de bord */
export interface IKpiTableauDeBord {
  totalDossiers: number;
  dossiersCeMois: number;
  dossiersEnCours: number;
  dossiersClotures: number;
  dossiersEnRetard: number;
  tauxReponseFavorable: number;
  delaiMoyenTraitementJours: number;
}

/** Point de données pour l'évolution temporelle */
export interface IEvolutionTemporelle {
  periode: string;
  enregistres: number;
  clotures: number;
  favorables: number;
}

/** Répartition par type d'usager */
export interface IRepartitionTypeUsager {
  type: string;
  count: number;
  pourcentage: number;
}

/** Classement des directions par volume */
export interface IClassementDirection {
  idDirection: string;
  sigle: string;
  intituleComplet: string;
  nombreDossiers: number;
  delaiMoyen: number;
  tauxFavorable: number;
}

/** Répartition des dossiers par statut */
export interface IRepartitionStatut {
  statut: string;
  libelle: string;
  count: number;
  couleur: string;
}

/** Paramètres de filtre pour les statistiques */
export interface IFiltreStatistiques {
  dateDebut?: string;
  dateFin?: string;
  idDirection?: string;
  typeUsager?: string;
  typeDemande?: string;
  granularite?: "JOUR" | "SEMAINE" | "MOIS" | "ANNEE";
}
