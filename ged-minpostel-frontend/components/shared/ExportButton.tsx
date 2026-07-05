// ============================================================
// Composant : ExportButton
// CHEMIN    : components/shared/ExportButton.tsx
// GED-MINPOSTEL — Bouton d'export avec dropdown (Excel / PDF / CSV)
// ============================================================

"use client";

import * as React from "react";
import {
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  File,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export type FormatExport = "excel" | "pdf" | "csv";

export interface ExportButtonProps {
  /** Formats disponibles */
  formats?: FormatExport[];
  /** Callback appelé avec le format choisi */
  onExporter: (format: FormatExport) => void | Promise<void>;
  /** Affiche un spinner pendant l'export */
  enCours?: boolean;
  disabled?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Config des formats
// ----------------------------------------------------------

const configFormats: Record<
  FormatExport,
  {
    libelle: string;
    extension: string;
    Icone: React.ComponentType<{ className?: string }>;
  }
> = {
  excel: {
    libelle: "Exporter en Excel (.xlsx)",
    extension: ".xlsx",
    Icone: FileSpreadsheet,
  },
  pdf: {
    libelle: "Exporter en PDF (.pdf)",
    extension: ".pdf",
    Icone: FileText,
  },
  csv: { libelle: "Exporter en CSV (.csv)", extension: ".csv", Icone: File },
};

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export function ExportButton({
  formats = ["excel", "pdf"],
  onExporter,
  enCours = false,
  disabled = false,
  className,
}: ExportButtonProps) {
  const [menuOuvert, setMenuOuvert] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  // Ferme le menu si clic extérieur
  React.useEffect(() => {
    const gererClicExterieur = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setMenuOuvert(false);
      }
    };
    document.addEventListener("mousedown", gererClicExterieur);
    return () => document.removeEventListener("mousedown", gererClicExterieur);
  }, []);

  const handleChoisirFormat = async (format: FormatExport) => {
    setMenuOuvert(false);
    await onExporter(format);
  };

  return (
    <div ref={ref} className={cn("relative inline-block", className)}>
      {/* Bouton principal */}
      <button
        onClick={() => setMenuOuvert((v) => !v)}
        disabled={disabled || enCours}
        className={cn(
          "inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium",
          "border border-slate-200 bg-white text-slate-700",
          "hover:bg-slate-50 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
          "disabled:opacity-50 disabled:cursor-not-allowed",
        )}
        aria-haspopup="menu"
        aria-expanded={menuOuvert}
      >
        {enCours ? (
          <span className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        Exporter
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 transition-transform",
            menuOuvert && "rotate-180",
          )}
        />
      </button>

      {/* Dropdown */}
      {menuOuvert && (
        <div
          role="menu"
          className={cn(
            "absolute right-0 mt-1 w-56 bg-white rounded-xl border border-slate-200",
            "shadow-card-md z-20 py-1 animate-fade-in",
          )}
        >
          {formats.map((format) => {
            const { libelle, Icone } = configFormats[format];
            return (
              <button
                key={format}
                role="menuitem"
                onClick={() => handleChoisirFormat(format)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700",
                  "hover:bg-slate-50 transition-colors text-left",
                  "focus-visible:outline-none focus-visible:bg-slate-50",
                )}
              >
                <Icone className="w-4 h-4 text-slate-400 shrink-0" />
                {libelle}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
