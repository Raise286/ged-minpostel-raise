// ============================================================
// Composant : SignatureCachet
// CHEMIN    : components/dossiers/SignatureCachet.tsx
// GED-MINPOSTEL — Bloc de signature électronique et cachet
//                 numérique pour les réponses officielles
//
// Ce composant affiche la signature apposée par un agent
// autorisé (Ministre, SG, Directeur) sur une réponse officielle.
//
// Deux modes :
//   1. APERÇU (readOnly=true) : affiche la signature déjà apposée
//   2. APPOSITION (readOnly=false) : permet de signer le document
//
// La "signature électronique" ici est de nature institutionnelle :
//   - Nom et fonction de l'agent
//   - Date et heure d'apposition
//   - Identifiant unique de signature (hash visuel)
//   - Cachet MINPOSTEL (SVG)
// ============================================================

"use client";

import * as React from "react";
import { CheckCircle2, Lock, Stamp, AlertTriangle, User } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/stores/auth.store";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

/** Données d'une signature apposée */
export interface ISignature {
  /** Nom complet de l'agent signataire */
  nomSignataire: string;
  /** Fonction officielle du signataire */
  fonctionSignataire: string;
  /** Date/heure ISO d'apposition */
  dateSignature: string;
  /** Identifiant unique de la signature (généré côté serveur) */
  idSignature: string;
}

export interface SignatureCachetProps {
  /** Signature déjà apposée (si le document est signé) */
  signature?: ISignature | null;
  /** Si true, le composant est en mode lecture seule */
  readOnly?: boolean;
  /** Callback appelé quand l'agent confirme son apposition */
  onSigner?: () => void;
  /** Indique qu'une opération de signature est en cours */
  signatureEnCours?: boolean;
  /** Classe CSS additionnelle */
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Cachet MINPOSTEL (SVG)
// Représentation symbolique du cachet officiel
// ----------------------------------------------------------

function CachetMinpostel({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={cn("w-24 h-24 opacity-15", className)}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Cercle extérieur */}
      <circle
        cx="60"
        cy="60"
        r="56"
        fill="none"
        stroke="#0D2B5E"
        strokeWidth="3"
      />
      {/* Cercle intérieur */}
      <circle
        cx="60"
        cy="60"
        r="45"
        fill="none"
        stroke="#0D2B5E"
        strokeWidth="1.5"
      />
      {/* Texte circulaire supérieur */}
      <path id="cercle-sup" d="M 18 60 A 42 42 0 0 1 102 60" fill="none" />
      <text fontSize="8" fontWeight="bold" fill="#0D2B5E">
        <textPath href="#cercle-sup" startOffset="8%">
          RÉPUBLIQUE DU CAMEROUN
        </textPath>
      </text>
      {/* Texte circulaire inférieur */}
      <path id="cercle-inf" d="M 18 60 A 42 42 0 0 0 102 60" fill="none" />
      <text fontSize="7" fill="#0D2B5E">
        <textPath href="#cercle-inf" startOffset="5%">
          MINPOSTEL — GED OFFICIEL
        </textPath>
      </text>
      {/* Étoile centrale */}
      <text
        x="60"
        y="55"
        textAnchor="middle"
        fontSize="22"
        fill="#FCD116"
        fontWeight="bold"
      >
        ★
      </text>
      {/* Sigle */}
      <text
        x="60"
        y="70"
        textAnchor="middle"
        fontSize="9"
        fill="#0D2B5E"
        fontWeight="bold"
        letterSpacing="1"
      >
        MINPOSTEL
      </text>
    </svg>
  );
}

// ----------------------------------------------------------
// Sous-composant : Bloc signature apposée (mode lecture)
// ----------------------------------------------------------

function SignatureApposee({
  signature,
  className,
}: {
  signature: ISignature;
  className?: string;
}) {
  // Formatage de la date d'apposition
  const dateFormatee = React.useMemo(() => {
    try {
      return format(
        new Date(signature.dateSignature),
        "EEEE d MMMM yyyy 'à' HH:mm",
        {
          locale: fr,
        },
      );
    } catch {
      return signature.dateSignature;
    }
  }, [signature.dateSignature]);

  // Extrait les 8 derniers caractères de l'ID pour l'affichage court
  const idCourt = signature.idSignature.slice(-8).toUpperCase();

  return (
    <div
      className={cn(
        "relative border-2 border-cm-vert/30 rounded-xl p-5 bg-cm-vert/[0.03]",
        "overflow-hidden",
        className,
      )}
    >
      {/* Cachet en filigrane */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none select-none">
        <CachetMinpostel />
      </div>

      {/* Contenu principal */}
      <div className="relative z-10 flex items-start gap-4">
        {/* Icône de validation */}
        <div className="w-10 h-10 rounded-full bg-cm-vert/10 flex items-center justify-center shrink-0 mt-0.5">
          <CheckCircle2 className="w-5 h-5 text-cm-vert" />
        </div>

        <div className="flex-1 min-w-0">
          {/* Titre */}
          <p className="text-xs font-semibold uppercase tracking-widest text-cm-vert mb-3">
            Document signé électroniquement
          </p>

          {/* Informations signataire */}
          <div className="space-y-1">
            {/* Nom */}
            <p className="font-display text-base font-bold text-minpostel-navy leading-tight">
              {signature.nomSignataire}
            </p>

            {/* Fonction */}
            <p className="text-sm text-slate-600 font-medium">
              {signature.fonctionSignataire}
            </p>

            {/* Séparateur */}
            <div className="w-12 h-px bg-cm-vert/30 my-2" />

            {/* Date */}
            <p className="text-xs text-slate-500">
              Signé le{" "}
              <span className="font-medium text-slate-700">{dateFormatee}</span>
            </p>

            {/* Identifiant de signature */}
            <div className="flex items-center gap-1.5 mt-1">
              <Lock className="w-3 h-3 text-slate-400 shrink-0" />
              <p className="font-mono text-[10px] text-slate-400">
                SIG-{idCourt}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bandeau tricolore décoratif en bas */}
      <div className="absolute bottom-0 left-0 right-0 h-1 flex">
        <div className="flex-1 bg-cm-vert" />
        <div className="flex-1 bg-cm-rouge" />
        <div className="flex-1 bg-cm-jaune" />
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : Zone d'apposition de la signature
// ----------------------------------------------------------

function ZoneAppositionSignature({
  onSigner,
  signatureEnCours = false,
  nomSignataire,
  fonctionSignataire,
  className,
}: {
  onSigner: () => void;
  signatureEnCours?: boolean;
  nomSignataire: string;
  fonctionSignataire: string;
  className?: string;
}) {
  // L'agent doit confirmer explicitement avant de signer
  const [confirmationVisible, setConfirmationVisible] = React.useState(false);

  return (
    <div
      className={cn(
        "border-2 border-dashed border-slate-300 rounded-xl p-5",
        "bg-slate-50 hover:border-minpostel-blue/40 transition-colors",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        {/* Icône */}
        <div className="w-10 h-10 rounded-full bg-minpostel-blue/10 flex items-center justify-center shrink-0 mt-0.5">
          <Stamp className="w-5 h-5 text-minpostel-blue" />
        </div>

        <div className="flex-1">
          {/* En-tête */}
          <p className="text-sm font-semibold text-slate-700 mb-0.5">
            Apposer votre signature
          </p>
          <p className="text-xs text-slate-500 mb-3">
            En tant que{" "}
            <span className="font-medium text-slate-700">
              {fonctionSignataire}
            </span>
            , vous allez signer électroniquement ce document au nom de{" "}
            <span className="font-medium text-minpostel-navy">
              {nomSignataire}
            </span>
            .
          </p>

          {/* Avertissement légal */}
          <div className="flex items-start gap-2 bg-cm-jaune/10 border border-cm-jaune/30 rounded-lg p-3 mb-4">
            <AlertTriangle className="w-4 h-4 text-cm-jaune shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Cette action est{" "}
              <strong className="text-slate-800">irréversible</strong>. La
              signature électronique sera horodatée et enregistrée dans le
              journal d'audit du système.
            </p>
          </div>

          {/* Bouton / Confirmation */}
          {!confirmationVisible ? (
            <Button
              variante="secondary"
              taille="sm"
              iconeGauche={<Stamp className="w-4 h-4" />}
              onClick={() => setConfirmationVisible(true)}
              disabled={signatureEnCours}
            >
              Signer le document
            </Button>
          ) : (
            // Zone de confirmation explicite
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 bg-white border border-minpostel-blue/30 rounded-lg">
              <p className="text-sm text-slate-700 flex-1">
                Confirmez-vous l'apposition de votre signature électronique ?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variante="ghost"
                  taille="sm"
                  onClick={() => setConfirmationVisible(false)}
                  disabled={signatureEnCours}
                >
                  Annuler
                </Button>
                <Button
                  variante="primary"
                  taille="sm"
                  iconeGauche={
                    signatureEnCours ? (
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={onSigner}
                  chargement={signatureEnCours}
                >
                  Confirmer la signature
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal : SignatureCachet
// ----------------------------------------------------------

export function SignatureCachet({
  signature,
  readOnly = false,
  onSigner,
  signatureEnCours = false,
  className,
}: SignatureCachetProps) {
  // Récupération de l'utilisateur connecté pour pré-remplir le bloc
  const { utilisateur } = useAuthStore();

  // Nom et fonction du signataire courant
  const nomSignataire = utilisateur
    ? `${utilisateur.prenom} ${utilisateur.nom}`
    : "Agent non identifié";

  const fonctionSignataire =
    utilisateur?.libelleEntiteRattachement ??
    utilisateur?.role ??
    "Agent MINPOSTEL";

  // Cas 1 : Document déjà signé → affichage de la signature
  if (signature) {
    return <SignatureApposee signature={signature} className={className} />;
  }

  // Cas 2 : Lecture seule sans signature → message neutre
  if (readOnly) {
    return (
      <div
        className={cn(
          "border border-slate-200 rounded-xl p-5 bg-slate-50 flex items-center gap-3",
          className,
        )}
      >
        <User className="w-5 h-5 text-slate-300 shrink-0" />
        <p className="text-sm text-slate-400 italic">
          Aucune signature apposée sur ce document.
        </p>
      </div>
    );
  }

  // Cas 3 : Mode apposition (formulaire de signature)
  return (
    <ZoneAppositionSignature
      onSigner={onSigner ?? (() => {})}
      signatureEnCours={signatureEnCours}
      nomSignataire={nomSignataire}
      fonctionSignataire={fonctionSignataire}
      className={className}
    />
  );
}
