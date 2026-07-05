// ============================================================
// Composant : ActionsWorkflowPanel
// CHEMIN    : components/workflow/ActionsWorkflowPanel.tsx
// GED-MINPOSTEL — Panneau d'actions du circuit documentaire
// ============================================================

"use client";

import * as React from "react";
import {
  CheckCircle2,
  XCircle,
  Building2,
  Send,
  Archive,
  ThumbsDown,
  UserCheck,
  FolderCheck,
  FileText,
} from "lucide-react";

import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ValidationModal } from "@/components/workflow/ValidationModal";
import { RejetModal } from "@/components/workflow/RejetModal";
import { AttributionDirectionModal } from "@/components/workflow/AttributionDirectionModal";
import { QuotationModal } from "@/components/workflow/QuotationModal";
import { useWorkflow } from "@/lib/hooks/useWorkflow";
import { useAuth } from "@/lib/hooks/useAuth";
import { Role, StatutDossier } from "@/lib/types";
import type { IDossier } from "@/lib/types";
import {
  trouverDefinitionQuotation,
  STATUTS_VALIDABLES_PAR_ROLE,
  STATUTS_REJETABLES_PAR_ROLE,
  STATUTS_PRISE_EN_CHARGE,
} from "@/lib/constants/workflow";
import { ROUTES } from "@/lib/constants";

export interface ActionsWorkflowPanelProps {
  dossier: IDossier;
}

export function ActionsWorkflowPanel({ dossier }: ActionsWorkflowPanelProps) {
  const { utilisateur } = useAuth();

  const {
    expedier,
    expeditionEnCours,
    cloturer,
    clotureEnCours,
    traiter,
    priseEnChargeEnCours,
  } = useWorkflow(dossier.id);

 const [modalOuverte, setModalOuverte] = React.useState<
   "validation" | "rejet" | "attribution" | "quotation" | null
 >(null);

  if (!utilisateur) return null;

  const role = utilisateur.role;
  const statut = dossier.statutActuel;

  // Le dossier est-il déjà pris en charge (par n'importe qui) ?
  const dejaPrisEnCharge = Boolean(dossier.priseEnCharge);

  const definitionQuotation = trouverDefinitionQuotation(role, statut);

  // ── Statuts de phase de traitement interne : choix Traiter / Quoter ──
  const estStatutDePriseEnCharge = STATUTS_PRISE_EN_CHARGE.includes(statut);
  const estActeurDeCetteEtape = definitionQuotation !== null;

  const peutTraiter =
    estStatutDePriseEnCharge && estActeurDeCetteEtape && !dejaPrisEnCharge;

  const peutQuoter =
    estStatutDePriseEnCharge && estActeurDeCetteEtape && !dejaPrisEnCharge;

  // ── Statuts de simple passage : un seul bouton "Valider et transmettre" ──
  // (jamais aux statuts de STATUTS_PRISE_EN_CHARGE, qui passent par Traiter/Quoter)

  const peutRediger =
    (estStatutDePriseEnCharge &&
      dossier.priseEnCharge?.idActeur === utilisateur.id) ||
    ((statut === StatutDossier.EN_TRAITEMENT ||
      statut === StatutDossier.REJETE_PARTIEL) &&
      dossier.quotations?.[dossier.quotations.length - 1]?.idDestinataire ===
      utilisateur.id);
  
  const peutValider =
    !estStatutDePriseEnCharge &&
    (STATUTS_VALIDABLES_PAR_ROLE[role]?.includes(statut) ?? false);

  const peutRejeter =
    !estStatutDePriseEnCharge &&
    (STATUTS_REJETABLES_PAR_ROLE[role]?.includes(statut) ?? false);

  const peutAttribuer =
    (role === Role.MINISTRE || role === Role.ADMIN) &&
    (statut === StatutDossier.CABINET || statut === StatutDossier.ATTRIB);

  const peutExpedier =
    (role === Role.COURRIER_CENTRAL || role === Role.ADMIN) &&
    statut === StatutDossier.VALID_MINISTRE;

  const peutCloturer =
    (role === Role.COURRIER_CENTRAL || role === Role.ADMIN) &&
    (statut === StatutDossier.EXPEDIE ||
      statut === StatutDossier.VALID_MINISTRE);

  const aucuneActionDisponible =
    !peutValider &&
    !peutRejeter &&
    !peutAttribuer &&
    !peutExpedier &&
    !peutCloturer &&
    !peutQuoter &&
    !peutTraiter;

  if (aucuneActionDisponible) {
    return null;
  }

  const handleTraiter = () => {
    traiter({
      idDossier: dossier.id,
      idActeur: utilisateur.id,
      nomActeur: `${utilisateur.prenom} ${utilisateur.nom}`,
      roleActeur: utilisateur.role,
    });
  };

  return (
    <>
      <Card sansPadding>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="flex gap-0.5">
              <div className="w-1 h-4 bg-cm-vert rounded-full" />
              <div className="w-1 h-4 bg-cm-rouge rounded-full" />
              <div className="w-1 h-4 bg-cm-jaune rounded-full" />
            </div>
            Actions disponibles
          </CardTitle>
        </CardHeader>
        <CardBody className="flex flex-wrap items-center gap-3">
          {peutTraiter && (
            <Button
              variante="primary"
              taille="md"
              iconeGauche={<FolderCheck className="w-4 h-4" />}
              chargement={priseEnChargeEnCours}
              onClick={handleTraiter}
            >
              Traiter le dossier
            </Button>
          )}
          {/* 👈 AJOUT DU BOUTON RÉDIGER */}
          {peutRediger && (
            <a href={ROUTES.DOSSIER_TRAITEMENT(dossier.id)}>
              <Button
                variante="primary"
                taille="md"
                iconeGauche={<FileText className="w-4 h-4" />}
              >
                Rédiger les documents (Note & Proposition)
              </Button>
            </a>
          )}

          {peutQuoter && definitionQuotation && (
            <Button
              variante="secondary"
              taille="md"
              iconeGauche={<UserCheck className="w-4 h-4" />}
              onClick={() => setModalOuverte("quotation")}
            >
              {definitionQuotation.libelleAction}
            </Button>
          )}

          {peutValider && (
            <Button
              variante="primary"
              taille="md"
              iconeGauche={<CheckCircle2 className="w-4 h-4" />}
              onClick={() => setModalOuverte("validation")}
            >
              Valider et transmettre
            </Button>
          )}

          {peutAttribuer && (
            <Button
              variante="primary"
              taille="md"
              iconeGauche={<Building2 className="w-4 h-4" />}
              onClick={() => setModalOuverte("attribution")}
            >
              Attribuer à une direction
            </Button>
          )}

          {peutExpedier && (
            <Button
              variante="primary"
              taille="md"
              iconeGauche={<Send className="w-4 h-4" />}
              chargement={expeditionEnCours}
              onClick={() => expedier()}
            >
              Expédier à l&apos;usager
            </Button>
          )}

          {peutCloturer && (
            <>
              <Button
                variante="primary"
                taille="md"
                iconeGauche={<Archive className="w-4 h-4" />}
                chargement={clotureEnCours}
                onClick={() => cloturer("FAVORABLE")}
              >
                Clôturer — Favorable
              </Button>
              <Button
                variante="secondary"
                taille="md"
                iconeGauche={<ThumbsDown className="w-4 h-4" />}
                chargement={clotureEnCours}
                onClick={() => cloturer("DEFAVORABLE")}
              >
                Clôturer — Défavorable
              </Button>
            </>
          )}

          {peutRejeter && (
            <Button
              variante="danger"
              taille="md"
              iconeGauche={<XCircle className="w-4 h-4" />}
              onClick={() => setModalOuverte("rejet")}
              className="ml-auto"
            >
              Rejeter
            </Button>
          )}
        </CardBody>
      </Card>

      <ValidationModal
        dossier={dossier}
        ouverte={modalOuverte === "validation"}
        onFermer={() => setModalOuverte(null)}
      />
      <RejetModal
        dossier={dossier}
        ouverte={modalOuverte === "rejet"}
        onFermer={() => setModalOuverte(null)}
      />
      {definitionQuotation && (
        <QuotationModal
          dossier={dossier}
          definition={definitionQuotation}
          ouverte={modalOuverte === "quotation"}
          onFermer={() => setModalOuverte(null)}
        />
      )}
      <AttributionDirectionModal
        dossier={dossier}
        ouverte={modalOuverte === "attribution"}
        onFermer={() => setModalOuverte(null)}
      />
    </>
  );
}
