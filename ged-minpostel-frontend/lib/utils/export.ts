// ============================================================
// Utilitaires : Export de données
// CHEMIN : lib/utils/export.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Fonctions d'export vers Excel (.xlsx) et CSV.
// Utilise la librairie xlsx (SheetJS) déjà déclarée en dépendance.
// ============================================================

import * as XLSX from "xlsx";
import type { IDossierResume } from "@/lib/types";
import { formaterDate, libellStatut, libellTypeDemande } from "./formatters";

// ----------------------------------------------------------
// Types internes
// ----------------------------------------------------------

/** Ligne générique pour un export tabulaire */
type LigneExport = Record<string, string | number | boolean | null>;

// ----------------------------------------------------------
// Fonction générique : export vers Excel
// ----------------------------------------------------------

/**
 * Génère et télécharge un fichier Excel (.xlsx) depuis un tableau de données.
 *
 * @param donnees  - Tableau d'objets représentant les lignes
 * @param nomFichier - Nom du fichier sans extension
 * @param nomFeuille - Nom de l'onglet dans le classeur
 */
export function exporterExcel(
  donnees: LigneExport[],
  nomFichier: string,
  nomFeuille = "Données",
): void {
  if (donnees.length === 0) {
    console.warn(
      "[GED-MINPOSTEL] exporterExcel : tableau vide, aucun fichier généré.",
    );
    return;
  }

  // Création du classeur et de la feuille
  const classeur = XLSX.utils.book_new();
  const feuille = XLSX.utils.json_to_sheet(donnees);

  // Largeur automatique des colonnes (basée sur le contenu)
  const largeurs = Object.keys(donnees[0]).map((cle) => {
    const maxLongueur = Math.max(
      cle.length,
      ...donnees.map((ligne) => String(ligne[cle] ?? "").length),
    );
    return { wch: Math.min(maxLongueur + 2, 50) };
  });
  feuille["!cols"] = largeurs;

  XLSX.utils.book_append_sheet(classeur, feuille, nomFeuille);

  // Téléchargement
  XLSX.writeFile(classeur, `${nomFichier}.xlsx`);
}

// ----------------------------------------------------------
// Fonction générique : export vers CSV
// ----------------------------------------------------------

/**
 * Génère et télécharge un fichier CSV depuis un tableau de données.
 * Séparateur point-virgule pour compatibilité Excel France.
 */
export function exporterCsv(donnees: LigneExport[], nomFichier: string): void {
  if (donnees.length === 0) {
    console.warn(
      "[GED-MINPOSTEL] exporterCsv : tableau vide, aucun fichier généré.",
    );
    return;
  }

  const entetes = Object.keys(donnees[0]);

  // Construction du CSV avec BOM UTF-8 pour Excel
  const bom = "\uFEFF";
  const lignes = [
    entetes.join(";"),
    ...donnees.map((ligne) =>
      entetes
        .map((cle) => {
          const valeur = String(ligne[cle] ?? "");
          // Échapper les guillemets et encadrer si la valeur contient ";" ou retour ligne
          if (
            valeur.includes(";") ||
            valeur.includes("\n") ||
            valeur.includes('"')
          ) {
            return `"${valeur.replace(/"/g, '""')}"`;
          }
          return valeur;
        })
        .join(";"),
    ),
  ];

  const contenu = bom + lignes.join("\n");
  const blob = new Blob([contenu], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  // Déclenchement du téléchargement
  const lien = document.createElement("a");
  lien.href = url;
  lien.setAttribute("download", `${nomFichier}.csv`);
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  URL.revokeObjectURL(url);
}

// ----------------------------------------------------------
// Export spécialisé : Liste des dossiers
// ----------------------------------------------------------

/**
 * Prépare et exporte la liste des dossiers vers Excel ou CSV.
 *
 * @param dossiers   - Liste des dossiers à exporter
 * @param format     - "excel" ou "csv"
 */
export function exporterDossiers(
  dossiers: IDossierResume[],
  format: "excel" | "csv" = "excel",
): void {
  const horodatage = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const nomFichier = `GED-MINPOSTEL_dossiers_${horodatage}`;

  const donnees: LigneExport[] = dossiers.map((d) => ({
    Référence: d.numeroReference,
    "Date enregistrement": formaterDate(d.dateEnregistrement),
    "Usager / Entreprise": d.usager.denominationAffichable,
    "Type usager": d.usager.typeUsager,
    "Objet de la demande": d.objet,
    "Type de demande": libellTypeDemande(d.typeDemande),
    "Statut actuel": libellStatut(d.statutActuel),
    "Direction assignée": d.directionAssignee?.sigle ?? "—",
    "Délai dépassé": d.delaiDepasse ? "Oui" : "Non",
    "Date clôture": d.dateCloture ? formaterDate(d.dateCloture) : "—",
    "Type réponse": d.typeReponse ?? "—",
  }));

  if (format === "excel") {
    exporterExcel(donnees, nomFichier, "Dossiers MINPOSTEL");
  } else {
    exporterCsv(donnees, nomFichier);
  }
}

// ----------------------------------------------------------
// Utilitaire : Impression d'un élément HTML
// ----------------------------------------------------------

/**
 * Déclenche l'impression du contenu d'un élément HTML identifié par son ID.
 * Préserve les styles de la page pour le rendu imprimé.
 */
export function imprimerElement(idElement: string): void {
  const element = document.getElementById(idElement);
  if (!element) {
    console.warn(
      `[GED-MINPOSTEL] imprimerElement : aucun élément trouvé avec l'id "${idElement}".`,
    );
    return;
  }

  // Clonage du contenu pour l'impression sans affecter la page
  const contenuOriginal = document.body.innerHTML;
  document.body.innerHTML = element.innerHTML;
  window.print();
  document.body.innerHTML = contenuOriginal;
  window.location.reload();
}
