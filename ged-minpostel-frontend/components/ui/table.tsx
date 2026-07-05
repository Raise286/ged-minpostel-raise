// ============================================================
// Composant : Table
// CHEMIN    : components/ui/table.tsx
// GED-MINPOSTEL — Tableau configurable avec skeleton et états vides
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface ColonneTable<T> {
  /** Clé unique de la colonne */
  cle: string;
  /** En-tête affiché */
  entete: React.ReactNode;
  /** Fonction de rendu de la cellule */
  rendu: (ligne: T, index: number) => React.ReactNode;
  /** Largeur CSS (ex: "w-32", "min-w-0") */
  largeur?: string;
  /** Alignement du contenu */
  alignement?: "left" | "center" | "right";
  /** Masquer sur mobile */
  masquerMobile?: boolean;
}

export interface TableProps<T> {
  /** Données à afficher */
  donnees: T[];
  /** Définition des colonnes */
  colonnes: ColonneTable<T>[];
  /** Clé unique par ligne (pour React key) */
  cle: (ligne: T) => string;
  /** Affiche le skeleton si true */
  chargement?: boolean;
  /** Nombre de lignes skeleton affichées pendant le chargement */
  nombreLignesSkeleton?: number;
  /** Contenu affiché si donnees est vide */
  etatVide?: React.ReactNode;
  /** Callback au clic sur une ligne */
  onClicLigne?: (ligne: T) => void;
  className?: string;
}

// ----------------------------------------------------------
// Alignements
// ----------------------------------------------------------

const classesAlignement: Record<string, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

// ----------------------------------------------------------
// Composant Table
// ----------------------------------------------------------

export function Table<T>({
  donnees,
  colonnes,
  cle,
  chargement = false,
  nombreLignesSkeleton = 5,
  etatVide,
  onClicLigne,
  className,
}: TableProps<T>) {
  const aLignesCliquables = Boolean(onClicLigne);

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-sm">
        {/* En-têtes */}
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {colonnes.map((col) => (
              <th
                key={col.cle}
                className={cn(
                  "px-4 py-3 font-semibold text-slate-600 whitespace-nowrap",
                  classesAlignement[col.alignement ?? "left"],
                  col.largeur,
                  col.masquerMobile && "hidden sm:table-cell",
                )}
              >
                {col.entete}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {/* État chargement — skeleton */}
          {chargement &&
            Array.from({ length: nombreLignesSkeleton }).map((_, i) => (
              <tr key={`skeleton-${i}`}>
                {colonnes.map((col) => (
                  <td
                    key={col.cle}
                    className={cn(
                      "px-4 py-3",
                      col.masquerMobile && "hidden sm:table-cell",
                    )}
                  >
                    <div
                      className="skeleton h-4 rounded"
                      style={{ width: `${60 + Math.random() * 30}%` }}
                    />
                  </td>
                ))}
              </tr>
            ))}

          {/* État vide */}
          {!chargement && donnees.length === 0 && (
            <tr>
              <td colSpan={colonnes.length} className="px-4 py-12 text-center">
                {etatVide ?? (
                  <p className="text-sm text-slate-400">
                    Aucun élément à afficher.
                  </p>
                )}
              </td>
            </tr>
          )}

          {/* Données */}
          {!chargement &&
            donnees.map((ligne, index) => (
              <tr
                key={cle(ligne)}
                onClick={
                  aLignesCliquables ? () => onClicLigne!(ligne) : undefined
                }
                className={cn(
                  "transition-colors",
                  aLignesCliquables &&
                    "cursor-pointer hover:bg-slate-50 active:bg-slate-100",
                )}
              >
                {colonnes.map((col) => (
                  <td
                    key={col.cle}
                    className={cn(
                      "px-4 py-3 text-slate-700",
                      classesAlignement[col.alignement ?? "left"],
                      col.masquerMobile && "hidden sm:table-cell",
                    )}
                  >
                    {col.rendu(ligne, index)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

// ----------------------------------------------------------
// Composant Pagination
// ----------------------------------------------------------

export interface PaginationProps {
  pageCourante: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
  onChangerPage: (page: number) => void;
  chargement?: boolean;
}

export function Pagination({
  pageCourante,
  totalPages,
  totalElements,
  pageSize,
  onChangerPage,
  chargement = false,
}: PaginationProps) {
  const debut = pageCourante * pageSize + 1;
  const fin = Math.min((pageCourante + 1) * pageSize, totalElements);

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-600">
      {/* Info sur les éléments affichés */}
      <p className="hidden sm:block">
        {totalElements > 0
          ? `Affichage ${debut}–${fin} sur ${totalElements} élément${totalElements > 1 ? "s" : ""}`
          : "Aucun élément"}
      </p>

      {/* Boutons de navigation */}
      <div className="flex items-center gap-1 ml-auto">
        {/* Précédent */}
        <button
          onClick={() => onChangerPage(pageCourante - 1)}
          disabled={pageCourante === 0 || chargement}
          className={cn(
            "px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600",
            "hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
          )}
          aria-label="Page précédente"
        >
          ‹
        </button>

        {/* Pages */}
        {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
          // Logique d'affichage : pages autour de la page courante
          let page: number;
          if (totalPages <= 7) {
            page = i;
          } else if (pageCourante <= 3) {
            page = i;
          } else if (pageCourante >= totalPages - 4) {
            page = totalPages - 7 + i;
          } else {
            page = pageCourante - 3 + i;
          }

          return (
            <button
              key={page}
              onClick={() => onChangerPage(page)}
              disabled={chargement}
              className={cn(
                "w-9 h-9 rounded-lg text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
                page === pageCourante
                  ? "bg-minpostel-blue text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50",
              )}
            >
              {page + 1}
            </button>
          );
        })}

        {/* Suivant */}
        <button
          onClick={() => onChangerPage(pageCourante + 1)}
          disabled={pageCourante >= totalPages - 1 || chargement}
          className={cn(
            "px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600",
            "hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
          )}
          aria-label="Page suivante"
        >
          ›
        </button>
      </div>
    </div>
  );
}
