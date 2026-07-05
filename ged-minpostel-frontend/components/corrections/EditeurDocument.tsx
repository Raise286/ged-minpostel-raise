"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  Save,
  Send,
  Clock,
  Upload,
  Loader2,
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  IndentDecrease,
  IndentIncrease,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Quote,
  Eraser,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type {
  IVersionDocument,
  TypeDocumentTraitement,
} from "@/lib/types/correction.types";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => (
    <div className="h-80 bg-slate-50 border-t border-slate-200 animate-pulse" />
  ),
});

const FORMATS_AUTORISES = [
  "header",
  "bold",
  "italic",
  "underline",
  "list",
  "align",
  "indent",
  "blockquote",
];

export interface EditeurDocumentProps {
  typeDocument: TypeDocumentTraitement;
  titre: string;
  description: string;
  versionInitiale: IVersionDocument | null;
  peutEditer: boolean;
  onSauvegarder: (contenuHtml: string, resume: string) => void;
  onSoumettre: (contenuHtml: string, resume: string) => void;
  enCours: boolean;
  className?: string;
}

function extraireResume(html: string, longueur = 200): string {
  if (typeof document === "undefined") return html.slice(0, longueur);
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent ?? "").trim().slice(0, longueur);
}

function BoutonRuban({
  classeQuill,
  valeur,
  titre,
  icone,
}: {
  classeQuill: string;
  valeur?: string;
  titre: string;
  icone: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(classeQuill, "ruban-bouton")}
      value={valeur}
      title={titre}
      aria-label={titre}
    >
      {icone}
    </button>
  );
}

function GroupeRuban({
  nom,
  children,
}: {
  nom: string;
  children: React.ReactNode;
}) {
  return (
    <div className="ruban-groupe">
      <div className="ruban-groupe-boutons">{children}</div>
      <span className="ruban-groupe-nom">{nom}</span>
    </div>
  );
}

export function EditeurDocument({
  typeDocument,
  titre,
  description,
  versionInitiale,
  peutEditer,
  onSauvegarder,
  onSoumettre,
  enCours,
  className,
}: EditeurDocumentProps) {
  // ID statique et déterministe au lieu de useId() pour éviter
  // les erreurs de syntaxe CSS et les problèmes d'hydratation.
  const idToolbar = `ruban-${typeDocument.toLowerCase().replace(/_/g, "-")}`;

  const [monte, setMonte] = React.useState(false);
  const [toolbarPret, setToolbarPret] = React.useState(false);

  React.useEffect(() => {
    setMonte(true);
    // On force un délai de 50ms pour laisser React injecter la "div" de la barre
    // d'outils dans le DOM, avant que Quill ne fasse son document.querySelector.
    const timer = setTimeout(() => setToolbarPret(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const modulesQuill = React.useMemo(
    () => ({
      toolbar: peutEditer
        ? { container: `#${idToolbar}`, handlers: {} }
        : false,
    }),
    [idToolbar, peutEditer],
  );

  const [contenu, setContenu] = React.useState(
    versionInitiale?.contenuHtml ?? "",
  );
  const [modifie, setModifie] = React.useState(false);
  const [derniereSauvegarde, setDerniereSauvegarde] =
    React.useState<Date | null>(null);
  const [importEnCours, setImportEnCours] = React.useState(false);
  const inputFichierRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setContenu(versionInitiale?.contenuHtml ?? "");
    setModifie(false);
  }, [versionInitiale?.id]);

  const handleChange = (valeur: string) => {
    setContenu(valeur);
    setModifie(true);
  };

  const handleImporterClick = () => {
    if (
      modifie &&
      !window.confirm(
        "Le contenu actuel non sauvegardé sera remplacé par le fichier importé. Continuer ?",
      )
    ) {
      return;
    }
    inputFichierRef.current?.click();
  };

  const handleFichierSelectionne = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const fichier = event.target.files?.[0];
    event.target.value = "";
    if (!fichier) return;

    if (!fichier.name.toLowerCase().endsWith(".docx")) {
      window.alert("Seuls les fichiers Word au format .docx sont acceptés.");
      return;
    }

    setImportEnCours(true);
    try {
      const mammoth = await import("mammoth");
      const arrayBuffer = await fichier.arrayBuffer();
      const { value: html, messages } = await mammoth.convertToHtml({
        arrayBuffer,
      });

      setContenu(html);
      setModifie(true);

      if (messages.length > 0) {
        console.warn(
          "[EditeurDocument] Avertissements lors de l'import .docx :",
          messages,
        );
      }
    } catch (erreur) {
      console.error("[EditeurDocument] Échec de l'import .docx :", erreur);
      window.alert(
        "Impossible de lire ce fichier Word. Vérifiez qu'il n'est pas corrompu ou protégé par mot de passe.",
      );
    } finally {
      setImportEnCours(false);
    }
  };

  const handleSauvegarder = () => {
    const resume = extraireResume(contenu);
    onSauvegarder(contenu, resume);
    setDerniereSauvegarde(new Date());
    setModifie(false);
  };

  const handleSoumettre = () => {
    if (!contenu.trim() || contenu === "<p><br></p>") return;
    const resume = extraireResume(contenu);
    onSoumettre(contenu, resume);
    setDerniereSauvegarde(new Date());
    setModifie(false);
  };

  const estNote = typeDocument === "NOTE_INTERNE";
  const couleurAccent = estNote
    ? "border-minpostel-navy/20 bg-minpostel-navy/[0.02]"
    : "border-cm-vert/20 bg-cm-vert/[0.02]";
  const couleurBadge = estNote
    ? "bg-minpostel-navy/10 text-minpostel-navy"
    : "bg-cm-vert/10 text-cm-vert";

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border overflow-hidden",
        couleurAccent,
        className,
      )}
    >
      {/* ── En-tête ── */}
      <div className="px-4 py-3 border-b border-inherit flex items-start gap-3 bg-white">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full",
                couleurBadge,
              )}
            >
              {estNote ? "Note interne" : "Proposition de réponse"}
            </span>
            {versionInitiale && (
              <span className="text-[10px] text-slate-400">
                v{versionInitiale.numeroVersion} —{" "}
                {versionInitiale.nomRedacteur}
              </span>
            )}
            {modifie && (
              <span className="text-[10px] text-amber-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                Non sauvegardé
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-800 mt-1 leading-tight">
            {titre}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>

        {peutEditer && (
          <button
            type="button"
            onClick={handleImporterClick}
            disabled={importEnCours || enCours}
            title="Importer un fichier Word (.docx) et remplacer le contenu de l'éditeur"
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0",
              "border border-slate-200 text-slate-600 bg-white",
              "hover:bg-slate-50 transition-colors",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            {importEnCours ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {importEnCours ? "Import…" : "Importer un fichier Word"}
          </button>
        )}
        <input
          ref={inputFichierRef}
          type="file"
          accept=".docx"
          className="hidden"
          onChange={handleFichierSelectionne}
        />
      </div>

      {/* ── Ruban d'outils façon Word ── */}
      {peutEditer && (
        <div id={idToolbar} className="ruban-toolbar">
          <GroupeRuban nom="Style">
            <BoutonRuban
              classeQuill="ql-header"
              valeur="1"
              titre="Titre 1"
              icone={<Heading1 className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-header"
              valeur="2"
              titre="Titre 2"
              icone={<Heading2 className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-header"
              valeur="3"
              titre="Titre 3"
              icone={<Heading3 className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-header"
              titre="Texte normal"
              icone={<Pilcrow className="w-4 h-4" />}
            />
          </GroupeRuban>
          <GroupeRuban nom="Police">
            <BoutonRuban
              classeQuill="ql-bold"
              titre="Gras"
              icone={<Bold className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-italic"
              titre="Italique"
              icone={<Italic className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-underline"
              titre="Souligné"
              icone={<Underline className="w-4 h-4" />}
            />
          </GroupeRuban>
          <GroupeRuban nom="Paragraphe">
            <BoutonRuban
              classeQuill="ql-list"
              valeur="bullet"
              titre="Liste à puces"
              icone={<List className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-list"
              valeur="ordered"
              titre="Liste numérotée"
              icone={<ListOrdered className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-indent"
              valeur="-1"
              titre="Réduire le retrait"
              icone={<IndentDecrease className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-indent"
              valeur="+1"
              titre="Augmenter le retrait"
              icone={<IndentIncrease className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-blockquote"
              titre="Citation"
              icone={<Quote className="w-4 h-4" />}
            />
          </GroupeRuban>
          <GroupeRuban nom="Alignement">
            <BoutonRuban
              classeQuill="ql-align"
              valeur=""
              titre="Aligner à gauche"
              icone={<AlignLeft className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-align"
              valeur="center"
              titre="Centrer"
              icone={<AlignCenter className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-align"
              valeur="right"
              titre="Aligner à droite"
              icone={<AlignRight className="w-4 h-4" />}
            />
            <BoutonRuban
              classeQuill="ql-align"
              valeur="justify"
              titre="Justifier"
              icone={<AlignJustify className="w-4 h-4" />}
            />
          </GroupeRuban>
          <GroupeRuban nom="Outils">
            <BoutonRuban
              classeQuill="ql-clean"
              titre="Effacer la mise en forme"
              icone={<Eraser className="w-4 h-4" />}
            />
          </GroupeRuban>
        </div>
      )}

      {/* ── Zone d'édition façon page Word ── */}
      <div className="editeur-page-fond">
        <style>{`
          .ruban-toolbar {
            display: flex;
            align-items: flex-start;
            gap: 14px;
            padding: 10px 16px 6px;
            background: #F3F2F1;
            border-bottom: 1px solid #E2E8F0;
            flex-wrap: wrap;
          }
          .ruban-groupe {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            padding-right: 14px;
            border-right: 1px solid #D8D6D4;
          }
          .ruban-groupe:last-child { border-right: none; padding-right: 0; }
          .ruban-groupe-boutons { display: flex; gap: 2px; }
          .ruban-groupe-nom {
            font-size: 10px;
            color: #6B7280;
            text-transform: uppercase;
            letter-spacing: 0.03em;
          }
          .ruban-bouton {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 28px;
            border-radius: 4px;
            color: #44403C;
            background: transparent;
            border: none;
            cursor: pointer;
            transition: background-color 0.1s, color 0.1s;
          }
          .ruban-bouton:hover { background: #E3EDFB; color: #1A4A8A; }
          .ruban-bouton.ql-active { background: #C7DBF5; color: #1A4A8A; }

          .editeur-page-fond {
            background: #EEF1F5;
            padding: 24px 16px;
          }
          .editeur-page-fond .ql-container.ql-snow {
            border: none;
            font-family: "Segoe UI", "Calibri", system-ui, sans-serif;
            font-size: 0.9375rem;
            color: #1E293B;
            max-width: 760px;
            margin: 0 auto;
            background: #FFFFFF;
            border-radius: 4px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.10), 0 1px 2px rgba(15, 23, 42, 0.06);
          }
          .editeur-page-fond .ql-editor {
            min-height: 360px;
            padding: 40px 48px;
            line-height: 1.75;
          }
          .editeur-page-fond .ql-editor.ql-blank::before {
            color: #94A3B8;
            font-style: normal;
            left: 48px;
          }
        `}</style>

        {/* C'est ici que l'on vérifie que le DOM est bien prêt avec toolbarPret */}
        {monte && toolbarPret && (
          <ReactQuill
            theme="snow"
            value={contenu}
            onChange={handleChange}
            modules={modulesQuill}
            formats={FORMATS_AUTORISES}
            readOnly={!peutEditer}
            placeholder={
              peutEditer
                ? `Rédigez ${estNote ? "la note interne" : "la proposition de réponse du Ministre"}, ou importez un fichier Word…`
                : "Aucun contenu disponible."
            }
          />
        )}
      </div>

      {/* ── Barre d'actions ── */}
      {/* ── Barre d'actions ── */}
      {peutEditer && (
        <div className="px-4 py-3 border-t border-inherit bg-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            {derniereSauvegarde && (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Sauvegardé à{" "}
                  {derniereSauvegarde.toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSauvegarder}
              disabled={enCours || !modifie}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
                "bg-minpostel-navy text-white hover:bg-minpostel-navy/90 transition-colors",
                "disabled:opacity-40 disabled:cursor-not-allowed",
              )}
            >
              <Save className="w-3.5 h-3.5" />
              Enregistrer le brouillon
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
