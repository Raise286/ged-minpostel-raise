// ============================================================
// API : Utilisateurs (Administration)
// CHEMIN : lib/api/utilisateurs.api.ts
// GED-MINPOSTEL — CRUD sur les comptes utilisateurs du système
//
// Réservé au rôle ADMIN (permission "gerer_utilisateurs").
// Endpoints Spring Boot attendus :
//   GET    /utilisateurs
//   GET    /utilisateurs/:id
//   POST   /utilisateurs
//   PUT    /utilisateurs/:id
//   PATCH  /utilisateurs/:id/statut
//   POST   /utilisateurs/:id/reinitialiser-mot-de-passe
// ============================================================

import { get, post, put, patch } from "@/lib/api/client";
import type {
  IUtilisateur,
  IPageResponse,
  IApiResponse,
  Role,
} from "@/lib/types";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface IFiltreUtilisateurs {
  recherche?: string;
  role?: Role | "";
  statutCompte?: IUtilisateur["statutCompte"] | "";
  page?: number;
  pageSize?: number;
}

/** Payload de création — le mot de passe temporaire est généré côté serveur */
export interface ICreerUtilisateurPayload {
  nom: string;
  prenom: string;
  login: string;
  email: string;
  role: Role;
  idEntiteRattachement?: string | null;
}

/** Payload de mise à jour — tous les champs sont optionnels */
export type IModifierUtilisateurPayload = Partial<
  Omit<ICreerUtilisateurPayload, "login">
>;

export interface IReinitialisationMotDePasse {
  motDePasseTemporaire: string;
}

// ----------------------------------------------------------
// Lecture
// ----------------------------------------------------------

/**
 * Liste paginée des utilisateurs avec recherche et filtres optionnels.
 */
export async function getUtilisateurs(
  filtres: IFiltreUtilisateurs = {},
): Promise<IPageResponse<IUtilisateur>> {
  const params = new URLSearchParams();
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });
  const response = await get<IApiResponse<IPageResponse<IUtilisateur>>>(
    `/utilisateurs?${params.toString()}`,
  );
  return response.data;
}

/**
 * Détail d'un utilisateur par son identifiant.
 */
export async function getUtilisateur(id: string): Promise<IUtilisateur> {
  const response = await get<IApiResponse<IUtilisateur>>(`/utilisateurs/${id}`);
  return response.data;
}

// ----------------------------------------------------------
// Écriture
// ----------------------------------------------------------

/**
 * Crée un nouveau compte utilisateur.
 * Le mot de passe temporaire généré est renvoyé par l'API afin que
 * l'administrateur puisse le communiquer à l'agent concerné.
 */
export async function creerUtilisateur(
  payload: ICreerUtilisateurPayload,
): Promise<IUtilisateur & { motDePasseTemporaire: string }> {
  const response = await post<
    IApiResponse<IUtilisateur & { motDePasseTemporaire: string }>
  >("/utilisateurs", payload);
  return response.data;
}

/**
 * Met à jour les informations d'un utilisateur existant
 * (nom, prénom, email, rôle, entité de rattachement).
 */
export async function mettreAJourUtilisateur(
  id: string,
  payload: IModifierUtilisateurPayload,
): Promise<IUtilisateur> {
  const response = await put<IApiResponse<IUtilisateur>>(
    `/utilisateurs/${id}`,
    payload,
  );
  return response.data;
}

/**
 * Change le statut d'un compte (ACTIF / SUSPENDU / INACTIF).
 * Utilisé pour suspendre ou réactiver un agent.
 */
export async function changerStatutCompte(
  id: string,
  statutCompte: IUtilisateur["statutCompte"],
): Promise<IUtilisateur> {
  const response = await patch<IApiResponse<IUtilisateur>>(
    `/utilisateurs/${id}/statut`,
    { statutCompte },
  );
  return response.data;
}

/**
 * Réinitialise le mot de passe d'un utilisateur.
 * Retourne un mot de passe temporaire à transmettre à l'agent,
 * qui devra le changer à sa prochaine connexion.
 */
export async function reinitialiserMotDePasse(
  id: string,
): Promise<IReinitialisationMotDePasse> {
  const response = await post<IApiResponse<IReinitialisationMotDePasse>>(
    `/utilisateurs/${id}/reinitialiser-mot-de-passe`,
  );
  return response.data;
}
