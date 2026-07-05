// ============================================================
// Page : Liste des dossiers
// CHEMIN : app/(dashboard)/dossiers/page.tsx
// GED-MINPOSTEL — Tableau de bord principal des dossiers
//
// Rôles : Tous les agents authentifiés (filtrage RBAC appliqué
//         au niveau de DossierTable via usePermissions)
//
// Fonctionnalités :
//   - Tableau paginé + filtres (statut, type demande, recherche)
//   - Bouton "Nouveau dossier" conditionné par RBAC
//   - Statistiques rapides en en-tête (KPI mini)
// ============================================================

"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Clock, CheckCircle2, AlertTriangle } from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { DossierTable } from "@/components/dossiers/DossierTable";
import { getKpiTableauDeBord } from "@/lib/api/statistiques.api";

// ----------------------------------------------------------
// Sous-composant : Mini-KPI en tête de page
// ----------------------------------------------------------

interface IMiniKpiProps {
  icone: React.ComponentType<{ className?: string }>;
  couleurIcone: string;
  couleurBg: string;
  libelle: string;
  valeur: number | string;
  chargement?: boolean;
}

function MiniKpi({
  icone: Icone,
  couleurIcone,
  couleurBg,
  libelle,
  valeur,
  chargement,
}: IMiniKpiProps) {
  return (
    <div className="flex items-center gap-3 bg-white rounded-xl border border-slate-100 px-4 py-3 shadow-sm">
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${couleurBg}`}
      >
        <Icone className={`w-4 h-4 ${couleurIcone}`} />
      </div>
      <div className="min-w-0">
        {chargement ? (
          <>
            <div className="skeleton h-5 w-8 rounded mb-1" />
            <div className="skeleton h-3 w-20 rounded" />
          </>
        ) : (
          <>
            <p className="text-lg font-bold text-slate-800 leading-tight">
              {valeur}
            </p>
            <p className="text-xs text-slate-500 truncate">{libelle}</p>
          </>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageDossiers() {
  // Chargement des KPI en en-tête
  const { data: kpi, isLoading: kpiChargement } = useQuery({
    queryKey: ["statistiques", "kpi"],
    queryFn: getKpiTableauDeBord,
    staleTime: 2 * 60 * 1000, // 2 minutes — ne recharge pas à chaque navigation
  });

  return (
    <PageWrapper
      titre="Dossiers"
      sousTitre="Gestion des courriers et demandes usagers"
      breadcrumb={<BreadCrumb items={[{ libelle: "Dossiers" }]} />}
    >
      {/* ── Bande KPI mini ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <MiniKpi
          icone={FileText}
          couleurIcone="text-minpostel-blue"
          couleurBg="bg-minpostel-blue/10"
          libelle="Total dossiers"
          valeur={kpi?.totalDossiers ?? 0}
          chargement={kpiChargement}
        />
        <MiniKpi
          icone={Clock}
          couleurIcone="text-cm-jaune"
          couleurBg="bg-cm-jaune/20"
          libelle="En cours"
          valeur={kpi?.dossiersEnCours ?? 0}
          chargement={kpiChargement}
        />
        <MiniKpi
          icone={CheckCircle2}
          couleurIcone="text-cm-vert"
          couleurBg="bg-cm-vert/10"
          libelle="Clôturés"
          valeur={kpi?.dossiersClotures ?? 0}
          chargement={kpiChargement}
        />
        <MiniKpi
          icone={AlertTriangle}
          couleurIcone="text-cm-rouge"
          couleurBg="bg-cm-rouge/10"
          libelle="En retard"
          valeur={kpi?.dossiersEnRetard ?? 0}
          chargement={kpiChargement}
        />
      </div>

      {/* ── Tableau principal ── */}
      <DossierTable />
    </PageWrapper>
  );
}
