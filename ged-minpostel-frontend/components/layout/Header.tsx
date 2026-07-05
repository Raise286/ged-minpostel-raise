// ============================================================
// Composant : Header
// CHEMIN    : components/layout/Header.tsx
// GED-MINPOSTEL — En-tête institutionnel style sites MINPOSTEL
//
// Structure :
//   1. Bandeau tricolore (3px)
//   2. Bannière institutionnelle (armoiries, titre bilingue)
//   3. Barre applicative (breadcrumb, notifications, profil)
// ============================================================

"use client";

import { useRouter } from "next/navigation";
import { LogOut, Bell, Menu, Shield } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  useNotificationsStore,
  useUiStore,
} from "@/lib/stores/notifications.store";
import { ROLE_META } from "@/lib/constants";
import { ROUTES } from "@/lib/constants";

// ----------------------------------------------------------
// 1. Bandeau tricolore camerounais (3px en haut)
// ----------------------------------------------------------

function BandeauTricolore() {
  return (
    <div className="flex h-[3px] w-full shrink-0">
      <div className="flex-1 bg-cm-vert" />
      <div className="flex-1 bg-cm-rouge" />
      <div className="flex-1 bg-cm-jaune" />
    </div>
  );
}

// ----------------------------------------------------------
// 2. Armoiries SVG du Cameroun (inline pour éviter une dépendance image)
//    Représentation institutionnelle simplifiée — bouclier tricolore
// ----------------------------------------------------------

function ArmoiriesCameroun({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 72"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-label="Armoiries de la République du Cameroun"
      role="img"
    >
      {/* Bouclier — trois bandes verticales */}
      <path d="M3 4 Q30 0 57 4 L57 52 Q30 68 3 52 Z" fill="#1A4A8A" />
      <path
        d="M3 4 Q30 0 57 4 L57 52 Q30 68 3 52 Z"
        fill="none"
        stroke="#FCD116"
        strokeWidth="1.5"
      />

      {/* Bande verte gauche */}
      <clipPath id="bouclier-clip">
        <path d="M3 4 Q30 0 57 4 L57 52 Q30 68 3 52 Z" />
      </clipPath>
      <g clipPath="url(#bouclier-clip)">
        <rect x="3" y="0" width="18" height="72" fill="#007A5E" />
        <rect x="21" y="0" width="18" height="72" fill="#CE1126" />
        <rect x="39" y="0" width="21" height="72" fill="#FCD116" />
      </g>

      {/* Étoile centrale */}
      <polygon
        points="30,18 32.4,25.2 40,25.2 34,29.8 36.4,37 30,32.4 23.6,37 26,29.8 20,25.2 27.6,25.2"
        fill="#FCD116"
        stroke="#007A5E"
        strokeWidth="0.5"
      />

      {/* Contour bouclier */}
      <path
        d="M3 4 Q30 0 57 4 L57 52 Q30 68 3 52 Z"
        fill="none"
        stroke="#FCD116"
        strokeWidth="1.5"
      />
    </svg>
  );
}

// ----------------------------------------------------------
// 3. Bannière institutionnelle (style site MINPOSTEL)
// ----------------------------------------------------------

function BanniereInstitutionnelle() {
  return (
    <div
      className="relative flex items-center justify-between gap-4 px-4 md:px-8 py-3"
      style={{
        background:
          "linear-gradient(135deg, #0D2B5E 0%, #1A4A8A 60%, #1565C0 100%)",
      }}
    >
      {/* Motif de fond subtil — grille institutionnelle */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 30px, #fff 30px, #fff 31px), repeating-linear-gradient(90deg, transparent, transparent 30px, #fff 30px, #fff 31px)",
        }}
        aria-hidden="true"
      />

      {/* Bloc gauche — FR */}
      <div className="flex-1 min-w-0 hidden sm:block">
        <p className="text-white font-semibold text-sm md:text-base leading-snug">
          République du Cameroun
        </p>
        <p className="text-blue-200 text-xs md:text-sm italic leading-snug">
          Paix&nbsp;·&nbsp;Travail&nbsp;·&nbsp;Patrie
        </p>
        <p className="text-white text-xs md:text-sm font-medium mt-1 leading-snug">
          Ministère des Postes et Télécommunications
        </p>
      </div>

      {/* Centre — Armoiries + titre GED */}
      <div className="flex flex-col items-center gap-1 shrink-0 relative z-10">
        <ArmoiriesCameroun className="w-12 h-[58px] md:w-14 md:h-[68px] drop-shadow-lg" />
        <div className="text-center">
          <p className="text-white font-display font-bold text-xs md:text-sm tracking-wide leading-tight">
            GED-MINPOSTEL
          </p>
          <p className="text-blue-200 text-[9px] md:text-[10px] tracking-wider uppercase leading-tight mt-0.5">
            Gestion Électronique de Documents
          </p>
        </div>
      </div>

      {/* Bloc droit — EN */}
      <div className="flex-1 min-w-0 text-right hidden sm:block">
        <p className="text-white font-semibold text-sm md:text-base leading-snug">
          Republic of Cameroon
        </p>
        <p className="text-blue-200 text-xs md:text-sm italic leading-snug">
          Peace&nbsp;·&nbsp;Work&nbsp;·&nbsp;Fatherland
        </p>
        <p className="text-white text-xs md:text-sm font-medium mt-1 leading-snug">
          Ministry of Posts and Telecommunications
        </p>
      </div>

      {/* Version mobile — titre seul */}
      <div className="sm:hidden flex-1 min-w-0 text-center">
        <p className="text-white font-semibold text-sm leading-snug">
          Rép. du Cameroun
        </p>
        <p className="text-blue-200 text-[10px]">MINPOSTEL</p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// 4. Cloche de notifications
// ----------------------------------------------------------

function ClochNotifications() {
  const router = useRouter();
  const nombreNonLues = useNotificationsStore((s) => s.nombreNonLues);

  return (
    <button
      onClick={() => router.push(ROUTES.NOTIFICATIONS)}
      className={cn(
        "relative p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-minpostel-blue",
      )}
      aria-label={
        nombreNonLues > 0
          ? `${nombreNonLues} notification${nombreNonLues > 1 ? "s" : ""} non lue${nombreNonLues > 1 ? "s" : ""}`
          : "Notifications"
      }
    >
      <Bell className="w-5 h-5" />
      {nombreNonLues > 0 && (
        <span
          className={cn(
            "absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1",
            "bg-cm-rouge text-white text-[10px] font-bold rounded-full",
            "flex items-center justify-center leading-none",
          )}
        >
          {nombreNonLues > 99 ? "99+" : nombreNonLues}
        </span>
      )}
    </button>
  );
}

// ----------------------------------------------------------
// 5. Menu profil
// ----------------------------------------------------------

function MenuProfil() {
  const { utilisateur, deconnecter } = useAuth();
  const { role } = usePermissions();

  if (!utilisateur) return null;

  const roleLibelle = role ? ROLE_META[role].libelleAbrege : "";

  return (
    <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
      {/* Avatar avec indicateur rôle */}
      <div className="relative">
        <div className="w-8 h-8 rounded-full bg-minpostel-navy flex items-center justify-center text-white text-xs font-bold shrink-0 ring-2 ring-minpostel-blue/30">
          {utilisateur.prenom[0]}
          {utilisateur.nom[0]}
        </div>
      </div>

      {/* Infos utilisateur */}
      <div className="hidden md:block min-w-0">
        <p className="text-sm font-semibold text-slate-800 leading-tight truncate max-w-[140px]">
          {utilisateur.prenom} {utilisateur.nom}
        </p>
        <p className="text-[11px] text-minpostel-blue leading-tight truncate">
          {roleLibelle}
        </p>
      </div>

      {/* Bouton déconnexion */}
      <button
        onClick={() => deconnecter()}
        className={cn(
          "p-1.5 rounded-lg text-slate-400 hover:text-cm-rouge hover:bg-red-50",
          "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-rouge",
          "ml-1",
        )}
        title="Se déconnecter"
        aria-label="Se déconnecter"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}

// ----------------------------------------------------------
// 6. Barre applicative (breadcrumb + actions)
// ----------------------------------------------------------

function BarreApplicative({
  titre,
  breadcrumb,
}: {
  titre?: string;
  breadcrumb?: React.ReactNode;
}) {
  const { setMenuMobileOuvert, menuMobileOuvert } = useUiStore();

  return (
    <div
      className={cn(
        "flex items-center justify-between px-4 md:px-6 h-12",
        "bg-white border-b border-slate-200",
        // Séparateur coloré fin sous la bannière institutionnelle
        "border-t-2 border-t-cm-jaune",
      )}
    >
      {/* Gauche : hamburger mobile + titre/breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
          onClick={() => setMenuMobileOuvert(!menuMobileOuvert)}
          aria-label="Menu de navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Icône bouclier MINPOSTEL (subtile, desktop) */}
        <Shield className="hidden md:block w-4 h-4 text-minpostel-blue/40 shrink-0" />

        <div className="min-w-0">
          {breadcrumb ?? (
            <h1 className="text-sm font-semibold text-slate-700 truncate">
              {titre ?? "GED-MINPOSTEL"}
            </h1>
          )}
        </div>
      </div>

      {/* Droite : notifications + profil */}
      <div className="flex items-center gap-1 shrink-0">
        <ClochNotifications />
        <MenuProfil />
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// 7. Header principal — assemblage des 3 couches
// ----------------------------------------------------------

export interface HeaderProps {
  titre?: string;
  breadcrumb?: React.ReactNode;
}

export function Header({ titre, breadcrumb }: HeaderProps) {
  return (
    <header className="flex flex-col w-full shadow-sm">
      {/* Couche 1 — Bandeau tricolore */}
      <BandeauTricolore />

      {/* Couche 2 — Bannière institutionnelle */}
      <BanniereInstitutionnelle />

      {/* Couche 3 — Barre applicative */}
      <BarreApplicative titre={titre} breadcrumb={breadcrumb} />
    </header>
  );
}
