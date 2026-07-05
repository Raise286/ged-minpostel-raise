// ============================================================
// API : Statistiques
// CHEMIN : lib/api/statistiques.api.ts
// GED-MINPOSTEL — Récupération des données statistiques
// ============================================================

import { get } from "@/lib/api/client";
import type {
  IKpiTableauDeBord,
  IEvolutionTemporelle,
  IRepartitionTypeUsager,
  IClassementDirection,
  IRepartitionStatut,
  IFiltreStatistiques,
  IApiResponse,
} from "@/lib/types";

/**
 * Récupère les KPI globaux pour le tableau de bord.
 */
export async function getKpiTableauDeBord(): Promise<IKpiTableauDeBord> {
  const response =
    await get<IApiResponse<IKpiTableauDeBord>>("/statistiques/kpi");
  return response.data;
}

/**
 * Récupère l'évolution temporelle des dossiers.
 */
export async function getEvolutionTemporelle(
  filtres?: IFiltreStatistiques,
): Promise<IEvolutionTemporelle[]> {
  const params = new URLSearchParams();
  if (filtres) {
    Object.entries(filtres).forEach(([cle, val]) => {
      if (val) params.append(cle, String(val));
    });
  }
  const response = await get<IApiResponse<IEvolutionTemporelle[]>>(
    `/statistiques/evolution?${params.toString()}`,
  );
  return response.data;
}

/**
 * Récupère la répartition des dossiers par type d'usager.
 */
export async function getRepartitionTypeUsager(): Promise<
  IRepartitionTypeUsager[]
> {
  const response = await get<IApiResponse<IRepartitionTypeUsager[]>>(
    "/statistiques/repartition-usagers",
  );
  return response.data;
}

/**
 * Récupère le classement des directions par volume de dossiers.
 */
export async function getClassementDirections(
  filtres?: IFiltreStatistiques,
): Promise<IClassementDirection[]> {
  const params = new URLSearchParams();
  if (filtres) {
    Object.entries(filtres).forEach(([cle, val]) => {
      if (val) params.append(cle, String(val));
    });
  }
  const response = await get<IApiResponse<IClassementDirection[]>>(
    `/statistiques/classement-directions?${params.toString()}`,
  );
  return response.data;
}

/**
 * Récupère la répartition des dossiers par statut.
 */
export async function getRepartitionStatuts(): Promise<IRepartitionStatut[]> {
  const response = await get<IApiResponse<IRepartitionStatut[]>>(
    "/statistiques/repartition-statuts",
  );
  return response.data;
}
