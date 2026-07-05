// ============================================================
// API : Usagers
// CHEMIN : lib/api/usagers.api.ts
// GED-MINPOSTEL — CRUD sur le référentiel usagers
// ============================================================

import { get, post, put } from "@/lib/api/client";
import type { IUsager, IPageResponse, IApiResponse } from "@/lib/types";

export interface IFiltreUsagers {
  recherche?: string;
  typeUsager?: string;
  page?: number;
  pageSize?: number;
}

export interface IUsagerPayload {
  typeUsager: string;
  raisonSociale?: string;
  nomPrenom?: string;
  numImmatriculation?: string;
  secteurActivite?: string;
  representantLegal?: string;
  telephone: string;
  email?: string;
  adresse?: string;
}

/**
 * Liste paginée des usagers avec recherche optionnelle.
 */
export async function getUsagers(
  filtres: IFiltreUsagers = {},
): Promise<IPageResponse<IUsager>> {
  const params = new URLSearchParams();
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });
  const response = await get<IApiResponse<IPageResponse<IUsager>>>(
    `/usagers?${params.toString()}`,
  );
  return response.data;
}

/**
 * Détail d'un usager par son identifiant.
 */
export async function getUsager(id: string): Promise<IUsager> {
  const response = await get<IApiResponse<IUsager>>(`/usagers/${id}`);
  return response.data;
}

/**
 * Crée un nouvel usager dans le référentiel.
 */
export async function creerUsager(payload: IUsagerPayload): Promise<IUsager> {
  const response = await post<IApiResponse<IUsager>>("/usagers", payload);
  return response.data;
}

/**
 * Met à jour les informations d'un usager existant.
 */
export async function mettreAJourUsager(
  id: string,
  payload: Partial<IUsagerPayload>,
): Promise<IUsager> {
  const response = await put<IApiResponse<IUsager>>(`/usagers/${id}`, payload);
  return response.data;
}
