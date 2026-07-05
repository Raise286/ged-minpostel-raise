"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  Hash,
  Briefcase,
  UserCheck,
  Calendar,
  Plus,
  ChevronRight,
  FolderOpen,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge-statut";
import { BadgeStatut } from "@/components/ui/badge-statut";

import { getUsager } from "@/lib/api/usagers.api";
import { getDossiers } from "@/lib/api/dossiers.api";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants/routes";
import { Role } from "@/lib/types/utilisateur.types";
import {
  TypeUsager,
  StatutDossier,
  type IDossierResume,
} from "@/lib/types/dossier.types";
import {
  formaterDate,
  libellTypeUsager,
  libellTypeDemande,
} from "@/lib/utils/formatters";

// Variante de badge selon le type d'usager (cohérent avec la page liste parente)
function variantePourTypeUsager(
  type: TypeUsager,
): "succes" | "info" | "neutre" | "default" {
  switch (type) {
    case TypeUsager.ENTREPRISE:
      return "info";
    case TypeUsager.STARTUP:
      return "succes";
    case TypeUsager.PARTICULIER:
      return "neutre";
    default:
      return "default";
  }
}

// Icône selon le type d'usager
function IconePourTypeUsager({ type }: { type: TypeUsager }) {
  if (type === TypeUsager.PARTICULIER) {
    return <User className="w-8 h-8 text-minpostel-navy" />;
  }
  return <Building2 className="w-8 h-8 text-minpostel-navy" />;
}

export default function FicheUsagerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { peutFaire, aLUnDesRoles } = usePermissions();

  // Vérification des droits d'accès à la page
  const accesAutorise = aLUnDesRoles(
    Role.ADMIN,
    Role.COURRIER_CENTRAL,
    Role.MINISTRE,
    Role.SECRETAIRE_GENERAL,
    Role.DIRECTEUR,
  );

  // Récupération de l'usager
  const {
    data: usager,
    isLoading: chargementUsager,
    isError: erreurUsager,
  } = useQuery({
    queryKey: ["usagers", "detail", id],
    queryFn: () => getUsager(id),
    enabled: accesAutorise,
    retry: false,
  });

  // Récupération des dossiers (filtrage côté client par usager.id)
  const { data: pageDossiers, isLoading: chargementDossiers } = useQuery({
    queryKey: ["dossiers", "list", { page: 0, pageSize: 50 }],
    queryFn: () => getDossiers({ page: 0, pageSize: 50 }),
    enabled: accesAutorise && !!usager,
  });

  // Accès non autorisé : on n'affiche rien d'autre
  if (!accesAutorise) {
    return (
      <PageWrapper
        titre="Fiche usager"
        breadcrumb={
          <BreadCrumb
            items={[
              { libelle: "Usagers", href: ROUTES.USAGERS },
              { libelle: "Fiche" },
            ]}
          />
        }
      >
        <EmptyState
          titre="Accès non autorisé"
          description="Vous n'avez pas les droits nécessaires pour consulter cette fiche usager."
          icone={UserCheck}
          taille="md"
        />
      </PageWrapper>
    );
  }

  // Chargement de la fiche usager
  if (chargementUsager) {
    return <LoadingPage message="Chargement de la fiche usager..." />;
  }

  // Usager introuvable (404 ou erreur)
  if (erreurUsager || !usager) {
    return (
      <PageWrapper
        titre="Fiche usager"
        breadcrumb={
          <BreadCrumb
            items={[
              { libelle: "Usagers", href: ROUTES.USAGERS },
              { libelle: "Fiche" },
            ]}
          />
        }
      >
        <EmptyState
          titre="Usager introuvable"
          description="Cet usager n'existe pas ou a été supprimé."
          icone={FolderOpen}
          taille="md"
        />
      </PageWrapper>
    );
  }

  // Filtrage des dossiers liés à cet usager
  const tousDossiers: IDossierResume[] =
    pageDossiers?.contenu ?? pageDossiers?.content ?? [];
  const dossiersUsager = tousDossiers.filter((d) => d.usager.id === id);

  // Statistiques rapides calculées depuis la liste filtrée
  const nombreClosFavorablement = dossiersUsager.filter(
    (d) => d.statutActuel === StatutDossier.CLOTURE_FAV,
  ).length;
  const statutsEnCours: StatutDossier[] = [
    StatutDossier.EN_TRAITEMENT,
    StatutDossier.REPONSE_PRODUITE,
    StatutDossier.VALID_CHEF_SVC,
    StatutDossier.VALID_SSDIR,
    StatutDossier.VALID_DIR,
    StatutDossier.VALID_SG,
    StatutDossier.VALID_MINISTRE,
  ];
  const nombreEnCours = dossiersUsager.filter((d) =>
    statutsEnCours.includes(d.statutActuel),
  ).length;

  return (
    <PageWrapper
      titre="Fiche usager"
      sousTitre={`${libellTypeUsager(usager.typeUsager)} · ${usager.denominationAffichable}`}
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Usagers", href: ROUTES.USAGERS },
            { libelle: usager.denominationAffichable },
          ]}
        />
      }
      actions={
        <div className="flex items-center gap-2">
          <Button variante="ghost" taille="sm" onClick={() => router.back()}>
            Retour
          </Button>
          {peutFaire("enregistrer_dossier") && (
            <Button
              variante="primary"
              taille="sm"
              iconeGauche={<Plus className="w-4 h-4" />}
              onClick={() => router.push(ROUTES.DOSSIER_NOUVEAU)}
            >
              Nouveau dossier
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Section 1 — Carte identité usager */}
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-16 h-16 rounded-lg bg-minpostel-navy/5 shrink-0">
              <IconePourTypeUsager type={usager.typeUsager} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-display text-xl text-minpostel-navy">
                  {usager.denominationAffichable}
                </h2>
                <Badge variante={variantePourTypeUsager(usager.typeUsager)}>
                  {libellTypeUsager(usager.typeUsager)}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Phone className="w-4 h-4 text-minpostel-blue shrink-0" />
                  <span>{usager.telephone}</span>
                </div>
                {usager.email && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Mail className="w-4 h-4 text-minpostel-blue shrink-0" />
                    <span>{usager.email}</span>
                  </div>
                )}
                {usager.adresse && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-minpostel-blue shrink-0" />
                    <span>{usager.adresse}</span>
                  </div>
                )}
                {usager.numImmatriculation && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Hash className="w-4 h-4 text-minpostel-blue shrink-0" />
                    <span className="font-mono">
                      {usager.numImmatriculation}
                    </span>
                  </div>
                )}
                {usager.secteurActivite && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Briefcase className="w-4 h-4 text-minpostel-blue shrink-0" />
                    <span>{usager.secteurActivite}</span>
                  </div>
                )}
                {usager.representantLegal && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <UserCheck className="w-4 h-4 text-minpostel-blue shrink-0" />
                    <span>{usager.representantLegal}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Calendar className="w-4 h-4 text-minpostel-blue shrink-0" />
                  <span>Inscrit le {formaterDate(usager.dateCreation)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2 — Statistiques rapides */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-sm text-slate-500">Total dossiers</p>
            <p className="font-display text-2xl text-minpostel-navy mt-1">
              {usager.nombreDossiers}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-slate-500">Clôturés favorablement</p>
            <p className="font-display text-2xl text-cm-vert mt-1">
              {nombreClosFavorablement}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-slate-500">En cours</p>
            <p className="font-display text-2xl text-minpostel-blue mt-1">
              {nombreEnCours}
            </p>
          </div>
        </div>

        {/* Section 3 — Liste des dossiers liés */}
        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-display text-lg text-minpostel-navy">
              Dossiers de cet usager
            </h3>
          </div>

          {chargementDossiers ? (
            <div className="p-6">
              <LoadingPage message="Chargement des dossiers..." />
            </div>
          ) : dossiersUsager.length === 0 ? (
            <div className="p-6">
              <EmptyState
                titre="Aucun dossier trouvé"
                description="Cet usager n'a pas encore de dossier."
                icone={FolderOpen}
                taille="md"
              />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Référence</th>
                  <th className="px-6 py-3 font-medium">Objet</th>
                  <th className="px-6 py-3 font-medium">Type demande</th>
                  <th className="px-6 py-3 font-medium">Statut</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dossiersUsager.map((dossier) => (
                  <tr
                    key={dossier.id}
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() =>
                      router.push(ROUTES.DOSSIER_DETAIL(dossier.id))
                    }
                  >
                    <td className="px-6 py-3 font-mono text-minpostel-navy">
                      {dossier.numeroReference}
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      {dossier.objet}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {libellTypeDemande(dossier.typeDemande)}
                    </td>
                    <td className="px-6 py-3">
                      <BadgeStatut statut={dossier.statutActuel} compacte />
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {formaterDate(dossier.dateEnregistrement)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <ChevronRight className="w-4 h-4 text-slate-400 inline-block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
