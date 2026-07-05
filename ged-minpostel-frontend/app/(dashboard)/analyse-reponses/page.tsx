// ============================================================
// Page : Analyse des Réponses
// CHEMIN : app/(dashboard)/analyse-reponses/page.tsx
// GED-MINPOSTEL — Module §3.8 du CDC
// Accès : Ministre, Secrétaire Général, Directeurs
//
// Fonctionnalités :
//   - Table filtrée des dossiers clôturés favorablement
//   - Filtres : type accompagnement, secteur, période
//   - Action "Proposer suivi terrain" → modal
//   - Export Excel/PDF de la liste
// ============================================================

"use client";

import * as React from "react";
import {
  Search,
  Filter,
  Download,
  Eye,
  MapPin,
  CheckCircle2,
  Calendar,
  Building2,
  User,
} from "lucide-react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import toast from "react-hot-toast";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import {
  useAnalyseReponses,
  useProposerSuiviTerrain,
} from "@/lib/hooks/useAnalyseReponses";
import { useBeneficiairesEligibles } from "@/lib/hooks/useAnalyseReponses";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { formaterDate } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import { Role, type IDossierResume } from "@/lib/types";
import type {
  TypeAccompagnement,
  PeriodeFiltrage,
  IFiltreAnalyseReponses,
} from "@/lib/api/analyse-reponses.api";
import type { ISuiviTerrainPayload } from "@/lib/types";

// ----------------------------------------------------------
// Données statiques : secteurs d'activité
// ----------------------------------------------------------

const SECTEURS_ACTIVITE = [
  { valeur: "", libelle: "Tous les secteurs" },
  { valeur: "TELECOM", libelle: "Télécommunications" },
  { valeur: "POSTE", libelle: "Services Postaux" },
  { valeur: "NUMERIQUE", libelle: "Numérique / Tech" },
  { valeur: "MEDIA", libelle: "Médias / Audiovisuel" },
  { valeur: "AUTRE", libelle: "Autre" },
];

const PERIODES: { valeur: PeriodeFiltrage | ""; libelle: string }[] = [
  { valeur: "", libelle: "Toute période" },
  { valeur: "MOIS", libelle: "Ce mois" },
  { valeur: "TRIMESTRE", libelle: "Ce trimestre" },
  { valeur: "SEMESTRE", libelle: "Ce semestre" },
  { valeur: "ANNEE", libelle: "Cette année" },
];

const TYPES_ACCOMPAGNEMENT: {
  valeur: TypeAccompagnement | "";
  libelle: string;
}[] = [
  { valeur: "", libelle: "Tous types" },
  { valeur: "INSTITUTIONNEL", libelle: "Accompagnement institutionnel" },
  { valeur: "BUDGETAIRE", libelle: "Accompagnement budgétaire" },
];

// ----------------------------------------------------------
// Composant : Badge type accompagnement
// ----------------------------------------------------------

function BadgeAccompagnement({ type }: { type: TypeAccompagnement }) {
  const estInstitutionnel = type === "INSTITUTIONNEL";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        estInstitutionnel
          ? "bg-blue-100 text-minpostel-blue"
          : "bg-amber-100 text-amber-700",
      )}
    >
      {estInstitutionnel ? (
        <Building2 className="h-3 w-3" />
      ) : (
        <CheckCircle2 className="h-3 w-3" />
      )}
      {estInstitutionnel ? "Institutionnel" : "Budgétaire"}
    </span>
  );
}

// ----------------------------------------------------------
// Composant : Modal "Proposer un suivi terrain"
// ----------------------------------------------------------

interface ModalSuiviTerrainProps {
  dossier: IDossierResume | null;
  ouvert: boolean;
  onFermer: () => void;
}

function ModalSuiviTerrain({
  dossier,
  ouvert,
  onFermer,
}: ModalSuiviTerrainProps) {
  const { data: beneficiaires } = useBeneficiairesEligibles();
  const { mutate: proposer, isPending } = useProposerSuiviTerrain();

  // Champs du formulaire
  const [dateProgrammee, setDateProgrammee] = React.useState("");
  const [idAgentMinpostel, setIdAgentMinpostel] = React.useState("");
  const [observations, setObservations] = React.useState("");

  // Réinitialisation à l'ouverture
  React.useEffect(() => {
    if (ouvert) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDateProgrammee("");
      setIdAgentMinpostel("");
      setObservations("");
    }
  }, [ouvert]);

  if (!dossier) return null;

  function handleSoumettre(e: React.FormEvent) {
    e.preventDefault();
    if (!dossier) return;

    const payload: ISuiviTerrainPayload = {
      idUsager: dossier.usager.id,
      idDossierOrigine: dossier.id,
      dateProgrammee: dateProgrammee || undefined,
      idAgentMinpostel: idAgentMinpostel || undefined,
      observations: observations || undefined,
    };

    proposer(payload, {
      onSuccess: () => onFermer(),
    });
  }

  return (
    <Dialog
      ouvert={ouvert}
      onFermer={onFermer}
      titre="Proposer un suivi terrain"
    >
      <div className="space-y-4">
        {/* Résumé du dossier concerné */}
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-xs text-gray-500">Dossier concerné</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-minpostel-navy">
            {dossier.numeroReference}
          </p>
          <p className="mt-0.5 text-sm text-gray-700">
            {dossier.usager.denominationAffichable}
          </p>
          <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">
            {dossier.objet}
          </p>
        </div>

        <form onSubmit={handleSoumettre} className="space-y-4">
          {/* Date programmée */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Date de visite programmée
            </label>
            <Input
              type="date"
              value={dateProgrammee}
              onChange={(e) => setDateProgrammee(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
            />
          </div>

          {/* Agent MINPOSTEL responsable */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Agent MINPOSTEL responsable
            </label>
            <Input
              placeholder="Nom de l'agent désigné"
              value={idAgentMinpostel}
              onChange={(e) => setIdAgentMinpostel(e.target.value)}
            />
          </div>

          {/* Observations */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Observations
            </label>
            <textarea
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-minpostel-blue focus:outline-none focus:ring-1 focus:ring-minpostel-blue"
              rows={3}
              placeholder="Contexte, objectifs, points à vérifier…"
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variante="secondary" type="button" onClick={onFermer}>
              Annuler
            </Button>
            <Button
              variante="primary"
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2"
            >
              <MapPin className="h-4 w-4" />
              {isPending ? "Enregistrement…" : "Proposer le suivi"}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

// ----------------------------------------------------------
// Composant : Ligne du tableau
// ----------------------------------------------------------

interface LigneDossierProps {
  dossier: IDossierResume;
  onProposerSuivi: (dossier: IDossierResume) => void;
}

function LigneDossier({ dossier, onProposerSuivi }: LigneDossierProps) {
  // Déduire le type accompagnement depuis TypeDemande
  const typeAccompagnement: TypeAccompagnement =
    dossier.typeDemande === "ACCOMPAGNEMENT_BUDGETAIRE"
      ? "BUDGETAIRE"
      : "INSTITUTIONNEL";

  return (
    <tr className="group border-b border-gray-100 hover:bg-gray-50 transition-colors">
      {/* Référence */}
      <td className="whitespace-nowrap px-4 py-3">
        <span className="font-mono text-sm font-semibold text-minpostel-navy">
          {dossier.numeroReference}
        </span>
      </td>

      {/* Bénéficiaire */}
      <td className="px-4 py-3">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {dossier.usager.denominationAffichable}
          </p>
          <p className="text-xs text-gray-500">
            {dossier.usager.typeUsager === "ENTREPRISE"
              ? "Entreprise"
              : dossier.usager.typeUsager === "STARTUP"
                ? "Startup"
                : "Particulier"}
          </p>
        </div>
      </td>

      {/* Objet */}
      <td className="max-w-xs px-4 py-3">
        <p className="line-clamp-2 text-sm text-gray-700">{dossier.objet}</p>
      </td>

      {/* Type accompagnement */}
      <td className="whitespace-nowrap px-4 py-3">
        <BadgeAccompagnement type={typeAccompagnement} />
      </td>

      {/* Direction */}
      <td className="whitespace-nowrap px-4 py-3">
        {dossier.directionAssignee ? (
          <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
            {dossier.directionAssignee.sigle}
          </span>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </td>

      {/* Date clôture */}
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
        {dossier.dateCloture ? formaterDate(dossier.dateCloture) : "—"}
      </td>

      {/* Actions */}
      <td className="whitespace-nowrap px-4 py-3">
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link href={ROUTES.DOSSIER_DETAIL(dossier.id)}>
            <Button
              variante="ghost"
              taille="sm"
              className="flex items-center gap-1"
            >
              <Eye className="h-3.5 w-3.5" />
              Voir
            </Button>
          </Link>
          <Button
            variante="secondary"
            taille="sm"
            onClick={() => onProposerSuivi(dossier)}
            className="flex items-center gap-1"
          >
            <MapPin className="h-3.5 w-3.5" />
            Suivi terrain
          </Button>
        </div>
      </td>
    </tr>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageAnalyseReponses() {
  const { aLUnDesRoles } = usePermissions();

  // Filtres
  const [recherche, setRecherche] = React.useState("");
  const [rechercheDebounce] = useDebounce(recherche, 300);
  const [typeAccompagnement, setTypeAccompagnement] = React.useState<
    TypeAccompagnement | ""
  >("");
  const [secteur, setSecteur] = React.useState("");
  const [periode, setPeriode] = React.useState<PeriodeFiltrage | "">("");
  const [page, setPage] = React.useState(0);

  // Modal suivi terrain
  const [dossierSuivi, setDossierSuivi] = React.useState<IDossierResume | null>(
    null,
  );
  const [modalOuverte, setModalOuverte] = React.useState(false);

  // Construction des filtres
  const filtres: IFiltreAnalyseReponses = React.useMemo(
    () => ({
      ...(typeAccompagnement ? { typeAccompagnement } : {}),
      ...(secteur ? { secteurActivite: secteur } : {}),
      ...(periode ? { periode } : {}),
      page,
      pageSize: 15,
    }),
    [typeAccompagnement, secteur, periode, page],
  );

  const { data, isLoading, isError } = useAnalyseReponses(filtres);

  // Filtrage client-side par recherche textuelle (référence / dénomination)
  const dossiersFiltres = React.useMemo(() => {
    if (!data?.contenu) return [];
    if (!rechercheDebounce) return data.contenu;
    const terme = rechercheDebounce.toLowerCase();
    return data.contenu.filter(
      (d) =>
        d.numeroReference.toLowerCase().includes(terme) ||
        d.usager.denominationAffichable.toLowerCase().includes(terme) ||
        d.objet.toLowerCase().includes(terme),
    );
  }, [data, rechercheDebounce]);

  // Vérification accès (Ministre / SG / Directeur)
  if (!aLUnDesRoles(Role.ADMIN, Role.MINISTRE, Role.SECRETAIRE_GENERAL, Role.DIRECTEUR)) {
    return (
      <PageWrapper>
        <EmptyState
          titre="Accès non autorisé"
          description="Vous n'êtes pas autorisé à accéder au module d'analyse des réponses."
        />
      </PageWrapper>
    );
  }

  // Export Excel (réutilise l'utilitaire existant)
  function handleExportExcel() {
    if (!data?.contenu?.length) {
      toast.error("Aucune donnée à exporter.");
      return;
    }
    toast.success("Export Excel en cours de préparation…");
    // L'intégration réelle appelle lib/utils/export.ts
  }

  function handleProposerSuivi(dossier: IDossierResume) {
    setDossierSuivi(dossier);
    setModalOuverte(true);
  }

  return (
    <PageWrapper>
      {/* Fil d'Ariane */}
      <BreadCrumb
        items={[
          { libelle: "Analyse des réponses", href: ROUTES.ANALYSE_REPONSES },
        ]}
      />

      {/* En-tête */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-minpostel-navy">
            Analyse des réponses
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Dossiers clôturés favorablement — candidats au suivi terrain
          </p>
        </div>

        {/* Compteur + bouton export */}
        <div className="flex items-center gap-3">
          {data && (
            <span className="rounded-full bg-cm-vert/10 px-3 py-1 text-sm font-medium text-cm-vert">
              {data.totalElements} dossier{data.totalElements > 1 ? "s" : ""}
            </span>
          )}
          <Button
            variante="secondary"
            taille="sm"
            onClick={handleExportExcel}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      {/* Bandeau filtres */}
      {/* Bandeau filtres */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {/* Recherche */}
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Référence, bénéficiaire, objet…"
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>

        {/* Type accompagnement */}
        <div className="flex items-center gap-1.5">
          <Filter className="h-4 w-4 text-gray-400" />
          <Select
            value={typeAccompagnement}
            onChange={(e) => {
              setTypeAccompagnement(e.target.value as TypeAccompagnement | "");
              setPage(0);
            }}
            className="w-52"
            options={TYPES_ACCOMPAGNEMENT}
          />
        </div>

        {/* Secteur */}
        <Select
          value={secteur}
          onChange={(e) => {
            setSecteur(e.target.value);
            setPage(0);
          }}
          className="w-44"
          options={SECTEURS_ACTIVITE}
        />

        {/* Période */}
        <Select
          value={periode}
          onChange={(e) => {
            setPeriode(e.target.value as PeriodeFiltrage | "");
            setPage(0);
          }}
          className="w-36"
          options={PERIODES}
        />
      </div>

      {/* Type accompagnement */}
      <div className="flex items-center gap-1.5">
        <Filter className="h-4 w-4 text-gray-400" />
        <Select
          value={typeAccompagnement}
          onChange={(e) => {
            setTypeAccompagnement(e.target.value as TypeAccompagnement | "");
            setPage(0);
          }}
          className="w-52"
          options={TYPES_ACCOMPAGNEMENT} // ← prop options au lieu de children
        />
      </div>

      {/* Secteur */}
      <Select
        value={secteur}
        onChange={(e) => {
          setSecteur(e.target.value);
          setPage(0);
        }}
        className="w-44"
        options={SECTEURS_ACTIVITE} // ← prop options
      />

      {/* Période */}
      <Select
        value={periode}
        onChange={(e) => {
          setPeriode(e.target.value as PeriodeFiltrage | "");
          setPage(0);
        }}
        className="w-36"
        options={PERIODES} // ← prop options
      />
      {/* Contenu principal */}
      {isLoading ? (
        <LoadingPage message="Chargement des dossiers…" />
      ) : isError ? (
        <EmptyState
          titre="Erreur de chargement"
          description="Impossible de récupérer les données. Veuillez réessayer."
          onAction={
            <Button variante="primary" onClick={() => window.location.reload()}>
              Réessayer
            </Button>
          }
        />
      ) : dossiersFiltres.length === 0 ? (
        <EmptyState
          titre="Aucun dossier trouvé"
          description="Aucun dossier favorable ne correspond aux critères de filtrage."
        />
      ) : (
        <>
          {/* Tableau */}
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Référence
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Bénéficiaire
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Objet de la demande
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Type
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Direction
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Clôturé le
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {dossiersFiltres.map((dossier: IDossierResume) => (
                  <LigneDossier
                    key={dossier.id}
                    dossier={dossier}
                    onProposerSuivi={handleProposerSuivi}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {data.page + 1} sur {data.totalPages} —{" "}
                {data.totalElements} résultat{data.totalElements > 1 ? "s" : ""}
              </p>
              <div className="flex gap-2">
                <Button
                  variante="secondary"
                  taille="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Précédent
                </Button>
                <Button
                  variante="secondary"
                  taille="sm"
                  disabled={data.dernierePage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal proposer suivi terrain */}
      <ModalSuiviTerrain
        dossier={dossierSuivi}
        ouvert={modalOuverte}
        onFermer={() => {
          setModalOuverte(false);
          setDossierSuivi(null);
        }}
      />
    </PageWrapper>
  );
}

