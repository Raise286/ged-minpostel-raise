// ============================================================
// API : Suivi Terrain
// CHEMIN : lib/api/suivi-terrain.api.ts
// GED-MINPOSTEL — Gestion du suivi des bénéficiaires (§3.8)
// ============================================================

import { get, post, put } from "@/lib/api/client";
import type {
  ISuiviTerrain,
  ISuiviTerrainPayload,
  IPageResponse,
  IApiResponse,
} from "@/lib/types";

export interface IFiltreSuiviTerrain {
  typeAccompagnement?: "INSTITUTIONNEL" | "BUDGETAIRE";
  statutSuivi?: string;
  idAgentMinpostel?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Récupère la liste des suivis terrain.
 */
export async function getSuivisTerrain(
  filtres: IFiltreSuiviTerrain = {},
): Promise<IPageResponse<ISuiviTerrain>> {
  const params = new URLSearchParams();
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });
  const response = await get<IApiResponse<IPageResponse<ISuiviTerrain>>>(
    `/suivi-terrain?${params.toString()}`,
  );
  return response.data;
}

/**
 * Récupère les bénéficiaires éligibles au suivi terrain
 * (dossiers clôturés favorablement).
 */
export async function getBeneficiairesEligibles(): Promise<ISuiviTerrain[]> {
  const response = await get<IApiResponse<ISuiviTerrain[]>>(
    "/suivi-terrain/eligibles",
  );
  return response.data;
}

/**
 * Propose un suivi terrain pour un bénéficiaire.
 */
export async function proposerSuiviTerrain(
  payload: ISuiviTerrainPayload,
): Promise<ISuiviTerrain> {
  const response = await post<IApiResponse<ISuiviTerrain>>(
    "/suivi-terrain",
    payload,
  );
  return response.data;
}

/**
 * Met à jour un suivi terrain existant.
 */
export async function mettreAJourSuivi(
  id: string,
  payload: Partial<ISuiviTerrainPayload>,
): Promise<ISuiviTerrain> {
  const response = await put<IApiResponse<ISuiviTerrain>>(
    `/suivi-terrain/${id}`,
    payload,
  );
  return response.data;
}
