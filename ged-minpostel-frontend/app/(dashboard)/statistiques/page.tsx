// ============================================================
// Page : Statistiques
// CHEMIN : app/(dashboard)/statistiques/page.tsx
// GED-MINPOSTEL — Tableaux de bord analytiques
//
// Accessible à tous les rôles internes (RBAC via usePermissions).
// Certains graphiques avancés (classement directions) sont réservés
// aux rôles MINISTRE / SG / DIRECTEUR / ADMIN.
//
// Structure :
//   1. Barre de filtres (période, granularité)
//   2. Grille KPI (4 cartes)
//   3. Grille graphiques :
//      - Évolution temporelle (large)
//      - Répartition par statut (PieChart)
//      - Classement directions (BarChart horizontal) — rôles avancés
// ============================================================

"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Calendar, RefreshCw, Download } from "lucide-react";
import {
  FolderOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Users,
  Award,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { KpiCard } from "@/components/statistiques/KpiCard";
import { EvolutionTemporelleChart } from "@/components/statistiques/EvolutionTemporelleChart";
import { DossiersParStatutChart } from "@/components/statistiques/DossiersParStatutChart";
import { ClassementDirectionsChart } from "@/components/statistiques/ClassementDirectionsChart";
import { ExportButton } from "@/components/shared/ExportButton";

import {
  getKpiTableauDeBord,
  getEvolutionTemporelle,
  getRepartitionTypeUsager,
  getRepartitionStatuts,
  getClassementDirections,
} from "@/lib/api/statistiques.api";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { formaterPourcentage } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import type { IFiltreStatistiques } from "@/lib/types";

// ----------------------------------------------------------
// Granularités disponibles pour les filtres
// ----------------------------------------------------------

const GRANULARITES: {
  val: IFiltreStatistiques["granularite"];
  label: string;
}[] = [
  { val: "SEMAINE", label: "Par semaine" },
  { val: "MOIS", label: "Par mois" },
  { val: "ANNEE", label: "Par année" },
];

// ----------------------------------------------------------
// Sous-composant : En-tête de section graphique
// ----------------------------------------------------------

function TitreSection({
  titre,
  sousTitre,
  className,
}: {
  titre: string;
  sousTitre?: string;
  className?: string;
}) {
  return (
    <div className={cn("px-5 pt-4 pb-3 border-b border-slate-100", className)}>
      <h2 className="text-sm font-semibold text-minpostel-navy">{titre}</h2>
      {sousTitre && (
        <p className="text-xs text-slate-400 mt-0.5">{sousTitre}</p>
      )}
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageStatistiques() {
  const { peutFaire, estAdmin, estMinistre, estSG, estDirecteur } =
    usePermissions();

  // Seuls les rôles avancés voient le classement des directions
  const voitClassementDirections =
    estAdmin || estMinistre || estSG || estDirecteur;

  // ----------------------------------------------------------
  // État des filtres
  // ----------------------------------------------------------

  const [filtres, setFiltres] = useState<IFiltreStatistiques>({
    granularite: "MOIS",
  });

  // ----------------------------------------------------------
  // Requêtes TanStack Query
  // ----------------------------------------------------------

  const {
    data: kpi,
    isLoading: kpiChargement,
    refetch: refetchKpi,
  } = useQuery({
    queryKey: ["statistiques", "kpi"],
    queryFn: getKpiTableauDeBord,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: evolution = [], isLoading: evolutionChargement } = useQuery({
    queryKey: ["statistiques", "evolution", filtres],
    queryFn: () => getEvolutionTemporelle(filtres),
    enabled: peutFaire("voir_stats_complets"),
    staleTime: 5 * 60 * 1000,
  });

  const { data: repartitionStatuts = [], isLoading: statutsChargement } =
    useQuery({
      queryKey: ["statistiques", "repartition-statuts"],
      queryFn: getRepartitionStatuts,
      staleTime: 5 * 60 * 1000,
    });

  const { data: classementDirections = [], isLoading: classementChargement } =
    useQuery({
      queryKey: ["statistiques", "classement-directions", filtres],
      queryFn: () => getClassementDirections(filtres),
      enabled: voitClassementDirections,
      staleTime: 5 * 60 * 1000,
    });

  // ----------------------------------------------------------
  // Rafraîchissement global
  // ----------------------------------------------------------

  const [rafraichissement, setRafraichissement] = useState(false);

  const handleRafraichir = async () => {
    setRafraichissement(true);
    await refetchKpi();
    setTimeout(() => setRafraichissement(false), 800);
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <PageWrapper
      titre="Statistiques et Reporting"
      sousTitre="Indicateurs de performance de l'activité documentaire MINPOSTEL"
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Tableau de bord", href: ROUTES.TABLEAU_DE_BORD },
            { libelle: "Statistiques" },
          ]}
        />
      }
      actions={
        <div className="flex items-center gap-2">
          {/* Bouton rafraîchir */}
          <button
            onClick={handleRafraichir}
            disabled={rafraichissement}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
              "text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", rafraichissement && "animate-spin")}
            />
            Actualiser
          </button>

          {/* Export */}
          <ExportButton
            label="Exporter"
            formats={["xlsx", "pdf"]}
            onExport={(format) => {
              // À brancher sur l'API d'export statistiques
              console.log("[GED-MINPOSTEL] Export statistiques :", format);
            }}
          />
        </div>
      }
    >
      <div className="space-y-6">
        {/* ── 1. Barre de filtres ── */}
        <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs font-medium text-slate-500 shrink-0">
            Granularité :
          </span>

          <div className="flex gap-1">
            {GRANULARITES.map(({ val, label }) => (
              <button
                key={val}
                onClick={() =>
                  setFiltres((prev) => ({ ...prev, granularite: val }))
                }
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
                  filtres.granularite === val
                    ? "bg-minpostel-navy text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Note RBAC */}
          {!peutFaire("voir_stats_complets") && (
            <p className="text-[10px] text-slate-400 ml-auto">
              Certains indicateurs nécessitent des droits avancés.
            </p>
          )}
        </div>

        {/* ── 2. Grille KPI ── */}
        <section aria-label="Indicateurs clés de performance">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              titre="Total dossiers"
              valeur={kpi?.totalDossiers ?? 0}
              sousTitre={`${kpi?.dossiersCeMois ?? 0} enregistrés ce mois`}
              icone={FolderOpen}
              couleurAccent="#1A4A8A"
              chargement={kpiChargement}
            />
            <KpiCard
              titre="En cours de traitement"
              valeur={kpi?.dossiersEnCours ?? 0}
              sousTitre="Dans le circuit documentaire"
              icone={Clock}
              couleurAccent="#FCD116"
              chargement={kpiChargement}
            />
            <KpiCard
              titre="Taux de réponse favorable"
              valeur={formaterPourcentage(kpi?.tauxReponseFavorable ?? 0)}
              sousTitre={`${kpi?.dossiersClotures ?? 0} dossiers clôturés`}
              icone={Award}
              couleurAccent="#007A5E"
              chargement={kpiChargement}
            />
            <KpiCard
              titre="Délai moyen de traitement"
              valeur={`${kpi?.delaiMoyenTraitementJours?.toFixed(1) ?? "—"} j`}
              sousTitre={
                (kpi?.dossiersEnRetard ?? 0) > 0
                  ? `${kpi?.dossiersEnRetard} dossier(s) en retard`
                  : "Tous les dossiers dans les délais"
              }
              icone={
                (kpi?.dossiersEnRetard ?? 0) > 0 ? AlertTriangle : CheckCircle2
              }
              couleurAccent={
                (kpi?.dossiersEnRetard ?? 0) > 0 ? "#CE1126" : "#007A5E"
              }
              chargement={kpiChargement}
            />
          </div>
        </section>

        {/* ── 3. Graphiques ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Évolution temporelle — large (2/3) */}
          {peutFaire("voir_stats_complets") && (
            <section
              className="lg:col-span-2 card overflow-hidden"
              aria-label="Évolution temporelle des dossiers"
            >
              <TitreSection
                titre="Évolution temporelle"
                sousTitre="Dossiers enregistrés, clôturés et favorables par période"
              />
              <div className="p-5">
                <EvolutionTemporelleChart
                  donnees={evolution}
                  chargement={evolutionChargement}
                />
              </div>
            </section>
          )}

          {/* Répartition par statut — colonne (1/3) */}
          <section
            className={cn(
              "card overflow-hidden",
              !peutFaire("voir_stats_complets") && "lg:col-span-1",
            )}
            aria-label="Répartition des dossiers par statut"
          >
            <TitreSection
              titre="Répartition par statut"
              sousTitre="Distribution actuelle du portefeuille"
            />
            <div className="p-5">
              <DossiersParStatutChart
                donnees={repartitionStatuts}
                chargement={statutsChargement}
              />
            </div>
          </section>

          {/* Classement directions — pleine largeur, rôles avancés uniquement */}
          {voitClassementDirections && (
            <section
              className="lg:col-span-3 card overflow-hidden"
              aria-label="Classement des directions par volume de dossiers"
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-minpostel-navy">
                    Classement des directions
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Volume traité et taux favorable par direction (couleur =
                    performance)
                  </p>
                </div>

                {/* Indicateur RBAC */}
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <BarChart3 className="w-3 h-3" />
                  Réservé aux responsables
                </div>
              </div>
              <div className="p-5">
                <ClassementDirectionsChart
                  donnees={classementDirections}
                  chargement={classementChargement}
                />
              </div>
            </section>
          )}
        </div>

        {/* ── 4. Note de bas de page ── */}
        <p className="text-[10px] text-slate-400 text-center pb-2">
          Données actualisées toutes les 5 minutes — Source : GED-MINPOSTEL API
          · Ministère des Postes et Télécommunications du Cameroun
        </p>
      </div>
    </PageWrapper>
  );
}
