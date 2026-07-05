// ============================================================
// Page : Rédaction de réponse officielle
// CHEMIN : app/(dashboard)/dossiers/[id]/reponse/page.tsx
// GED-MINPOSTEL — Module de rédaction et signature de la
//                 réponse officielle à un usager
//
// Rôles autorisés : CADRE_TRAITANT, SOUS_DIRECTEUR, CHEF_SERVICE,
//                   DIRECTEUR, SECRETAIRE_GENERAL, MINISTRE
//
// Flux de la page :
//   1. Chargement du dossier + vérification RBAC
//   2. Rédaction du corps de réponse (RichTextEditor)
//   3. Saisie de l'objet et du type de réponse
//   4. Sauvegarde brouillon (auto / manuel)
//   5. Soumission → déclenche l'étape "REPONSE_PRODUITE" du circuit
//   6. Signature électronique (SignatureCachet) si rôle autorisé
// ============================================================

"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Save,
  Send,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Info,
  Eye,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { RichTextEditor } from "@/components/dossiers/RichTextEditor";
import { SignatureCachet } from "@/components/dossiers/SignatureCachet";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { getDossierById } from "@/lib/api/dossiers.api";
import { post } from "@/lib/api/client";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { useAuthStore } from "@/lib/stores/auth.store";
import { ROUTES } from "@/lib/constants";
import { Role, StatutDossier } from "@/lib/types";
import { formaterDateComplete } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import type { IApiResponse, IDossier } from "@/lib/types";
import type { ISignature } from "@/components/dossiers/SignatureCachet";

// ----------------------------------------------------------
// Constantes
// ----------------------------------------------------------

/** Rôles autorisés à produire une réponse */
const ROLES_REDACTION: Role[] = [
  Role.CADRE_TRAITANT,
  Role.CHEF_SERVICE,
  Role.SOUS_DIRECTEUR,
  Role.DIRECTEUR,
  Role.SECRETAIRE_GENERAL,
  Role.MINISTRE,
  Role.ADMIN,
];

/** Rôles pouvant signer électroniquement le document */
const ROLES_SIGNATURE: Role[] = [
  Role.DIRECTEUR,
  Role.SECRETAIRE_GENERAL,
  Role.MINISTRE,
  Role.ADMIN,
];

/** Nombre maximum de caractères du corps de réponse */
const MAX_CARACTERES_REPONSE = 10_000;

// ----------------------------------------------------------
// Schéma de validation Zod
// ----------------------------------------------------------

const schemaReponse = z.object({
  /** Objet de la réponse (repris automatiquement mais modifiable) */
  objetReponse: z
    .string()
    .min(5, "L'objet de la réponse est obligatoire (5 caractères minimum)")
    .max(300, "L'objet ne doit pas dépasser 300 caractères"),

  /** Corps de la réponse en HTML (généré par RichTextEditor) */
  corpsReponse: z
    .string()
    .refine(
      (val) => val.replace(/<[^>]*>/g, "").trim().length >= 50,
      "Le corps de la réponse doit contenir au moins 50 caractères",
    )
    .refine(
      (val) => val.replace(/<[^>]*>/g, "").length <= MAX_CARACTERES_REPONSE,
      `Le corps ne doit pas dépasser ${MAX_CARACTERES_REPONSE} caractères`,
    ),

  /** Type de réponse (favorable / défavorable) */
  typeReponse: z.enum(["FAVORABLE", "DEFAVORABLE"], {
    required_error: "Veuillez sélectionner le type de réponse",
  }),

  /** Observations internes (non visibles par l'usager) */
  observationsInternes: z
    .string()
    .max(500, "500 caractères maximum")
    .optional(),
});

type IFormulaireReponse = z.infer<typeof schemaReponse>;

// ----------------------------------------------------------
// Types API
// ----------------------------------------------------------

interface IPayloadReponse {
  objetReponse: string;
  corpsReponse: string;
  typeReponse: "FAVORABLE" | "DEFAVORABLE";
  observationsInternes?: string;
}

interface IReponseProduiteApi {
  idReponse: string;
  idDossier: string;
  signature?: ISignature;
}

// ----------------------------------------------------------
// Fonctions API
// ----------------------------------------------------------

/** Enregistre ou met à jour le brouillon de réponse */
async function sauvegarderBrouillon(
  idDossier: string,
  payload: Partial<IPayloadReponse>,
): Promise<void> {
  await post(`/dossiers/${idDossier}/reponse/brouillon`, payload);
}

/** Soumet la réponse finalisée (déclenche l'étape REPONSE_PRODUITE) */
async function soumettrePourValidation(
  idDossier: string,
  payload: IPayloadReponse,
): Promise<IReponseProduiteApi> {
  const response = await post<IApiResponse<IReponseProduiteApi>>(
    `/dossiers/${idDossier}/reponse/soumettre`,
    payload,
  );
  return response.data;
}

/** Appose la signature électronique sur la réponse produite */
async function signerReponse(idDossier: string): Promise<ISignature> {
  const response = await post<IApiResponse<ISignature>>(
    `/dossiers/${idDossier}/reponse/signer`,
  );
  return response.data;
}

// ----------------------------------------------------------
// Composant : Bannière d'état du dossier
// ----------------------------------------------------------

function BanniereDossier({ dossier }: { dossier: IDossier }) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl mb-5">
      {/* Référence */}
      <div className="flex items-center gap-2">
        <FileText className="w-4 h-4 text-minpostel-blue shrink-0" />
        <span className="font-mono text-sm font-bold text-minpostel-blue">
          {dossier.numeroReference}
        </span>
      </div>

      <span className="text-slate-300" aria-hidden="true">
        |
      </span>

      {/* Statut */}
      <BadgeStatut statut={dossier.statutActuel} />

      <span className="text-slate-300" aria-hidden="true">
        |
      </span>

      {/* Usager */}
      <span className="text-sm text-slate-600 truncate max-w-xs">
        {dossier.usagerComplet?.denominationAffichable ?? "Usager non chargé"}
      </span>

      {/* Direction */}
      {dossier.directionAssignee && (
        <>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="text-xs bg-minpostel-blue/10 text-minpostel-blue px-2 py-0.5 rounded font-medium">
            {dossier.directionAssignee.sigle}
          </span>
        </>
      )}
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageReponse() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { role } = usePermissions();
  const { utilisateur } = useAuthStore();

  // ----------------------------------------------------------
  // État local
  // ----------------------------------------------------------

  /** Indique si la réponse a été soumise pour validation */
  const [reponseSoumise, setReponseSoumise] = React.useState(false);
  /** Données retournées après soumission (utilisées pour la signature) */
  const [donneesReponse, setDonneesReponse] =
    React.useState<IReponseProduiteApi | null>(null);
  /** Signature apposée */
  const [signature, setSignature] = React.useState<ISignature | null>(null);
  /** Modal de confirmation de soumission */
  const [modalSoumissionOuvert, setModalSoumissionOuvert] =
    React.useState(false);
  /** Dernière sauvegarde brouillon */
  const [derniereSauvegarde, setDerniereSauvegarde] =
    React.useState<Date | null>(null);

  // ----------------------------------------------------------
  // Chargement du dossier
  // ----------------------------------------------------------

  const {
    data: dossier,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["dossiers", id],
    queryFn: () => getDossierById(id),
    enabled: Boolean(id),
  });

  // ----------------------------------------------------------
  // Formulaire React Hook Form + Zod
  // ----------------------------------------------------------

  const {
    register,
    handleSubmit,
    control,
    watch,
    getValues,
    formState: { errors, isDirty },
  } = useForm<IFormulaireReponse>({
    resolver: zodResolver(schemaReponse),
    defaultValues: {
      objetReponse: dossier?.objet ?? "",
      corpsReponse: "",
      typeReponse: undefined,
      observationsInternes: "",
    },
  });

  // Pré-remplir l'objet quand le dossier est chargé
  React.useEffect(() => {
    if (dossier?.objet) {
      // Pas de setValue directe — on initialise via defaultValues
      // si le champ est encore vide
    }
  }, [dossier]);

  // ----------------------------------------------------------
  // Mutation : Sauvegarde brouillon
  // ----------------------------------------------------------

  const { mutate: sauvegarder, isPending: sauvegardEnCours } = useMutation({
    mutationFn: (data: Partial<IPayloadReponse>) =>
      sauvegarderBrouillon(id, data),
    onSuccess: () => {
      setDerniereSauvegarde(new Date());
    },
    onError: () => {
      // Silencieux en auto-save — on ne perturbe pas l'utilisateur
    },
  });

  // ----------------------------------------------------------
  // Mutation : Soumission pour validation
  // ----------------------------------------------------------

  const { mutate: soumettre, isPending: soumissionEnCours } = useMutation({
    mutationFn: (payload: IPayloadReponse) =>
      soumettrePourValidation(id, payload),
    onSuccess: (data) => {
      setDonneesReponse(data);
      setReponseSoumise(true);
      setModalSoumissionOuvert(false);
      // Invalider le cache du dossier pour mettre à jour le statut
      queryClient.invalidateQueries({ queryKey: ["dossiers", id] });
      toast.success("Réponse soumise pour validation.");
    },
    onError: () => {
      toast.error("Impossible de soumettre la réponse. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Mutation : Signature électronique
  // ----------------------------------------------------------

  const { mutate: signer, isPending: signatureEnCours } = useMutation({
    mutationFn: () => signerReponse(id),
    onSuccess: (sig) => {
      setSignature(sig);
      queryClient.invalidateQueries({ queryKey: ["dossiers", id] });
      toast.success("Document signé électroniquement.");
    },
    onError: () => {
      toast.error("Impossible d'apposer la signature. Veuillez réessayer.");
    },
  });

  // ----------------------------------------------------------
  // Auto-save toutes les 60 secondes si le formulaire est modifié
  // ----------------------------------------------------------

  React.useEffect(() => {
    if (!isDirty || reponseSoumise) return;

    const intervalle = setInterval(() => {
      const valeurs = getValues();
      if (valeurs.corpsReponse?.replace(/<[^>]*>/g, "").trim().length > 20) {
        sauvegarder({
          corpsReponse: valeurs.corpsReponse,
          objetReponse: valeurs.objetReponse,
        });
      }
    }, 60_000);

    return () => clearInterval(intervalle);
  }, [isDirty, reponseSoumise, getValues, sauvegarder]);

  // ----------------------------------------------------------
  // Vérifications préliminaires
  // ----------------------------------------------------------

  if (isLoading) {
    return <LoadingPage message="Chargement du dossier…" />;
  }

  if (isError || !dossier) {
    return (
      <PageWrapper titre="Dossier introuvable">
        <EmptyState
          titre="Dossier introuvable"
          description="Ce dossier n'existe pas ou vous n'y avez pas accès."
          actionLibelle="Retour à la liste"
          onAction={() => router.push(ROUTES.DOSSIERS)}
        />
      </PageWrapper>
    );
  }

  // Vérification RBAC : seuls certains rôles peuvent rédiger une réponse
  if (role && !ROLES_REDACTION.includes(role)) {
    return (
      <PageWrapper titre="Accès refusé">
        <EmptyState
          icone={AlertTriangle}
          titre="Vous n'êtes pas autorisé"
          description="La rédaction des réponses est réservée aux agents traitants et à la hiérarchie."
          actionLibelle="Retour au dossier"
          onAction={() => router.push(ROUTES.DOSSIER_DETAIL(id))}
        />
      </PageWrapper>
    );
  }

  // Vérification : le dossier doit être dans un état qui permet la rédaction
  const statutsRedactionAutorisee: StatutDossier[] = [
    StatutDossier.EN_TRAITEMENT,
    StatutDossier.ATTRIB,
    // Permet de modifier une réponse rejetée par le Ministre
    StatutDossier.REJETE_MINISTRE,
  ];

  const peutRediger = statutsRedactionAutorisee.includes(dossier.statutActuel);
  const peutSigner =
    role && ROLES_SIGNATURE.includes(role) && reponseSoumise && !signature;

  // ----------------------------------------------------------
  // Soumission du formulaire
  // ----------------------------------------------------------

  const onSoumettre = (data: IFormulaireReponse) => {
    soumettre({
      objetReponse: data.objetReponse,
      corpsReponse: data.corpsReponse,
      typeReponse: data.typeReponse,
      observationsInternes: data.observationsInternes || undefined,
    });
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <>
      <PageWrapper
        titre="Rédaction de réponse officielle"
        sousTitre="Document transmis à l'usager après validation du circuit"
        breadcrumb={
          <BreadCrumb
            items={[
              { libelle: "Dossiers", href: ROUTES.DOSSIERS },
              {
                libelle: dossier.numeroReference,
                href: ROUTES.DOSSIER_DETAIL(id),
              },
              { libelle: "Rédiger la réponse" },
            ]}
          />
        }
        actions={
          <div className="flex items-center gap-2">
            {/* Retour au dossier */}
            <Button
              variante="ghost"
              taille="sm"
              iconeGauche={<ArrowLeft className="w-4 h-4" />}
              onClick={() => router.push(ROUTES.DOSSIER_DETAIL(id))}
            >
              Retour au dossier
            </Button>

            {/* Aperçu (fonctionnalité future) */}
            <Button
              variante="outline"
              taille="sm"
              iconeGauche={<Eye className="w-4 h-4" />}
              disabled
              title="Aperçu — disponible prochainement"
            >
              Aperçu
            </Button>

            {/* Sauvegarder brouillon */}
            {!reponseSoumise && (
              <Button
                variante="secondary"
                taille="sm"
                iconeGauche={<Save className="w-4 h-4" />}
                chargement={sauvegardEnCours}
                onClick={() => {
                  const v = getValues();
                  sauvegarder({
                    corpsReponse: v.corpsReponse,
                    objetReponse: v.objetReponse,
                  });
                }}
              >
                Sauvegarder
              </Button>
            )}
          </div>
        }
      >
        <div className="max-w-4xl mx-auto space-y-5 py-2">
          {/* ── Bannière : informations du dossier ── */}
          <BanniereDossier dossier={dossier} />

          {/* ── Alerte : dossier non en état de rédaction ── */}
          {!peutRediger && !reponseSoumise && (
            <div className="flex items-start gap-3 p-4 bg-cm-jaune/10 border border-cm-jaune/30 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-cm-jaune shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-0.5">
                  Ce dossier n'est pas en état de rédaction
                </p>
                <p className="text-sm text-slate-500">
                  La rédaction n'est possible que pour les dossiers avec le
                  statut "En traitement" ou "Direction attribuée".
                </p>
              </div>
            </div>
          )}

          {/* ── Confirmation de soumission ── */}
          {reponseSoumise && (
            <div className="flex items-start gap-3 p-4 bg-cm-vert/10 border border-cm-vert/30 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-cm-vert shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-0.5">
                  Réponse soumise pour validation
                </p>
                <p className="text-sm text-slate-500">
                  Le document a été transmis à la hiérarchie pour validation.
                  {peutSigner &&
                    " Vous pouvez maintenant apposer votre signature électronique."}
                </p>
              </div>
            </div>
          )}

          {/* ── Formulaire de rédaction ── */}
          <form
            onSubmit={handleSubmit(() => setModalSoumissionOuvert(true))}
            className="space-y-5"
            noValidate
          >
            {/* ─ Carte : Paramètres de la réponse ─ */}
            <Card sansPadding>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    <div className="w-1 h-4 bg-cm-vert rounded-full" />
                    <div className="w-1 h-4 bg-cm-rouge rounded-full" />
                    <div className="w-1 h-4 bg-cm-jaune rounded-full" />
                  </div>
                  Paramètres de la réponse
                </CardTitle>
              </CardHeader>

              <CardBody className="p-5 space-y-4">
                {/* Objet de la réponse */}
                <Input
                  label="Objet de la réponse"
                  requis
                  placeholder="Objet officiel figurant dans la lettre de réponse"
                  erreur={errors.objetReponse?.message}
                  disabled={reponseSoumise}
                  defaultValue={dossier.objet}
                  {...register("objetReponse")}
                />

                {/* Type de réponse : Favorable / Défavorable */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Type de réponse
                    <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <div className="flex gap-3">
                    {(
                      [
                        {
                          valeur: "FAVORABLE",
                          libelle: "Favorable",
                          couleur:
                            "border-cm-vert/40 bg-cm-vert/5 text-cm-vert hover:border-cm-vert",
                          actif:
                            "border-cm-vert bg-cm-vert/10 ring-1 ring-cm-vert",
                        },
                        {
                          valeur: "DEFAVORABLE",
                          libelle: "Défavorable",
                          couleur:
                            "border-cm-rouge/40 bg-cm-rouge/5 text-cm-rouge hover:border-cm-rouge",
                          actif:
                            "border-cm-rouge bg-cm-rouge/10 ring-1 ring-cm-rouge",
                        },
                      ] as const
                    ).map((option) => {
                      const valeurActuelle = watch("typeReponse");
                      const estActif = valeurActuelle === option.valeur;

                      return (
                        <label
                          key={option.valeur}
                          className={cn(
                            "flex items-center gap-2 cursor-pointer px-4 py-2.5",
                            "border-2 rounded-lg transition-all",
                            estActif ? option.actif : option.couleur,
                            reponseSoumise && "opacity-60 pointer-events-none",
                          )}
                        >
                          <input
                            type="radio"
                            value={option.valeur}
                            className="sr-only"
                            disabled={reponseSoumise}
                            {...register("typeReponse")}
                          />
                          <span className="text-sm font-semibold">
                            {option.libelle}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {errors.typeReponse && (
                    <p role="alert" className="text-xs text-cm-rouge">
                      {errors.typeReponse.message}
                    </p>
                  )}
                </div>
              </CardBody>
            </Card>

            {/* ─ Carte : Corps de la réponse ─ */}
            <Card sansPadding>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-minpostel-blue" />
                  Corps de la réponse officielle
                </CardTitle>
                {/* Indicateur de sauvegarde auto */}
                {derniereSauvegarde && (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Save className="w-3 h-3" />
                    Brouillon sauvegardé à{" "}
                    {derniereSauvegarde.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
              </CardHeader>

              <CardBody className="p-5">
                {/* Note informative sur l'en-tête automatique */}
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg mb-4">
                  <Info className="w-4 h-4 text-minpostel-blue shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600">
                    L'en-tête officiel MINPOSTEL (armoiries, adresse,
                    références) sera automatiquement ajouté lors de la
                    génération du PDF de réponse. Rédigez uniquement le corps du
                    texte.
                  </p>
                </div>

                {/* Éditeur de texte riche */}
                <Controller
                  name="corpsReponse"
                  control={control}
                  render={({ field }) => (
                    <RichTextEditor
                      valeur={field.value}
                      onChange={field.onChange}
                      placeholder={`Madame, Monsieur,\n\nEn réponse à votre courrier enregistré sous la référence ${dossier.numeroReference}, nous avons l'honneur de vous informer que…`}
                      hauteurMin={320}
                      disabled={reponseSoumise}
                      erreur={errors.corpsReponse?.message}
                      maxCaracteres={MAX_CARACTERES_REPONSE}
                    />
                  )}
                />
              </CardBody>
            </Card>

            {/* ─ Carte : Observations internes (non visibles par l'usager) ─ */}
            <Card sansPadding>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 text-cm-jaune" />
                  Observations internes
                  <span className="text-xs text-slate-400 font-normal">
                    — non visibles par l'usager
                  </span>
                </CardTitle>
              </CardHeader>
              <CardBody className="p-5">
                <Textarea
                  placeholder="Contexte interne, points d'attention pour la hiérarchie, restrictions…"
                  disabled={reponseSoumise}
                  erreur={errors.observationsInternes?.message}
                  {...register("observationsInternes")}
                />
              </CardBody>
            </Card>

            {/* ─ Bouton de soumission ─ */}
            {!reponseSoumise && peutRediger && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-400">
                  La soumission déclenche l'étape suivante du circuit
                  documentaire.
                </p>
                <Button
                  type="submit"
                  variante="primary"
                  iconeGauche={<Send className="w-4 h-4" />}
                  chargement={soumissionEnCours}
                >
                  Soumettre pour validation
                </Button>
              </div>
            )}
          </form>

          {/* ─ Carte : Signature électronique ─ */}
          {(reponseSoumise || signature) && (
            <Card sansPadding>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cm-vert" />
                  Signature électronique
                </CardTitle>
                <span className="text-xs text-slate-400">
                  {ROLES_SIGNATURE.includes(role as Role)
                    ? "Apposez votre signature pour certifier ce document"
                    : "Signature requise par un agent habilité"}
                </span>
              </CardHeader>
              <CardBody className="p-5">
                <SignatureCachet
                  signature={signature}
                  readOnly={!peutSigner}
                  onSigner={() => signer()}
                  signatureEnCours={signatureEnCours}
                />
              </CardBody>
            </Card>
          )}
        </div>
      </PageWrapper>

      {/* ── Modal de confirmation de soumission ── */}
      <Dialog
        ouvert={modalSoumissionOuvert}
        onFermer={() => setModalSoumissionOuvert(false)}
        taille="sm"
        titre="Confirmer la soumission"
      >
        <DialogBody>
          <div className="space-y-4">
            {/* Avertissement */}
            <div className="flex items-start gap-3 p-3 bg-cm-jaune/10 border border-cm-jaune/30 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-cm-jaune shrink-0 mt-0.5" />
              <p className="text-sm text-slate-600">
                En soumettant cette réponse, vous la transmettez à la hiérarchie
                pour validation. Vous ne pourrez plus la modifier sans qu'elle
                soit renvoyée en correction.
              </p>
            </div>

            {/* Récapitulatif */}
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Dossier</dt>
                <dd className="font-mono text-minpostel-blue font-medium">
                  {dossier.numeroReference}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Type de réponse</dt>
                <dd
                  className={cn(
                    "font-medium",
                    watch("typeReponse") === "FAVORABLE"
                      ? "text-cm-vert"
                      : "text-cm-rouge",
                  )}
                >
                  {watch("typeReponse") === "FAVORABLE"
                    ? "Favorable"
                    : "Défavorable"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Rédacteur</dt>
                <dd className="text-slate-700 font-medium">
                  {utilisateur
                    ? `${utilisateur.prenom} ${utilisateur.nom}`
                    : "—"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd className="text-slate-700">
                  {formaterDateComplete(new Date().toISOString())}
                </dd>
              </div>
            </dl>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            variante="ghost"
            taille="sm"
            onClick={() => setModalSoumissionOuvert(false)}
          >
            Annuler
          </Button>
          <Button
            variante="primary"
            taille="sm"
            iconeGauche={<Send className="w-4 h-4" />}
            chargement={soumissionEnCours}
            onClick={handleSubmit(onSoumettre)}
          >
            Confirmer et soumettre
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
