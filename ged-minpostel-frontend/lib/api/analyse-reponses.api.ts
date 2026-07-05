// ============================================================
// API : Analyse des Réponses
// CHEMIN : lib/api/analyse-reponses.api.ts
// GED-MINPOSTEL — Analyse des dossiers clôturés (§3.8 du CDC)
// Accessible : Ministre, Secrétaire Général, Directeurs
// ============================================================

import { get } from "@/lib/api/client";
import type { IDossierResume, IPageResponse, IApiResponse } from "@/lib/types";

// ----------------------------------------------------------
// Types spécifiques au module Analyse des Réponses
// ----------------------------------------------------------

export type TypeAccompagnement = "INSTITUTIONNEL" | "BUDGETAIRE";
export type PeriodeFiltrage =
  | "MOIS"
  | "TRIMESTRE"
  | "SEMESTRE"
  | "ANNEE"
  | "TOUT";

export interface IFiltreAnalyseReponses {
  typeAccompagnement?: TypeAccompagnement;
  secteurActivite?: string;
  periode?: PeriodeFiltrage;
  page?: number;
  pageSize?: number;
}

// ----------------------------------------------------------
// Fonctions API
// ----------------------------------------------------------

/**
 * Récupère la liste des dossiers clôturés favorablement,
 * avec filtres optionnels (type accompagnement, secteur, période).
 */
export async function getDossiersFavorables(
  filtres: IFiltreAnalyseReponses = {},
): Promise<IPageResponse<IDossierResume>> {
  const params = new URLSearchParams();
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });
  const response = await get<IApiResponse<IPageResponse<IDossierResume>>>(
    `/analyse-reponses?${params.toString()}`,
  );
  return response.data;
}
