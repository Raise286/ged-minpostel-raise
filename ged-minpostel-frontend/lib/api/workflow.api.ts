// ============================================================
// API : Workflow — Circuit documentaire
// CHEMIN : lib/api/workflow.api.ts
// GED-MINPOSTEL — Actions de validation, rejet, attribution
// ============================================================

import { post } from "@/lib/api/client";
import type {
  IValidationPayload,
  IRejetPayload,
  IAttributionDirectionPayload,
  IDirection,
  IApiResponse,
} from "@/lib/types";
import { get } from "@/lib/api/client";

// ----------------------------------------------------------
// Actions de validation / rejet
// ----------------------------------------------------------

/**
 * Valide l'étape courante du circuit documentaire.
 * L'acteur et le statut cible sont déterminés côté serveur selon le rôle.
 */
export async function validerEtape(payload: IValidationPayload): Promise<void> {
  await post(`/dossiers/${payload.idDossier}/workflow/valider`, {
    annotation: payload.annotation,
  });
}

/**
 * Rejette l'étape courante avec un motif obligatoire.
 */
export async function rejeterEtape(payload: IRejetPayload): Promise<void> {
  await post(`/dossiers/${payload.idDossier}/workflow/rejeter`, {
    motifRejet: payload.motifRejet,
  });
}

import type { IQuotationPayload, IUtilisateur } from "@/lib/types";

/**
 * Quotation nominative : le Directeur/Sous-Directeur/Chef de Service
 * désigne le subordonné direct qui va traiter le dossier.
 */
export async function quoterDossier(payload: IQuotationPayload): Promise<void> {
  await post(`/dossiers/${payload.idDossier}/workflow/quoter`, {
    idDestinataire: payload.idDestinataire,
    annotation: payload.annotation,
    idActeur: payload.idActeur,
    nomActeur: payload.nomActeur,
    roleActeur: payload.roleActeur,
  });
}

import type { ITraiterPayload } from "@/lib/types";

/**
 * Prise en charge personnelle d'un dossier ("Traiter le dossier").
 * Ne fait PAS avancer le statut — enregistre juste priseEnCharge.
 */
export async function traiterDossier(payload: ITraiterPayload): Promise<void> {
  await post(`/dossiers/${payload.idDossier}/workflow/traiter`, {
    idActeur: payload.idActeur,
    nomActeur: payload.nomActeur,
    roleActeur: payload.roleActeur,
  });
}

/** Liste des subordonnés directs d'un utilisateur (pour la modale de quotation) */
export async function getSubordonnesDirects(
  idSuperieur: string,
): Promise<IUtilisateur[]> {
  const response = await get<IApiResponse<IUtilisateur[]>>(
    `/utilisateurs/subordonnes/${idSuperieur}`,
  );
  return response.data; // ← un seul .data, pas deux
}

/**
 * Attribution d'une direction par le Ministre (étape 3 du circuit).
 */
export async function attribuerDirection(
  payload: IAttributionDirectionPayload,
): Promise<void> {
  await post(`/dossiers/${payload.idDossier}/workflow/attribuer`, {
    idDirection: payload.idDirection,
    annotationMinistre: payload.annotationMinistre,
  });
}

/**
 * Expédition de la réponse à l'usager (Courrier Central — étape finale).
 */
export async function expedierReponse(idDossier: string): Promise<void> {
  await post(`/dossiers/${idDossier}/workflow/expedier`);
}

/**
 * Clôture définitive d'un dossier (archivage).
 */
export async function cloturerDossier(
  idDossier: string,
  typeReponse: "FAVORABLE" | "DEFAVORABLE",
): Promise<void> {
  await post(`/dossiers/${idDossier}/workflow/cloturer`, { typeReponse });
}

// ----------------------------------------------------------
// Directions
// ----------------------------------------------------------

/**
 * Récupère la liste des directions disponibles pour l'attribution.
 */
export async function getDirections(): Promise<IDirection[]> {
  const response = await get<IApiResponse<IDirection[]>>("/directions");
  return response.data;
}
