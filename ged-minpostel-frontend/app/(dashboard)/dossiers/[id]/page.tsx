// ============================================================
// Page : Détail d'un dossier
// CHEMIN : app/(dashboard)/dossiers/[id]/page.tsx
// GED-MINPOSTEL — Fiche complète d'un dossier avec circuit,
// informations usager, documents et historique
// ============================================================

"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  Calendar,
  User,
  ExternalLink,
  ArrowLeft,
  Link,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { CircuitProgressBar } from "@/components/dossiers/CircuitProgressBar";
import { HistoriqueTimeline } from "@/components/dossiers/HistoriqueTimeline";
import { ActionsWorkflowPanel } from "@/components/workflow/ActionsWorkflowPanel"
import { BadgeStatut } from "@/components/ui/badge-statut";
import { DelaiBadge } from "@/components/shared/DelaiBadge";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { getDossierById } from "@/lib/api/dossiers.api";
import {
  formaterDateComplete,
  formaterTailleFichier,
} from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import { ROUTES } from "@/lib/constants/routes";
import { MessageSquareDiff } from "lucide-react";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { clesDossiers } from "@/lib/hooks/useDossier";

// ----------------------------------------------------------
// Sous-composant : champ d'information
// ----------------------------------------------------------

function ChampInfo({
  label,
  valeur,
  icone: Icone,
  className,
}: {
  label: string;
  valeur: React.ReactNode;
  icone?: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <dt className="text-xs font-medium text-slate-400 uppercase tracking-wide">
        {label}
      </dt>
      <dd className="flex items-center gap-1.5 text-sm text-slate-800 font-medium">
        {Icone && <Icone className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
        {valeur || <span className="text-slate-300 font-normal">—</span>}
      </dd>
    </div>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function DossierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { peutFaire } = usePermissions();

  const {
    data: dossier,
    isLoading,
    isError,
  } = useQuery({
    queryKey: clesDossiers.detail(id),
    queryFn: () => getDossierById(id),
    enabled: Boolean(id),
  });

  // État de chargement
  if (isLoading) {
    return <LoadingPage message="Chargement du dossier…" />;
  }
  // Erreur ou dossier introuvable
  if (isError || !dossier) {
    return (
      <PageWrapper titre="Dossier introuvable">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-cm-rouge/10 flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-cm-rouge" />
          </div>
          <p className="text-slate-600 mb-6">
            Ce dossier est introuvable ou vous n'y avez pas accès.
          </p>
          <Button
            variante="secondary"
            iconeGauche={<ArrowLeft className="w-4 h-4" />}
            onClick={() => router.push(ROUTES.DOSSIERS)}
          >
            Retour à la liste
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const usager = dossier.usagerComplet;

  return (
    <PageWrapper
      titre={`Dossier ${dossier.numeroReference}`}
      sousTitre={dossier.objet}
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Dossiers", href: ROUTES.DOSSIERS },
            { libelle: dossier.numeroReference },
          ]}
        />
      }
      actions={
        <div className="flex items-center gap-2">
          <DelaiBadge
            dateEnregistrement={dossier.dateEnregistrement}
            delaiDepasse={dossier.delaiDepasse}
            afficherJours
          />
          <BadgeStatut statut={dossier.statutActuel} />
        </div>
      }
    >
      <div className="max-w-5xl mx-auto space-y-5 py-2">
        {/* ── CARTE : Circuit documentaire ── */}
        <Card sansPadding>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="flex gap-0.5">
                <div className="w-1 h-4 bg-cm-vert rounded-full" />
                <div className="w-1 h-4 bg-cm-rouge rounded-full" />
                <div className="w-1 h-4 bg-cm-jaune rounded-full" />
              </div>
              Circuit documentaire
            </CardTitle>
            <span className="text-xs text-slate-400">
              Étape{" "}
              {
                dossier.etapesCircuit.filter(
                  (e) => e.statutEtape === "EFFECTUEE",
                ).length
              }{" "}
              / 9
            </span>
          </CardHeader>
          <CardBody className="p-5">
            <CircuitProgressBar
              dossier={dossier}
            />
          </CardBody>
        </Card>

        <ActionsWorkflowPanel dossier={dossier} />

        {/* ── GRILLE : Infos dossier + Infos usager ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Informations du dossier */}
          <Card sansPadding>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-minpostel-blue" />
                Informations du dossier
              </CardTitle>
            </CardHeader>
            <CardBody className="p-5">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ChampInfo
                  label="Référence"
                  valeur={
                    <span className="font-mono text-minpostel-blue">
                      {dossier.numeroReference}
                    </span>
                  }
                />
                <ChampInfo
                  label="Date d'enregistrement"
                  valeur={formaterDateComplete(dossier.dateEnregistrement)}
                  icone={Calendar}
                />
                <ChampInfo
                  label="Type de demande"
                  valeur={dossier.typeDemande.replace(/_/g, " ")}
                />
                <ChampInfo
                  label="Direction assignée"
                  valeur={dossier.directionAssignee?.intituleComplet}
                />
                {dossier.dateCloture && (
                  <ChampInfo
                    label="Date de clôture"
                    valeur={formaterDateComplete(dossier.dateCloture)}
                    icone={Calendar}
                  />
                )}
                {dossier.typeReponse && (
                  <ChampInfo
                    label="Type de réponse"
                    valeur={
                      <span
                        className={
                          dossier.typeReponse === "FAVORABLE"
                            ? "text-cm-vert"
                            : "text-cm-rouge"
                        }
                      >
                        {dossier.typeReponse === "FAVORABLE"
                          ? "Favorable"
                          : "Défavorable"}
                      </span>
                    }
                  />
                )}
              </dl>
            </CardBody>
          </Card>

          {/* Informations de l'usager */}
          <Card sansPadding>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-4 h-4 text-minpostel-blue" />
                Informations de l'usager
              </CardTitle>
              {usager && (
                <Button
                  variante="ghost"
                  taille="sm"
                  iconeGauche={<ExternalLink className="w-3.5 h-3.5" />}
                  onClick={() => router.push(ROUTES.USAGER_DETAIL(usager.id))}
                >
                  Fiche usager
                </Button>
              )}
            </CardHeader>
            <CardBody className="p-5">
              {usager ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ChampInfo
                    label="Dénomination"
                    valeur={usager.denominationAffichable}
                    icone={Building2}
                  />
                  <ChampInfo
                    label="Type"
                    valeur={usager.typeUsager.replace(/_/g, " ")}
                  />
                  <ChampInfo
                    label="Téléphone"
                    valeur={usager.telephone}
                    icone={Phone}
                  />
                  <ChampInfo
                    label="E-mail"
                    valeur={usager.email}
                    icone={Mail}
                  />
                  {usager.adresse && (
                    <ChampInfo
                      label="Adresse"
                      valeur={usager.adresse}
                      icone={MapPin}
                      className="col-span-2"
                    />
                  )}
                </dl>
              ) : (
                <p className="text-sm text-slate-400">
                  Informations usager non disponibles.
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* ── CARTE : Documents joints ── */}
        {dossier.documents.length > 0 && (
          <Card sansPadding>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-minpostel-blue" />
                Documents joints ({dossier.documents.length})
              </CardTitle>
            </CardHeader>
            <CardBody className="p-5">
              <ul className="space-y-2">
                {dossier.documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <div className="w-8 h-8 rounded-lg bg-minpostel-blue/10 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-minpostel-blue" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {doc.nomFichier}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formaterTailleFichier(doc.taille)} — {doc.typeDocument}
                        {" · "}Uploadé le {formaterDateComplete(doc.dateUpload)}
                        {" par "}
                        {doc.nomActeurUpload}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full shrink-0",
                        doc.typeDocument === "ORIGINAL" &&
                          "bg-minpostel-blue/10 text-minpostel-blue",
                        doc.typeDocument === "REPONSE" &&
                          "bg-cm-vert/10 text-cm-vert",
                        doc.typeDocument === "ANNEXE" &&
                          "bg-slate-100 text-slate-500",
                      )}
                    >
                      {doc.typeDocument}
                    </span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        {/* ── CARTE : Historique du circuit ── */}
        <Card sansPadding>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-minpostel-blue" />
              Historique des actions
            </CardTitle>
          </CardHeader>
          <CardBody className="p-5">
            <HistoriqueTimeline etapes={dossier.etapesCircuit} />
          </CardBody>
        </Card>
      </div>
    </PageWrapper>
  );
}


