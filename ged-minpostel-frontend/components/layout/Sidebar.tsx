// ============================================================
// Composant : Sidebar
// CHEMIN    : components/layout/Sidebar.tsx
// GED-MINPOSTEL — Navigation principale
//
// MODIFICATIONS style institutionnel MINPOSTEL :
//   - En-tête : armoiries SVG + "GED-MINPOSTEL" (plus de 3 barres)
//   - Item actif : barre gauche tricolore dégradée (vert→rouge→jaune)
//   - Séparateur bas de sidebar : bandeau tricolore 2px
//   - Profil bas : avatar avec initiales sur fond vert camerounais
//   - Ajout : entrée "Dossiers à traiter" (ROUTES.DOSSIERS_A_TRAITER),
//     absente jusqu'ici de la navigation bien que la page existe.
// ============================================================

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  ClipboardList,
  Users,
  BarChart3,
  MessageSquareDiff,
  Star,
  ScrollText,
  Bell,
  Settings,
  UserCog,
  FileSearch,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { useAuth } from "@/lib/hooks/useAuth";
import { useUiStore } from "@/lib/stores/notifications.store";
import { ROUTES } from "@/lib/constants";
import { Role } from "@/lib/types";
import { useAnalyseReponses } from "../../lib/hooks/useAnalyseReponses";
import { ROLES_ANALYSE_REPONSES } from "../../lib/constants/roles";

// ----------------------------------------------------------
// Définition des éléments de navigation
// ----------------------------------------------------------

interface INavItem {
  libelle: string;
  icone: React.ComponentType<{ className?: string }>;
  href: string;
  rolesAutorises?: Role[];
}

// Rôles qui participent au circuit documentaire (quotation,
// rédaction, validation) — ce sont eux qui ont potentiellement
// des dossiers "à traiter".
const ROLES_CIRCUIT_DOCUMENTAIRE: Role[] = [
  Role.COURRIER_CENTRAL,
  Role.SECRETAIRE_MINISTRE,
  Role.MINISTRE,
  Role.SECRETAIRE_GENERAL,
  Role.DIRECTEUR,
  Role.SOUS_DIRECTEUR,
  Role.CHEF_SERVICE,
  Role.CADRE_TRAITANT,
];

const NAV_ITEMS: INavItem[] = [
  {
    libelle: "Tableau de bord",
    icone: LayoutDashboard,
    href: ROUTES.TABLEAU_DE_BORD,
  },
  { libelle: "Dossiers", icone: FolderOpen, href: ROUTES.DOSSIERS },
  {
    libelle: "Dossiers à traiter",
    icone: ClipboardList,
    href: ROUTES.DOSSIERS_A_TRAITER,
    rolesAutorises: ROLES_CIRCUIT_DOCUMENTAIRE,
  },
  {
    libelle: "Usagers",
    icone: Users,
    href: ROUTES.USAGERS,
    rolesAutorises: [
      Role.ADMIN,
      Role.COURRIER_CENTRAL,
      Role.MINISTRE,
      Role.SECRETAIRE_GENERAL,
      Role.DIRECTEUR,
    ],
  },
  {
    libelle: "Documents à corriger",
    icone: MessageSquareDiff,
    href: ROUTES.A_CORRIGER,
    rolesAutorises: [
      Role.CADRE_TRAITANT,
      Role.CHEF_SERVICE,
      Role.SOUS_DIRECTEUR,
      Role.DIRECTEUR,
      Role.SECRETAIRE_GENERAL,
      Role.MINISTRE,
      Role.ADMIN,
    ],
  },
  {
    libelle: "Analyse réponses",
    icone: FileSearch,
    href: ROUTES.ANALYSE_REPONSES,
    rolesAutorises: [
      Role.MINISTRE,
      Role.SECRETAIRE_GENERAL,
      Role.DIRECTEUR,
      Role.ADMIN,
    ],
  },
  {
    libelle: "Statistiques",
    icone: BarChart3,
    href: ROUTES.STATISTIQUES,
    rolesAutorises: [
      Role.ADMIN,
      Role.MINISTRE,
      Role.SECRETAIRE_GENERAL,
      Role.DIRECTEUR,
    ],
  },
  {
    libelle: "Suivi bénéficiaires",
    icone: TrendingUp,
    href: ROUTES.SUIVI_BENEFICIAIRES,
    rolesAutorises: [
      Role.ADMIN,
      Role.MINISTRE,
      Role.SECRETAIRE_GENERAL,
      Role.DIRECTEUR,
    ],
  },
  { libelle: "Notifications", icone: Bell, href: ROUTES.NOTIFICATIONS },
  {
    libelle: "Journal d'audit",
    icone: ScrollText,
    href: ROUTES.JOURNAL_AUDIT,
    rolesAutorises: [Role.ADMIN, Role.MINISTRE, Role.SECRETAIRE_GENERAL],
  },
];

const NAV_ADMIN: INavItem[] = [
  {
    libelle: "Utilisateurs",
    icone: UserCog,
    href: "/administration/utilisateurs",
    rolesAutorises: [Role.ADMIN],
  },
  {
    libelle: "Paramètres",
    icone: Settings,
    href: "/administration/parametres",
    rolesAutorises: [Role.ADMIN],
  },
];

// ----------------------------------------------------------
// Lien de navigation individuel
// ----------------------------------------------------------

function NavLink({ item, reduite }: { item: INavItem; reduite: boolean }) {
  const pathname = usePathname();

  // ← Guard : si href est undefined/vide, on ne rend rien
  if (!item.href) return null;

  const estActif =
    pathname === item.href || pathname.startsWith(item.href + "/");
  const { icone: Icone } = item;

  return (
    <Link
      href={item.href}
      title={reduite ? item.libelle : undefined}
      className={cn(
        "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-jaune",
        estActif
          ? "bg-white/15 text-white font-semibold accent-tricolore-v"
          : "text-blue-200 hover:bg-white/10 hover:text-white",
        reduite && "justify-center px-2",
      )}
      aria-current={estActif ? "page" : undefined}
    >
      <Icone
        className={cn(
          "shrink-0 transition-colors",
          estActif ? "text-white" : "text-blue-300",
          reduite ? "w-5 h-5" : "w-4.5 h-4.5",
        )}
      />
      {!reduite && <span className="truncate">{item.libelle}</span>}
    </Link>
  );
}

// ----------------------------------------------------------
// En-tête sidebar avec armoiries
// ----------------------------------------------------------

function SidebarHeader({
  reduite,
  onToggle,
}: {
  reduite: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between px-3 py-3 border-b border-white/10 shrink-0">
      {/* Mode étendu : armoiries + texte */}
      {!reduite && (
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Armoiries SVG */}
          <div className="shrink-0">
            <Image
              src="/armoiries.svg"
              alt="Armoiries MINPOSTEL"
              width={28}
              height={34}
              priority
            />
          </div>

          {/* Texte institutionnel */}
          <div className="min-w-0">
            <p className="text-white font-bold text-sm leading-tight truncate tracking-wide">
              GED-MINPOSTEL
            </p>
            <p className="text-blue-300 text-[10px] leading-tight truncate">
              Min. Postes & Télécoms
            </p>
          </div>
        </div>
      )}

      {/* Mode réduit : armoiries seules centrées */}
      {reduite && (
        <div className="mx-auto">
          <Image
            src="/armoiries.svg"
            alt="MINPOSTEL"
            width={24}
            height={29}
            priority
          />
        </div>
      )}

      {/* Bouton toggle */}
      <button
        onClick={onToggle}
        className={cn(
          "p-1 rounded text-blue-300 hover:text-white hover:bg-white/10 transition-colors shrink-0",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-jaune",
          reduite && "mx-auto mt-1",
        )}
        aria-label={reduite ? "Étendre la navigation" : "Réduire la navigation"}
      >
        {reduite ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}

// ----------------------------------------------------------
// Profil utilisateur (bas de sidebar)
// ----------------------------------------------------------

function SidebarProfil({
  utilisateur,
  reduite,
}: {
  utilisateur: {
    prenom: string;
    nom: string;
    libelleEntiteRattachement?: string | null;
    role: string;
  } | null;
  reduite: boolean;
}) {
  if (!utilisateur) return null;

  return (
    <>
      {/* Séparateur tricolore avant le profil */}
      <div className="flex h-[2px] mx-3 rounded-full overflow-hidden mb-3">
        <div className="flex-1 bg-cm-vert" />
        <div className="flex-1 bg-cm-rouge" />
        <div className="flex-1 bg-cm-jaune" />
      </div>

      <div className={cn("px-3 pb-3", reduite && "flex justify-center")}>
        {reduite ? (
          <div
            className="w-8 h-8 rounded-full bg-cm-vert flex items-center justify-center text-white text-xs font-bold ring-2 ring-white/20"
            title={`${utilisateur.prenom} ${utilisateur.nom}`}
          >
            {utilisateur.prenom[0]}
            {utilisateur.nom[0]}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-cm-vert flex items-center justify-center text-white text-xs font-bold shrink-0 ring-2 ring-white/20">
              {utilisateur.prenom[0]}
              {utilisateur.nom[0]}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate leading-tight">
                {utilisateur.prenom} {utilisateur.nom}
              </p>
              <p className="text-blue-300 text-[10px] truncate leading-tight">
                {utilisateur.libelleEntiteRattachement ?? utilisateur.role}
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ----------------------------------------------------------
// Sidebar principale
// ----------------------------------------------------------

export function Sidebar() {
  const { utilisateur } = useAuth();
  const { role } = usePermissions();
  const { sidebarReduite, toggleSidebar } = useUiStore();

  // Filtrage RBAC des items de navigation
  const itemsVisibles = NAV_ITEMS.filter(
    (item) =>
      !item.rolesAutorises || (role && item.rolesAutorises.includes(role)),
  );
  const itemsAdminVisibles = NAV_ADMIN.filter(
    (item) =>
      !item.rolesAutorises || (role && item.rolesAutorises.includes(role)),
  );

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-minpostel-navy transition-all duration-300 ease-in-out",
        sidebarReduite ? "w-[60px]" : "w-64",
      )}
      aria-label="Navigation principale"
    >
      {/* En-tête avec armoiries */}
      <SidebarHeader reduite={sidebarReduite} onToggle={toggleSidebar} />

      {/* Navigation principale */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {itemsVisibles.map((item) => (
          <NavLink key={item.href} item={item} reduite={sidebarReduite} />
        ))}

        {/* Section Administration */}
        {itemsAdminVisibles.length > 0 && (
          <>
            {!sidebarReduite && (
              <div className="pt-4 pb-1.5 px-3">
                <p className="text-[9px] font-bold text-blue-400 uppercase tracking-[0.12em]">
                  Administration
                </p>
              </div>
            )}
            {sidebarReduite && (
              <div className="border-t border-white/10 my-2" />
            )}
            {itemsAdminVisibles.map((item) => (
              <NavLink key={item.href} item={item} reduite={sidebarReduite} />
            ))}
          </>
        )}
      </nav>

      {/* Profil utilisateur avec bandeau tricolore */}
      <SidebarProfil utilisateur={utilisateur} reduite={sidebarReduite} />
    </aside>
  );
}
