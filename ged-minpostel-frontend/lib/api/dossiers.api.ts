// ============================================================
// API : Dossiers
// CHEMIN : lib/api/dossiers.api.ts
// GED-MINPOSTEL — CRUD et actions sur les dossiers
// ============================================================

import { get, post, upload } from "@/lib/api/client";
import type {
  IDossier,
  IDossierResume,
  IFormulaireEnregistrement,
  IFiltreDossiers,
  IPageResponse,
  IApiResponse,
} from "@/lib/types";

// ----------------------------------------------------------
// Type : Réponse d'enregistrement (récépissé)
// ----------------------------------------------------------

export interface IReponseEnregistrement {
  dossier: IDossierResume;
  numeroReference: string;
  dateEnregistrement: string;
  /** Nom complet de l'agent qui a enregistré */
  agentEnregistrement: string;
}

// ----------------------------------------------------------
// Récupération de la liste des dossiers (paginée + filtrée)
// ----------------------------------------------------------

export async function getDossiers(
  filtres: IFiltreDossiers = {},
): Promise<IPageResponse<IDossierResume>> {
  const params = new URLSearchParams();

  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== "") {
      params.append(cle, String(valeur));
    }
  });

  const response = await get<IApiResponse<IPageResponse<IDossierResume>>>(
    `/dossiers?${params.toString()}`,
  );
  return response.data;
}

// ----------------------------------------------------------
// Récupération d'un dossier complet par son identifiant
// ----------------------------------------------------------

export async function getDossierById(id: string): Promise<IDossier> {
  const response = await get<IApiResponse<IDossier>>(`/dossiers/${id}`);
  return response.data;
}

// ----------------------------------------------------------
// Enregistrement d'un nouveau dossier (Courrier Central)
// Envoi multipart/form-data car le formulaire contient des fichiers
// ----------------------------------------------------------

export async function enregistrerDossier(
  donnees: IFormulaireEnregistrement,
): Promise<IReponseEnregistrement> {
  // Construction du FormData pour l'envoi des fichiers
  const formData = new FormData();

  // Champs texte
  formData.append("typeUsager", donnees.typeUsager);
  if (donnees.raisonSociale)
    formData.append("raisonSociale", donnees.raisonSociale);
  if (donnees.nomPrenom) formData.append("nomPrenom", donnees.nomPrenom);
  if (donnees.numImmatriculation)
    formData.append("numImmatriculation", donnees.numImmatriculation);
  if (donnees.secteurActivite)
    formData.append("secteurActivite", donnees.secteurActivite);
  if (donnees.representantLegal)
    formData.append("representantLegal", donnees.representantLegal);
  formData.append("telephone", donnees.telephone);
  if (donnees.email) formData.append("email", donnees.email);
  if (donnees.adresse) formData.append("adresse", donnees.adresse);
  formData.append("objetDemande", donnees.objetDemande);
  formData.append("typeDemande", donnees.typeDemande);
  if (donnees.observationsEnregistrement) {
    formData.append(
      "observationsEnregistrement",
      donnees.observationsEnregistrement,
    );
  }

  // Fichiers
  formData.append("documentPrincipal", donnees.documentPrincipal);
  if (donnees.piecesJointes) {
    donnees.piecesJointes.forEach((fichier) => {
      formData.append("piecesJointes", fichier);
    });
  }

  // upload() pose le header multipart/form-data correct
  const response = await upload<IApiResponse<IReponseEnregistrement>>(
    "/dossiers",
    formData,
  );
  return response.data;
}

// ----------------------------------------------------------
// Récupération des dossiers récents (tableau de bord)
// ----------------------------------------------------------

export async function getDossiersRecents(
  limite = 5,
): Promise<IDossierResume[]> {
  const response = await get<IApiResponse<IDossierResume[]>>(
    `/dossiers/recents?limite=${limite}`,
  );
  return response.data;
}

// ----------------------------------------------------------
// Ajout d'une annotation sur un dossier
// (Module Corrections — Section 3.7 du CDC : collaboration
// temps réel entre acteurs sur un même dossier)
// ----------------------------------------------------------

export async function ajouterAnnotation(
  idDossier: string,
  contenu: string,
  visibilite: "ALL" | "HIERARCHY" = "ALL",
): Promise<void> {
  await post<IApiResponse<void>>(`/dossiers/${idDossier}/annotations`, {
    contenu,
    visibilite,
  });
}
