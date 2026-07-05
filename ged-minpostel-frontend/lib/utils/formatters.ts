// ============================================================
// Utilitaires : Formateurs
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
// ============================================================

import {
  format,
  formatDistanceToNow,
  parseISO,
  differenceInDays,
} from "date-fns";
import { fr } from "date-fns/locale";
import { StatutDossier, TypeUsager, TypeDemande } from "@/lib/types";
import { STATUT_META } from "@/lib/constants";

// ----------------------------------------------------------
// Dates
// ----------------------------------------------------------

/** Formate une date ISO en format français lisible */
export function formaterDate(dateIso: string | null | undefined): string {
  if (!dateIso) return "—";
  try {
    return format(parseISO(dateIso), "dd/MM/yyyy", { locale: fr });
  } catch {
    return "Date invalide";
  }
}

/** Formate une date ISO avec l'heure */
export function formaterDateHeure(dateIso: string | null | undefined): string {
  if (!dateIso) return "—";
  try {
    return format(parseISO(dateIso), "dd/MM/yyyy à HH:mm", { locale: fr });
  } catch {
    return "Date invalide";
  }
}

/** Retourne la distance relative depuis une date (ex: "il y a 2 heures") */
export function formaterDateRelative(
  dateIso: string | null | undefined,
): string {
  if (!dateIso) return "—";
  try {
    return formatDistanceToNow(parseISO(dateIso), {
      locale: fr,
      addSuffix: true,
    });
  } catch {
    return "—";
  }
}

/** Calcule le nombre de jours écoulés depuis une date */
export function joursDepuis(dateIso: string): number {
  return differenceInDays(new Date(), parseISO(dateIso));
}

// ----------------------------------------------------------
// Tailles de fichiers
// ----------------------------------------------------------

/** Formate une taille en octets en unité lisible */
export function formaterTailleFichier(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

// ----------------------------------------------------------
// Statuts et énumérations
// ----------------------------------------------------------

/** Retourne le libellé français d'un statut de dossier */
export function libellStatut(statut: StatutDossier): string {
  return STATUT_META[statut]?.libelle ?? statut;
}

/** Retourne le libellé d'un type d'usager */
export function libellTypeUsager(type: TypeUsager): string {
  const libelles: Record<TypeUsager, string> = {
    [TypeUsager.ENTREPRISE]: "Entreprise",
    [TypeUsager.STARTUP]: "Startup",
    [TypeUsager.PARTICULIER]: "Particulier",
    [TypeUsager.AUTRE]: "Autre",
  };
  return libelles[type] ?? type;
}

/** Retourne le libellé d'un type de demande */
export function libellTypeDemande(type: TypeDemande): string {
  const libelles: Record<TypeDemande, string> = {
    [TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL]:
      "Accompagnement institutionnel",
    [TypeDemande.ACCOMPAGNEMENT_BUDGETAIRE]: "Accompagnement budgétaire",
    [TypeDemande.AUTRE]: "Autre",
  };
  return libelles[type] ?? type;
}

// ----------------------------------------------------------
// Numéros de référence
// ----------------------------------------------------------

/** Vérifie si un numéro de référence est au format CC-AAAA-NNNNN */
export function estNumeroReferenceValide(ref: string): boolean {
  return /^CC-\d{4}-\d{5}$/.test(ref);
}

// ----------------------------------------------------------
// Nombres et pourcentages
// ----------------------------------------------------------

/** Formate un pourcentage avec 1 décimale */
export function formaterPourcentage(valeur: number): string {
  return `${valeur.toFixed(1)} %`;
}

/** Formate un nombre avec séparateurs de milliers */
export function formaterNombre(valeur: number): string {
  return valeur.toLocaleString("fr-CM");
}
// ── À AJOUTER dans lib/utils/formatters.ts ──

/**
 * Formate une date en format court : 12/03/2026
 */
export function formaterDateCourte(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(dateIso));
  } catch {
    return dateIso;
  }
}

/**
 * Formate une date complète avec heure : 12 mars 2026 à 14h35
 */
export function formaterDateComplete(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateIso));
  } catch {
    return dateIso;
  }
}

/**
 * Formate une taille de fichier en Ko/Mo lisible
 */
