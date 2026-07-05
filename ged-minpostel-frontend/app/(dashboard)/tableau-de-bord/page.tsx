// CHEMIN : app/(dashboard)/tableau-de-bord/page.tsx
// ============================================================
// Page : Tableau de bord
// GED-MINPOSTEL — Vue d'ensemble de l'activité documentaire
//
// ⚠️  Correction Tailwind v4 :
//     Les classes dynamiques bg-${variable} / text-${variable}
//     ne sont pas analysables par le scanner Tailwind v4.
//     → Remplacées par style inline avec les couleurs hex
//       définies dans STATUT_META (couleurHex déjà présent).
// ============================================================

"use client";

import { useQuery } from "@tanstack/react-query";
import {
  FolderOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Plus,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { get } from "@/lib/api/client";
import { usePermissions } from "@/lib/hooks/usePermissions";
import {
  formaterDateRelative,
  formaterPourcentage,
} from "@/lib/utils/formatters";
import { STATUT_META, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils/cn";
import type {
  IKpiTableauDeBord,
  IDossierResume,
  IEvolutionTemporelle,
  StatutDossier,
} from "@/lib/types";

// ----------------------------------------------------------
// Composant : Carte KPI
// ----------------------------------------------------------

interface CarteKpiProps {
  titre: string;
  valeur: string | number;
  sousTitre?: string;
  icone: React.ComponentType<{ className?: string }>;
  couleurBg: string; // classe Tailwind statique ex: "bg-minpostel-blue"
}

function CarteKpi({
  titre,
  valeur,
  sousTitre,
  icone: Icone,
  couleurBg,
}: CarteKpiProps) {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={cn("p-2.5 rounded-xl shrink-0", couleurBg)}>
        <Icone className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-slate-800 leading-tight">
          {valeur}
        </p>
        <p className="text-sm font-medium text-slate-600 mt-0.5">{titre}</p>
        {sousTitre && (
          <p className="text-xs text-slate-400 mt-1">{sousTitre}</p>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant : Badge statut
// ⚠️  Tailwind v4 : classes dynamiques interdites
//     → style inline avec couleurHex depuis STATUT_META
// ----------------------------------------------------------

function BadgeStatut({ statut }: { statut: StatutDossier }) {
  const meta = STATUT_META[statut];
  return (
    <span
      className="badge"
      style={{
        backgroundColor: `${meta.couleurHex}18`, // 18 = ~10% opacité en hex
        color: meta.couleurHex,
        border: `1px solid ${meta.couleurHex}40`,
      }}
    >
      {meta.libelle}
    </span>
  );
}

// ----------------------------------------------------------
// Composant : Skeleton loader
// ----------------------------------------------------------

function SkeletonKpi() {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className="skeleton w-10 h-10 rounded-xl" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-7 w-20 rounded" />
        <div className="skeleton h-4 w-32 rounded" />
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function TableauDeBordPage() {
  const { utilisateur, peutFaire, estCourrierCentral } = usePermissions();

  const { data: kpi, isLoading: kpiChargement } = useQuery({
    queryKey: ["statistiques", "kpi"],
    queryFn: () => get<{ data: IKpiTableauDeBord }>("/statistiques/kpi"),
    select: (r) => r.data,
  });

  const { data: dossiers = [], isLoading: dossiersChargement } = useQuery({
    queryKey: ["dossiers", "recents"],
    queryFn: () =>
      get<{ data: { contenu: IDossierResume[] } }>(
        "/dossiers?pageSize=5&tri=dateEnregistrement&ordre=DESC",
      ),
    select: (r) => r.data.contenu,
  });

  const { data: evolutionData } = useQuery({
    queryKey: ["statistiques", "evolution"],
    queryFn: () =>
      get<{ data: IEvolutionTemporelle[] }>("/statistiques/evolution"),
    select: (r) => r.data,
    enabled: peutFaire("voir_stats_complets"),
  });

  return (
    <PageWrapper
      titre="Tableau de bord"
      sousTitre={`Bonjour, ${utilisateur?.prenom} ${utilisateur?.nom}`}
      actions={
        estCourrierCentral ? (
          <Link href={ROUTES.DOSSIER_NOUVEAU} className="btn-primary">
            <Plus className="w-4 h-4" />
            Nouveau dossier
          </Link>
        ) : undefined
      }
    >
      {/* ── KPIs ── */}
      <section aria-label="Indicateurs clés">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {kpiChargement ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} />)
          ) : (
            <>
              <CarteKpi
                titre="Total dossiers"
                valeur={kpi?.totalDossiers ?? 0}
                sousTitre={`${kpi?.dossiersCeMois ?? 0} ce mois-ci`}
                icone={FolderOpen}
                couleurBg="bg-minpostel-blue"
              />
              <CarteKpi
                titre="En cours de traitement"
                valeur={kpi?.dossiersEnCours ?? 0}
                icone={Clock}
                couleurBg="bg-cm-jaune"
              />
              <CarteKpi
                titre="Dossiers clôturés"
                valeur={kpi?.dossiersClotures ?? 0}
                sousTitre={`${formaterPourcentage(kpi?.tauxReponseFavorable ?? 0)} favorables`}
                icone={CheckCircle2}
                couleurBg="bg-cm-vert"
              />
              <CarteKpi
                titre="En retard"
                valeur={kpi?.dossiersEnRetard ?? 0}
                sousTitre="Délai maximum dépassé"
                icone={AlertTriangle}
                couleurBg="bg-cm-rouge"
              />
            </>
          )}
        </div>
      </section>

      {/* ── Grille principale ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dossiers récents */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-800">
                Dossiers récents
              </h2>
              <Link
                href={ROUTES.DOSSIERS}
                className="text-sm text-minpostel-blue hover:underline flex items-center gap-1"
              >
                Voir tout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {dossiersChargement ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="skeleton h-5 w-32 rounded" />
                    <div className="skeleton h-5 flex-1 rounded" />
                    <div className="skeleton h-5 w-24 rounded" />
                  </div>
                ))}
              </div>
            ) : dossiers.length === 0 ? (
              <div className="p-10 text-center">
                <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">
                  Aucun dossier enregistré
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {dossiers.map((dossier) => (
                  <Link
                    key={dossier.id}
                    href={ROUTES.DOSSIER_DETAIL(dossier.id)}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors group"
                  >
                    <span className="ref-dossier text-xs text-minpostel-blue font-medium shrink-0 w-28">
                      {dossier.numeroReference}
                    </span>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700 truncate group-hover:text-minpostel-navy">
                        {dossier.usager.denominationAffichable}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {dossier.objet}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <BadgeStatut statut={dossier.statutActuel} />
                    </div>

                    <span className="text-xs text-slate-400 shrink-0 hidden xl:block">
                      {formaterDateRelative(dossier.dateEnregistrement)}
                    </span>

                    {dossier.delaiDepasse && (
                      <AlertTriangle className="w-4 h-4 text-cm-rouge shrink-0" />
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Colonne latérale */}
        <div className="flex flex-col gap-4">
          {/* Délai moyen */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-minpostel-blue" />
              <h2 className="text-sm font-semibold text-slate-700">
                Délai moyen de traitement
              </h2>
            </div>
            {kpiChargement ? (
              <div className="skeleton h-10 w-24 rounded mb-1" />
            ) : (
              <>
                <p className="text-3xl font-bold text-minpostel-navy">
                  {kpi?.delaiMoyenTraitementJours.toFixed(1)}
                  <span className="text-base font-normal text-slate-400 ml-1">
                    j
                  </span>
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  En jours ouvrables, tous dossiers
                </p>
              </>
            )}
          </div>

          {/* Évolution temporelle */}
          {peutFaire("voir_stats_complets") && evolutionData && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Activité — 5 derniers mois
              </h2>
              <div className="space-y-2">
                {evolutionData.slice(-5).map((point) => (
                  <div key={point.periode}>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>{point.periode}</span>
                      <span>{point.enregistres} enreg.</span>
                    </div>
                    <div className="flex gap-0.5 h-2">
                      <div
                        className="bg-minpostel-blue rounded-l-full"
                        style={{
                          width: `${Math.round((point.enregistres / 15) * 100)}%`,
                          minWidth: "4px",
                        }}
                      />
                      <div
                        className="bg-cm-vert rounded-r-full"
                        style={{
                          width: `${Math.round((point.favorables / 15) * 100)}%`,
                          minWidth: "4px",
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div className="flex gap-4 mt-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <div className="w-2.5 h-2.5 rounded-full bg-minpostel-blue" />
                    Enregistrés
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <div className="w-2.5 h-2.5 rounded-full bg-cm-vert" />
                    Favorables
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Raccourci nouveau dossier */}
          {estCourrierCentral && (
            <Link
              href={ROUTES.DOSSIER_NOUVEAU}
              className="card p-5 flex items-center gap-3 hover:border-cm-vert hover:shadow-md transition-all group"
            >
              <div className="p-2.5 rounded-xl bg-cm-vert/10 group-hover:bg-cm-vert/20 transition-colors">
                <Plus className="w-5 h-5 text-cm-vert" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">
                  Enregistrer un dossier
                </p>
                <p className="text-xs text-slate-400">
                  Nouveau document reçu au courrier
                </p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
