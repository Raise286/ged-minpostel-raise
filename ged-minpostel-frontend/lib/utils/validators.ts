// ============================================================
// Utilitaires : Validateurs Zod
// CHEMIN : lib/utils/validators.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Schémas Zod réutilisables pour tous les formulaires du projet.
// Convention : chaque schéma est exporté avec son type inféré.
// ============================================================

import { z } from "zod";
import { TypeUsager, TypeDemande } from "@/lib/types";

// ----------------------------------------------------------
// Constantes de validation
// ----------------------------------------------------------

/** Format du numéro de référence dossier : CC-2026-00001 */
export const REGEX_NUMERO_REFERENCE = /^CC-\d{4}-\d{5}$/;

/** Format téléphone camerounais : 6XXXXXXXX ou +2376XXXXXXXX */
export const REGEX_TELEPHONE_CM = /^(\+237)?[62]\d{8}$/;

/** Taille max d'un fichier uploadé : 10 Mo */
export const TAILLE_MAX_FICHIER_OCTETS = 10 * 1024 * 1024;

/** Types MIME acceptés pour les documents */
export const TYPES_MIME_ACCEPTES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// ----------------------------------------------------------
// Schémas de base réutilisables
// ----------------------------------------------------------

/** Champ texte obligatoire non vide */
export const zTexteObligatoire = (libelle: string) =>
  z
    .string({ required_error: `${libelle} est obligatoire.` })
    .min(1, `${libelle} ne peut pas être vide.`)
    .max(500, `${libelle} ne doit pas dépasser 500 caractères.`);

/** Champ email optionnel, validé si renseigné */
export const zEmailOptionnel = z
  .string()
  .email("Adresse e-mail invalide.")
  .optional()
  .or(z.literal(""));

/** Champ téléphone camerounais obligatoire */
export const zTelephone = z
  .string({ required_error: "Le numéro de téléphone est obligatoire." })
  .regex(
    REGEX_TELEPHONE_CM,
    "Numéro invalide. Format attendu : 6XXXXXXXX ou +2376XXXXXXXX",
  );

/** Numéro de référence dossier */
export const zNumeroReference = z
  .string()
  .regex(
    REGEX_NUMERO_REFERENCE,
    "Format invalide. Exemple attendu : CC-2026-00001",
  );

// ----------------------------------------------------------
// Schéma : Connexion
// ----------------------------------------------------------

export const schemaConnexion = z.object({
  login: z
    .string({ required_error: "L'identifiant est obligatoire." })
    .min(1, "L'identifiant est obligatoire."),
  motDePasse: z
    .string({ required_error: "Le mot de passe est obligatoire." })
    .min(1, "Le mot de passe est obligatoire."),
});

export type IConnexionFormData = z.infer<typeof schemaConnexion>;

// ----------------------------------------------------------
// Schéma : Enregistrement d'un dossier (Courrier Central)
// ----------------------------------------------------------

export const schemaEnregistrement = z
  .object({
    typeUsager: z.nativeEnum(TypeUsager, {
      required_error: "Le type d'usager est obligatoire.",
    }),

    // Champs conditionnels selon le type d'usager
    raisonSociale: z.string().optional(),
    nomPrenom: z.string().optional(),
    numImmatriculation: z.string().optional(),
    secteurActivite: z.string().optional(),
    representantLegal: z.string().optional(),

    telephone: zTelephone,
    email: zEmailOptionnel,
    adresse: z.string().max(500, "L'adresse est trop longue.").optional(),

    objetDemande: z
      .string({ required_error: "L'objet de la demande est obligatoire." })
      .min(10, "L'objet doit comporter au moins 10 caractères.")
      .max(1000, "L'objet ne doit pas dépasser 1000 caractères."),

    typeDemande: z.nativeEnum(TypeDemande, {
      required_error: "Le type de demande est obligatoire.",
    }),

    observationsEnregistrement: z
      .string()
      .max(2000, "Les observations ne doivent pas dépasser 2000 caractères.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    // Validation conditionnelle selon le type d'usager
    if (
      data.typeUsager === TypeUsager.ENTREPRISE ||
      data.typeUsager === TypeUsager.STARTUP
    ) {
      if (!data.raisonSociale || data.raisonSociale.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La raison sociale est obligatoire pour une entreprise.",
          path: ["raisonSociale"],
        });
      }
    }

    if (data.typeUsager === TypeUsager.PARTICULIER) {
      if (!data.nomPrenom || data.nomPrenom.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le nom et prénom sont obligatoires pour un particulier.",
          path: ["nomPrenom"],
        });
      }
    }
  });

export type IEnregistrementFormData = z.infer<typeof schemaEnregistrement>;

// ----------------------------------------------------------
// Schéma : Annotation sur un dossier
// ----------------------------------------------------------

export const schemaAnnotation = z.object({
  contenu: z
    .string({ required_error: "Le contenu de l'annotation est obligatoire." })
    .min(5, "L'annotation doit comporter au moins 5 caractères.")
    .max(2000, "L'annotation ne doit pas dépasser 2000 caractères."),
  visibilite: z.enum(["ALL", "HIERARCHY"]).default("ALL"),
});

export type IAnnotationFormData = z.infer<typeof schemaAnnotation>;

// ----------------------------------------------------------
// Schéma : Validation d'une étape du circuit
// ----------------------------------------------------------

export const schemaValidation = z.object({
  annotation: z
    .string()
    .max(1000, "L'annotation ne doit pas dépasser 1000 caractères.")
    .optional(),
});

export type IValidationFormData = z.infer<typeof schemaValidation>;

// ----------------------------------------------------------
// Schéma : Rejet d'une étape du circuit
// ----------------------------------------------------------

export const schemaRejet = z.object({
  motifRejet: z
    .string({ required_error: "Le motif de rejet est obligatoire." })
    .min(10, "Le motif doit comporter au moins 10 caractères.")
    .max(1000, "Le motif ne doit pas dépasser 1000 caractères."),
});

export type IRejetFormData = z.infer<typeof schemaRejet>;

// ----------------------------------------------------------
// Schéma : Attribution d'une direction (Ministre)
// ----------------------------------------------------------

export const schemaAttribution = z.object({
  idDirection: z
    .string({ required_error: "La direction est obligatoire." })
    .min(1, "Veuillez sélectionner une direction."),
  annotationMinistre: z
    .string()
    .max(1000, "L'annotation ne doit pas dépasser 1000 caractères.")
    .optional(),
});

export type IAttributionFormData = z.infer<typeof schemaAttribution>;

// ----------------------------------------------------------
// Schéma : Recherche / filtrage des dossiers
// ----------------------------------------------------------

export const schemaFiltreDossiers = z.object({
  numeroReference: z.string().optional(),
  nomUsager: z.string().optional(),
  objet: z.string().optional(),
  typeDemande: z.string().optional(),
  statut: z.string().optional(),
  dateDebut: z.string().optional(),
  dateFin: z.string().optional(),
  idDirection: z.string().optional(),
});

export type IFiltreDossiersFormData = z.infer<typeof schemaFiltreDossiers>;

// ----------------------------------------------------------
// Schéma : Portail public — suivi par référence
// ----------------------------------------------------------

export const schemaSuiviPublic = z.object({
  numeroReference: zNumeroReference,
});

export type ISuiviPublicFormData = z.infer<typeof schemaSuiviPublic>;

// ----------------------------------------------------------
// Helpers de validation des fichiers
// ----------------------------------------------------------

/**
 * Vérifie si un fichier respecte les contraintes de taille et de type.
 */
export function validerFichier(
  fichier: File,
): { valide: true } | { valide: false; erreur: string } {
  if (fichier.size > TAILLE_MAX_FICHIER_OCTETS) {
    return {
      valide: false,
      erreur: `Le fichier "${fichier.name}" dépasse la taille maximale de 10 Mo.`,
    };
  }

  if (!TYPES_MIME_ACCEPTES.includes(fichier.type)) {
    return {
      valide: false,
      erreur: `Le type de fichier "${fichier.type}" n'est pas accepté. Formats autorisés : PDF, JPEG, PNG, Word.`,
    };
  }

  return { valide: true };
}
