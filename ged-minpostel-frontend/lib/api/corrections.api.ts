// ============================================================
// API : Module Traitement / Corrections
// CHEMIN : lib/api/corrections.api.ts
// GED-MINPOSTEL
//
// Endpoints couverts :
//   GET  /corrections                              → liste dossiers en correction (par rôle)
//   GET  /corrections/:id/documents/actifs         → note + proposition actives
//   POST /corrections/:id/documents/sauvegarder   → brouillon ou soumission
//   GET  /corrections/:id/documents/versions       → historique des versions
//   GET  /corrections/:id/annotations             → annotations de correction
//   POST /corrections/:id/annotations             → demander des corrections
// ============================================================

import { get, post } from "@/lib/api/client";
import type { IApiResponse } from "@/lib/types";
import type {
  IDossierEnCorrection,
  IDocumentsActifs,
  IVersionDocument,
  IAnnotationCorrection,
  ISauvegarderDocumentPayload,
  IDemanderCorrectionPayload,
} from "@/lib/types/correction.types";

// ──────────────────────────────────────────────────────────────
// Liste des dossiers en cours de traitement/correction
// Le backend filtre selon le rôle de l'utilisateur connecté.
// ──────────────────────────────────────────────────────────────

/**
 * Retourne les dossiers que l'utilisateur connecté doit traiter
 * ou corriger (filtrés selon son rôle et son entité).
 */
export async function getDossiersEnCorrection(): Promise<
  IDossierEnCorrection[]
> {
  const response =
    await get<IApiResponse<IDossierEnCorrection[]>>("/corrections");
  return response.data;
}

// ──────────────────────────────────────────────────────────────
// Documents actifs (note + proposition) d'un dossier
// ──────────────────────────────────────────────────────────────

/**
 * Retourne la dernière version active de la note interne
 * et de la proposition de réponse du Ministre pour un dossier.
 * Retourne null si aucune version n'existe encore.
 */
export async function getDocumentsActifs(
  idDossier: string,
): Promise<IDocumentsActifs> {
  const response = await get<IApiResponse<IDocumentsActifs>>(
    `/corrections/${idDossier}/documents/actifs`,
  );
  return response.data;
}

// ──────────────────────────────────────────────────────────────
// Sauvegarde d'un document (brouillon ou soumission)
// ──────────────────────────────────────────────────────────────

/**
 * Sauvegarde un document rédactionnel.
 * - Si payload.soumettre = false → sauvegarde comme brouillon (pas de changement de statut)
 * - Si payload.soumettre = true  → crée une version soumise et fait avancer le statut du dossier
 */
export async function sauvegarderDocument(
  idDossier: string,
  payload: ISauvegarderDocumentPayload,
): Promise<IVersionDocument> {
  const response = await post<IApiResponse<IVersionDocument>>(
    `/corrections/${idDossier}/documents/sauvegarder`,
    payload,
  );
  return response.data;
}

// ──────────────────────────────────────────────────────────────
// Historique des versions
// ──────────────────────────────────────────────────────────────

/**
 * Retourne toutes les versions sauvegardées d'un dossier,
 * triées du plus récent au plus ancien.
 */
export async function getVersionsDocument(
  idDossier: string,
): Promise<IVersionDocument[]> {
  const response = await get<IApiResponse<IVersionDocument[]>>(
    `/corrections/${idDossier}/documents/versions`,
  );
  return response.data;
}

// ──────────────────────────────────────────────────────────────
// Annotations de correction
// ──────────────────────────────────────────────────────────────

/**
 * Retourne les annotations de correction laissées par les
 * supérieurs hiérarchiques sur un dossier.
 */
export async function getAnnotationsCorrection(
  idDossier: string,
): Promise<IAnnotationCorrection[]> {
  const response = await get<IApiResponse<IAnnotationCorrection[]>>(
    `/corrections/${idDossier}/annotations`,
  );
  return response.data;
}

/**
 * Soumet le dossier avec une demande de correction à l'intention
 * de l'inférieur hiérarchique (Chef → Cadre, Sous-Dir → Chef, etc.).
 * Fait reculer le statut du dossier d'un cran.
 */
export async function demanderCorrection(
  idDossier: string,
  payload: IDemanderCorrectionPayload,
): Promise<{ statutActuel: string }> {
  const response = await post<IApiResponse<{ statutActuel: string }>>(
    `/corrections/${idDossier}/annotations`,
    payload,
  );
  return response.data;
}
