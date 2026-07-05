// ============================================================
// Composant : FormulaireEnregistrement
// CHEMIN    : components/dossiers/FormulaireEnregistrement.tsx
// GED-MINPOSTEL — Formulaire d'enregistrement Courrier Central
//
// Utilisation : Réservé au rôle COURRIER_CENTRAL
// Étapes :
//   1. Identification de l'usager (type + coordonnées)
//   2. Objet de la demande + type + document principal
//   3. Confirmation avant soumission
// ============================================================

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  Upload,
  X,
  Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { enregistrerDossier } from "@/lib/api/dossiers.api";
import { TypeUsager, TypeDemande } from "@/lib/types";
import type { IFormulaireEnregistrement } from "@/lib/types";
import type { IReponseEnregistrement } from "@/lib/api/dossiers.api";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Schéma de validation Zod
// ----------------------------------------------------------

const schemaFormulaire = z
  .object({
    typeUsager: z.nativeEnum(TypeUsager, {
      required_error: "Veuillez sélectionner le type d'usager.",
    }),

    // Champs entreprise / startup
    raisonSociale: z.string().optional(),
    numImmatriculation: z.string().optional(),
    secteurActivite: z.string().optional(),
    representantLegal: z.string().optional(),

    // Champs particulier
    nomPrenom: z.string().optional(),

    // Contacts communs
    telephone: z
      .string()
      .min(9, "Le numéro de téléphone doit comporter au moins 9 chiffres.")
      .regex(/^[+\d\s()-]{9,20}$/, "Format de téléphone invalide."),
    email: z
      .string()
      .email("Adresse e-mail invalide.")
      .optional()
      .or(z.literal("")),
    adresse: z.string().optional(),

    // Demande
    objetDemande: z
      .string()
      .min(10, "L'objet de la demande doit comporter au moins 10 caractères.")
      .max(500, "L'objet ne peut pas dépasser 500 caractères."),
    typeDemande: z.nativeEnum(TypeDemande, {
      required_error: "Veuillez sélectionner le type de demande.",
    }),
    observationsEnregistrement: z.string().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    // Validation conditionnelle selon le type d'usager
    const estEntite =
      data.typeUsager === TypeUsager.ENTREPRISE ||
      data.typeUsager === TypeUsager.STARTUP;

    if (estEntite && !data.raisonSociale?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "La raison sociale est obligatoire pour une entreprise ou startup.",
        path: ["raisonSociale"],
      });
    }

    if (data.typeUsager === TypeUsager.PARTICULIER && !data.nomPrenom?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le nom et prénom sont obligatoires pour un particulier.",
        path: ["nomPrenom"],
      });
    }
  });

type DonneesFormulaire = z.infer<typeof schemaFormulaire>;

// ----------------------------------------------------------
// Props du composant
// ----------------------------------------------------------

export interface FormulaireEnregistrementProps {
  /** Appelé après un enregistrement réussi avec les données du récépissé */
  onSucces: (reponse: IReponseEnregistrement) => void;
  /** Appelé si l'utilisateur annule */
  onAnnuler?: () => void;
}

// ----------------------------------------------------------
// Options des selects
// ----------------------------------------------------------

const OPTIONS_TYPE_USAGER = [
  { valeur: TypeUsager.ENTREPRISE, libelle: "Entreprise" },
  { valeur: TypeUsager.STARTUP, libelle: "Startup / Jeune Pousse" },
  { valeur: TypeUsager.PARTICULIER, libelle: "Particulier" },
  { valeur: TypeUsager.AUTRE, libelle: "Autre" },
];

const OPTIONS_TYPE_DEMANDE = [
  {
    valeur: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    libelle: "Accompagnement institutionnel",
  },
  {
    valeur: TypeDemande.ACCOMPAGNEMENT_BUDGETAIRE,
    libelle: "Accompagnement budgétaire",
  },
  { valeur: TypeDemande.AUTRE, libelle: "Autre demande" },
];

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export function FormulaireEnregistrement({
  onSucces,
  onAnnuler,
}: FormulaireEnregistrementProps) {
  // État du fichier principal (géré séparément car FileList n'est pas sérialisable par Zod)
  const [documentPrincipal, setDocumentPrincipal] = React.useState<File | null>(
    null,
  );
  const [piecesJointes, setPiecesJointes] = React.useState<File[]>([]);
  const [erreurFichier, setErreurFichier] = React.useState<string>("");
  const refInputDoc = React.useRef<HTMLInputElement>(null);
  const refInputPj = React.useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<DonneesFormulaire>({
    resolver: zodResolver(schemaFormulaire),
    defaultValues: {
      typeUsager: undefined,
      typeDemande: undefined,
    },
  });

  const typeUsagerSelectionne = watch("typeUsager");
  const estEntite =
    typeUsagerSelectionne === TypeUsager.ENTREPRISE ||
    typeUsagerSelectionne === TypeUsager.STARTUP;
  const estParticulier = typeUsagerSelectionne === TypeUsager.PARTICULIER;

  // Mutation TanStack Query
  const { mutate: soumettre, isPending } = useMutation({
    mutationFn: (donnees: IFormulaireEnregistrement) =>
      enregistrerDossier(donnees),
    onSuccess: (reponse) => {
      toast.success(
        `Dossier enregistré avec succès — Réf. ${reponse.numeroReference}`,
      );
      reset();
      setDocumentPrincipal(null);
      setPiecesJointes([]);
      onSucces(reponse);
    },
    onError: () => {
      toast.error(
        "Une erreur est survenue lors de l'enregistrement. Veuillez réessayer.",
      );
    },
  });

  // Gestion du document principal
  const gererDocumentPrincipal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    if (!fichier) return;

    // Validation : PDF uniquement, max 10 Mo
    if (fichier.type !== "application/pdf") {
      setErreurFichier("Le document principal doit être au format PDF.");
      return;
    }
    if (fichier.size > 10 * 1024 * 1024) {
      setErreurFichier("Le fichier ne doit pas dépasser 10 Mo.");
      return;
    }

    setErreurFichier("");
    setDocumentPrincipal(fichier);
  };

  // Gestion des pièces jointes
  const gererPiecesJointes = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichiers = Array.from(e.target.files ?? []);
    const valides = fichiers.filter(
      (f) =>
        (f.type === "application/pdf" || f.type.startsWith("image/")) &&
        f.size <= 5 * 1024 * 1024,
    );
    setPiecesJointes((prev) => [...prev, ...valides]);
  };

  const supprimerPj = (index: number) => {
    setPiecesJointes((prev) => prev.filter((_, i) => i !== index));
  };

  // Soumission finale
  const onSubmit = (donnees: DonneesFormulaire) => {
    if (!documentPrincipal) {
      setErreurFichier("Le document principal (courrier) est obligatoire.");
      return;
    }

    soumettre({
      ...donnees,
      documentPrincipal,
      piecesJointes: piecesJointes.length > 0 ? piecesJointes : undefined,
    } as IFormulaireEnregistrement);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {/* ── SECTION 1 : Identification de l'usager ── */}
      <Card sansPadding>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-4 h-4 text-minpostel-blue" />
            Identification de l'usager
          </CardTitle>
        </CardHeader>
        <CardBody className="p-5 space-y-4">
          {/* Type d'usager */}
          <Select
            label="Type d'usager"
            requis
            options={OPTIONS_TYPE_USAGER}
            placeholder="— Sélectionner —"
            erreur={errors.typeUsager?.message}
            {...register("typeUsager")}
          />

          {/* Champs conditionnels : Entreprise / Startup */}
          {estEntite && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Raison sociale"
                  requis
                  placeholder="Ex : CAMTEL S.A."
                  iconeGauche={<Building2 className="w-4 h-4" />}
                  erreur={errors.raisonSociale?.message}
                  {...register("raisonSociale")}
                />
                <Input
                  label="N° Immatriculation / RCCM"
                  placeholder="Ex : RC/DLA/2024/B/1234"
                  erreur={errors.numImmatriculation?.message}
                  {...register("numImmatriculation")}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Secteur d'activité"
                  placeholder="Ex : Télécommunications"
                  erreur={errors.secteurActivite?.message}
                  {...register("secteurActivite")}
                />
                <Input
                  label="Représentant légal"
                  placeholder="Nom et prénom du représentant"
                  erreur={errors.representantLegal?.message}
                  {...register("representantLegal")}
                />
              </div>
            </>
          )}

          {/* Champs conditionnels : Particulier */}
          {estParticulier && (
            <Input
              label="Nom et prénom"
              requis
              placeholder="Ex : NKOA Jean-Baptiste"
              iconeGauche={<User className="w-4 h-4" />}
              erreur={errors.nomPrenom?.message}
              {...register("nomPrenom")}
            />
          )}

          {/* Coordonnées communes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Téléphone"
              requis
              type="tel"
              placeholder="Ex : +237 6XX XXX XXX"
              iconeGauche={<Phone className="w-4 h-4" />}
              erreur={errors.telephone?.message}
              {...register("telephone")}
            />
            <Input
              label="Adresse e-mail"
              type="email"
              placeholder="contact@entreprise.cm"
              iconeGauche={<Mail className="w-4 h-4" />}
              erreur={errors.email?.message}
              {...register("email")}
            />
          </div>

          <Input
            label="Adresse physique"
            placeholder="Ex : Yaoundé, Quartier Bastos, BP 1234"
            iconeGauche={<MapPin className="w-4 h-4" />}
            erreur={errors.adresse?.message}
            {...register("adresse")}
          />
        </CardBody>
      </Card>

      {/* ── SECTION 2 : Objet de la demande ── */}
      <Card sansPadding>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-minpostel-blue" />
            Objet et nature de la demande
          </CardTitle>
        </CardHeader>
        <CardBody className="p-5 space-y-4">
          <Select
            label="Type de demande"
            requis
            options={OPTIONS_TYPE_DEMANDE}
            placeholder="— Sélectionner —"
            erreur={errors.typeDemande?.message}
            {...register("typeDemande")}
          />

          {/* Objet de la demande */}
          <div className="flex flex-col gap-1">
            <label className="form-label">
              Objet de la demande{" "}
              <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              rows={4}
              placeholder="Décrivez l'objet de la demande en termes clairs et précis…"
              className={cn(
                "input-field resize-none",
                errors.objetDemande &&
                  "border-cm-rouge focus:ring-cm-rouge/20 focus:border-cm-rouge",
              )}
              {...register("objetDemande")}
            />
            {errors.objetDemande && (
              <p role="alert" className="form-error">
                {errors.objetDemande.message}
              </p>
            )}
          </div>

          {/* Observations de l'agent */}
          <div className="flex flex-col gap-1">
            <label className="form-label">
              Observations de l'agent{" "}
              <span className="text-xs text-slate-400">(facultatif)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Remarques internes à l'enregistrement…"
              className="input-field resize-none"
              {...register("observationsEnregistrement")}
            />
          </div>
        </CardBody>
      </Card>

      {/* ── SECTION 3 : Documents ── */}
      <Card sansPadding>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-minpostel-blue" />
            Documents joints
          </CardTitle>
        </CardHeader>
        <CardBody className="p-5 space-y-4">
          {/* Document principal */}
          <div>
            <p className="form-label mb-2">
              Courrier / Document principal{" "}
              <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                *
              </span>
            </p>

            {documentPrincipal ? (
              /* Fichier chargé — affichage avec suppression */
              <div className="flex items-center gap-3 p-3 bg-cm-vert/5 border border-cm-vert/20 rounded-lg">
                <FileText className="w-5 h-5 text-cm-vert shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {documentPrincipal.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(documentPrincipal.size / 1024).toFixed(0)} Ko — PDF
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDocumentPrincipal(null);
                    if (refInputDoc.current) refInputDoc.current.value = "";
                  }}
                  className="p-1 rounded text-slate-400 hover:text-cm-rouge hover:bg-red-50 transition-colors"
                  aria-label="Supprimer ce document"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Zone de dépôt */
              <div
                className={cn(
                  "border-2 border-dashed rounded-lg p-6 text-center",
                  "cursor-pointer hover:bg-slate-50 transition-colors",
                  erreurFichier
                    ? "border-cm-rouge"
                    : "border-slate-300 hover:border-minpostel-blue",
                )}
                onClick={() => refInputDoc.current?.click()}
                onKeyDown={(e) =>
                  e.key === "Enter" && refInputDoc.current?.click()
                }
                role="button"
                tabIndex={0}
                aria-label="Cliquer pour sélectionner le document principal"
              >
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600 font-medium">
                  Cliquer pour sélectionner le document
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Format PDF uniquement — Taille max 10 Mo
                </p>
              </div>
            )}

            <input
              ref={refInputDoc}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={gererDocumentPrincipal}
              aria-hidden="true"
            />

            {erreurFichier && (
              <p role="alert" className="form-error mt-1">
                {erreurFichier}
              </p>
            )}
          </div>

          {/* Pièces jointes */}
          <div>
            <p className="form-label mb-2">
              Pièces jointes{" "}
              <span className="text-xs text-slate-400">
                (facultatif — PDF ou images, max 5 Mo/fichier)
              </span>
            </p>

            {piecesJointes.length > 0 && (
              <ul className="space-y-2 mb-3">
                {piecesJointes.map((pj, index) => (
                  <li
                    key={index}
                    className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="flex-1 text-sm text-slate-700 truncate">
                      {pj.name}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0">
                      {(pj.size / 1024).toFixed(0)} Ko
                    </span>
                    <button
                      type="button"
                      onClick={() => supprimerPj(index)}
                      className="p-1 rounded text-slate-400 hover:text-cm-rouge hover:bg-red-50 transition-colors"
                      aria-label={`Supprimer ${pj.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <Button
              type="button"
              variante="outline"
              taille="sm"
              iconeGauche={<Upload className="w-3.5 h-3.5" />}
              onClick={() => refInputPj.current?.click()}
            >
              Ajouter une pièce jointe
            </Button>

            <input
              ref={refInputPj}
              type="file"
              accept="application/pdf,image/*"
              multiple
              className="hidden"
              onChange={gererPiecesJointes}
              aria-hidden="true"
            />
          </div>

          {/* Note informative */}
          <div className="flex items-start gap-2.5 p-3 bg-minpostel-blue/5 border border-minpostel-blue/15 rounded-lg">
            <Info className="w-4 h-4 text-minpostel-blue shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Un récépissé portant le numéro de référence sera généré
              automatiquement après l'enregistrement. Veuillez le remettre à
              l'usager.
            </p>
          </div>
        </CardBody>
      </Card>

      {/* ── ACTIONS ── */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {onAnnuler && (
          <Button
            type="button"
            variante="ghost"
            onClick={onAnnuler}
            disabled={isPending}
          >
            Annuler
          </Button>
        )}
        <Button
          type="submit"
          variante="primary"
          taille="lg"
          chargement={isPending}
          disabled={isPending}
        >
          {isPending ? "Enregistrement en cours…" : "Enregistrer le dossier"}
        </Button>
      </div>
    </form>
  );
}
