// ============================================================
// Composant : CentreNotifications
// CHEMIN    : components/notifications/CentreNotifications.tsx
// GED-MINPOSTEL — Centre de gestion complète des notifications
//
// Fonctionnalités :
//   - Liste complète paginée de toutes les notifications
//   - Filtre par type et par statut (lues / non lues)
//   - Marquage individuel et global comme lu
//   - Navigation vers le dossier concerné au clic
//   - Skeleton loader + état vide institutionnel
// ============================================================

"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Clock,
  FileCheck,
  FileX,
  FilePlus,
  Filter,
  ArrowRight,
  RefreshCw,
  Send
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";
import { useNotifications } from "@/lib/hooks/useNotifications";
import { ROUTES } from "@/lib/constants";
import { EmptyState } from "@/components/shared/EmptyState";
import type { INotification } from "@/lib/types";

// ----------------------------------------------------------
// Configuration visuelle par type
// ----------------------------------------------------------

interface ITypeConfig {
  icone: React.ComponentType<{ className?: string }>;
  couleurBg: string;
  couleurIcone: string;
  couleurBordure: string;
  libelle: string;
  libelleFiltre: string;
}

const TYPE_CONFIG: Record<INotification["type"], ITypeConfig> = {
  NOUVEAU_DOSSIER: {
    icone: FilePlus,
    couleurBg: "bg-blue-50",
    couleurIcone: "text-minpostel-blue",
    couleurBordure: "border-l-minpostel-blue",
    libelle: "Nouveau dossier",
    libelleFiltre: "Nouveaux dossiers",
  },
  VALIDATION_REQUISE: {
    icone: FileCheck,
    couleurBg: "bg-amber-50",
    couleurIcone: "text-amber-600",
    couleurBordure: "border-l-amber-400",
    libelle: "Validation requise",
    libelleFiltre: "À valider",
  },
  DOSSIER_REJETE: {
    icone: FileX,
    couleurBg: "bg-red-50",
    couleurIcone: "text-cm-rouge",
    couleurBordure: "border-l-cm-rouge",
    libelle: "Dossier rejeté",
    libelleFiltre: "Rejetés",
  },
  DELAI_DEPASSE: {
    icone: AlertTriangle,
    couleurBg: "bg-red-50",
    couleurIcone: "text-cm-rouge",
    couleurBordure: "border-l-cm-rouge",
    libelle: "Délai dépassé",
    libelleFiltre: "Délais dépassés",
  },
  DOSSIER_CLOTURE: {
    icone: FileCheck,
    couleurBg: "bg-green-50",
    couleurIcone: "text-cm-vert",
    couleurBordure: "border-l-cm-vert",
    libelle: "Dossier clôturé",
    libelleFiltre: "Clôturés",
  },
  DOCUMENT_ENVOYE: {
    icone: Send,
    couleurBg: "bg-indigo-50",
    couleurIcone: "text-indigo-600",
    couleurBordure: "border-l-indigo-400",
    libelle: "Document envoyé",
    libelleFiltre: "Envoyés",
  },
};

// ----------------------------------------------------------
// Types pour les filtres
// ----------------------------------------------------------

type FiltreStatut = "TOUT" | "NON_LU" | "LU";
type FiltreType = "TOUT" | INotification["type"];

// ----------------------------------------------------------
// Sous-composant : Skeleton de chargement (ligne notification)
// ----------------------------------------------------------

function SkeletonLigneNotification() {
  return (
    <div className="flex items-start gap-4 p-4 border-l-4 border-l-slate-200 animate-pulse">
      <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />
      <div className="flex-1 space-y-2 py-1">
        <div className="h-3.5 bg-slate-200 rounded w-2/3" />
        <div className="h-3 bg-slate-200 rounded w-full" />
        <div className="h-2.5 bg-slate-200 rounded w-1/4" />
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Sous-composant : Carte de notification complète
// ----------------------------------------------------------

interface CarteNotificationProps {
  notification: INotification;
  onMarquerLue: (id: string) => void;
  onNaviguer: (notification: INotification) => void;
}

function CarteNotification({
  notification,
  onMarquerLue,
  onNaviguer,
}: CarteNotificationProps) {
  const config = TYPE_CONFIG[notification.type];
  const Icone = config.icone;

  const dateComplete = format(
    new Date(notification.dateCreation),
    "d MMMM yyyy 'à' HH'h'mm",
    { locale: fr },
  );

  const dateRelative = formatDistanceToNow(
    new Date(notification.dateCreation),
    {
      addSuffix: true,
      locale: fr,
    },
  );

  const handleClic = () => {
    if (!notification.lue) {
      onMarquerLue(notification.id);
    }
    onNaviguer(notification);
  };

  return (
    <article
      className={cn(
        "group relative flex items-start gap-4 p-4",
        "border-l-4 transition-colors",
        "hover:bg-slate-50/80",
        // Bordure colorée selon le type
        config.couleurBordure,
        // Fond différencié si non lue
        !notification.lue ? "bg-white" : "bg-slate-50/40",
      )}
    >
      {/* Icône type */}
      <div
        className={cn(
          "shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
          config.couleurBg,
        )}
        aria-hidden="true"
      >
        <Icone className={cn("w-5 h-5", config.couleurIcone)} />
      </div>

      {/* Contenu principal */}
      <div className="flex-1 min-w-0">
        {/* En-tête : titre + badge non lue */}
        <div className="flex items-start gap-2">
          <h3
            className={cn(
              "text-sm leading-snug flex-1",
              notification.lue
                ? "font-normal text-slate-600"
                : "font-semibold text-slate-800",
            )}
          >
            {notification.titre}
          </h3>

          {!notification.lue && (
            <span
              className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide bg-cm-rouge text-white"
              aria-label="Non lue"
            >
              Nouveau
            </span>
          )}
        </div>

        {/* Corps du message */}
        <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
          {notification.contenu}
        </p>

        {/* Métadonnées */}
        <div className="flex items-center flex-wrap gap-3 mt-2">
          {/* Numéro de référence */}
          {notification.numeroReference && (
            <span className="font-mono text-[10px] text-minpostel-blue bg-blue-50 px-1.5 py-0.5 rounded">
              {notification.numeroReference}
            </span>
          )}

          {/* Badge type */}
          <span
            className={cn(
              "text-[10px] font-medium px-1.5 py-0.5 rounded",
              config.couleurBg,
              config.couleurIcone,
            )}
          >
            {config.libelle}
          </span>

          {/* Date avec tooltip complet */}
          <span
            className="flex items-center gap-1 text-[10px] text-slate-400"
            title={dateComplete}
          >
            <Clock className="w-3 h-3" />
            {dateRelative}
          </span>
        </div>
      </div>

      {/* Actions au survol */}
      <div
        className={cn(
          "shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
        )}
      >
        {/* Bouton marquer comme lu (si non lue) */}
        {!notification.lue && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMarquerLue(notification.id);
            }}
            className={cn(
              "p-1.5 rounded-md text-slate-400 hover:text-cm-vert hover:bg-green-50",
              "transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cm-vert",
            )}
            title="Marquer comme lue"
            aria-label="Marquer comme lue"
          >
            <CheckCheck className="w-4 h-4" />
          </button>
        )}

        {/* Bouton naviguer vers le dossier */}
        {notification.idDossierConcerne && (
          <button
            onClick={handleClic}
            className={cn(
              "p-1.5 rounded-md text-slate-400 hover:text-minpostel-blue hover:bg-blue-50",
              "transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-minpostel-blue",
            )}
            title="Voir le dossier"
            aria-label={`Voir le dossier ${notification.numeroReference ?? ""}`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
}

// ----------------------------------------------------------
// Sous-composant : Barre de filtres
// ----------------------------------------------------------

interface BarreFiltresProps {
  filtreStatut: FiltreStatut;
  filtreType: FiltreType;
  onFiltreStatutChange: (v: FiltreStatut) => void;
  onFiltreTypeChange: (v: FiltreType) => void;
  nombreNonLues: number;
}

function BarreFiltres({
  filtreStatut,
  filtreType,
  onFiltreStatutChange,
  onFiltreTypeChange,
  nombreNonLues,
}: BarreFiltresProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-6 py-3 bg-white border-b border-slate-200">
      <Filter className="w-4 h-4 text-slate-400 shrink-0" />

      {/* Filtre statut lecture */}
      <div className="flex items-center gap-1">
        {(
          [
            { val: "TOUT", label: "Toutes" },
            {
              val: "NON_LU",
              label: `Non lues${nombreNonLues > 0 ? ` (${nombreNonLues})` : ""}`,
            },
            { val: "LU", label: "Lues" },
          ] as { val: FiltreStatut; label: string }[]
        ).map(({ val, label }) => (
          <button
            key={val}
            onClick={() => onFiltreStatutChange(val)}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
              filtreStatut === val
                ? "bg-minpostel-navy text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Séparateur */}
      <div className="w-px h-4 bg-slate-200 hidden sm:block" />

      {/* Filtre type */}
      <select
        value={filtreType}
        onChange={(e) => onFiltreTypeChange(e.target.value as FiltreType)}
        className={cn(
          "text-xs rounded-lg border border-slate-200 px-2 py-1",
          "text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-minpostel-blue",
        )}
        aria-label="Filtrer par type de notification"
      >
        <option value="TOUT">Tous les types</option>
        {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
          <option key={type} value={type}>
            {cfg.libelleFiltre}
          </option>
        ))}
      </select>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal : CentreNotifications
// ----------------------------------------------------------

export function CentreNotifications() {
  const router = useRouter();
  const [filtreStatut, setFiltreStatut] = useState<FiltreStatut>("TOUT");
  const [filtreType, setFiltreType] = useState<FiltreType>("TOUT");
  const [onglet, setOnglet] = useState<"RECUES" | "ENVOYEES">("RECUES"); 
  const {
    notifications,
    nombreNonLues,
    chargement,
    erreur,
    marquerLue,
    marquerToutes,
    marquageEnCours,
    rafraichir,
  } = useNotifications();

  // ----------------------------------------------------------
  // Filtrage des notifications selon les critères actifs
  // ----------------------------------------------------------

   const notificationsFiltrees = useMemo(() => {
     return notifications.filter((n) => {
       // Filtre onglet : Sépare les envois des réceptions
       if (onglet === "RECUES" && n.type === "DOCUMENT_ENVOYE") return false;
       if (onglet === "ENVOYEES" && n.type !== "DOCUMENT_ENVOYE") return false;

       // Filtre statut
       if (filtreStatut === "NON_LU" && n.lue) return false;
       if (filtreStatut === "LU" && !n.lue) return false;
       // Filtre type
       if (filtreType !== "TOUT" && n.type !== filtreType) return false;
       return true;
     });
   }, [notifications, filtreStatut, filtreType, onglet]);

  // ----------------------------------------------------------
  // Navigation vers le dossier concerné
  // ----------------------------------------------------------

  const naviguerVersDossier = (notification: INotification) => {
    if (notification.idDossierConcerne) {
      router.push(ROUTES.DOSSIER_DETAIL(notification.idDossierConcerne));
    }
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <div className="flex flex-col h-full">
      {/* Barre d'actions globales */}
      <div className="shrink-0 flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-500">
            {notifications.length} notification
            {notifications.length > 1 ? "s" : ""} au total
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Rafraîchir */}
          <button
            onClick={rafraichir}
            disabled={chargement}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
              "text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", chargement && "animate-spin")}
            />
            Actualiser
          </button>

          {/* Tout marquer comme lu */}
          {nombreNonLues > 0 && (
            <button
              onClick={() => marquerToutes()}
              disabled={marquageEnCours}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
                "text-white bg-cm-vert hover:bg-cm-vert/90 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-vert",
                "disabled:opacity-50 disabled:cursor-not-allowed",
              )}
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Tout marquer comme lu
            </button>
          )}
        </div>
      </div>
      {/* TABS (Reçues / Envoyées) */}
      <div className="flex border-b border-slate-200 bg-white px-6 pt-2">
        <button
          onClick={() => setOnglet("RECUES")}
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 transition-colors",
            onglet === "RECUES"
              ? "border-minpostel-blue text-minpostel-blue"
              : "border-transparent text-slate-500 hover:text-slate-700",
          )}
        >
          Notifications reçues
        </button>
        <button
          onClick={() => setOnglet("ENVOYEES")}
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 transition-colors",
            onglet === "ENVOYEES"
              ? "border-minpostel-blue text-minpostel-blue"
              : "border-transparent text-slate-500 hover:text-slate-700",
          )}
        >
          Notifications envoyées
        </button>
      </div>

      {/* Filtres */}
      <BarreFiltres
        filtreStatut={filtreStatut}
        filtreType={filtreType}
        onFiltreStatutChange={setFiltreStatut}
        onFiltreTypeChange={setFiltreType}
        nombreNonLues={nombreNonLues}
      />

      {/* Corps : liste des notifications */}
      <div className="flex-1 overflow-y-auto">
        {/* État : chargement initial */}
        {chargement && (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonLigneNotification key={i} />
            ))}
          </div>
        )}

        {/* État : erreur */}
        {!chargement && erreur && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <AlertTriangle className="w-10 h-10 text-cm-rouge mb-3" />
            <p className="text-sm font-medium text-slate-700">
              Impossible de charger les notifications
            </p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Une erreur est survenue. Veuillez réessayer.
            </p>
            <button
              onClick={rafraichir}
              className="px-4 py-2 rounded-lg bg-minpostel-blue text-white text-xs font-medium hover:bg-minpostel-blue/90 transition-colors"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* État : vide (aucun résultat après filtres) */}
        {!chargement && !erreur && notificationsFiltrees.length === 0 && (
          <div className="py-12 px-4">
            <EmptyState
              titre={
                filtreStatut === "NON_LU"
                  ? "Aucune notification non lue"
                  : "Aucune notification"
              }
              description={
                filtreStatut === "NON_LU"
                  ? "Vous avez traité toutes vos notifications. Bien joué !"
                  : "Vous n'avez pas encore reçu de notifications."
              }
            />
          </div>
        )}

        {/* Liste */}
        {!chargement && !erreur && notificationsFiltrees.length > 0 && (
          <div className="divide-y divide-slate-100">
            {notificationsFiltrees.map((notification) => (
              <CarteNotification
                key={notification.id}
                notification={notification}
                onMarquerLue={marquerLue}
                onNaviguer={naviguerVersDossier}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pied de page : indication polling */}
      <div className="shrink-0 px-6 py-2 bg-white border-t border-slate-100">
        <p className="text-[10px] text-slate-400 text-center">
          Mise à jour automatique toutes les 30 secondes
        </p>
      </div>
    </div>
  );
}
