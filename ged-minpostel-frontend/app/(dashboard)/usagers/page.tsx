// ============================================================
// Page : Référentiel des usagers
// CHEMIN : app/(dashboard)/usagers/page.tsx
// GED-MINPOSTEL — Liste et recherche des usagers enregistrés
//
// Rôles autorisés : COURRIER_CENTRAL, ADMIN, MINISTRE, SG, DIRECTEUR
// Fonctionnalités :
//   - Tableau paginé avec recherche et filtre par type
//   - Accès à la fiche détaillée de chaque usager
//   - Bouton "Nouvel usager" (RBAC : COURRIER_CENTRAL, ADMIN)
// ============================================================

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "use-debounce";
import {
  Search,
  Plus,
  Building2,
  User,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { getUsagers } from "@/lib/api/usagers.api";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { TypeUsager } from "@/lib/types";
import { formaterDate } from "@/lib/utils/formatters";
import type { IUsager } from "@/lib/types";

// ----------------------------------------------------------
// Options de filtre type d'usager
// ----------------------------------------------------------

const OPTIONS_TYPE = [
  { valeur: "", libelle: "Tous les types" },
  { valeur: TypeUsager.ENTREPRISE, libelle: "Entreprise" },
  { valeur: TypeUsager.STARTUP, libelle: "Start-up" },
  { valeur: TypeUsager.PARTICULIER, libelle: "Particulier" },
  { valeur: TypeUsager.AUTRE, libelle: "Autre" },
];

const PAGE_SIZE = 15;

// ----------------------------------------------------------
// Badge type d'usager
// ----------------------------------------------------------

function BadgeTypeUsager({ type }: { type: TypeUsager }) {
  const config: Record<TypeUsager, { libelle: string; classes: string }> = {
    [TypeUsager.ENTREPRISE]: {
      libelle: "Entreprise",
      classes: "bg-blue-50 text-blue-700 border-blue-100",
    },
    [TypeUsager.STARTUP]: {
      libelle: "Start-up",
      classes: "bg-purple-50 text-purple-700 border-purple-100",
    },
    [TypeUsager.PARTICULIER]: {
      libelle: "Particulier",
      classes: "bg-slate-50 text-slate-600 border-slate-200",
    },
    [TypeUsager.AUTRE]: {
      libelle: "Autre",
      classes: "bg-amber-50 text-amber-700 border-amber-100",
    },
  };

  const { libelle, classes } = config[type] ?? {
    libelle: type,
    classes: "bg-slate-50 text-slate-500 border-slate-100",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${classes}`}
    >
      {libelle}
    </span>
  );
}

// ----------------------------------------------------------
// Skeleton d'une ligne
// ----------------------------------------------------------

function SkeletonLigne() {
  return (
    <tr className="border-b border-slate-50">
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-32 rounded" />
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <div className="skeleton h-5 w-20 rounded-full" />
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="skeleton h-4 w-28 rounded" />
      </td>
      <td className="px-4 py-3 hidden xl:table-cell">
        <div className="skeleton h-4 w-36 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-8 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="skeleton h-4 w-4 rounded" />
      </td>
    </tr>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageUsagers() {
  const router = useRouter();
  const { peutFaire } = usePermissions();

  // États des filtres
  const [recherche, setRecherche] = React.useState("");
  const [typeFiltre, setTypeFiltre] = React.useState("");
  const [page, setPage] = React.useState(0);

  // Debounce de la recherche (300ms — connexion limitée Cameroun)
  const [rechercheDebounce] = useDebounce(recherche, 300);

  // Remise à la page 0 lors d'un changement de filtre
  React.useEffect(() => {
    setPage(0);
  }, [rechercheDebounce, typeFiltre]);

  // Appel API
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: [
      "usagers",
      "list",
      {
        recherche: rechercheDebounce,
        typeUsager: typeFiltre,
        page,
        pageSize: PAGE_SIZE,
      },
    ],
    queryFn: () =>
      getUsagers({
        recherche: rechercheDebounce || undefined,
        typeUsager: typeFiltre || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    staleTime: 60 * 1000,
  });

  const usagers: IUsager[] = data?.contenu ?? [];
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;

  if (isLoading && page === 0 && !rechercheDebounce && !typeFiltre) {
    return <LoadingPage message="Chargement des usagers…" />;
  }

  return (
    <PageWrapper
      titre="Référentiel usagers"
      sousTitre={`${totalElements} usager${totalElements > 1 ? "s" : ""} enregistré${totalElements > 1 ? "s" : ""}`}
      breadcrumb={<BreadCrumb items={[{ libelle: "Usagers" }]} />}
      actions={
        peutFaire("enregistrer_dossier") ? (
          <Button
            variante="primary"
            taille="sm"
            iconeGauche={<Plus className="w-4 h-4" />}
            onClick={() => router.push(ROUTES.DOSSIER_NOUVEAU)}
          >
            Nouveau dossier
          </Button>
        ) : undefined
      }
    >
      <div className="card overflow-hidden">
        {/* ── Barre d'outils ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-4 py-3 border-b border-slate-100">
          {/* Recherche */}
          <div className="relative flex-1 w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="search"
              placeholder="Rechercher un usager…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="input-field pl-9 text-sm"
              aria-label="Rechercher un usager"
            />
          </div>

          {/* Filtre type */}
          <select
            value={typeFiltre}
            onChange={(e) => setTypeFiltre(e.target.value)}
            className="input-field text-sm w-full sm:w-auto"
            aria-label="Filtrer par type d'usager"
          >
            {OPTIONS_TYPE.map((o) => (
              <option key={o.valeur} value={o.valeur}>
                {o.libelle}
              </option>
            ))}
          </select>

          {/* Actualiser */}
          <Button
            variante="ghost"
            taille="sm"
            onClick={() => refetch()}
            chargement={isFetching && !isLoading}
            iconeGauche={<RefreshCw className="w-4 h-4" />}
            aria-label="Actualiser"
          />
        </div>

        {/* ── Tableau ── */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm" aria-label="Liste des usagers">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Dénomination
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden md:table-cell">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">
                  Contact
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide hidden xl:table-cell">
                  Secteur
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Dossiers
                </th>
                <th className="px-4 py-3 w-8" aria-hidden="true" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {/* Skeleton pendant chargement */}
              {isLoading &&
                Array.from({ length: 8 }).map((_, i) => (
                  <SkeletonLigne key={i} />
                ))}

              {/* Erreur */}
              {isError && !isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <p className="text-sm text-cm-rouge">
                      Impossible de charger les usagers. Veuillez actualiser.
                    </p>
                  </td>
                </tr>
              )}

              {/* Données */}
              {!isLoading &&
                !isError &&
                usagers.map((usager) => (
                  <tr
                    key={usager.id}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    onClick={() => router.push(ROUTES.USAGER_DETAIL(usager.id))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        router.push(ROUTES.USAGER_DETAIL(usager.id));
                      }
                    }}
                    aria-label={`Ouvrir la fiche de ${usager.denominationAffichable}`}
                  >
                    {/* Dénomination */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-minpostel-blue/10 flex items-center justify-center shrink-0">
                          {usager.typeUsager === TypeUsager.PARTICULIER ? (
                            <User className="w-3.5 h-3.5 text-minpostel-blue" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-minpostel-blue" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 text-sm leading-tight">
                            {usager.denominationAffichable}
                          </p>
                          {usager.numImmatriculation && (
                            <p className="text-xs text-slate-400 font-mono">
                              {usager.numImmatriculation}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Type */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <BadgeTypeUsager type={usager.typeUsager} />
                    </td>

                    {/* Contact */}
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <p className="text-sm text-slate-600">
                        {usager.telephone}
                      </p>
                      {usager.email && (
                        <p className="text-xs text-slate-400 truncate max-w-[180px]">
                          {usager.email}
                        </p>
                      )}
                    </td>

                    {/* Secteur */}
                    <td className="px-4 py-3 hidden xl:table-cell">
                      <p className="text-sm text-slate-600 truncate max-w-[200px]">
                        {usager.secteurActivite ?? "—"}
                      </p>
                    </td>

                    {/* Nombre de dossiers */}
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-minpostel-blue/10 text-xs font-semibold text-minpostel-blue">
                        {usager.nombreDossiers ?? 0}
                      </span>
                    </td>

                    {/* Flèche */}
                    <td className="px-4 py-3 text-slate-300">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))}

              {/* État vide */}
              {!isLoading && !isError && usagers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12">
                    <EmptyState
                      titre="Aucun usager trouvé"
                      description={
                        recherche
                          ? `Aucun résultat pour "${recherche}".`
                          : "Aucun usager enregistré dans le référentiel."
                      }
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-slate-500">
              Page {page + 1} sur {totalPages} — {totalElements} usager
              {totalElements > 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variante="outline"
                taille="sm"
                iconeGauche={<ChevronLeft className="w-4 h-4" />}
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Précédent
              </Button>
              <Button
                variante="outline"
                taille="sm"
                iconeDroite={<ChevronRight className="w-4 h-4" />}
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
