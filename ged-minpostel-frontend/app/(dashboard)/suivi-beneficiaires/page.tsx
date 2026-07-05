// ============================================================
// Page : Suivi des Bénéficiaires
// CHEMIN : app/(dashboard)/suivi-beneficiaires/page.tsx
// GED-MINPOSTEL — Suivi terrain des entreprises bénéficiaires
// Accès : Admin, Ministre, Secrétaire Général, Directeurs
// ============================================================

"use client";

import * as React from "react";
import {
  MapPin,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  User,
  Eye,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { useDebounce } from "use-debounce";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  useSuivisTerrain,
  useMettreAJourSuivi,
} from "@/lib/hooks/useAnalyseReponses";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { formaterDate } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import type { ISuiviTerrain } from "@/lib/types";
import type { IFiltreSuiviTerrain } from "@/lib/api/suivi-terrain.api";
import { Role } from "@/lib/types";
// ----------------------------------------------------------
// Types locaux
// ----------------------------------------------------------

type StatutSuivi = ISuiviTerrain["statutSuivi"];

// ----------------------------------------------------------
// Métadonnées des statuts de suivi
// ----------------------------------------------------------

const STATUT_SUIVI_META: Record<
  StatutSuivi,
  {
    libelle: string;
    couleur: string;
    icone: React.ComponentType<{ className?: string }>;
  }
> = {
  A_PLANIFIER: {
    libelle: "À planifier",
    couleur: "bg-gray-100 text-gray-600",
    icone: AlertCircle,
  },
  PLANIFIE: {
    libelle: "Planifié",
    couleur: "bg-blue-100 text-minpostel-blue",
    icone: Clock,
  },
  EFFECTUE: {
    libelle: "Effectué",
    couleur: "bg-green-100 text-cm-vert",
    icone: CheckCircle2,
  },
  ANNULE: {
    libelle: "Annulé",
    couleur: "bg-red-100 text-cm-rouge",
    icone: XCircle,
  },
};

const FILTRES_STATUT: { valeur: StatutSuivi | ""; libelle: string }[] = [
  { valeur: "", libelle: "Tous les statuts" },
  { valeur: "A_PLANIFIER", libelle: "À planifier" },
  { valeur: "PLANIFIE", libelle: "Planifié" },
  { valeur: "EFFECTUE", libelle: "Effectué" },
  { valeur: "ANNULE", libelle: "Annulé" },
];

const FILTRES_TYPE: {
  valeur: "INSTITUTIONNEL" | "BUDGETAIRE" | "";
  libelle: string;
}[] = [
  { valeur: "", libelle: "Tous types" },
  { valeur: "INSTITUTIONNEL", libelle: "Institutionnel" },
  { valeur: "BUDGETAIRE", libelle: "Budgétaire" },
];

// ----------------------------------------------------------
// Composant : Badge statut suivi
// ----------------------------------------------------------

function BadgeStatutSuivi({ statut }: { statut: StatutSuivi }) {
  const meta = STATUT_SUIVI_META[statut];
  const Icone = meta.icone;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        meta.couleur,
      )}
    >
      <Icone className="h-3 w-3" />
      {meta.libelle}
    </span>
  );
}

// ----------------------------------------------------------
// Composant : Carte de suivi (vue mobile-friendly)
// ----------------------------------------------------------

interface CarteSuiviProps {
  suivi: ISuiviTerrain;
  onMettreAJour: (suivi: ISuiviTerrain) => void;
}

function CarteSuivi({ suivi, onMettreAJour }: CarteSuiviProps) {
  return (
    <div className="group rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      {/* En-tête carte */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">
            {suivi.denominationUsager}
          </p>
          <p className="mt-0.5 font-mono text-xs text-minpostel-blue">
            {suivi.numeroReferenceDossier}
          </p>
        </div>
        <BadgeStatutSuivi statut={suivi.statutSuivi} />
      </div>

      {/* Détails */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {/* Type accompagnement */}
        <div>
          <p className="text-xs text-gray-400">Type</p>
          <p className="mt-0.5 font-medium text-gray-700">
            {suivi.typeAccompagnement === "INSTITUTIONNEL"
              ? "Institutionnel"
              : "Budgétaire"}
          </p>
        </div>

        {/* Agent responsable */}
        <div>
          <p className="text-xs text-gray-400">Agent responsable</p>
          <p className="mt-0.5 font-medium text-gray-700">
            {suivi.nomAgentMinpostel ?? (
              <span className="italic text-gray-400">Non désigné</span>
            )}
          </p>
        </div>

        {/* Date programmée */}
        <div>
          <p className="text-xs text-gray-400">Date programmée</p>
          <p className="mt-0.5 font-medium text-gray-700">
            {suivi.dateProgrammee ? (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-gray-400" />
                {formaterDate(suivi.dateProgrammee)}
              </span>
            ) : (
              <span className="italic text-gray-400">—</span>
            )}
          </p>
        </div>

        {/* Date effective */}
        <div>
          <p className="text-xs text-gray-400">Date effective</p>
          <p className="mt-0.5 font-medium text-gray-700">
            {suivi.dateEffective ? (
              <span className="flex items-center gap-1 text-cm-vert">
                <CheckCircle2 className="h-3 w-3" />
                {formaterDate(suivi.dateEffective)}
              </span>
            ) : (
              <span className="italic text-gray-400">—</span>
            )}
          </p>
        </div>
      </div>

      {/* Observations */}
      {suivi.observations && (
        <div className="mt-3 rounded-md bg-gray-50 p-2.5">
          <p className="text-xs text-gray-400">Observations</p>
          <p className="mt-0.5 text-xs text-gray-700 line-clamp-2">
            {suivi.observations}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <Link href={ROUTES.DOSSIER_DETAIL(suivi.idDossierOrigine)}>
          <Button
            variante="ghost"
            taille="sm"
            className="flex items-center gap-1.5"
          >
            <Eye className="h-3.5 w-3.5" />
            Voir le dossier
          </Button>
        </Link>
        {suivi.statutSuivi !== "EFFECTUE" && suivi.statutSuivi !== "ANNULE" && (
          <Button
            variante="secondary"
            taille="sm"
            onClick={() => onMettreAJour(suivi)}
            className="flex items-center gap-1.5"
          >
            <MapPin className="h-3.5 w-3.5" />
            Mettre à jour
          </Button>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant : Modal mise à jour statut suivi
// ----------------------------------------------------------

interface ModalMettreAJourProps {
  suivi: ISuiviTerrain | null;
  onFermer: () => void;
}

const TRANSITIONS_STATUT: Record<StatutSuivi, StatutSuivi[]> = {
  A_PLANIFIER: ["PLANIFIE", "ANNULE"],
  PLANIFIE: ["EFFECTUE", "ANNULE"],
  EFFECTUE: [],
  ANNULE: [],
};

function ModalMettreAJour({ suivi, onFermer }: ModalMettreAJourProps) {
  const { mutate: mettreAJour, isPending } = useMettreAJourSuivi();
  const [dateEffective, setDateEffective] = React.useState("");
  const [observations, setObservations] = React.useState("");
  const [nouveauStatut, setNouveauStatut] = React.useState<StatutSuivi | "">(
    "",
  );

  React.useEffect(() => {
    if (suivi) {
      setDateEffective("");
      setObservations(suivi.observations ?? "");
      setNouveauStatut("");
    }
  }, [suivi]);

  if (!suivi) return null;

  const transitionsPossibles = TRANSITIONS_STATUT[suivi.statutSuivi];

  function handleSoumettre(e: React.FormEvent) {
    e.preventDefault();
    if (!suivi) return;

    mettreAJour(
      {
        id: suivi.id,
        payload: {
          ...(dateEffective ? { dateProgrammee: dateEffective } : {}),
          ...(observations ? { observations } : {}),
        },
      },
      { onSuccess: () => onFermer() },
    );
  }

  if (!suivi) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onFermer}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-lg font-bold text-minpostel-navy">
          Mettre à jour le suivi
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {suivi.denominationUsager} — {suivi.numeroReferenceDossier}
        </p>

        <form onSubmit={handleSoumettre} className="mt-4 space-y-4">
          {/* Transitions de statut */}
          {transitionsPossibles.length > 0 && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Nouveau statut
              </label>
              <div className="flex flex-wrap gap-2">
                {transitionsPossibles.map((statut) => {
                  const meta = STATUT_SUIVI_META[statut];
                  const Icone = meta.icone;
                  return (
                    <button
                      key={statut}
                      type="button"
                      onClick={() => setNouveauStatut(statut)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                        nouveauStatut === statut
                          ? "border-minpostel-blue bg-minpostel-blue text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:border-minpostel-blue hover:text-minpostel-blue",
                      )}
                    >
                      <Icone className="h-3.5 w-3.5" />
                      {meta.libelle}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Date effective (si marqué EFFECTUE) */}
          {nouveauStatut === "EFFECTUE" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Date effective de la visite
              </label>
              <Input
                type="date"
                value={dateEffective}
                onChange={(e) => setDateEffective(e.target.value)}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>
          )}

          {/* Observations */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Observations / Compte rendu
            </label>
            <textarea
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-minpostel-blue focus:outline-none focus:ring-1 focus:ring-minpostel-blue"
              rows={4}
              placeholder="Résultats de la visite, points d'attention, suites à donner…"
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
            />
          </div>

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
              <CheckCircle2 className="h-4 w-4" />
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageSuiviBeneficiaires() {
  const { aLUnDesRoles } = usePermissions();

  // Filtres
  const [recherche, setRecherche] = React.useState("");
  const [rechercheDebounce] = useDebounce(recherche, 300);
  const [statutSuivi, setStatutSuivi] = React.useState<StatutSuivi | "">("");
  const [typeAccompagnement, setTypeAccompagnement] = React.useState<
    "INSTITUTIONNEL" | "BUDGETAIRE" | ""
  >("");
  const [page, setPage] = React.useState(0);

  // Modal
  const [suiviSelectionne, setSuiviSelectionne] =
    React.useState<ISuiviTerrain | null>(null);

  const filtres: IFiltreSuiviTerrain = React.useMemo(
    () => ({
      ...(statutSuivi ? { statutSuivi } : {}),
      ...(typeAccompagnement ? { typeAccompagnement } : {}),
      page,
      pageSize: 12,
    }),
    [statutSuivi, typeAccompagnement, page],
  );

  const { data, isLoading, isError } = useSuivisTerrain(filtres);

  // Recherche client-side sur dénomination / référence
  const suivisFiltres = React.useMemo(() => {
    if (!data?.contenu) return [];
    if (!rechercheDebounce) return data.contenu;
    const terme = rechercheDebounce.toLowerCase();
    return data.contenu.filter(
      (s) =>
        s.denominationUsager.toLowerCase().includes(terme) ||
        s.numeroReferenceDossier.toLowerCase().includes(terme) ||
        (s.nomAgentMinpostel ?? "").toLowerCase().includes(terme),
    );
  }, [data, rechercheDebounce]);

  // Calcul des compteurs par statut pour le tableau de bord rapide
  const compteurs = React.useMemo(() => {
    if (!data?.contenu) return null;
    const tous = data.contenu;
    return {
      aPlanifier: tous.filter((s) => s.statutSuivi === "A_PLANIFIER").length,
      planifie: tous.filter((s) => s.statutSuivi === "PLANIFIE").length,
      effectue: tous.filter((s) => s.statutSuivi === "EFFECTUE").length,
      annule: tous.filter((s) => s.statutSuivi === "ANNULE").length,
    };
  }, [data]);

  if (
    !aLUnDesRoles(
      Role.ADMIN,
      Role.MINISTRE,
      Role.SECRETAIRE_GENERAL,
      Role.DIRECTEUR,
    )
  ) {
    return (
      <PageWrapper>
        <EmptyState
          titre="Accès non autorisé"
          description="Vous n'êtes pas autorisé à accéder au module de suivi des bénéficiaires."
        />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* Fil d'Ariane */}
      <BreadCrumb
        items={[
          {
            libelle: "Suivi des bénéficiaires",
            href: ROUTES.SUIVI_BENEFICIAIRES,
          },
        ]}
      />

      {/* En-tête */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-minpostel-navy">
          Suivi des bénéficiaires
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Suivi terrain des entreprises et particuliers ayant obtenu une réponse
          favorable
        </p>
      </div>

      {/* KPI rapides */}
      {compteurs && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "À planifier",
              valeur: compteurs.aPlanifier,
              couleur: "border-l-4 border-gray-400",
              texte: "text-gray-600",
            },
            {
              label: "Planifiés",
              valeur: compteurs.planifie,
              couleur: "border-l-4 border-minpostel-blue",
              texte: "text-minpostel-blue",
            },
            {
              label: "Effectués",
              valeur: compteurs.effectue,
              couleur: "border-l-4 border-cm-vert",
              texte: "text-cm-vert",
            },
            {
              label: "Annulés",
              valeur: compteurs.annule,
              couleur: "border-l-4 border-cm-rouge",
              texte: "text-cm-rouge",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className={cn("rounded-lg bg-white p-4 shadow-sm", kpi.couleur)}
            >
              <p className={cn("text-2xl font-bold", kpi.texte)}>
                {kpi.valeur}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">{kpi.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filtres */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {/* Recherche */}
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Bénéficiaire, référence, agent…"
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>

        {/* Statut */}
        <div className="flex items-center gap-1.5">
          <Filter className="h-4 w-4 text-gray-400" />
          <Select
            value={statutSuivi}
            onChange={(e) => {
              setStatutSuivi(e.target.value as StatutSuivi | "");
              setPage(0);
            }}
            className="w-44"
            options={FILTRES_STATUT}
          />
        </div>

        {/* Type accompagnement */}
        <Select
          value={typeAccompagnement}
          onChange={(e) => {
            setTypeAccompagnement(
              e.target.value as "INSTITUTIONNEL" | "BUDGETAIRE" | "",
            );
            setPage(0);
          }}
          className="w-44"
          options={FILTRES_TYPE}
        />
      </div>

      {/* Contenu */}
      {isLoading ? (
        <LoadingPage message="Chargement des suivis…" />
      ) : isError ? (
        <EmptyState
          titre="Erreur de chargement"
          description="Impossible de récupérer les suivis terrain. Veuillez réessayer."
          action={
            <Button variante="primary" onClick={() => window.location.reload()}>
              Réessayer
            </Button>
          }
        />
      ) : suivisFiltres.length === 0 ? (
        <EmptyState
          titre="Aucun suivi trouvé"
          description="Aucun suivi terrain ne correspond aux critères sélectionnés."
          action={
            <Link href={ROUTES.ANALYSE_REPONSES}>
              <Button variante="primary">
                Accéder à l'analyse des réponses
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Grille de cartes */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suivisFiltres.map((suivi) => (
              <CarteSuivi
                key={suivi.id}
                suivi={suivi}
                onMettreAJour={(s) => setSuiviSelectionne(s)}
              />
            ))}
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {data.page + 1} sur {data.totalPages} —{" "}
                {data.totalElements} suivi{data.totalElements > 1 ? "s" : ""}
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

      {/* Modal mise à jour */}
      {suiviSelectionne && (
        <ModalMettreAJour
          suivi={suiviSelectionne}
          onFermer={() => setSuiviSelectionne(null)}
        />
      )}
    </PageWrapper>
  );
}
