// ============================================================
// Composant : CircuitProgressBar
// CHEMIN    : components/dossiers/CircuitProgressBar.tsx
// GED-MINPOSTEL — Visualisation du circuit documentaire à 3 phases
//
// Architecture du circuit (v2) :
//
//   PHASE 1 — Enregistrement / Assignation (non répétable)
//     Aller  : CC(0) → SG(1) → SecMin(2) → Ministre(3)
//     Retour : Ministre(3) → SecMin(4) → SG(5) → CC(6)
//
//   PHASE 2 — Traitement interne (répétable N fois)
//     Aller  : Dir(7) → SsDir(8) → Chef(9) → Cadre(10)
//     Retour : Cadre(10) → Chef(11) → SsDir(12) → Dir(13) → CC(14)
//
//   PHASE 3 — Validation (répétable N fois)
//     Aller  : CC(15) → SG(16) → SecMin(17) → Ministre(18)
//     Retour : Ministre(18) → SecMin(19) → SG(20) → CC(21) → Expédié(22)
//
// Le numéro de passage (passageTraitementInterne / passageValidation)
// est affiché dans le bandeau de position et les titres de section.
// ============================================================

"use client";

import * as React from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Building2,
  Users,
  FileText,
  Send,
  Stamp,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { StatutDossier } from "@/lib/types";
import { libelleStatutDynamique } from "@/lib/constants/statuts";
import type { IDossierResume, IEtapeCircuit } from "@/lib/types";

// ----------------------------------------------------------
// Types internes
// ----------------------------------------------------------

type TypeNoeud = "etape" | "liaison";
type SensNoeud =
  | "Aller"
  | "Retour"
  | "Traitement"
  | "Validation"
  | "Expédition";

interface INoeudCircuit {
  id: number;
  label: string;
  labelLong: string;
  sens: SensNoeud;
  type: TypeNoeud;
  icone?: React.ElementType;
  statuts: StatutDossier[];
}

// ----------------------------------------------------------
// Correspondance statut → position numérique dans le circuit
// ----------------------------------------------------------

const STATUT_VERS_NOEUD: Partial<Record<StatutDossier, number>> = {
  // Phase 1 — Aller
  [StatutDossier.ENREG]: 0,
  [StatutDossier.TRANS_SM]: 1,
  [StatutDossier.CABINET]: 2,
  [StatutDossier.ATTRIB]: 3,
  // Phase 1 — Retour
  [StatutDossier.RETOUR_SEC_MIN_P1]: 4,
  [StatutDossier.RETOUR_SG_P1]: 5,

  // Phase 2 — Aller (traitement interne)
  [StatutDossier.DIR_RECEPTION]: 7,
  [StatutDossier.SSDIR_RECEPTION]: 8,
  [StatutDossier.SERVICE_RECEPTION]: 9,
  [StatutDossier.EN_TRAITEMENT]: 10,
  // Phase 2 — Retour
  [StatutDossier.REPONSE_PRODUITE]: 11,
  [StatutDossier.VALID_CHEF_SVC]: 12,
  [StatutDossier.VALID_SSDIR]: 13,
  [StatutDossier.VALID_DIR]: 14,

  // Phase 3 — Aller (validation)
  [StatutDossier.VAL_CC]: 15,
  [StatutDossier.VAL_SG_ALLER]: 16,
  [StatutDossier.VALID_SG]: 17,
  // Phase 3 — Retour
  [StatutDossier.VALID_MINISTRE]: 18,
  [StatutDossier.RETOUR_SEC_MIN_VAL]: 19,
  [StatutDossier.RETOUR_SG_VAL]: 20,

  // Rejets : affichés à la même position que leur déclencheur
  [StatutDossier.REJETE_MINISTRE]: 18, // position Ministre
  [StatutDossier.REJETE_PARTIEL]: 13, // position Sous-Dir retour

  // Terminaux
  [StatutDossier.EXPEDIE]: 21,
  [StatutDossier.CLOTURE_FAV]: 21,
  [StatutDossier.CLOTURE_DEF]: 21,
  [StatutDossier.ARCHIVE]: 21,
};

// ----------------------------------------------------------
// PHASE 1 — Enregistrement / Assignation
// Aller : CC → SG → SecMin → Ministre
// Retour : Ministre → SecMin → SG → CC
// ----------------------------------------------------------

const SECTION_PHASE1: INoeudCircuit[] = [
  {
    id: 0,
    type: "etape",
    sens: "Aller",
    label: "Courrier\nCentral",
    labelLong: "Courrier Central",
    icone: FileText,
    statuts: [StatutDossier.ENREG],
  },
  {
    id: -1,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 1,
    type: "etape",
    sens: "Aller",
    label: "Sec.\nGénéral",
    labelLong: "Secrétariat Général",
    icone: Building2,
    statuts: [StatutDossier.TRANS_SM],
  },
  {
    id: -2,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 2,
    type: "etape",
    sens: "Aller",
    label: "Sec.\nMinistre",
    labelLong: "Secrétariat du Ministre",
    icone: Users,
    statuts: [StatutDossier.CABINET],
  },
  {
    id: -3,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 3,
    type: "etape",
    sens: "Aller",
    label: "Cabinet\nMinistre",
    labelLong: "Cabinet du Ministre",
    icone: Stamp,
    statuts: [StatutDossier.ATTRIB],
  },
  {
    id: -4,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 4,
    type: "etape",
    sens: "Retour",
    label: "Sec.\nMinistre",
    labelLong: "Secrétariat du Ministre",
    icone: Users,
    statuts: [StatutDossier.RETOUR_SEC_MIN_P1],
  },
  {
    id: -5,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 5,
    type: "etape",
    sens: "Retour",
    label: "Sec.\nGénéral",
    labelLong: "Secrétariat Général",
    icone: Building2,
    statuts: [StatutDossier.RETOUR_SG_P1],
  },
];

// ----------------------------------------------------------
// PHASE 2 — Traitement interne (répétable)
// Aller  : Dir → SsDir → Chef → Cadre
// Retour : Cadre → Chef → SsDir → Dir → CC
// ----------------------------------------------------------

const SECTION_PHASE2: INoeudCircuit[] = [
  {
    id: 7,
    type: "etape",
    sens: "Aller",
    label: "Direction\nassignée",
    labelLong: "Direction assignée",
    icone: Building2,
    statuts: [StatutDossier.DIR_RECEPTION],
  },
  {
    id: -7,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 8,
    type: "etape",
    sens: "Aller",
    label: "Sous-\nDirection",
    labelLong: "Sous-Direction",
    icone: Building2,
    statuts: [StatutDossier.SSDIR_RECEPTION],
  },
  {
    id: -8,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 9,
    type: "etape",
    sens: "Aller",
    label: "Chef de\nService",
    labelLong: "Chef de Service",
    icone: Users,
    statuts: [StatutDossier.SERVICE_RECEPTION],
  },
  {
    id: -9,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 10,
    type: "etape",
    sens: "Traitement",
    label: "Cadre\nTraitant",
    labelLong: "Cadre Traitant",
    icone: FileText,
    statuts: [StatutDossier.EN_TRAITEMENT],
  },
  {
    id: -10,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 11,
    type: "etape",
    sens: "Retour",
    label: "Chef de\nService",
    labelLong: "Chef de Service",
    icone: Users,
    statuts: [StatutDossier.REPONSE_PRODUITE],
  },
  {
    id: -11,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 12,
    type: "etape",
    sens: "Retour",
    label: "Sous-\nDirection",
    labelLong: "Sous-Direction",
    icone: Building2,
    statuts: [StatutDossier.VALID_CHEF_SVC, StatutDossier.REJETE_PARTIEL],
  },
  {
    id: -12,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 13,
    type: "etape",
    sens: "Retour",
    label: "Direction",
    labelLong: "Direction assignée",
    icone: Building2,
    statuts: [StatutDossier.VALID_SSDIR],
  },
  {
    id: -13,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 14,
    type: "etape",
    sens: "Retour",
    label: "Courrier\nCentral",
    labelLong: "Courrier Central",
    icone: FileText,
    statuts: [StatutDossier.VALID_DIR],
  },
];

// ----------------------------------------------------------
// PHASE 3 — Validation (répétable)
// Aller  : CC → SG → SecMin → Ministre
// Retour : Ministre → SecMin → SG → CC → Expédié
// ----------------------------------------------------------

const SECTION_PHASE3: INoeudCircuit[] = [
  {
    id: 15,
    type: "etape",
    sens: "Aller",
    label: "Courrier\nCentral",
    labelLong: "Courrier Central",
    icone: FileText,
    statuts: [StatutDossier.VAL_CC],
  },
  {
    id: -15,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 16,
    type: "etape",
    sens: "Aller",
    label: "Sec.\nGénéral",
    labelLong: "Secrétariat Général",
    icone: Building2,
    statuts: [StatutDossier.VAL_SG_ALLER],
  },
  {
    id: -16,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 17,
    type: "etape",
    sens: "Aller",
    label: "Sec.\nMinistre",
    labelLong: "Secrétariat du Ministre",
    icone: Users,
    statuts: [StatutDossier.VALID_SG],
  },
  {
    id: -17,
    type: "liaison",
    sens: "Aller",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 18,
    type: "etape",
    sens: "Validation",
    label: "Cabinet\nMinistre",
    labelLong: "Cabinet du Ministre",
    icone: Stamp,
    statuts: [StatutDossier.VALID_MINISTRE, StatutDossier.REJETE_MINISTRE],
  },
  {
    id: -18,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 19,
    type: "etape",
    sens: "Retour",
    label: "Sec.\nMinistre",
    labelLong: "Secrétariat du Ministre",
    icone: Users,
    statuts: [StatutDossier.RETOUR_SEC_MIN_VAL],
  },
  {
    id: -19,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 20,
    type: "etape",
    sens: "Retour",
    label: "Sec.\nGénéral",
    labelLong: "Secrétariat Général",
    icone: Building2,
    statuts: [StatutDossier.RETOUR_SG_VAL],
  },
  {
    id: -20,
    type: "liaison",
    sens: "Retour",
    label: "C.L.",
    labelLong: "Courrier de Liaison",
    statuts: [],
  },
  {
    id: 21,
    type: "etape",
    sens: "Expédition",
    label: "Courrier\nCentral",
    labelLong: "Courrier Central",
    icone: Send,
    statuts: [
      StatutDossier.EXPEDIE,
      StatutDossier.CLOTURE_FAV,
      StatutDossier.CLOTURE_DEF,
      StatutDossier.ARCHIVE,
    ],
  },
];

// ----------------------------------------------------------
// Ordre global des nœuds étapes (positions 0→21)
// ----------------------------------------------------------

const ORDRE_GLOBAL = [
  ...SECTION_PHASE1.filter((n) => n.type === "etape").map((n) => n.id),
  // Note : on insère une position fictive 6 pour le CC de transition
  // entre phase 1 retour et phase 2 aller (nœud implicite, pas affiché)
  ...SECTION_PHASE2.filter((n) => n.type === "etape").map((n) => n.id),
  ...SECTION_PHASE3.filter((n) => n.type === "etape").map((n) => n.id),
];
// [0,1,2,3,4,5, 7,8,9,10,11,12,13,14, 15,16,17,18,19,20,21]

// ----------------------------------------------------------
// État d'un nœud
// ----------------------------------------------------------

type EtatNoeud = "done" | "active" | "pending" | "rejected";

function getEtatNoeud(
  noeud: INoeudCircuit,
  positionActuelle: number,
  statutActuel: StatutDossier,
): EtatNoeud {
  if (noeud.type === "liaison") return "pending";
  const pos = ORDRE_GLOBAL.indexOf(noeud.id);
  if (pos < 0) return "pending";
  if (pos < positionActuelle) return "done";
  if (pos === positionActuelle) {
    if (
      noeud.statuts.includes(StatutDossier.REJETE_MINISTRE) &&
      statutActuel === StatutDossier.REJETE_MINISTRE
    )
      return "rejected";
    if (
      noeud.statuts.includes(StatutDossier.REJETE_PARTIEL) &&
      statutActuel === StatutDossier.REJETE_PARTIEL
    )
      return "rejected";
    return "active";
  }
  return "pending";
}

function getEtatLiaison(
  index: number,
  section: INoeudCircuit[],
  positionActuelle: number,
): EtatNoeud {
  const prevEtape = section
    .slice(0, index)
    .reverse()
    .find((n) => n.type === "etape");
  const nextEtape = section.slice(index + 1).find((n) => n.type === "etape");
  const prevPos = prevEtape ? ORDRE_GLOBAL.indexOf(prevEtape.id) : -1;
  const nextPos = nextEtape ? ORDRE_GLOBAL.indexOf(nextEtape.id) : -1;
  const prevDone = prevPos >= 0 && prevPos < positionActuelle;
  const nextDone = nextPos >= 0 && nextPos <= positionActuelle;
  if (prevDone && nextDone) return "done";
  if (prevDone) return "active";
  return "pending";
}

// ----------------------------------------------------------
// Libellé de position enrichi (avec passage)
// ----------------------------------------------------------

function getLabelPosition(
  dossier: Pick<
    IDossierResume,
    "statutActuel" | "passageTraitementInterne" | "passageValidation"
  >,
  directionAssignee?: string,
): string {
  const { statutActuel } = dossier;

  // Terminaux
  if (statutActuel === StatutDossier.CLOTURE_FAV)
    return "Clôturé favorablement";
  if (statutActuel === StatutDossier.CLOTURE_DEF)
    return "Clôturé défavorablement";
  if (statutActuel === StatutDossier.ARCHIVE) return "Archivé";

  if (statutActuel === StatutDossier.REJETE_MINISTRE) {
    return "Cabinet du Ministre — Corrections demandées";
  }

  // Libellé dynamique avec numéro de passage
  let libelle = libelleStatutDynamique(dossier);

  // Personnalisation du nom de direction si disponible
  if (
    directionAssignee &&
    (statutActuel === StatutDossier.DIR_RECEPTION ||
      statutActuel === StatutDossier.SSDIR_RECEPTION ||
      statutActuel === StatutDossier.SERVICE_RECEPTION ||
      statutActuel === StatutDossier.EN_TRAITEMENT ||
      statutActuel === StatutDossier.REPONSE_PRODUITE ||
      statutActuel === StatutDossier.VALID_CHEF_SVC ||
      statutActuel === StatutDossier.VALID_SSDIR ||
      statutActuel === StatutDossier.VALID_DIR)
  ) {
    libelle = libelle.replace("Direction assignée", directionAssignee);
  }

  return libelle;
}

// ----------------------------------------------------------
// Sous-composant : NoeudEtape
// ----------------------------------------------------------

interface NoeudEtapeProps {
  noeud: INoeudCircuit;
  etat: EtatNoeud;
  estPremier: boolean;
  estDernier: boolean;
  etatLiaisonBefore: EtatNoeud;
}

function NoeudEtape({
  noeud,
  etat,
  estPremier,
  etatLiaisonBefore,
}: NoeudEtapeProps) {
  const Icone = noeud.icone ?? Circle;
  const lignes = noeud.label.split("\n");

  return (
    <div className="flex flex-col items-center" style={{ minWidth: 64 }}>
      <div className="flex items-center w-full">
        {!estPremier && (
          <div
            className={cn(
              "flex-1 h-0.5 transition-colors duration-500",
              etatLiaisonBefore === "done"
                ? "bg-cm-vert"
                : etatLiaisonBefore === "active"
                  ? "bg-gradient-to-r from-cm-vert to-slate-200"
                  : "bg-slate-200",
            )}
          />
        )}

        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center",
            "border-2 transition-all duration-300 shrink-0 relative z-10",
            etat === "done" && "bg-cm-vert border-cm-vert",
            etat === "active" &&
              "bg-white border-cm-vert shadow-[0_0_0_4px_rgba(0,122,94,0.15)]",
            etat === "pending" && "bg-white border-slate-200",
            etat === "rejected" && "bg-cm-rouge/10 border-cm-rouge",
          )}
          aria-label={`${noeud.labelLong} — ${etat === "done" ? "Effectué" : etat === "active" ? "En cours" : etat === "rejected" ? "Rejeté" : "À venir"}`}
        >
          {etat === "done" ? (
            <CheckCircle2 className="w-4 h-4 text-white" strokeWidth={2.5} />
          ) : etat === "rejected" ? (
            <AlertTriangle className="w-4 h-4 text-cm-rouge" />
          ) : (
            <Icone
              className={cn(
                "w-3.5 h-3.5",
                etat === "active" ? "text-cm-vert" : "text-slate-300",
              )}
            />
          )}
        </div>
      </div>

      <div
        className={cn(
          "mt-1.5 text-center",
          etat === "done" && "text-cm-vert",
          etat === "active" && "text-cm-vert font-semibold",
          etat === "pending" && "text-slate-400",
          etat === "rejected" && "text-cm-rouge",
        )}
      >
        {lignes.map((l, i) => (
          <span key={i} className="block text-[10px] leading-tight">
            {l}
          </span>
        ))}
        <span
          className={cn(
            "block text-[9px] mt-0.5 opacity-70",
            etat === "active" && "opacity-100",
          )}
        >
          {noeud.sens}
        </span>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : NoeudLiaison
// ----------------------------------------------------------

function NoeudLiaison({ etat }: { etat: EtatNoeud }) {
  return (
    <div className="flex flex-col items-center" style={{ minWidth: 32 }}>
      <div className="flex items-center w-full mt-[14px]">
        <div
          className={cn(
            "w-3 h-0.5",
            etat === "done" ? "bg-cm-vert" : "bg-slate-200",
          )}
        />
        <div
          className={cn(
            "w-4 h-4 rounded-full border flex items-center justify-center shrink-0",
            etat === "done"
              ? "border-cm-vert bg-cm-vert/10"
              : "border-slate-200 bg-white",
          )}
          title="Courrier de Liaison"
        >
          <div
            className={cn(
              "w-1.5 h-1.5 rounded-full",
              etat === "done" ? "bg-cm-vert" : "bg-slate-200",
            )}
          />
        </div>
        <div
          className={cn(
            "w-3 h-0.5",
            etat === "done" ? "bg-cm-vert" : "bg-slate-200",
          )}
        />
      </div>
      <span className="text-[8px] text-slate-300 mt-1 italic leading-none text-center">
        C.L.
      </span>
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : SectionCircuit
// ----------------------------------------------------------

interface SectionCircuitProps {
  titre: string;
  sous_titre: string;
  badge?: string;
  noeuds: INoeudCircuit[];
  positionActuelle: number;
  statutActuel: StatutDossier;
  defaultOuvert?: boolean;
}

function SectionCircuit({
  titre,
  sous_titre,
  badge,
  noeuds,
  positionActuelle,
  statutActuel,
  defaultOuvert = true,
}: SectionCircuitProps) {
  const [ouvert, setOuvert] = React.useState(defaultOuvert);

  const estActive = noeuds.some((n) => {
    if (n.type !== "etape") return false;
    return ORDRE_GLOBAL.indexOf(n.id) === positionActuelle;
  });

  const estComplete = noeuds
    .filter((n) => n.type === "etape")
    .every((n) => ORDRE_GLOBAL.indexOf(n.id) < positionActuelle);

  return (
    <div
      className={cn(
        "rounded-xl border transition-colors duration-300",
        estActive
          ? "border-cm-vert/30 bg-cm-vert/[0.02]"
          : estComplete
            ? "border-slate-100 bg-slate-50/50"
            : "border-slate-100",
      )}
    >
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        className={cn(
          "w-full flex items-center gap-3 px-4 py-3 text-left",
          "hover:bg-slate-50/80 transition-colors rounded-xl",
          ouvert && "rounded-b-none",
        )}
        aria-expanded={ouvert}
      >
        <div
          className={cn(
            "w-2.5 h-2.5 rounded-full shrink-0",
            estComplete
              ? "bg-cm-vert"
              : estActive
                ? "bg-cm-vert animate-pulse"
                : "bg-slate-200",
          )}
        />
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-xs font-semibold uppercase tracking-wide",
              estActive
                ? "text-cm-vert"
                : estComplete
                  ? "text-slate-500"
                  : "text-slate-400",
            )}
          >
            {titre}
          </p>
          <p className="text-[11px] text-slate-400 truncate">{sous_titre}</p>
        </div>

        {badge && (
          <span className="text-[10px] bg-minpostel-blue/10 text-minpostel-blue px-2 py-0.5 rounded-full font-medium shrink-0">
            {badge}
          </span>
        )}

        {estComplete && !badge && (
          <span className="text-[10px] bg-cm-vert/10 text-cm-vert px-2 py-0.5 rounded-full font-medium shrink-0">
            Complété
          </span>
        )}

        {ouvert ? (
          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        )}
      </button>

      {ouvert && (
        <div className="px-4 pb-4 pt-1 overflow-x-auto">
          <div className="flex items-start min-w-max gap-0">
            {noeuds.map((noeud, i) => {
              if (noeud.type === "liaison") {
                const etat = getEtatLiaison(i, noeuds, positionActuelle);
                return <NoeudLiaison key={noeud.id} etat={etat} />;
              }

              const etat = getEtatNoeud(noeud, positionActuelle, statutActuel);
              const liaisonBefore = noeuds
                .slice(0, i)
                .reverse()
                .find((n) => n.type === "liaison");
              const etatLiaisonBefore = liaisonBefore
                ? getEtatLiaison(
                    noeuds.indexOf(liaisonBefore),
                    noeuds,
                    positionActuelle,
                  )
                : "pending";

              return (
                <NoeudEtape
                  key={noeud.id}
                  noeud={noeud}
                  etat={etat}
                  estPremier={i === 0}
                  estDernier={i === noeuds.length - 1}
                  etatLiaisonBefore={etatLiaisonBefore}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------
// Props du composant principal
// ----------------------------------------------------------

export interface CircuitProgressBarProps {
  /** Dossier complet (pour les numéros de passage et le statut) */
  dossier: Pick<
    IDossierResume,
    | "statutActuel"
    | "passageTraitementInterne"
    | "passageValidation"
    | "directionAssignee"
  >;
  /** Étapes déjà effectuées (historique réel depuis l'API) */
  etapesCircuit?: IEtapeCircuit[];
  /** Classe CSS additionnelle */
  className?: string;
}

// ----------------------------------------------------------
// Composant principal : CircuitProgressBar
// ----------------------------------------------------------

export function CircuitProgressBar({
  dossier,
  etapesCircuit = [],
  className,
}: CircuitProgressBarProps) {
  const {
    statutActuel,
    passageTraitementInterne = 1,
    passageValidation = 1,
  } = dossier;
  const positionActuelle = STATUT_VERS_NOEUD[statutActuel] ?? 0;
  const directionNom = dossier.directionAssignee?.intituleComplet;

  // Avancement global sur 21 positions
  const pourcentage = Math.round((positionActuelle / 21) * 100);

  const labelPosition = getLabelPosition(
    { statutActuel, passageTraitementInterne, passageValidation },
    directionNom,
  );

  const estCloture = [
    StatutDossier.CLOTURE_FAV,
    StatutDossier.CLOTURE_DEF,
    StatutDossier.ARCHIVE,
  ].includes(statutActuel);

  const estRejete = [
    StatutDossier.REJETE_MINISTRE,
    StatutDossier.REJETE_PARTIEL,
  ].includes(statutActuel);

  // Quelle section est active ?
  const phase1Active = positionActuelle <= 5;
  const phase2Active = positionActuelle >= 7 && positionActuelle <= 14;
  const phase3Active = positionActuelle >= 15;

  // Titre de la phase 2 : indique le numéro de passage
  const titrePhase2 =
    passageTraitementInterne > 1
      ? `Phase 2 — Traitement interne (${passageTraitementInterne}e passage)`
      : "Phase 2 — Traitement interne";

  // Titre de la phase 3 : indique le numéro de passage
  const titrePhase3 =
    passageValidation > 1
      ? `Phase 3 — Validation (${passageValidation}e passage)`
      : "Phase 3 — Validation";

  return (
    <div className={cn("space-y-3", className)}>
      {/* ── Bandeau de position ── */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-3 rounded-xl",
          estCloture && statutActuel === StatutDossier.CLOTURE_FAV
            ? "bg-cm-vert/10 border border-cm-vert/30"
            : estCloture || estRejete
              ? "bg-cm-rouge/10 border border-cm-rouge/30"
              : "bg-minpostel-navy/5 border border-minpostel-navy/10",
        )}
      >
        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
            estCloture && statutActuel === StatutDossier.CLOTURE_FAV
              ? "bg-cm-vert/20"
              : estCloture || estRejete
                ? "bg-cm-rouge/20"
                : "bg-minpostel-navy/10",
          )}
        >
          {estCloture ? (
            statutActuel === StatutDossier.CLOTURE_FAV ? (
              <CheckCircle2 className="w-4 h-4 text-cm-vert" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-cm-rouge" />
            )
          ) : estRejete ? (
            <AlertTriangle className="w-4 h-4 text-cm-rouge" />
          ) : passageTraitementInterne > 1 || passageValidation > 1 ? (
            <RefreshCw className="w-4 h-4 text-minpostel-navy" />
          ) : (
            <Clock className="w-4 h-4 text-minpostel-navy" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-slate-500 uppercase tracking-wide font-medium">
            Position actuelle
          </p>
          <p
            className={cn(
              "text-sm font-semibold leading-tight",
              estCloture && statutActuel === StatutDossier.CLOTURE_FAV
                ? "text-cm-vert"
                : estCloture || estRejete
                  ? "text-cm-rouge"
                  : "text-minpostel-navy",
            )}
          >
            {labelPosition}
          </p>
        </div>

        {!estCloture && (
          <div className="shrink-0 text-right">
            <p className="text-[10px] text-slate-400 mb-1">Avancement</p>
            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-cm-vert rounded-full transition-all duration-700"
                style={{ width: `${pourcentage}%` }}
              />
            </div>
            <p className="text-[10px] text-cm-vert font-medium mt-0.5">
              {pourcentage}%
            </p>
          </div>
        )}
      </div>

      {/* ── Phase 1 — Enregistrement / Assignation ── */}
      <SectionCircuit
        titre="Phase 1 — Enregistrement / Assignation"
        sous_titre="Courrier Central → Cabinet du Ministre → Courrier Central"
        noeuds={SECTION_PHASE1}
        positionActuelle={positionActuelle}
        statutActuel={statutActuel}
        defaultOuvert={phase1Active || estCloture}
      />

      {/* ── Phase 2 — Traitement interne ── */}
      <SectionCircuit
        titre={titrePhase2}
        sous_titre={
          directionNom
            ? `${directionNom} → Sous-Direction → Chef de Service → Cadre Traitant`
            : "Direction → Sous-Direction → Chef de Service → Cadre Traitant"
        }
        badge={
          passageTraitementInterne > 1
            ? `×${passageTraitementInterne} passages`
            : undefined
        }
        noeuds={SECTION_PHASE2}
        positionActuelle={positionActuelle}
        statutActuel={statutActuel}
        defaultOuvert={phase2Active}
      />

      {/* ── Phase 3 — Validation ── */}
      <SectionCircuit
        titre={titrePhase3}
        sous_titre="Courrier Central → Secrétariat Général → Cabinet du Ministre → Expédition"
        badge={
          passageValidation > 1 ? `×${passageValidation} passages` : undefined
        }
        noeuds={SECTION_PHASE3}
        positionActuelle={positionActuelle}
        statutActuel={statutActuel}
        defaultOuvert={phase3Active}
      />
    </div>
  );
}
