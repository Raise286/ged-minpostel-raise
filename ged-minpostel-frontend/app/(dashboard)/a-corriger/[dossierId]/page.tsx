"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  Trash2,
  Send,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useTraitement } from "@/lib/hooks/useTraitement";
import { useDossierDetail } from "@/lib/hooks/useDossier";
import { useAuthStore } from "@/lib/stores/auth.store";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { STATUT_META } from "@/lib/constants/statuts";
import { ROUTES } from "@/lib/constants/routes";
import { dossierAttendCorrectionDe } from "@/lib/constants/workflow";
import { ActionsWorkflowPanel } from "@/components/workflow/ActionsWorkflowPanel";
import type { TypeDocumentTraitement } from "@/lib/types/correction.types";

function FormDemandeCorrection({
  typeDocument,
  onSoumettre,
  enCours,
}: {
  typeDocument: TypeDocumentTraitement;
  onSoumettre: (
    typeDocument: TypeDocumentTraitement,
    points: string[],
    commentaire: string,
  ) => void;
  enCours: boolean;
}) {
  const [ouvert, setOuvert] = React.useState(false);
  const [points, setPoints] = React.useState<string[]>([""]);
  const [commentaire, setCommentaire] = React.useState("");

  const libelleDocument =
    typeDocument === "NOTE_INTERNE"
      ? "la Note interne"
      : "la Proposition de réponse";

  const ajouterPoint = () => setPoints((p) => [...p, ""]);
  const supprimerPoint = (i: number) =>
    setPoints((p) => p.filter((_, idx) => idx !== i));
  const modifierPoint = (i: number, valeur: string) =>
    setPoints((p) => p.map((v, idx) => (idx === i ? valeur : v)));

  const handleSoumettre = () => {
    const pointsFiltres = points.filter((p) => p.trim());
    if (!pointsFiltres.length) return;
    onSoumettre(typeDocument, pointsFiltres, commentaire.trim());
    setOuvert(false);
    setPoints([""]);
    setCommentaire("");
  };

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={cn(
          "mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg",
          "border border-amber-200 bg-amber-50 text-amber-800",
          "text-xs font-medium hover:bg-amber-100 transition-colors",
        )}
      >
        <AlertTriangle className="w-4 h-4" />
        Demander des corrections sur {libelleDocument}
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
      <p className="text-xs font-semibold text-amber-800">
        Points à corriger — {libelleDocument}
      </p>

      <div className="space-y-2">
        {points.map((point, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="text"
              value={point}
              onChange={(e) => modifierPoint(i, e.target.value)}
              placeholder={`Point ${i + 1}…`}
              className="flex-1 input-field text-xs py-1.5"
            />
            {points.length > 1 && (
              <button
                type="button"
                onClick={() => supprimerPoint(i)}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={ajouterPoint}
        className="flex items-center gap-1 text-xs text-amber-700 hover:text-amber-900 transition-colors"
      >
        <span className="text-lg font-medium">+</span>
        Ajouter un point
      </button>

      <textarea
        value={commentaire}
        onChange={(e) => setCommentaire(e.target.value)}
        placeholder="Commentaire général (optionnel)…"
        rows={2}
        className="input-field text-xs resize-none w-full"
      />

      <div className="flex items-center gap-2 justify-end">
        <button
          type="button"
          onClick={() => setOuvert(false)}
          className="text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={handleSoumettre}
          disabled={enCours || !points.some((p) => p.trim())}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
            "bg-amber-600 text-white hover:bg-amber-700 transition-colors",
            "disabled:opacity-40 disabled:cursor-not-allowed",
          )}
        >
          <Send className="w-3.5 h-3.5" />
          {enCours ? "Envoi…" : "Envoyer les corrections"}
        </button>
      </div>
    </div>
  );
}

function VisualiseurHTML({
  titre,
  description,
  html,
}: {
  titre: string;
  description: string;
  html: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden mb-2 shadow-sm">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50">
        <h2 className="text-sm font-semibold text-slate-800">{titre}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      </div>
      <div className="p-6">
        {html ? (
          <div
            className="text-sm text-slate-700 leading-relaxed max-w-none whitespace-pre-wrap font-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p className="text-sm text-slate-400 italic">
            Aucun contenu soumis pour l'instant.
          </p>
        )}
      </div>
    </div>
  );
}

export default function PageCorrectionDossier() {
  const params = useParams();
  const idDossier = params.dossierId as string;

  const { utilisateur } = useAuthStore();
  const { peutFaire } = usePermissions();

  //  Correction :
  const { data: dossier, isLoading: chargementDossier } =
    useDossierDetail(idDossier);
  const {
    noteInterne,
    propositionReponse,
    chargement,
    demanderCorrections,
    correctionEnCours,
  } = useTraitement(idDossier);

  const role = utilisateur?.role;
  const statutActuel = dossier?.statutActuel;

  const peutDemanderCorrection =
    !!role && !!statutActuel && dossierAttendCorrectionDe(role, statutActuel);

  const peutVoirModule = peutFaire("gestion_corrections");

  const handleDemanderCorrections = (
    typeDocument: TypeDocumentTraitement,
    points: string[],
    commentaire: string,
  ) => {
    demanderCorrections({
      typeDocument,
      pointsACorrection: points,
      commentaireGeneral: commentaire,
    });
  };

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

  if (!chargementDossier && !chargement && dossier && !peutDemanderCorrection) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-6">
        <ShieldAlert className="w-10 h-10 text-amber-500 mb-3" />
        <p className="text-base font-semibold text-slate-700">
          Ce dossier n'est pas à votre niveau pour correction
        </p>
        <p className="text-sm text-slate-500 mt-1 max-w-md">
          {metaDossier?.libelle ?? dossier.statutActuel} —{" "}
          {dossier.numeroReference} n'attend pas d'action de votre part pour le
          moment.
        </p>
        <Link
          href={ROUTES.A_CORRIGER}
          className="mt-4 flex items-center gap-1.5 text-xs font-medium text-minpostel-navy hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Retour aux corrections
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-100 bg-white shrink-0">
        <Link
          href={ROUTES.A_CORRIGER}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux corrections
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

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {chargement || chargementDossier ? (
          <div className="space-y-4 max-w-5xl mx-auto">
            <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            {/* Le nom et les infos du dossier bien mis en évidence */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900 leading-snug">
                {dossier?.objet}
              </h1>
              <p className="text-sm text-slate-500 mt-2">
                Usager :{" "}
                <strong className="text-slate-700">
                  {dossier?.usager?.denominationAffichable}
                </strong>{" "}
                · {dossier?.directionAssignee?.sigle}
              </p>
            </div>

            {/* Document reçu (Consultation / Téléchargement) */}
            {documentsOriginaux.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 mb-6 shadow-sm">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                  Document original de la demande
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

            {/* Note Interne - Lecture seule et boîte de critique */}
            <div className="mb-8">
              <VisualiseurHTML
                titre="Note de traitement interne"
                description="Synthèse technique soumise par le rédacteur (lecture seule)."
                html={noteInterne?.contenuHtml ?? ""}
              />
              {peutDemanderCorrection && (
                <FormDemandeCorrection
                  typeDocument="NOTE_INTERNE"
                  onSoumettre={handleDemanderCorrections}
                  enCours={correctionEnCours}
                />
              )}
            </div>

            {/* Proposition de réponse - Lecture seule et boîte de critique */}
            <div className="mb-8">
              <VisualiseurHTML
                titre="Proposition de réponse du Ministre"
                description="Projet de courrier officiel soumis par le rédacteur (lecture seule)."
                html={propositionReponse?.contenuHtml ?? ""}
              />
              {peutDemanderCorrection && (
                <FormDemandeCorrection
                  typeDocument="PROPOSITION_REPONSE"
                  onSoumettre={handleDemanderCorrections}
                  enCours={correctionEnCours}
                />
              )}
            </div>

            {/* Actions de validation : permet de valider l'étape (bouton "Valider et transmettre") */}
            {dossier && (
              <div className="mt-8 border-t border-slate-200 pt-6">
                <ActionsWorkflowPanel dossier={dossier as any} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
