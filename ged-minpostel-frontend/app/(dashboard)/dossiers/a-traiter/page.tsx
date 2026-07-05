"use client";

import * as React from "react";
import Link from "next/link";
import { useDossiers } from "@/lib/hooks/useDossier";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  dossierNecessiteActionDe,
  dossierEstDansPerimetre,
} from "@/lib/constants/workflow";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Table, type ColonneTable } from "@/components/ui/table";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { formaterDateRelative } from "@/lib/utils/formatters";
import { Button } from "@/components/ui/button";
import { PenTool, FolderOpen } from "lucide-react";
import type { IDossierResume } from "@/lib/types";
import { ROUTES } from "@/lib/constants";

export default function DossiersATraiterPage() {
  const { utilisateur } = useAuth();
  // On récupère une grande page pour s'assurer d'avoir tous les dossiers à filtrer en local
  const { data, isLoading } = useDossiers({ pageSize: 100 });

  const dossiersATraiter = React.useMemo(() => {
    if (!utilisateur || !data) return [];
    return data.contenu.filter(
      (d) =>
        dossierNecessiteActionDe(utilisateur, d) &&
        dossierEstDansPerimetre(utilisateur, d),
    );
  }, [data, utilisateur]);

  const colonnes: ColonneTable<IDossierResume>[] = [
    {
      cle: "reference",
      entete: "Référence",
      rendu: (d) => (
        <span className="font-mono text-minpostel-blue font-medium">
          {d.numeroReference}
        </span>
      ),
    },
    {
      cle: "usager",
      entete: "Usager",
      rendu: (d) => (
        <span className="font-medium text-slate-800">
          {d.usager.denominationAffichable}
        </span>
      ),
    },
    {
      cle: "objet",
      entete: "Objet",
      rendu: (d) => <span className="truncate max-w-xs block">{d.objet}</span>,
      masquerMobile: true,
    },
    {
      cle: "statut",
      entete: "Statut",
      rendu: (d) => <BadgeStatut statut={d.statutActuel} />,
    },
    {
      cle: "date",
      entete: "Date",
      rendu: (d) => (
        <span className="text-slate-500">
          {formaterDateRelative(d.dateEnregistrement)}
        </span>
      ),
      masquerMobile: true,
    },
    {
      cle: "actions",
      entete: "",
      alignement: "right",
      rendu: (d) => (
        <Link href={ROUTES.DOSSIER_TRAITEMENT(d.id)}> {/* Remplacement ici */}
          <Button
            variante="primary"
            taille="sm"
            iconeGauche={<PenTool className="w-4 h-4" />}
          >
            Traiter le document
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageWrapper
      titre="Dossiers à traiter"
      sousTitre="Dossiers nécessitant une rédaction ou un traitement de votre part dans le circuit documentaire."
    >
      {isLoading ? (
        <div className="flex justify-center p-12">
          <LoadingSpinner taille="lg" />
        </div>
      ) : dossiersATraiter.length === 0 ? (
        <div className="card overflow-hidden">
          <EmptyState
            titre="Aucun dossier en attente"
            description="Tous les dossiers à votre niveau ont été traités."
            icone={FolderOpen}
            taille="md"
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <Table
            donnees={dossiersATraiter}
            colonnes={colonnes}
            cle={(d) => d.id}
          />
        </div>
      )}
    </PageWrapper>
  );
}
