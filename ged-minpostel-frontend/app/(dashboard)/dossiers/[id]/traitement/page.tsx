"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  History,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useTraitement } from "@/lib/hooks/useTraitement";
import { useDossierDetail } from "@/lib/hooks/useDossier";
import { useAuthStore } from "@/lib/stores/auth.store";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { EditeurDocument } from "@/components/corrections/EditeurDocument";
import { STATUT_META } from "@/lib/constants/statuts";
import { ROUTES } from "@/lib/constants/routes";
import { Role, StatutDossier } from "@/lib/types";
import { STATUTS_PRISE_EN_CHARGE } from "@/lib/constants/workflow";
import type { IVersionDocument } from "@/lib/types/correction.types";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUtilisateursListe } from "@/lib/hooks/useUtilisateurs";
import type { TypeDocumentTraitement } from "@/lib/types/correction.types";
import { SoumissionCorrectionModal } from "@/components/corrections/SoumissionCorrectionModal";
import { Send, UserCheck } from "lucide-react";

// eslint-disable-next-line react-hooks/rules-of-hooks

function CarteVersion({ version }: { version: IVersionDocument }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [modalSoumission, setModalSoumission] = React.useState(false);
  const label =
    version.typeDocument === "NOTE_INTERNE"
      ? "Note interne"
      : "Proposition de réponse";

  return (
    
    <div className="rounded-lg border border-slate-100 bg-white overflow-hidden text-xs">
      <button className=" btn-accent">
        je suis perdu 
      </button>
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-slate-50 transition-colors"
      >
        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="flex-1 font-medium text-slate-700 truncate">
          {label} — v{version.numeroVersion}
        </span>
        <span
          className={cn(
            "px-1.5 py-0.5 rounded-full text-[10px] font-medium shrink-0",
            version.estSoumise
              ? "bg-cm-vert/10 text-cm-vert"
              : "bg-amber-50 text-amber-700",
          )}
        >
          {version.estSoumise ? "Soumis" : "Brouillon"}
        </span>
        {ouvert ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        )}
      </button>

      {ouvert && (
        <div className="px-3 pb-3 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center gap-1.5 pt-2 text-slate-500">
            <Clock className="w-3 h-3" />
            <span>
              {new Date(version.horodatage).toLocaleString("fr-FR", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <span>·</span>
            <span>{version.nomRedacteur}</span>
          </div>
          {version.resume && (
            <p className="text-slate-600 line-clamp-3 leading-relaxed">
              {version.resume}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function BlocAnnotations({
  titre,
  annotations,
}: {
  titre: string;
  annotations: {
    id: string;
    nomAuteur: string;
    horodatage: string;
    pointsACorrection: string[];
    commentaireGeneral: string | null;
  }[];
}) {
  if (annotations.length === 0) return null;

  return (
    <section>
      <h3 className="text-[11px] font-semibold text-amber-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
        <AlertTriangle className="w-3.5 h-3.5" />
        {titre} ({annotations.length})
      </h3>
      <div className="space-y-2">
        {annotations.map((annot) => (
          <div
            key={annot.id}
            className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-amber-800">
                {annot.nomAuteur}
              </span>
              <span className="text-amber-600 text-[10px]">
                {new Date(annot.horodatage).toLocaleDateString("fr-FR")}
              </span>
            </div>
            <ul className="space-y-1">
              {annot.pointsACorrection.map((point, i) => (
                <li key={i} className="flex items-start gap-1.5 text-amber-900">
                  <span className="shrink-0 font-bold">{i + 1}.</span>
                  {point}
                </li>
              ))}
            </ul>
            {annot.commentaireGeneral && (
              <p className="text-amber-700 italic border-t border-amber-200 pt-2">
                {annot.commentaireGeneral}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function PageTraitementDossier() {
  const params = useParams();
  const idDossier = params.id as string;
  const { utilisateur } = useAuthStore();
  const { peutFaire } = usePermissions();

  //  Correction :
  // Liste des utilisateurs pour le dropdown
  const { data: dataUtilisateurs } = useUtilisateursListe({ pageSize: 100 });
  const utilisateurs = dataUtilisateurs?.contenu ?? [];
 
  const [modalSoumission, setModalSoumission] = React.useState<{
    typeDocument: TypeDocumentTraitement;
    html: string;
    resume: string;
  } | null>(null);
  const [idDestinataire, setIdDestinataire] = React.useState("");
  const { data: dossier, isLoading: chargementDossier } =
    useDossierDetail(idDossier);
  const {
    noteInterne,
    propositionReponse,
    versions,
    annotations,
    chargement,
    sauvegarder,
    sauvegardeEnCours,
    superieurs, // <-- Nouveau
    chargementSuperieurs, // <-- Nouveau
    soumettreGlobal, // <-- Nouveau
    soumissionEnCours, // <-- Nouveau
  } = useTraitement(idDossier);
   const [idSuperieurChoisi, setIdSuperieurChoisi] = React.useState("");
  // ── LOGIQUE ROBUSTE DE DROITS DE RÉDACTION ──
  const peutRediger = React.useMemo(() => {
    if (!dossier || !utilisateur) return false;

    // 1. L'acteur a explicitement pris en charge le dossier
    const estPrisEnChargeParMoi =
      STATUTS_PRISE_EN_CHARGE.includes(dossier.statutActuel) &&
      dossier.priseEnCharge?.idActeur === utilisateur.id;

    // 2. Ou bien le Cadre Traitant a été désigné par la dernière quotation
    const estCadreDesigne =
      (dossier.statutActuel === StatutDossier.EN_TRAITEMENT ||
        dossier.statutActuel === StatutDossier.REJETE_PARTIEL) &&
      utilisateur.role === Role.CADRE_TRAITANT &&
      dossier.quotations?.[dossier.quotations.length - 1]?.idDestinataire ===
        utilisateur.id;

    return estPrisEnChargeParMoi || estCadreDesigne;
  }, [dossier, utilisateur]);

  const peutVoirModule = peutFaire("gestion_corrections");

  const handleSauvegarderNote = (html: string, resume: string) => {
    sauvegarder({
      typeDocument: "NOTE_INTERNE",
      contenuHtml: html,
      resume,
      soumettre: false,
    });
  };
  const handleSoumettreNote = (html: string, resume: string) => {
    setModalSoumission({ typeDocument: "NOTE_INTERNE", html, resume });
  };
  const handleSauvegarderProposition = (html: string, resume: string) => {
    sauvegarder({
      typeDocument: "PROPOSITION_REPONSE",
      contenuHtml: html,
      resume,
      soumettre: false,
    });
  };
  const handleSoumettreProposition = (html: string, resume: string) => {
    sauvegarder({
      typeDocument: "PROPOSITION_REPONSE",
      contenuHtml: html,
      resume,
      soumettre: true,
    });
  };
  const handleConfirmerSoumission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalSoumission || !idDestinataire) return;
    sauvegarder({
      typeDocument: modalSoumission.typeDocument,
      contenuHtml: modalSoumission.html,
      resume: modalSoumission.resume,
      soumettre: true,
      idDestinataire,
      idExpediteur: utilisateur?.id,
    });
    setModalSoumission(null);
    setIdDestinataire("");
  };

  const annotationsNote = annotations.filter(
    (a) => a.typeDocument === "NOTE_INTERNE",
  );
  const annotationsProposition = annotations.filter(
    (a) => a.typeDocument === "PROPOSITION_REPONSE",
  );
  const documentsOriginaux =
    dossier?.documents?.filter((d) => d.typeDocument === "ORIGINAL") ?? [];
  const metaDossier = dossier ? STATUT_META[dossier.statutActuel] : null;

  if (!peutVoirModule) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
        Vous n'avez pas accès à ce module.
      </div>
    );
  }

  if (!chargementDossier && !chargement && dossier && !peutRediger) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-6">
        <ShieldAlert className="w-10 h-10 text-amber-500 mb-3" />
        <p className="text-base font-semibold text-slate-700">
          Ce dossier ne peut pas être modifié
        </p>
        <p className="text-sm text-slate-500 mt-1 max-w-md">
          {metaDossier?.libelle ?? dossier.statutActuel} —{" "}
          {dossier.numeroReference} n'a pas été assigné ou pris en charge par
          vous.
        </p>
        <Link
          href={ROUTES.DOSSIERS_A_TRAITER}
          className="mt-4 flex items-center gap-1.5 text-xs font-medium text-minpostel-navy hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Retour aux dossiers à traiter
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-100 bg-white shrink-0">
        <Link
          href={ROUTES.DOSSIERS_A_TRAITER}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux dossiers à traiter
        </Link>
        <span className="text-slate-200">/</span>
        {chargementDossier ? (
          <div className="w-40 h-4 bg-slate-100 rounded animate-pulse" />
        ) : (
          <span className="text-xs font-mono font-semibold text-minpostel-navy">
            {dossier?.numeroReference}
          </span>
        )}
        {metaDossier && (
          <span
            className={cn(
              "text-[10px] font-medium px-2 py-0.5 rounded-full",
              `bg-${metaDossier.couleurBg} text-${metaDossier.couleurTexte}`,
            )}
          >
            {metaDossier.libelle}
          </span>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {chargement || chargementDossier ? (
            <div className="space-y-4">
              <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : (
            <>
              {/* Le nom et les infos du dossier bien mis en évidence */}
              <div className="mb-4">
                <h1 className="text-xl font-bold text-slate-900">
                  {dossier?.objet}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {dossier?.usager?.denominationAffichable} ·{" "}
                  {dossier?.directionAssignee?.sigle}
                </p>
              </div>

              {documentsOriginaux.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                    Document original — Courrier Central
                  </h2>
                  <ul className="space-y-2">
                    {documentsOriginaux.map((doc: any) => (
                      <li
                        key={doc.id}
                        className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <FileText className="w-4 h-4 text-minpostel-blue shrink-0" />
                        <a
                          href={doc.cheminFichier}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-minpostel-navy hover:underline truncate flex-1"
                        >
                          {doc.nomFichier}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <EditeurDocument
                typeDocument="NOTE_INTERNE"
                titre="Note de traitement interne"
                description="Synthèse technique, analyse du dossier, observations et avis motivé à l'attention de la hiérarchie."
                versionInitiale={noteInterne}
                peutEditer={!!peutRediger}
                onSauvegarder={handleSauvegarderNote}
                onSoumettre={handleSoumettreNote}
                enCours={sauvegardeEnCours}
              />
              <BlocAnnotations
                titre="Corrections reçues — Note interne"
                annotations={annotationsNote}
              />

              <EditeurDocument
                typeDocument="PROPOSITION_REPONSE"
                titre="Proposition de réponse du Ministre"
                description="Projet de courrier officiel signé par le Ministre à l'intention de l'usager. Doit être clair, précis et à l'en-tête du MINPOSTEL."
                versionInitiale={propositionReponse}
                peutEditer={!!peutRediger}
                onSauvegarder={handleSauvegarderProposition}
                onSoumettre={handleSoumettreProposition}
                enCours={sauvegardeEnCours}
              />
              {/* BOUTON GLOBAL SOUMETTRE */}
              {/* ── BLOC DE SOUMISSION EN CORRECTION ── */}
              {peutRediger && (
                <div className="mt-8 p-6 rounded-xl border border-minpostel-blue/20 bg-blue-50/50">
                  <h3 className="text-sm font-semibold text-minpostel-navy flex items-center gap-2 mb-4">
                    <UserCheck className="w-4 h-4" />
                    Soumettre le document en correction
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Assurez-vous d'avoir cliqué sur "Enregistrer le brouillon"
                    pour vos documents avant de les soumettre à votre supérieur.
                  </p>

                  <div className="flex flex-col sm:flex-row items-end gap-4">
                    <div className="flex-1 w-full">
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">
                        Sélectionner le supérieur hiérarchique{" "}
                        <span className="text-cm-rouge">*</span>
                      </label>
                      <select
                        value={idSuperieurChoisi}
                        onChange={(e) => setIdSuperieurChoisi(e.target.value)}
                        className="input-field w-full cursor-pointer bg-white"
                        disabled={chargementSuperieurs}
                      >
                        <option value="">
                          — Choisissez un supérieur dans votre direction —
                        </option>
                        {superieurs?.map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.prenom} {sup.nom} —{" "}
                            {sup.role.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </div>

                    <Button
                      variante="primary"
                      taille="lg"
                      iconeGauche={<Send className="w-4 h-4" />}
                      onClick={() => {
                        if (!idSuperieurChoisi) {
                          alert(
                            "Veuillez sélectionner un supérieur hiérarchique.",
                          );
                          return;
                        }
                        soumettreGlobal(idSuperieurChoisi);
                      }}
                      chargement={soumissionEnCours}
                      disabled={!idSuperieurChoisi || soumissionEnCours}
                      className="w-full sm:w-auto"
                    >
                      Soumettre en correction
                    </Button>
                  </div>
                </div>
              )}

              {/* MODALE */}
              <SoumissionCorrectionModal
                ouverte={modalSoumission}
                onFermer={() => setModalSoumission(false)}
                enCours={false} // À relier à ta mutation si tu en crées une
                onSoumettre={(idSuperieur) => {
                  // Ici, tu peux déclencher ton API pour envoyer le dossier à idSuperieur
                  console.log("Envoi au supérieur :", idSuperieur);
                  setModalSoumission(false);
                  alert("Document soumis avec succès !");
                }}
              />
              <BlocAnnotations
                titre="Corrections reçues — Proposition de réponse"
                annotations={annotationsProposition}
              />
            </>
          )}
        </div>

        <div className="w-80 shrink-0 border-l border-slate-100 bg-slate-50/50 overflow-y-auto p-4 space-y-5 hidden md:block">
          <section>
            <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              Historique ({versions.length})
            </h3>
            {versions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                Aucune version sauvegardée.
              </p>
            ) : (
              <div className="space-y-2">
                {versions.slice(0, 8).map((v) => (
                  <CarteVersion key={v.id} version={v} />
                ))}
                {versions.length > 8 && (
                  <p className="text-xs text-slate-400 text-center">
                    + {versions.length - 8} versions antérieures
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
      <Dialog
        ouverte={!!modalSoumission}
        onFermer={() => setModalSoumission(null)}
        titre="Sélectionner le supérieur hiérarchique"
        taille="sm"
      >
        <form onSubmit={handleConfirmerSoumission}>
          <DialogBody>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">
                Supérieur hiérarchique destinataire{" "}
                <span className="text-cm-rouge">*</span>
              </label>
              <select
                className="input-field"
                value={idDestinataire}
                onChange={(e) => setIdDestinataire(e.target.value)}
                required
              >
                <option value="">— Choisir le destinataire —</option>
                {(superieurs || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.prenom} {u.nom} (
                    {u.libelleEntiteRattachement || u.role.replace(/_/g, " ")})
                  </option>
                ))}
              </select>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variante="ghost"
              onClick={() => setModalSoumission(null)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variante="primary"
              chargement={sauvegardeEnCours}
              disabled={!idDestinataire}
            >
              Confirmer l'envoi
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}


