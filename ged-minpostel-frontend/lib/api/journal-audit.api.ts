// lib/api/journal-audit.api.ts
import { get } from "@/lib/api/client";
import type { Role } from "@/lib/types/utilisateur.types";
import type { ActionCircuit } from "@/lib/types/dossier.types";
import type { IApiResponse, IPageResponse } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Actions d'audit propres à l'administration système (hors circuit dossier) */
export type ActionAuditSysteme =
  | "CONNEXION"
  | "DECONNEXION"
  | "CREATION_UTILISATEUR"
  | "MODIFICATION_UTILISATEUR"
  | "SUSPENSION_COMPTE"
  | "REINITIALISATION_MDP"
  | "EXPORT_DONNEES"
  | "PARAMETRAGE_SYSTEME";

export type TypeActionAudit = ActionCircuit | ActionAuditSysteme;

/** Une entrée du journal d'audit */
export interface IEntreeJournalAudit {
  id: string;
  /** Horodatage ISO 8601 */
  dateHeure: string;
  utilisateurId: string;
  utilisateurNom: string;
  utilisateurPrenom: string;
  utilisateurLogin: string;
  role: Role;
  typeAction: TypeActionAudit;
  /** Référence lisible du dossier concerné (null si action non liée à un dossier) */
  referenceDossier: string | null;
  dossierId: string | null;
  /** Description lisible de l'action effectuée */
  details: string;
  adresseIp: string | null;
}

/** Filtres pour la liste paginée du journal d'audit */
export interface IFiltreJournalAudit {
  recherche?: string;
  typeAction?: TypeActionAudit | "";
  dateDebut?: string;
  dateFin?: string;
  page?: number;
  pageSize?: number;
}

// ---------------------------------------------------------------------------
// Appel API
// ---------------------------------------------------------------------------

/**
 * Récupère la liste paginée du journal d'audit.
 * Route backend : GET /api/v1/journal-audit
 */
export async function getJournalAudit(
  filtres: IFiltreJournalAudit = {},
): Promise<IPageResponse<IEntreeJournalAudit>> {
  const params = new URLSearchParams();

  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });

  const response = await get<IApiResponse<IPageResponse<IEntreeJournalAudit>>>(
    `/journal-audit?${params.toString()}`,
  );
  return response.data;
}
