// ============================================================
// Types : Utilisateur et Authentification
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

/** Rôles du système, alignés sur l'organigramme MINPOSTEL */
export enum Role {
  ADMIN = "ADMIN",
  COURRIER_CENTRAL = "COURRIER_CENTRAL",
  SECRETAIRE_MINISTRE = "SECRETAIRE_MINISTRE",
  MINISTRE = "MINISTRE",
  SECRETAIRE_GENERAL = "SECRETAIRE_GENERAL",
  COURRIER_LIAISON = "COURRIER_LIAISON",
  DIRECTEUR = "DIRECTEUR",
  SOUS_DIRECTEUR = "SOUS_DIRECTEUR",
  CHEF_SERVICE = "CHEF_SERVICE",
  CADRE_TRAITANT = "CADRE_TRAITANT",
  USAGER = "USAGER",
  CHEF_COURRIER_CENTRAL = "CHEF_COURRIER_CENTRAL",
}

/** Profil complet d'un utilisateur authentifié */
export interface IUtilisateur {
  id: string;
  nom: string;
  prenom: string;
  login: string;
  email: string;
  role: Role;
  /** Entité de rattachement : Direction, Service, Cabinet, etc. */
  idEntiteRattachement: string | null;
  /** Libellé de l'entité de rattachement (pour affichage) */
  libelleEntiteRattachement: string | null;
  statutCompte: "ACTIF" | "INACTIF" | "SUSPENDU";
  derniereConnexion: string | null;
  avatarUrl: string | null;
}

export interface IUtilisateur {
  id: string;
  nom: string;
  prenom: string;
  login: string;
  email: string;
  role: Role;
  idEntiteRattachement: string | null;
  libelleEntiteRattachement: string | null;
  /** Subordonné direct de cet utilisateur (Directeur, Sous-Directeur, Chef de Service) */
  idSuperieurHierarchique: string | null;
  statutCompte: "ACTIF" | "INACTIF" | "SUSPENDU";
  derniereConnexion: string | null;
  avatarUrl: string | null;
}


/** Payload retourné par l'API lors d'une connexion réussie */
export interface IAuthResponse {
  accessToken: string;
  refreshToken: string;
  utilisateur: IUtilisateur;
  /** Indique si la 2FA est requise pour ce rôle */
  deuxFacteursRequis: boolean;
}

/** Données du formulaire de connexion */
export interface ILoginFormData {
  login: string;
  motDePasse: string;
}

/** Données de vérification du code 2FA */
export interface I2FAVerifyData {
  code: string;
  sessionToken: string;
}

/** Contenu du token JWT décodé (côté client) */
export interface IJwtPayload {
  sub: string;
  role: Role;
  idEntite: string | null;
  exp: number;
  iat: number;
}
