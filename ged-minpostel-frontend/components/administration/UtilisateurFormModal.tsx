// ============================================================
// Composant : UtilisateurFormModal
// CHEMIN    : components/administration/UtilisateurFormModal.tsx
// GED-MINPOSTEL — Création / modification d'un compte utilisateur
//
// Réservé au rôle ADMIN. Utilisé par la page
// app/(dashboard)/administration/utilisateurs/page.tsx
// ============================================================

"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { UserPlus, Save } from "lucide-react";

import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { zTexteObligatoire } from "@/lib/utils/validators";
import { ROLE_META } from "@/lib/constants";
import { Role } from "@/lib/types";
import type { IUtilisateur } from "@/lib/types";
import type {
  ICreerUtilisateurPayload,
  IModifierUtilisateurPayload,
} from "@/lib/api/utilisateurs.api";

// ----------------------------------------------------------
// Schéma de validation
// ----------------------------------------------------------

const schemaUtilisateur = z.object({
  nom: zTexteObligatoire("Le nom"),
  prenom: zTexteObligatoire("Le prénom"),
  login: z
    .string({ required_error: "L'identifiant de connexion est obligatoire." })
    .min(3, "L'identifiant doit comporter au moins 3 caractères.")
    .regex(
      /^[a-z0-9._-]+$/i,
      "L'identifiant ne doit contenir que des lettres, chiffres, points, tirets ou underscores.",
    ),
  email: z
    .string({ required_error: "L'adresse e-mail est obligatoire." })
    .email("Adresse e-mail invalide."),
  role: z.nativeEnum(Role, {
    required_error: "Le rôle est obligatoire.",
  }),
  libelleEntiteRattachement: z
    .string()
    .max(150, "L'entité de rattachement est trop longue.")
    .optional()
    .or(z.literal("")),
});

export type IUtilisateurFormData = z.infer<typeof schemaUtilisateur>;

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface UtilisateurFormModalProps {
  /** Contrôle l'ouverture de la modale */
  ouvert: boolean;
  /** Utilisateur à modifier — absent ou null = mode création */
  utilisateur?: IUtilisateur | null;
  /** Mutation en cours (création ou modification) */
  enCours: boolean;
  onFermer: () => void;
  /** Callback de soumission — payload adapté selon le mode */
  onCreer: (payload: ICreerUtilisateurPayload) => void;
  onModifier: (payload: IModifierUtilisateurPayload) => void;
}

// ----------------------------------------------------------
// Options de rôle (triées par libellé pour faciliter la lecture)
// ----------------------------------------------------------

const OPTIONS_ROLE = Object.values(Role)
  .filter((role) => role !== Role.USAGER) // L'usager n'est jamais un compte "agent"
  .map((role) => ({ valeur: role, libelle: ROLE_META[role].libelle }))
  .sort((a, b) => a.libelle.localeCompare(b.libelle));

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function UtilisateurFormModal({
  ouvert,
  utilisateur,
  enCours,
  onFermer,
  onCreer,
  onModifier,
}: UtilisateurFormModalProps) {
  const modeEdition = Boolean(utilisateur);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<IUtilisateurFormData>({
    resolver: zodResolver(schemaUtilisateur),
    defaultValues: {
      nom: "",
      prenom: "",
      login: "",
      email: "",
      role: Role.CADRE_TRAITANT,
      libelleEntiteRattachement: "",
    },
  });

  // Pré-remplissage du formulaire à l'ouverture (création ou édition)
  React.useEffect(() => {
    if (!ouvert) return;

    if (utilisateur) {
      reset({
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        login: utilisateur.login,
        email: utilisateur.email,
        role: utilisateur.role,
        libelleEntiteRattachement: utilisateur.libelleEntiteRattachement ?? "",
      });
    } else {
      reset({
        nom: "",
        prenom: "",
        login: "",
        email: "",
        role: Role.CADRE_TRAITANT,
        libelleEntiteRattachement: "",
      });
    }
  }, [ouvert, utilisateur, reset]);

  // ----------------------------------------------------------
  // Soumission
  // ----------------------------------------------------------

  const onSoumettre = (data: IUtilisateurFormData) => {
    if (modeEdition && utilisateur) {
      onModifier({
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        role: data.role,
        idEntiteRattachement: utilisateur.idEntiteRattachement,
      });
      return;
    }

    onCreer({
      nom: data.nom,
      prenom: data.prenom,
      login: data.login,
      email: data.email,
      role: data.role,
    });
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <Dialog
      ouvert={ouvert}
      onFermer={onFermer}
      fermetureDesactivee={enCours}
      titre={modeEdition ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
      taille="md"
    >
      <form onSubmit={handleSubmit(onSoumettre)} noValidate>
        <DialogBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Prénom */}
            <Input
              label="Prénom"
              requis
              placeholder="Ex : Eric"
              erreur={errors.prenom?.message}
              {...register("prenom")}
            />

            {/* Nom */}
            <Input
              label="Nom"
              requis
              placeholder="Ex : NDOUMBE"
              erreur={errors.nom?.message}
              {...register("nom")}
            />
          </div>

          {/* Identifiant de connexion (verrouillé en édition) */}
          <div className="mt-4">
            <Input
              label="Identifiant de connexion"
              requis
              placeholder="Ex : e.ndoumbe"
              disabled={modeEdition}
              aide={
                modeEdition
                  ? "L'identifiant de connexion ne peut pas être modifié."
                  : "Utilisé pour la connexion. Lettres, chiffres, points et tirets uniquement."
              }
              erreur={errors.login?.message}
              {...register("login")}
            />
          </div>

          {/* E-mail */}
          <div className="mt-4">
            <Input
              label="Adresse e-mail"
              type="email"
              requis
              placeholder="prenom.nom@minpostel.gov.cm"
              erreur={errors.email?.message}
              {...register("email")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            {/* Rôle */}
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select
                  label="Rôle"
                  requis
                  options={OPTIONS_ROLE}
                  erreur={errors.role?.message}
                  {...field}
                />
              )}
            />

            {/* Entité de rattachement */}
            <Input
              label="Entité de rattachement"
              placeholder="Ex : DRP, Cabinet du Ministre…"
              aide="Direction, service ou cabinet de l'agent."
              erreur={errors.libelleEntiteRattachement?.message}
              {...register("libelleEntiteRattachement")}
            />
          </div>

          {!modeEdition && (
            <p className="mt-4 text-xs text-slate-400 leading-relaxed">
              Un mot de passe temporaire sera généré automatiquement et affiché
              après la création. L&apos;agent devra le modifier dès sa première
              connexion.
            </p>
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variante="ghost"
            taille="sm"
            onClick={onFermer}
            disabled={enCours}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variante="primary"
            taille="sm"
            iconeGauche={
              modeEdition ? (
                <Save className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )
            }
            chargement={enCours}
          >
            {modeEdition ? "Enregistrer" : "Créer l'utilisateur"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
