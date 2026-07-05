// ============================================================
// Composant : SessionCorrection
// CHEMIN    : components/corrections/SessionCorrection.tsx
// GED-MINPOSTEL — Module Corrections (Section 3.7 du CDC)
//
// Chat collaboratif contextualisé à un dossier précis :
//   - Messages ordonnés chronologiquement, groupés par auteur
//   - Zone de saisie avec envoi (Entrée = envoyer, Maj+Entrée = retour ligne)
//   - Auto-scroll vers le dernier message
//   - Distinction visuelle message propre / message d'un autre acteur
//   - Bouton de clôture de session → déclenche le snapshot de fin
// ============================================================

"use client";

import * as React from "react";
import { Send, MessageSquare, FlagOff } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardBody,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  formaterDateHeure,
  formaterDateRelative,
} from "@/lib/utils/formatters";
import { useAuth } from "@/lib/hooks/useAuth";
import type { IMessageCorrection } from "@/lib/types";

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface SessionCorrectionProps {
  messages: IMessageCorrection[];
  /** Envoie un nouveau message (contenu brut) */
  onEnvoyerMessage: (contenu: string) => void;
  /** Envoi en cours (désactive le formulaire) */
  envoiEnCours?: boolean;
  /** Affiche un état de chargement initial (skeleton) */
  chargement?: boolean;
  /** La session est-elle déjà clôturée ? désactive la saisie si true */
  sessionCloturee?: boolean;
  /** Déclenche la clôture de la session (snapshot de fin) */
  onCloturerSession?: () => void;
  /** Clôture en cours */
  clotureEnCours?: boolean;
  className?: string;
}

// ----------------------------------------------------------
// Sous-composant : Skeleton de chargement
// ----------------------------------------------------------

function SkeletonMessages() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className={cn("flex gap-2.5", i % 2 === 0 && "flex-row-reverse")}
        >
          <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
          <div className="space-y-1.5 flex-1 max-w-[70%]">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-10 rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : Bulle de message
// ----------------------------------------------------------

interface BulleMessageProps {
  message: IMessageCorrection;
  estMonMessage: boolean;
  afficherEntete: boolean;
}

function BulleMessage({
  message,
  estMonMessage,
  afficherEntete,
}: BulleMessageProps) {
  // Messages système (snapshot début/fin de session) — affichage distinct
  if (message.typeMessage !== "MESSAGE") {
    return (
      <div className="flex items-center justify-center my-3">
        <span
          className={cn(
            "text-[11px] font-medium px-3 py-1 rounded-full",
            "bg-slate-100 text-slate-500 border border-slate-200",
          )}
        >
          {message.typeMessage === "ETAT_DOCUMENT" ? "📄 " : "🏁 "}
          {message.contenu}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn("flex gap-2.5 group", estMonMessage && "flex-row-reverse")}
    >
      {/* Avatar (seulement si en-tête affiché) */}
      {afficherEntete ? (
        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
            "text-xs font-bold text-white",
            estMonMessage ? "bg-cm-vert" : "bg-minpostel-navy",
          )}
          aria-hidden="true"
        >
          {message.nomAuteur
            .split(" ")
            .map((mot) => mot[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </div>
      ) : (
        <div className="w-8 shrink-0" />
      )}

      {/* Contenu du message */}
      <div
        className={cn(
          "flex flex-col max-w-[75%] min-w-0",
          estMonMessage && "items-end",
        )}
      >
        {/* En-tête : nom + rôle (seulement si premier message du groupe) */}
        {afficherEntete && (
          <p
            className={cn(
              "text-[11px] text-slate-400 mb-1 px-1",
              estMonMessage && "text-right",
            )}
          >
            <span className="font-medium text-slate-600">
              {message.nomAuteur}
            </span>
            {" — "}
            {message.roleAuteur.replace(/_/g, " ")}
          </p>
        )}

        {/* Bulle */}
        <div
          className={cn(
            "rounded-xl px-3.5 py-2 text-sm leading-relaxed break-words",
            estMonMessage
              ? "bg-cm-vert text-white rounded-tr-sm"
              : "bg-slate-100 text-slate-700 rounded-tl-sm",
          )}
        >
          {message.contenu}
        </div>

        {/* Horodatage (visible au survol) */}
        <span
          className={cn(
            "text-[10px] text-slate-400 mt-0.5 px-1 opacity-0 group-hover:opacity-100 transition-opacity",
          )}
          title={formaterDateHeure(message.dateEnvoi)}
        >
          {formaterDateRelative(message.dateEnvoi)}
        </span>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export function SessionCorrection({
  messages,
  onEnvoyerMessage,
  envoiEnCours = false,
  chargement = false,
  sessionCloturee = false,
  onCloturerSession,
  clotureEnCours = false,
  className,
}: SessionCorrectionProps) {
  const { utilisateur } = useAuth();
  const [saisie, setSaisie] = React.useState("");
  const refFinListe = React.useRef<HTMLDivElement>(null);

  // ----------------------------------------------------------
  // Auto-scroll vers le dernier message à chaque mise à jour
  // ----------------------------------------------------------
  React.useEffect(() => {
    refFinListe.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // ----------------------------------------------------------
  // Soumission du formulaire de saisie
  // ----------------------------------------------------------
  const soumettre = (e?: React.FormEvent) => {
    e?.preventDefault();
    const contenu = saisie.trim();
    if (!contenu || envoiEnCours || sessionCloturee) return;

    onEnvoyerMessage(contenu);
    setSaisie("");
  };

  // Entrée = envoyer, Maj+Entrée = retour à la ligne
  const gererTouche = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      soumettre();
    }
  };

  return (
    <Card className={cn("flex flex-col", className)} sansPadding>
      <CardHeader>
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-minpostel-blue" />
          <CardTitle>Échanges de correction</CardTitle>
        </div>

        {!sessionCloturee && onCloturerSession && (
          <Button
            variante="outline"
            taille="sm"
            iconeGauche={<FlagOff className="w-3.5 h-3.5" />}
            onClick={onCloturerSession}
            chargement={clotureEnCours}
          >
            Clôturer la session
          </Button>
        )}
      </CardHeader>

      {/* Liste des messages */}
      <CardBody className="flex-1 overflow-y-auto max-h-[480px] min-h-[280px]">
        {chargement && <SkeletonMessages />}

        {!chargement && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-10 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-3">
              <MessageSquare className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-600">
              Aucun échange pour le moment
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Démarrez la conversation sur ce dossier ci-dessous.
            </p>
          </div>
        )}

        {!chargement && messages.length > 0 && (
          <div className="space-y-3">
            {messages.map((message, index) => {
              const messagePrecedent = messages[index - 1];
              // Affiche l'en-tête (avatar + nom) si c'est le premier message
              // du groupe (auteur différent du message précédent)
              const afficherEntete =
                message.typeMessage !== "MESSAGE" ||
                !messagePrecedent ||
                messagePrecedent.idAuteur !== message.idAuteur ||
                messagePrecedent.typeMessage !== "MESSAGE";

              return (
                <BulleMessage
                  key={message.id}
                  message={message}
                  estMonMessage={message.idAuteur === utilisateur?.id}
                  afficherEntete={afficherEntete}
                />
              );
            })}
            {/* Ancre pour l'auto-scroll */}
            <div ref={refFinListe} />
          </div>
        )}
      </CardBody>

      {/* Zone de saisie */}
      <CardFooter className="flex-col items-stretch gap-2">
        {sessionCloturee ? (
          <p className="text-xs text-slate-400 text-center py-1">
            Cette session de correction est clôturée. Aucun nouveau message ne
            peut être ajouté.
          </p>
        ) : (
          <form onSubmit={soumettre} className="flex items-end gap-2 w-full">
            <textarea
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              onKeyDown={gererTouche}
              placeholder="Écrire un message… (Entrée pour envoyer, Maj+Entrée pour une nouvelle ligne)"
              rows={1}
              disabled={envoiEnCours}
              className={cn(
                "flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-minpostel-blue/40 focus:border-minpostel-blue",
                "placeholder:text-slate-400 max-h-32",
                "disabled:bg-slate-50 disabled:cursor-not-allowed",
              )}
            />
            <Button
              type="submit"
              variante="primary"
              taille="md"
              disabled={!saisie.trim()}
              chargement={envoiEnCours}
              iconeGauche={
                !envoiEnCours ? <Send className="w-4 h-4" /> : undefined
              }
              aria-label="Envoyer le message"
            >
              Envoyer
            </Button>
          </form>
        )}
      </CardFooter>
    </Card>
  );
}
