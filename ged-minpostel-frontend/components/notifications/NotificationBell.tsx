// ============================================================
// Composant : NotificationBell
// CHEMIN    : components/notifications/NotificationBell.tsx
// GED-MINPOSTEL — Cloche de notifications dans le Header
//
// Remplace le bouton simple du Header par un dropdown complet :
//   - Badge rouge compteur non lues
//   - Dropdown : liste des 5 dernières notifications
//   - Actions : "Tout marquer comme lu" + "Voir toutes"
//   - Clic sur une notification → redirige vers le dossier
//   - Fermeture au clic extérieur (useRef + useEffect)
// ============================================================

"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  AlertTriangle,
  Clock,
  FileCheck,
  FileX,
  FilePlus,
  X,
  Send
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";
import { useNotifications } from "@/lib/hooks/useNotifications";
import { ROUTES } from "@/lib/constants";
import type { INotification } from "@/lib/types";

// ----------------------------------------------------------
// Configuration visuelle par type de notification
// ----------------------------------------------------------

interface ITypeConfig {
  icone: React.ComponentType<{ className?: string }>;
  couleurBg: string;
  couleurIcone: string;
  libelle: string;
}

const TYPE_CONFIG: Record<INotification["type"], ITypeConfig> = {
  NOUVEAU_DOSSIER: {
    icone: FilePlus,
    couleurBg: "bg-blue-50",
    couleurIcone: "text-minpostel-blue",
    libelle: "Nouveau dossier",
  },
  VALIDATION_REQUISE: {
    icone: FileCheck,
    couleurBg: "bg-amber-50",
    couleurIcone: "text-amber-600",
    libelle: "Validation requise",
  },
  DOSSIER_REJETE: {
    icone: FileX,
    couleurBg: "bg-red-50",
    couleurIcone: "text-cm-rouge",
    libelle: "Dossier rejeté",
  },
  DELAI_DEPASSE: {
    icone: AlertTriangle,
    couleurBg: "bg-red-50",
    couleurIcone: "text-cm-rouge",
    libelle: "Délai dépassé",
  },
  DOSSIER_CLOTURE: {
    icone: FileCheck,
    couleurBg: "bg-green-50",
    couleurIcone: "text-cm-vert",
    libelle: "Dossier clôturé",
  },
  DOCUMENT_ENVOYE: {
    icone: Send,
    couleurBg: "bg-indigo-50",
    couleurIcone: "text-indigo-600",
    libelle: "Document envoyé",
  },
};

// ----------------------------------------------------------
// Sous-composant : Élément de notification dans le dropdown
// ----------------------------------------------------------

interface NotificationItemProps {
  notification: INotification;
  onMarquerLue: (id: string) => void;
  onNaviguer: (notification: INotification) => void;
}

function NotificationItem({
  notification,
  onMarquerLue,
  onNaviguer,
}: NotificationItemProps) {
  const config = TYPE_CONFIG[notification.type];
  const Icone = config.icone;

  /**
   * Formate la date relative en français.
   * Ex : "il y a 3 minutes", "il y a 2 jours"
   */
  const dateRelative = formatDistanceToNow(
    new Date(notification.dateCreation),
    {
      addSuffix: true,
      locale: fr,
    },
  );

  const handleClic = () => {
    // Marquer comme lue si ce n'est pas encore le cas
    if (!notification.lue) {
      onMarquerLue(notification.id);
    }
    // Naviguer vers le dossier si disponible
    onNaviguer(notification);
  };

  return (
    <button
      onClick={handleClic}
      className={cn(
        "w-full flex items-start gap-3 px-4 py-3 text-left",
        "hover:bg-slate-50 transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-minpostel-blue",
        // Fond légèrement coloré pour les non lues
        !notification.lue && "bg-blue-50/40",
      )}
      aria-label={`${notification.titre}${!notification.lue ? " (non lue)" : ""}`}
    >
      {/* Icône type notification */}
      <div
        className={cn(
          "shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5",
          config.couleurBg,
        )}
      >
        <Icone className={cn("w-4 h-4", config.couleurIcone)} />
      </div>

      {/* Contenu */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-sm leading-snug truncate",
              notification.lue
                ? "text-slate-600 font-normal"
                : "text-slate-800 font-semibold",
            )}
          >
            {notification.titre}
          </p>

          {/* Indicateur non lu */}
          {!notification.lue && (
            <span
              className="shrink-0 w-2 h-2 rounded-full bg-cm-rouge mt-1"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Numéro de référence si disponible */}
        {notification.numeroReference && (
          <p className="font-mono text-[10px] text-minpostel-blue mt-0.5">
            {notification.numeroReference}
          </p>
        )}

        {/* Date relative */}
        <div className="flex items-center gap-1 mt-1">
          <Clock className="w-3 h-3 text-slate-400" />
          <span className="text-[10px] text-slate-400">{dateRelative}</span>
        </div>
      </div>
    </button>
  );
}

// ----------------------------------------------------------
// Sous-composant : Squelette de chargement
// ----------------------------------------------------------

function SkeletonNotification() {
  return (
    <div className="flex items-start gap-3 px-4 py-3 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-slate-200 rounded w-3/4" />
        <div className="h-2 bg-slate-200 rounded w-1/3" />
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal : NotificationBell
// ----------------------------------------------------------

export function NotificationBell() {
  const router = useRouter();
  const [dropdownOuvert, setDropdownOuvert] = useState(false);
  const refConteneur = useRef<HTMLDivElement>(null);

  const {
    notifications,
    nombreNonLues,
    chargement,
    marquerLue,
    marquerToutes,
    marquageEnCours,
  } = useNotifications();

  // ----------------------------------------------------------
  // Fermeture du dropdown au clic en dehors du composant
  // ----------------------------------------------------------

  const fermerDropdown = useCallback(() => setDropdownOuvert(false), []);

  useEffect(() => {
    if (!dropdownOuvert) return;

    const handleClicExterne = (e: MouseEvent) => {
      if (
        refConteneur.current &&
        !refConteneur.current.contains(e.target as Node)
      ) {
        fermerDropdown();
      }
    };

    // Fermer aussi sur la touche Échap
    const handleEchap = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermerDropdown();
    };

    document.addEventListener("mousedown", handleClicExterne);
    document.addEventListener("keydown", handleEchap);

    return () => {
      document.removeEventListener("mousedown", handleClicExterne);
      document.removeEventListener("keydown", handleEchap);
    };
  }, [dropdownOuvert, fermerDropdown]);

  // ----------------------------------------------------------
  // Navigation vers le dossier concerné
  // ----------------------------------------------------------

  const naviguerVersDossier = (notification: INotification) => {
    fermerDropdown();

    if (notification.idDossierConcerne) {
      router.push(ROUTES.DOSSIER_DETAIL(notification.idDossierConcerne));
    } else {
      // Pas de dossier associé → aller à la page notifications
      router.push(ROUTES.NOTIFICATIONS);
    }
  };

  // Affiche uniquement les 5 dernières dans le dropdown
  const aperçuNotifications = notifications.slice(0, 5);

  return (
    <div ref={refConteneur} className="relative">
      {/* ── Bouton cloche ── */}
      <button
        onClick={() => setDropdownOuvert((prev) => !prev)}
        className={cn(
          "relative p-2 rounded-lg transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
          dropdownOuvert
            ? "bg-slate-100 text-minpostel-blue"
            : "text-slate-500 hover:text-slate-800 hover:bg-slate-100",
        )}
        aria-haspopup="true"
        aria-expanded={dropdownOuvert}
        aria-label={
          nombreNonLues > 0
            ? `${nombreNonLues} notification${nombreNonLues > 1 ? "s" : ""} non lue${nombreNonLues > 1 ? "s" : ""}`
            : "Notifications"
        }
      >
        <Bell className="w-5 h-5" />

        {/* Badge compteur non lues */}
        {nombreNonLues > 0 && (
          <span
            className={cn(
              "absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1",
              "bg-cm-rouge text-white text-[10px] font-bold rounded-full",
              "flex items-center justify-center leading-none",
              // Animation pulse pour attirer l'attention
              "animate-pulse",
            )}
            aria-hidden="true"
          >
            {nombreNonLues > 99 ? "99+" : nombreNonLues}
          </span>
        )}
      </button>

      {/* ── Dropdown ── */}
      {dropdownOuvert && (
        <div
          className={cn(
            "absolute right-0 top-full mt-2 z-50",
            "w-80 max-h-[480px] flex flex-col",
            "bg-white rounded-xl shadow-modal border border-slate-200",
            "overflow-hidden",
          )}
          role="dialog"
          aria-label="Centre de notifications"
        >
          {/* En-tête dropdown */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0">
            <div>
              <h2 className="text-sm font-semibold text-minpostel-navy">
                Notifications
              </h2>
              {nombreNonLues > 0 && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {nombreNonLues} non lue{nombreNonLues > 1 ? "s" : ""}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1">
              {/* Bouton tout marquer comme lu */}
              {nombreNonLues > 0 && (
                <button
                  onClick={() => marquerToutes()}
                  disabled={marquageEnCours}
                  className={cn(
                    "flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium",
                    "text-minpostel-blue hover:bg-blue-50 transition-colors",
                    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-minpostel-blue",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                  )}
                  title="Tout marquer comme lu"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Tout lire</span>
                </button>
              )}

              {/* Bouton fermeture */}
              <button
                onClick={fermerDropdown}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Fermer les notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Liste des notifications */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {/* État chargement */}
            {chargement && (
              <>
                <SkeletonNotification />
                <SkeletonNotification />
                <SkeletonNotification />
              </>
            )}

            {/* État vide */}
            {!chargement && notifications.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                  <Bell className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600">
                  Aucune notification
                </p>
                <p className="text-xs text-slate-400 mt-1">Vous êtes à jour.</p>
              </div>
            )}

            {/* Liste */}
            {!chargement &&
              aperçuNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onMarquerLue={marquerLue}
                  onNaviguer={naviguerVersDossier}
                />
              ))}
          </div>

          {/* Pied dropdown — lien vers page complète */}
          {notifications.length > 0 && (
            <div className="shrink-0 border-t border-slate-200">
              <button
                onClick={() => {
                  fermerDropdown();
                  router.push(ROUTES.NOTIFICATIONS);
                }}
                className={cn(
                  "w-full flex items-center justify-center gap-2",
                  "px-4 py-3 text-xs font-medium text-minpostel-blue",
                  "hover:bg-blue-50 transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-minpostel-blue",
                )}
              >
                <span>Voir toutes les notifications</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
