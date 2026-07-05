// ============================================================
// Composant : RichTextEditor
// CHEMIN    : components/dossiers/RichTextEditor.tsx
// GED-MINPOSTEL — Éditeur de texte riche pour la rédaction
//                 des réponses officielles MINPOSTEL
//
// Ruban Word intégré directement via le module toolbar natif de
// Quill (tableau de config), et non plus reconstruit à la main via
// un container DOM référencé par un ID généré côté React. Cette
// dernière approche était fragile (timing de montage, ID non
// synchronisé, attributs de bouton mal formés) et pouvait aboutir à
// un éditeur totalement inerte : rien à l'écran, aucune saisie
// possible. Le toolbar natif de Quill est toujours correctement
// lié à l'éditeur, quel que soit l'ordre de montage.
// ============================================================

"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Upload, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => (
    <div className="h-48 bg-slate-50 border border-slate-200 rounded-lg animate-pulse" />
  ),
});

const FORMATS_AUTORISES = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "list",
  "indent",
  "align",
  "blockquote",
  "link",
];

/** Configuration du ruban Word, gérée nativement par Quill */
const TOOLBAR_WORD = [
  [{ header: [1, 2, 3, false] }],
  ["bold", "italic", "underline", "strike"],
  [{ list: "ordered" }, { list: "bullet" }],
  [{ indent: "-1" }, { indent: "+1" }],
  [{ align: [] }],
  ["blockquote", "link"],
  ["clean"],
];

export interface RichTextEditorProps {
  valeur: string;
  onChange: (valeur: string) => void;
  placeholder?: string;
  hauteurMin?: number;
  disabled?: boolean;
  erreur?: string;
  label?: string;
  requis?: boolean;
  maxCaracteres?: number;
  className?: string;
  /** Affiche le bouton d'import d'un fichier Word (.docx). Activé par défaut. */
  permettreImportWord?: boolean;
}

export function RichTextEditor({
  valeur,
  onChange,
  placeholder = "Rédigez votre réponse officielle ici…",
  hauteurMin = 280,
  disabled = false,
  erreur,
  label,
  requis = false,
  maxCaracteres,
  className,
  permettreImportWord = true,
}: RichTextEditorProps) {
  const editorId = React.useId();

  const [monte, setMonte] = React.useState(false);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMonte(true);
  }, []);

  // Toolbar géré nativement par Quill : pas de container DOM manuel.
  // false en lecture seule → aucune barre affichée.
  const modulesQuill = React.useMemo(
    () => ({ toolbar: disabled ? false : TOOLBAR_WORD }),
    [disabled],
  );

  const inputFichierRef = React.useRef<HTMLInputElement>(null);
  const [importEnCours, setImportEnCours] = React.useState(false);

  const nbCaracteres = React.useMemo(() => {
    return valeur.replace(/<[^>]*>/g, "").length;
  }, [valeur]);

  const quotaDepasse =
    maxCaracteres !== undefined && nbCaracteres > maxCaracteres;

  const handleImporterClick = () => {
    if (
      valeur.trim() &&
      valeur !== "<p><br></p>" &&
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

      onChange(html);

      if (messages.length > 0) {
        console.warn(
          "[RichTextEditor] Avertissements lors de l'import .docx :",
          messages,
        );
      }
    } catch (erreur) {
      console.error("[RichTextEditor] Échec de l'import .docx :", erreur);
      window.alert(
        "Impossible de lire ce fichier Word. Vérifiez qu'il n'est pas corrompu ou protégé par mot de passe.",
      );
    } finally {
      setImportEnCours(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {(label || (permettreImportWord && !disabled)) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label
              htmlFor={editorId}
              className="text-sm font-medium text-slate-700"
            >
              {label}
              {requis && (
                <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {permettreImportWord && !disabled && (
            <button
              type="button"
              onClick={handleImporterClick}
              disabled={importEnCours}
              title="Importer un fichier Word (.docx) et remplacer le contenu de l'éditeur"
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium shrink-0",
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
      )}

      <div
        id={editorId}
        className={cn(
          "rounded-lg border overflow-hidden",
          "transition-colors duration-150",
          !erreur && "border-slate-200 focus-within:border-minpostel-blue",
          erreur && "border-cm-rouge",
          disabled && "opacity-60 pointer-events-none",
        )}
      >
        <style>{`
          #${editorId} .ql-toolbar.ql-snow {
            background: #F3F2F1;
            border: none;
            border-bottom: 1px solid #E2E8F0;
            padding: 8px 12px;
          }
          #${editorId} .ql-toolbar.ql-snow .ql-formats {
            margin-right: 12px;
          }
          #${editorId} .ql-toolbar.ql-snow button:hover,
          #${editorId} .ql-toolbar.ql-snow button.ql-active {
            color: #1A4A8A;
          }
          #${editorId} .ql-toolbar.ql-snow button:hover .ql-stroke,
          #${editorId} .ql-toolbar.ql-snow button.ql-active .ql-stroke {
            stroke: #1A4A8A;
          }
          #${editorId} .ql-toolbar.ql-snow button:hover .ql-fill,
          #${editorId} .ql-toolbar.ql-snow button.ql-active .ql-fill {
            fill: #1A4A8A;
          }
          #${editorId} .ql-container.ql-snow {
            border: none;
            font-family: "Segoe UI", "Calibri", system-ui, sans-serif;
            font-size: 0.9375rem;
            color: #1E293B;
            background: #FFFFFF;
          }
          #${editorId} .ql-editor {
            min-height: ${hauteurMin}px;
            padding: 24px 28px;
            line-height: 1.75;
          }
          #${editorId} .ql-editor.ql-blank::before {
            color: #94A3B8;
            font-style: normal;
          }
        `}</style>

        {monte ? (
          <ReactQuill
            theme="snow"
            value={valeur}
            onChange={onChange}
            modules={modulesQuill}
            formats={FORMATS_AUTORISES}
            placeholder={placeholder}
            readOnly={disabled}
          />
        ) : (
          <div
            className="bg-slate-50 animate-pulse"
            style={{ height: hauteurMin }}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        {erreur ? (
          <p
            role="alert"
            className="text-xs text-cm-rouge flex items-center gap-1"
          >
            {erreur}
          </p>
        ) : (
          <span />
        )}
        {maxCaracteres !== undefined && (
          <p
            className={cn(
              "text-xs shrink-0",
              quotaDepasse ? "text-cm-rouge font-medium" : "text-slate-400",
            )}
          >
            {nbCaracteres} / {maxCaracteres}
          </p>
        )}
      </div>
    </div>
  );
}
