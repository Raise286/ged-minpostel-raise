// ============================================================
// Composant : DossierTable
// CHEMIN    : components/dossiers/DossierTable.tsx
// GED-MINPOSTEL — Tableau paginé des dossiers avec filtres et recherche
//
// Fonctionnalités :
//   - Tableau responsive avec skeleton loader
//   - Filtres : statut, type de demande, recherche texte
//   - Pagination côté serveur
//   - Badge statut + indicateur délai dépassé
//   - Navigation vers le détail du dossier
//   - Bouton "Enregistrer" conditionné par RBAC
// ============================================================

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Filter,
  Plus,
  AlertTriangle,
  FolderOpen,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useDebounce } from "use-debounce";

import { BadgeStatut } from "@/components/ui/badge-statut";
import { DelaiBadge } from "@/components/shared/DelaiBadge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/ui/table";
import { useDossiers } from "@/lib/hooks/useDossier";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { StatutDossier, TypeDemande } from "@/lib/types";
import { formaterDateRelative } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import type { IFiltreDossiers } from "@/lib/types";

// ----------------------------------------------------------
// Options de filtrage
// ----------------------------------------------------------

const OPTIONS_STATUT: { valeur: string; libelle: string }[] = [
  { valeur: "", libelle: "Tous les statuts" },
  { valeur: StatutDossier.ENREG, libelle: "Enregistré" },
  { valeur: StatutDossier.TRANS_SM, libelle: "Transmis — Sec. Ministre" },
  { valeur: StatutDossier.CABINET, libelle: "Au Cabinet" },
  { valeur: StatutDossier.ATTRIB, libelle: "Direction attribuée" },
  { valeur: StatutDossier.EN_TRAITEMENT, libelle: "En traitement" },
  { valeur: StatutDossier.REPONSE_PRODUITE, libelle: "Réponse produite" },
  { valeur: StatutDossier.VALID_MINISTRE, libelle: "Validé par le Ministre" },
  { valeur: StatutDossier.REJETE_MINISTRE, libelle: "Rejeté par le Ministre" },
  { valeur: StatutDossier.CLOTURE_FAV, libelle: "Clôturé favorable" },
  { valeur: StatutDossier.CLOTURE_DEF, libelle: "Clôturé défavorable" },
];

const OPTIONS_TYPE: { valeur: string; libelle: string }[] = [
  { valeur: "", libelle: "Tous les types" },
  {
    valeur: TypeDemande.ACCOMPAGNEMENT_INSTITUTIONNEL,
    libelle: "Accompagnement institutionnel",
  },
  {
    valeur: TypeDemande.ACCOMPAGNEMENT_BUDGETAIRE,
    libelle: "Accompagnement budgétaire",
  },
  { valeur: TypeDemande.AUTRE, libelle: "Autre" },
];

const PAGE_SIZE = 20;

// ----------------------------------------------------------
// Skeleton d'une ligne de tableau
// ----------------------------------------------------------

function SkeletonLigne() {
  return (
    <tr className="border-b border-slate-50">
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-28 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-36 rounded" />
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <div className="skeleton h-4 w-48 rounded" />
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="skeleton h-5 w-24 rounded-full" />
      </td>
      <td className="px-4 py-3 hidden xl:table-cell">
        <div className="skeleton h-4 w-16 rounded" />
      </td>
      <td className="px-4 py-3 hidden xl:table-cell">
        <div className="skeleton h-4 w-20 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-4 rounded" />
      </td>
    </tr>
  );
}

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface DossierTableProps {
  /** Filtres initiaux (ex: forcer un statut depuis la sidebar) */
  filtresInitiaux?: IFiltreDossiers;
  /** Classe CSS optionnelle */
  className?: string;
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export function DossierTable({
  filtresInitiaux = {},
  className,
}: DossierTableProps) {
  const router = useRouter();
  const { peutFaire } = usePermissions();

  // État des filtres
  const [recherche, setRecherche] = React.useState(
    filtresInitiaux.recherche ?? "",
  );
  const [statutFiltre, setStatutFiltre] = React.useState(
    filtresInitiaux.statut ?? "",
  );
  const [typeFiltre, setTypeFiltre] = React.useState(
    filtresInitiaux.typeDemande ?? "",
  );
  const [page, setPage] = React.useState(0);
  const [filtresVisibles, setFiltresVisibles] = React.useState(false);

  // Debounce de la recherche (300ms — connexion Cameroun)
  const [rechercheDebounce] = useDebounce(recherche, 300);

  // Remise à la page 0 lors d'un changement de filtre
  React.useEffect(() => {
    setPage(0);
  }, [rechercheDebounce, statutFiltre, typeFiltre]);

  // Construction des filtres TanStack Query
  const filtres: IFiltreDossiers = React.useMemo(
    () => ({
      ...(rechercheDebounce ? { recherche: rechercheDebounce } : {}),
      ...(statutFiltre ? { statut: statutFiltre as StatutDossier } : {}),
      ...(typeFiltre ? { typeDemande: typeFiltre as TypeDemande } : {}),
      page,
      pageSize: PAGE_SIZE,
    }),
    [rechercheDebounce, statutFiltre, typeFiltre, page],
  );

  // Appel API
  const { data, isLoading, isError, refetch, isFetching } =
    useDossiers(filtres);

  const dossiers = data?.contenu ?? [];
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <div className={cn("card overflow-hidden", className)}>
      {/* ── Barre d'outils ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-4 py-3 border-b border-slate-100">
        {/* Champ de recherche */}
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Rechercher par référence, usager, objet…"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="input-field pl-9 text-sm"
            aria-label="Rechercher un dossier"
          />
        </div>

        {/* Boutons droite */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Toggle filtres avancés */}
          <Button
            variante="ghost"
            taille="sm"
            iconeGauche={<Filter className="w-4 h-4" />}
            onClick={() => setFiltresVisibles(!filtresVisibles)}
            className={filtresVisibles ? "bg-slate-100" : ""}
            aria-expanded={filtresVisibles}
          >
            Filtres
            {(statutFiltre || typeFiltre) && (
              <span className="ml-1 w-2 h-2 rounded-full bg-cm-vert inline-block" />
            )}
          </Button>

          {/* Actualiser */}
          <Button
            variante="ghost"
            taille="sm"
            onClick={() => refetch()}
            chargement={isFetching && !isLoading}
            iconeGauche={<RefreshCw className="w-4 h-4" />}
            aria-label="Actualiser la liste"
          />

          {/* Nouveau dossier — RBAC */}
          {peutFaire("enregistrer_dossier") && (
            <Button
              variante="primary"
              taille="sm"
              iconeGauche={<Plus className="w-4 h-4" />}
              onClick={() => router.push(ROUTES.DOSSIER_NOUVEAU)}
            >
              Nouveau
            </Button>
          )}
        </div>
      </div>

      {/* ── Filtres avancés (accordéon) ── */}
      {filtresVisibles && (
        <div className="flex flex-wrap gap-3 px-4 py-3 bg-slate-50 border-b border-slate-100 animate-fade-in">
          {/* Filtre statut */}
          <div className="flex flex-col gap-1 min-w-[200px]">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Statut
            </label>
            <select
              value={statutFiltre}
              onChange={(e) => setStatutFiltre(e.target.value)}
              className="input-field text-sm py-1.5"
            >
              {OPTIONS_STATUT.map((o) => (
                <option key={o.valeur} value={o.valeur}>
                  {o.libelle}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre type de demande */}
          <div className="flex flex-col gap-1 min-w-[240px]">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Type de demande
            </label>
            <select
              value={typeFiltre}
              onChange={(e) => setTypeFiltre(e.target.value)}
              className="input-field text-sm py-1.5"
            >
              {OPTIONS_TYPE.map((o) => (
                <option key={o.valeur} value={o.valeur}>
                  {o.libelle}
                </option>
              ))}
            </select>
          </div>

          {/* Réinitialiser */}
          {(statutFiltre || typeFiltre || recherche) && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setStatutFiltre("");
                  setTypeFiltre("");
                  setRecherche("");
                }}
                className="text-xs text-cm-rouge hover:underline"
              >
                Effacer les filtres
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Tableau ── */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm" aria-label="Liste des dossiers">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                Référence
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Usager
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden md:table-cell">
                Objet
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">
                Statut
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden xl:table-cell">
                Délai
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden xl:table-cell whitespace-nowrap">
                Enregistré le
              </th>
              <th className="px-4 py-3 w-10" />
            </tr>
          </thead>

          <tbody>
            {/* Skeleton de chargement */}
            {isLoading &&
              Array.from({ length: 8 }).map((_, i) => (
                <SkeletonLigne key={i} />
              ))}

            {/* Erreur */}
            {isError && !isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-sm text-cm-rouge font-medium">
                    Impossible de charger les dossiers.
                  </p>
                  <button
                    onClick={() => refetch()}
                    className="mt-2 text-xs text-minpostel-blue hover:underline"
                  >
                    Réessayer
                  </button>
                </td>
              </tr>
            )}

            {/* État vide */}
            {!isLoading && !isError && dossiers.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12">
                  <EmptyState
                    icone={<FolderOpen className="w-10 h-10" />}
                    titre="Aucun dossier trouvé"
                    description={
                      rechercheDebounce || statutFiltre || typeFiltre
                        ? "Aucun dossier ne correspond aux critères de recherche."
                        : "Aucun dossier enregistré pour le moment."
                    }
                    action={
                      peutFaire("enregistrer_dossier") ? (
                        <Button
                          variante="primary"
                          taille="sm"
                          iconeGauche={<Plus className="w-4 h-4" />}
                          onClick={() => router.push(ROUTES.DOSSIER_NOUVEAU)}
                        >
                          Enregistrer un dossier
                        </Button>
                      ) : undefined
                    }
                  />
                </td>
              </tr>
            )}

            {/* Données */}
            {!isLoading &&
              !isError &&
              dossiers.map((dossier) => (
                <tr
                  key={dossier.id}
                  className={cn(
                    "border-b border-slate-50 hover:bg-slate-50 transition-colors group",
                    dossier.delaiDepasse && "bg-cm-rouge/[0.02]",
                  )}
                >
                  {/* Référence */}
                  <td className="px-4 py-3">
                    <Link
                      href={ROUTES.DOSSIER_DETAIL(dossier.id)}
                      className="ref-dossier text-xs font-medium text-minpostel-blue hover:underline focus-visible:outline-none"
                    >
                      {dossier.numeroReference}
                    </Link>
                  </td>

                  {/* Usager */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-slate-800 truncate max-w-[160px]">
                        {dossier.usager.denominationAffichable}
                      </span>
                      <span className="text-xs text-slate-400">
                        {dossier.usager.typeUsager}
                      </span>
                    </div>
                  </td>

                  {/* Objet */}
                  <td className="px-4 py-3 hidden md:table-cell">
                    <p
                      className="text-sm text-slate-600 truncate max-w-[280px]"
                      title={dossier.objet}
                    >
                      {dossier.objet}
                    </p>
                  </td>

                  {/* Statut */}
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <BadgeStatut statut={dossier.statutActuel} />
                  </td>

                  {/* Délai */}
                  <td className="px-4 py-3 hidden xl:table-cell">
                    {dossier.delaiDepasse ? (
                      <DelaiBadge
                        dateEnregistrement={dossier.dateEnregistrement}
                      />
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>

                  {/* Date */}
                  <td className="px-4 py-3 hidden xl:table-cell">
                    <span className="text-xs text-slate-500">
                      {formaterDateRelative(dossier.dateEnregistrement)}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {dossier.delaiDepasse && (
                        <AlertTriangle
                          className="w-4 h-4 text-cm-rouge shrink-0"
                          aria-label="Délai dépassé"
                        />
                      )}
                      <Link
                        href={ROUTES.DOSSIER_DETAIL(dossier.id)}
                        className={cn(
                          "p-1 rounded-lg text-slate-400 hover:text-minpostel-blue hover:bg-slate-100",
                          "transition-colors focus-visible:outline-none",
                          "opacity-0 group-hover:opacity-100",
                        )}
                        aria-label={`Voir le dossier ${dossier.numeroReference}`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <Pagination
          pageCourante={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={PAGE_SIZE}
          onChangerPage={setPage}
          chargement={isLoading || isFetching}
        />
      )}
    </div>
  );
}
