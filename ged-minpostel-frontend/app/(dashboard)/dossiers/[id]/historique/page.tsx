// ============================================================
// Page : Historique d'un dossier
// CHEMIN : app/(dashboard)/dossiers/[id]/historique/page.tsx
// GED-MINPOSTEL — Timeline complète des actions sur un dossier
// ============================================================

"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { HistoriqueTimeline } from "@/components/dossiers/HistoriqueTimeline";
import { Button } from "@/components/ui/button";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDossierDetail } from "@/lib/hooks/useDossier";
import { ROUTES } from "@/lib/constants";

export default function PageHistoriqueDossier() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: dossier, isLoading, isError } = useDossierDetail(id ?? null);

  if (isLoading) return <LoadingPage message="Chargement de l'historique…" />;

  if (isError || !dossier) {
    return (
      <PageWrapper>
        <EmptyState
          titre="Dossier introuvable"
          description="Ce dossier n'existe pas ou vous n'y avez pas accès."
          action={
            <Button
              variante="secondary"
              onClick={() => router.push(ROUTES.DOSSIERS)}
            >
              Retour à la liste
            </Button>
          }
        />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <BreadCrumb
        items={[
          { libelle: "Dossiers", href: ROUTES.DOSSIERS },
          { libelle: dossier.numeroReference, href: ROUTES.DOSSIER_DETAIL(id) },
          { libelle: "Historique" },
        ]}
      />

      <div className="flex items-center gap-3 mb-6">
        <Button
          variante="ghost"
          taille="sm"
          iconeGauche={<ArrowLeft className="w-4 h-4" />}
          onClick={() => router.back()}
        >
          Retour
        </Button>
        <div>
          <h1 className="font-display text-2xl font-bold text-minpostel-navy">
            Historique du dossier
          </h1>
          <p className="font-mono text-sm text-minpostel-blue mt-0.5">
            {dossier.numeroReference}
          </p>
        </div>
      </div>

      <div className="card p-6 max-w-2xl">
        <HistoriqueTimeline etapes={dossier.etapesCircuit} />
      </div>
    </PageWrapper>
  );
}
