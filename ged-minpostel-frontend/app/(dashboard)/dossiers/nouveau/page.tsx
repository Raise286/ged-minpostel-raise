// ============================================================
// Page : Enregistrement d'un nouveau dossier
// CHEMIN : app/(dashboard)/dossiers/nouveau/page.tsx
// GED-MINPOSTEL — Réservé au rôle COURRIER_CENTRAL
//
// Flux complet :
//   1. Formulaire d'enregistrement
//   2. Modal de succès avec aperçu du numéro de référence
//   3. Téléchargement du récépissé PDF
// ============================================================

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { pdf } from "@react-pdf/renderer";
import QRCode from "qrcode.react";
import { renderToString } from "react-dom/server";
import {
  CheckCircle2,
  Download,
  ArrowLeft,
  Printer,
  FolderOpen,
} from "lucide-react";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { FormulaireEnregistrement } from "@/components/dossiers/FormulaireEnregistrement";
import { RecepissePDF } from "@/components/dossiers/RecepissePDF";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants";
import { Role } from "@/lib/types";
import type { IReponseEnregistrement } from "@/lib/api/dossiers.api";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Fonction : Génération du QR Code en base64
// On utilise un canvas HTML5 pour générer le PNG du QR code
// sans rendu React visible dans la page
// ----------------------------------------------------------

async function genererQrCodeBase64(texte: string): Promise<string> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    // Utilisation de l'API QRCode.toCanvas de la lib qrcode.react
    // On importe dynamiquement pour éviter les problèmes SSR
    import("qrcode").then((QR) => {
      QR.toDataURL(texte, { width: 200, margin: 1 }, (_err, url) => {
        resolve(url ?? "");
      });
    });
  });
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export default function NouveauDossierPage() {
  const router = useRouter();
  const { role } = usePermissions();

  // État du modal de succès
  const [modalSuccesOuvert, setModalSuccesOuvert] = React.useState(false);
  const [reponseEnregistrement, setReponseEnregistrement] =
    React.useState<IReponseEnregistrement | null>(null);
  const [telechargementEnCours, setTelechargementEnCours] =
    React.useState(false);

  // Vérification RBAC : seul COURRIER_CENTRAL peut accéder
  if (role && role !== Role.COURRIER_CENTRAL && role !== Role.ADMIN) {
    return (
      <PageWrapper
        titre="Accès refusé"
        sousTitre="Vous n'êtes pas autorisé à enregistrer des dossiers."
      >
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-cm-rouge/10 flex items-center justify-center mb-4">
            <FolderOpen className="w-8 h-8 text-cm-rouge" />
          </div>
          <p className="text-slate-600 mb-6">
            L'enregistrement des dossiers est réservé aux agents du Courrier
            Central.
          </p>
          <Button
            variante="secondary"
            iconeGauche={<ArrowLeft className="w-4 h-4" />}
            onClick={() => router.back()}
          >
            Retour
          </Button>
        </div>
      </PageWrapper>
    );
  }

  // Callback après enregistrement réussi
  const handleSucces = (reponse: IReponseEnregistrement) => {
    setReponseEnregistrement(reponse);
    setModalSuccesOuvert(true);
  };

  // Téléchargement du récépissé PDF
  const handleTelechargerRecepisse = async () => {
    if (!reponseEnregistrement) return;

    setTelechargementEnCours(true);
    try {
      // Génération du QR code en base64
      const urlSuivi = `${window.location.origin}/portail-public?ref=${reponseEnregistrement.numeroReference}`;
      const qrCodeDataUrl = await genererQrCodeBase64(urlSuivi);

      // Génération du PDF
      const docPdf = (
        <RecepissePDF
          reponse={reponseEnregistrement}
          qrCodeDataUrl={qrCodeDataUrl}
          armoiriesUrl={`${window.location.origin}/armoiries.svg`}
        />
      );
      const blob = await pdf(docPdf).toBlob();

      // Téléchargement automatique
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = `Recepisse_${reponseEnregistrement.numeroReference}.pdf`;
      document.body.appendChild(lien);
      lien.click();
      document.body.removeChild(lien);
      URL.revokeObjectURL(url);
    } finally {
      setTelechargementEnCours(false);
    }
  };

  // Navigation vers le dossier créé
  const handleVoirDossier = () => {
    if (reponseEnregistrement) {
      setModalSuccesOuvert(false);
      router.push(ROUTES.DOSSIER_DETAIL(reponseEnregistrement.dossier.id));
    }
  };

  // Navigation vers la liste des dossiers
  const handleNouvelEnregistrement = () => {
    setModalSuccesOuvert(false);
    setReponseEnregistrement(null);
  };

  return (
    <>
      <PageWrapper
        titre="Enregistrement d'un nouveau dossier"
        sousTitre="Courrier Central — Saisie et archivage du courrier entrant"
        breadcrumb={
          <BreadCrumb
            items={[
              { libelle: "Dossiers", href: ROUTES.DOSSIERS },
              { libelle: "Nouveau dossier" },
            ]}
          />
        }
      >
        <div className="max-w-3xl mx-auto py-2">
          <FormulaireEnregistrement
            onSucces={handleSucces}
            onAnnuler={() => router.push(ROUTES.DOSSIERS)}
          />
        </div>
      </PageWrapper>

      {/* ── Modal de confirmation d'enregistrement réussi ── */}
      <Dialog
        ouvert={modalSuccesOuvert}
        onFermer={() => {}} // Non fermable par clic extérieur
        fermetureDesactivee
        taille="md"
      >
        <DialogBody>
          <div className="text-center py-4">
            {/* Icône de succès */}
            <div className="w-16 h-16 rounded-full bg-cm-vert/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-cm-vert" />
            </div>

            <h2 className="text-xl font-bold text-slate-800 mb-2">
              Dossier enregistré avec succès
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Le courrier a été officellement enregistré au Courrier Central.
            </p>

            {/* Numéro de référence */}
            {reponseEnregistrement && (
              <div className="bg-minpostel-navy rounded-xl p-5 mb-6 text-center">
                <p className="text-blue-300 text-xs uppercase tracking-widest mb-2">
                  Numéro de référence
                </p>
                <p className="text-cm-jaune text-3xl font-bold tracking-wider font-mono">
                  {reponseEnregistrement.numeroReference}
                </p>
                <p className="text-blue-300 text-xs mt-2">
                  À remettre obligatoirement à l'usager
                </p>
              </div>
            )}

            <p className="text-sm text-slate-600 leading-relaxed">
              Veuillez télécharger et imprimer le récépissé ci-dessous, puis le
              remettre à l'usager avant qu'il ne quitte le guichet.
            </p>
          </div>
        </DialogBody>

        <DialogFooter>
          <div className="flex flex-col sm:flex-row gap-2 w-full">
            {/* Nouvel enregistrement */}
            <Button
              variante="ghost"
              taille="sm"
              onClick={handleNouvelEnregistrement}
              className="sm:mr-auto"
            >
              Nouvel enregistrement
            </Button>

            {/* Voir le dossier */}
            <Button
              variante="outline"
              taille="sm"
              iconeGauche={<FolderOpen className="w-4 h-4" />}
              onClick={handleVoirDossier}
            >
              Voir le dossier
            </Button>

            {/* Télécharger le récépissé */}
            <Button
              variante="primary"
              taille="sm"
              iconeGauche={<Download className="w-4 h-4" />}
              chargement={telechargementEnCours}
              onClick={handleTelechargerRecepisse}
            >
              Télécharger le récépissé
            </Button>
          </div>
        </DialogFooter>
      </Dialog>
    </>
  );
}
