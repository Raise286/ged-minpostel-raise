// ============================================================
// Composant : EtatDocument
// CHEMIN    : components/corrections/EtatDocument.tsx
// GED-MINPOSTEL — Module Corrections (Section 3.7 du CDC)
//
// Affiche l'état du document à un instant donné (snapshot) :
//   - Snapshot de début de session : contenu de référence
//   - Snapshot de fin de session   : résumé des changements
// Utilisé en haut de la page Corrections pour donner le contexte
// avant l'ouverture du chat collaboratif (SessionCorrection).
// ============================================================

"use client";

import * as React from "react";
import { FileText, History, CheckCircle2, Lock } from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge-statut";
import { cn } from "@/lib/utils/cn";
import { formaterDateHeure } from "@/lib/utils/formatters";
import type { ISnapshotDocument } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface EtatDocumentProps {
  /** Snapshot pris en début de session de correction */
  snapshotDebut: ISnapshotDocument | null;
  /** Snapshot pris en fin de session (peut être absent si la session est en cours) */
  snapshotFin?: ISnapshotDocument | null;
  /** Affiche un état de chargement (skeleton) */
  chargement?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton de chargement
// ----------------------------------------------------------

function SkeletonEtatDocument() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="h-3 w-full rounded bg-slate-100" />
      <div className="h-3 w-5/6 rounded bg-slate-100" />
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : Bloc d'un snapshot (début ou fin)
// ----------------------------------------------------------

interface BlocSnapshotProps {
  snapshot: ISnapshotDocument;
  variante: "debut" | "fin";
}

function BlocSnapshot({ snapshot, variante }: BlocSnapshotProps) {
  const estDebut = variante === "debut";

  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        estDebut
          ? "border-minpostel-blue/20 bg-minpostel-blue/[0.03]"
          : "border-cm-vert/20 bg-cm-vert/[0.03]",
      )}
    >
      {/* En-tête du bloc */}
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
              estDebut ? "bg-minpostel-blue/10" : "bg-cm-vert/10",
            )}
          >
            {estDebut ? (
              <FileText className="w-4 h-4 text-minpostel-blue" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-cm-vert" />
            )}
          </div>
          <div>
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                estDebut ? "text-minpostel-blue" : "text-cm-vert",
              )}
            >
              {estDebut
                ? "État au début de la session"
                : "Résumé de fin de session"}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Par {snapshot.nomRedacteur} —{" "}
              {formaterDateHeure(snapshot.horodatage)}
            </p>
          </div>
        </div>

        {/* Indicateur figé / horodaté */}
        <span
          className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0"
          title="Cet état est figé et horodaté"
        >
          <Lock className="w-3 h-3" />
        </span>
      </div>

      {/* Résumé textuel */}
      <p className="text-sm text-slate-700 leading-relaxed mb-2">
        {snapshot.resume}
      </p>

      {/* Contenu de la réponse (si fourni) */}
      {snapshot.contenuReponse && (
        <details className="mt-2 group">
          <summary
            className={cn(
              "text-xs font-medium cursor-pointer select-none",
              "text-slate-500 hover:text-slate-700 transition-colors",
              "flex items-center gap-1.5",
            )}
          >
            <span className="group-open:rotate-90 transition-transform inline-block">
              ▸
            </span>
            Voir le contenu complet du document à cet instant
          </summary>
          <div
            className={cn(
              "mt-2 p-3 rounded-md bg-white border border-slate-200",
              "text-sm text-slate-600 leading-relaxed whitespace-pre-wrap",
              "max-h-64 overflow-y-auto",
            )}
          >
            {snapshot.contenuReponse}
          </div>
        </details>
      )}
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export function EtatDocument({
  snapshotDebut,
  snapshotFin,
  chargement = false,
  className,
}: EtatDocumentProps) {
  return (
    <Card className={className} sansPadding>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-minpostel-blue" />
          <CardTitle>État du document</CardTitle>
        </div>
        {snapshotFin ? (
          <Badge variante="succes">Session clôturée</Badge>
        ) : (
          <Badge variante="info">Session en cours</Badge>
        )}
      </CardHeader>

      <CardBody className="space-y-4">
        {chargement && <SkeletonEtatDocument />}

        {!chargement && !snapshotDebut && (
          <p className="text-sm text-slate-400 text-center py-4">
            Aucun état initial n'a encore été enregistré pour ce document.
          </p>
        )}

        {!chargement && snapshotDebut && (
          <BlocSnapshot snapshot={snapshotDebut} variante="debut" />
        )}

        {!chargement && snapshotFin && (
          <BlocSnapshot snapshot={snapshotFin} variante="fin" />
        )}
      </CardBody>
    </Card>
  );
}
