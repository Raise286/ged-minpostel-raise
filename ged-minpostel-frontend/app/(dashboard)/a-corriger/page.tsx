// ============================================================
// Page : Liste des dossiers en cours de correction/traitement
// CHEMIN : app/(dashboard)/a-corriger/page.tsx
// GED-MINPOSTEL
// ============================================================

"use client";

import * as React from "react";
import Link from "next/link";
import {
  MessageSquareDiff,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FileText,
  User,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useDossiersEnCorrection } from "@/lib/hooks/useTraitement";
import { STATUT_META } from "@/lib/constants/statuts";
import { ROUTES } from "@/lib/constants/routes";
import { Role } from "@/lib/types";
import { useAuthStore } from "@/lib/stores/auth.store";
import type { IDossierEnCorrection } from "@/lib/types/correction.types";

// ──────────────────────────────────────────────────────────────
// Libellés par rôle
// ──────────────────────────────────────────────────────────────

const LIBELLE_ROLE_COURT: Partial<Record<Role, string>> = {
  [Role.CADRE_TRAITANT]: "Cadre Traitant",
  [Role.CHEF_SERVICE]: "Chef de Service",
  [Role.SOUS_DIRECTEUR]: "Sous-Directeur",
  [Role.DIRECTEUR]: "Directeur",
};

// ──────────────────────────────────────────────────────────────
// Carte d'un dossier en correction
// ──────────────────────────────────────────────────────────────

function CarteDossierCorrection({
  dossier,
}: {
  dossier: IDossierEnCorrection;
}) {
  const meta = STATUT_META[dossier.statutActuel];
  const aDesAnnotations = dossier.annotationsEnAttente > 0;

  return (
    <Link
      href={ROUTES.A_CORRIGER_DOSSIER(dossier.idDossier)}
      className={cn(
        "group block rounded-xl border bg-white p-4 transition-all duration-200",
        "hover:border-minpostel-navy/30 hover:shadow-sm",
        aDesAnnotations
          ? "border-amber-200 bg-amber-50/30"
          : "border-slate-100",
      )}
    >
      <div className="flex items-start gap-4">
        {/* Indicateur annotations */}
        <div
          className={cn(
            "mt-0.5 w-9 h-9 rounded-full flex items-center justify-center shrink-0",
            aDesAnnotations ? "bg-amber-100" : "bg-slate-100",
          )}
        >
          {aDesAnnotations ? (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          ) : (
            <FileText className="w-4 h-4 text-slate-500" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Référence + statut */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-mono font-semibold text-minpostel-navy">
              {dossier.numeroReference}
            </span>
            <span
              className={cn(
                "text-[10px] font-medium px-1.5 py-0.5 rounded-full",
                `bg-${meta?.couleurBg} text-${meta?.couleurTexte}`,
              )}
            >
              {meta?.libelle ?? dossier.statutActuel}
            </span>
            {aDesAnnotations && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                {dossier.annotationsEnAttente} correction
                {dossier.annotationsEnAttente > 1 ? "s" : ""} en attente
              </span>
            )}
          </div>

          {/* Objet */}
          <p className="text-sm font-medium text-slate-800 truncate">
            {dossier.objet}
          </p>

          {/* Acteurs */}
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>{dossier.nomSoumetteur}</span>
            <span className="text-slate-300">
              (
              {LIBELLE_ROLE_COURT[dossier.roleSoumetteur as Role] ??
                dossier.roleSoumetteur}
              )
            </span>
            <ArrowRight className="w-3 h-3 shrink-0 text-slate-300" />
            <span className="font-medium text-slate-700">
              {dossier.nomValideur}
            </span>
            <span className="text-slate-300">
              (
              {LIBELLE_ROLE_COURT[dossier.roleValideur as Role] ??
                dossier.roleValideur}
              )
            </span>
          </div>

          {/* Direction + date */}
          <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
            {dossier.directionAssignee && (
              <span>{dossier.directionAssignee}</span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(dossier.datesoumission).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mt-1 group-hover:text-minpostel-navy transition-colors" />
      </div>
    </Link>
  );
}

// ──────────────────────────────────────────────────────────────
// Page principale
// ──────────────────────────────────────────────────────────────

export default function PageCorrections() {
  const { utilisateur } = useAuthStore();
  const { data: dossiers, isLoading, isError } = useDossiersEnCorrection();

  const titre = React.useMemo(() => {
    switch (utilisateur?.role) {
      case Role.CHEF_SERVICE:
        return "Réponses à valider ou corriger";
      case Role.SOUS_DIRECTEUR:
        return "Documents à valider ou corriger";
      case Role.DIRECTEUR:
        return "Documents à valider ou corriger";

      default:
        return "Traitement des dossiers";
    }
  }, [utilisateur?.role]);

  const sousTitre = React.useMemo(() => {
    switch (utilisateur?.role) {
      case Role.CHEF_SERVICE:
        return "Les dossiers ci-dessous vous ont été soumis par vos Cadres Traitants pour validation. Vous pouvez valider, demander des corrections, ou traiter vous-même.";
      case Role.SOUS_DIRECTEUR:
        return "Les documents produits par vos Chefs de Service vous attendent pour validation.";
      case Role.DIRECTEUR:
        return "Les documents validés par vos Sous-Directeurs vous attendent pour approbation.";

      default:
        return "Liste des dossiers en cours de traitement dans votre périmètre.";
    }
  }, [utilisateur?.role]);

  // Séparer les dossiers avec corrections en attente
  const avecCorrections =
    dossiers?.filter((d) => d.annotationsEnAttente > 0) ?? [];
  const sansCorrections =
    dossiers?.filter((d) => d.annotationsEnAttente === 0) ?? [];

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      {/* ── En-tête ── */}
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-minpostel-navy/10 flex items-center justify-center shrink-0">
          <MessageSquareDiff className="w-5 h-5 text-minpostel-navy" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">{titre}</h1>
          <p className="text-sm text-slate-500 mt-0.5 max-w-xl">{sousTitre}</p>
        </div>
      </div>

      {/* ── États de chargement / erreur ── */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          Impossible de charger les dossiers. Vérifiez votre connexion.
        </div>
      )}

      {!isLoading && !isError && dossiers?.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 className="w-10 h-10 text-cm-vert mb-3" />
          <p className="text-base font-semibold text-slate-700">
            Aucun dossier en attente
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Il n'y a rien à traiter pour le moment.
          </p>
        </div>
      )}

      {/* ── Dossiers avec corrections en attente ── */}
      {avecCorrections.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-amber-700 uppercase tracking-wide px-1 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Corrections demandées ({avecCorrections.length})
          </h2>
          {avecCorrections.map((d) => (
            <CarteDossierCorrection key={d.idDossier} dossier={d} />
          ))}
        </section>
      )}

      {/* ── Dossiers en traitement normal ── */}
      {sansCorrections.length > 0 && (
        <section className="space-y-2">
          {avecCorrections.length > 0 && (
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">
              En attente de traitement ({sansCorrections.length})
            </h2>
          )}
          {sansCorrections.map((d) => (
            <CarteDossierCorrection key={d.idDossier} dossier={d} />
          ))}
        </section>
      )}
    </div>
  );
}
