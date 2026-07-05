// app/(dashboard)/journal-audit/page.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Shield,
  Search,
  Calendar,
  Filter,
  Clock,
  User,
  FileText,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Activity,
  X,
  ScrollText,
} from "lucide-react";
import toast from "react-hot-toast";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  ExportButton,
  type FormatExport,
} from "@/components/shared/ExportButton";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROUTES } from "@/lib/constants/routes";
import { ROLE_META } from "@/lib/constants/roles";
import { Role } from "@/lib/types/utilisateur.types";
import { ActionCircuit } from "@/lib/types/dossier.types";
import {
  getJournalAudit,
  type IFiltreJournalAudit,
  type TypeActionAudit,
  type ActionAuditSysteme,
} from "@/lib/api/journal-audit.api";
import apiClient from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

const PAGE_SIZE_DEFAUT = 20;

/** Libellés affichables pour chaque type d'action */
const ACTION_LABELS: Record<string, string> = {
  // Circuit documentaire
  [ActionCircuit.ENREGISTREMENT]: "Enregistrement",
  [ActionCircuit.EXPEDITION]: "Expédition",
  [ActionCircuit.RECEPTION]: "Réception",
  [ActionCircuit.VISA]: "Visa",
  [ActionCircuit.ATTRIBUTION_DIRECTION]: "Attribution direction",
  [ActionCircuit.DELEGATION]: "Délégation",
  [ActionCircuit.ASSIGNATION]: "Assignation",
  [ActionCircuit.INSTRUCTION]: "Instruction",
  [ActionCircuit.PRODUCTION_REPONSE]: "Production réponse",
  [ActionCircuit.VALIDATION]: "Validation",
  [ActionCircuit.REJET]: "Rejet",
  [ActionCircuit.EXPEDITION_USAGER]: "Expédition usager",
  [ActionCircuit.CLOTURE]: "Clôture",
  [ActionCircuit.ARCHIVAGE]: "Archivage",
  // Système
  CONNEXION: "Connexion",
  DECONNEXION: "Déconnexion",
  CREATION_UTILISATEUR: "Création utilisateur",
  MODIFICATION_UTILISATEUR: "Modification utilisateur",
  SUSPENSION_COMPTE: "Suspension compte",
  REINITIALISATION_MDP: "Réinit. mot de passe",
  EXPORT_DONNEES: "Export de données",
  PARAMETRAGE_SYSTEME: "Paramétrage système",
};

const ACTIONS_SYSTEME: ActionAuditSysteme[] = [
  "CONNEXION",
  "DECONNEXION",
  "CREATION_UTILISATEUR",
  "MODIFICATION_UTILISATEUR",
  "SUSPENSION_COMPTE",
  "REINITIALISATION_MDP",
  "EXPORT_DONNEES",
  "PARAMETRAGE_SYSTEME",
];

/** Classes Tailwind selon la catégorie d'action */
function getCouleurAction(action: string): string {
  if (
    [
      ActionCircuit.VALIDATION,
      ActionCircuit.CLOTURE,
      ActionCircuit.ARCHIVAGE,
      "CONNEXION",
    ].includes(action as ActionCircuit)
  ) {
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
  if (
    [ActionCircuit.REJET, "SUSPENSION_COMPTE"].includes(action as ActionCircuit)
  ) {
    return "bg-red-50 text-cm-rouge border border-red-200";
  }
  if (
    [
      "REINITIALISATION_MDP",
      "PARAMETRAGE_SYSTEME",
      "MODIFICATION_UTILISATEUR",
    ].includes(action)
  ) {
    return "bg-amber-50 text-amber-700 border border-amber-200";
  }
  if (
    [
      ActionCircuit.ENREGISTREMENT,
      ActionCircuit.EXPEDITION_USAGER,
      "CREATION_UTILISATEUR",
      "EXPORT_DONNEES",
    ].includes(action as ActionCircuit)
  ) {
    return "bg-blue-50 text-minpostel-blue border border-blue-200";
  }
  return "bg-slate-50 text-slate-600 border border-slate-200";
}

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function PageJournalAudit() {
  const { peutFaire, aLUnDesRoles } = usePermissions();

  // Accès : ADMIN a la permission fine ; Ministre et SG voient la page en lecture
  const aAcces =
    peutFaire("journal_audit_complet") ||
    aLUnDesRoles(Role.MINISTRE, Role.SECRETAIRE_GENERAL);

  // ── Filtres ──────────────────────────────────────────────────────────────
  const [filtres, setFiltres] = useState<IFiltreJournalAudit>({
    recherche: "",
    typeAction: "",
    dateDebut: "",
    dateFin: "",
    page: 0,
    pageSize: PAGE_SIZE_DEFAUT,
  });

  // Valeur locale du champ recherche (debounce 300 ms)
  const [rechercheLocale, setRechercheLocale] = useState("");
  const [timerDebounce, setTimerDebounce] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);

  const mettreAJourRecherche = useCallback(
    (valeur: string) => {
      setRechercheLocale(valeur);
      if (timerDebounce) clearTimeout(timerDebounce);
      const t = setTimeout(
        () => setFiltres((prev) => ({ ...prev, recherche: valeur, page: 0 })),
        300,
      );
      setTimerDebounce(t);
    },
    [timerDebounce],
  );

  const mettreAJourFiltre = useCallback(
    <K extends keyof IFiltreJournalAudit>(
      cle: K,
      valeur: IFiltreJournalAudit[K],
    ) => {
      setFiltres((prev) => ({ ...prev, [cle]: valeur, page: 0 }));
    },
    [],
  );

  const reinitialiserFiltres = useCallback(() => {
    setRechercheLocale("");
    setFiltres({
      recherche: "",
      typeAction: "",
      dateDebut: "",
      dateFin: "",
      page: 0,
      pageSize: PAGE_SIZE_DEFAUT,
    });
  }, []);

  const aDesFiltresActifs = useMemo(
    () =>
      !!filtres.recherche ||
      !!filtres.typeAction ||
      !!filtres.dateDebut ||
      !!filtres.dateFin,
    [filtres],
  );

  // ── TanStack Query ───────────────────────────────────────────────────────
  const {
    data: page,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["journal-audit", "list", filtres],
    queryFn: () => getJournalAudit(filtres),
    enabled: aAcces,
    placeholderData: (prev) => prev,
  });

  // ── Export ───────────────────────────────────────────────────────────────
  const [exportEnCours, setExportEnCours] = useState(false);

  const handleExport = useCallback(
    async (format: FormatExport) => {
      setExportEnCours(true);
      try {
        const params = new URLSearchParams();
        params.set("format", format);
        if (filtres.typeAction) params.set("typeAction", filtres.typeAction);
        if (filtres.dateDebut) params.set("dateDebut", filtres.dateDebut);
        if (filtres.dateFin) params.set("dateFin", filtres.dateFin);
        if (filtres.recherche) params.set("recherche", filtres.recherche);

        const { data: blob } = await apiClient.get(
          `/journal-audit/export?${params.toString()}`,
          { responseType: "blob" },
        );

        const url = window.URL.createObjectURL(blob as Blob);
        const lien = document.createElement("a");
        lien.href = url;
        const date = new Date().toISOString().split("T")[0];
        lien.download = `journal-audit-${date}.${format === "excel" ? "xlsx" : format}`;
        document.body.appendChild(lien);
        lien.click();
        lien.remove();
        window.URL.revokeObjectURL(url);

        toast.success(`Journal exporté avec succès (${format.toUpperCase()}).`);
      } catch {
        toast.error("L'export a échoué. Veuillez réessayer.");
      } finally {
        setExportEnCours(false);
      }
    },
    [filtres],
  );

  // ── Formatage date ────────────────────────────────────────────────────────
  const formaterDateHeure = (iso: string) => {
    try {
      const d = new Date(iso);
      return {
        date: d.toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }),
        heure: d.toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      };
    } catch {
      return { date: "—", heure: "—" };
    }
  };

  // ── Accès refusé ──────────────────────────────────────────────────────────
  if (!aAcces) {
    return (
      <PageWrapper
        titre="Journal d'audit"
        sousTitre="Traçabilité des actions effectuées dans le système"
        breadcrumb={
          <BreadCrumb
            items={[
              { libelle: "Tableau de bord", href: ROUTES.TABLEAU_DE_BORD },
              { libelle: "Journal d'audit" },
            ]}
          />
        }
      >
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
            <Shield className="w-8 h-8 text-cm-rouge" />
          </div>
          <h2 className="text-lg font-semibold text-minpostel-navy">
            Accès non autorisé
          </h2>
          <p className="text-sm text-slate-500 text-center max-w-sm">
            Vous n'êtes pas autorisé à consulter le journal d'audit. Cette
            section est réservée aux administrateurs, au Ministre et au
            Secrétaire Général.
          </p>
        </div>
      </PageWrapper>
    );
  }

  // ── Rendu principal ───────────────────────────────────────────────────────
  return (
    <PageWrapper
      titre="Journal d'audit"
      sousTitre="Traçabilité complète des actions effectuées dans le système GED-MINPOSTEL"
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Tableau de bord", href: ROUTES.TABLEAU_DE_BORD },
            { libelle: "Journal d'audit" },
          ]}
        />
      }
      actions={
        <ExportButton
          formats={["excel", "pdf", "csv"]}
          onExporter={handleExport}
          enCours={exportEnCours}
          disabled={isLoading || isError}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {/* ── Barre de filtres ──────────────────────────────────────────── */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-minpostel-blue" />
            <span className="text-sm font-semibold text-minpostel-navy">
              Filtres
            </span>
            {aDesFiltresActifs && (
              <button
                onClick={reinitialiserFiltres}
                className="ml-auto flex items-center gap-1 text-xs text-cm-rouge hover:underline"
              >
                <X className="w-3 h-3" />
                Réinitialiser
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Recherche texte */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Utilisateur, dossier, détails…"
                value={rechercheLocale}
                onChange={(e) => mettreAJourRecherche(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white
                           focus:outline-none focus:ring-2 focus:ring-minpostel-blue/30 focus:border-minpostel-blue
                           placeholder:text-slate-400"
              />
            </div>

            {/* Type d'action */}
            <div className="relative">
              <Activity className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select
                value={filtres.typeAction ?? ""}
                onChange={(e) =>
                  mettreAJourFiltre(
                    "typeAction",
                    e.target.value as TypeActionAudit | "",
                  )
                }
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white
                           focus:outline-none focus:ring-2 focus:ring-minpostel-blue/30 focus:border-minpostel-blue
                           appearance-none text-slate-700"
              >
                <option value="">Tous les types d'action</option>
                <optgroup label="Circuit documentaire">
                  {Object.values(ActionCircuit).map((a) => (
                    <option key={a} value={a}>
                      {ACTION_LABELS[a] ?? a}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Système et administration">
                  {ACTIONS_SYSTEME.map((a) => (
                    <option key={a} value={a}>
                      {ACTION_LABELS[a] ?? a}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Date de début */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="date"
                value={filtres.dateDebut ?? ""}
                onChange={(e) => mettreAJourFiltre("dateDebut", e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white
                           focus:outline-none focus:ring-2 focus:ring-minpostel-blue/30 focus:border-minpostel-blue
                           text-slate-700"
              />
            </div>

            {/* Date de fin */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="date"
                value={filtres.dateFin ?? ""}
                min={filtres.dateDebut || undefined}
                onChange={(e) => mettreAJourFiltre("dateFin", e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white
                           focus:outline-none focus:ring-2 focus:ring-minpostel-blue/30 focus:border-minpostel-blue
                           text-slate-700"
              />
            </div>
          </div>

          {aDesFiltresActifs && !isLoading && page && (
            <p className="mt-3 text-xs text-slate-500">
              <span className="font-semibold text-minpostel-navy">
                {page.totalElements.toLocaleString("fr-FR")}
              </span>{" "}
              entrée{page.totalElements !== 1 ? "s" : ""} correspondant aux
              filtres sélectionnés.
            </p>
          )}
        </div>

        {/* ── États : chargement / erreur / vide / tableau ─────────────── */}
        {isLoading ? (
          <div className="card p-12 flex items-center justify-center">
            <LoadingSpinner
              taille="lg"
              label="Chargement du journal d'audit…"
              centre
            />
          </div>
        ) : isError ? (
          <div className="card p-10 flex flex-col items-center justify-center gap-3">
            <AlertCircle className="w-10 h-10 text-cm-rouge" />
            <p className="text-sm font-semibold text-minpostel-navy">
              Impossible de charger le journal d'audit
            </p>
            <p className="text-xs text-slate-400 text-center max-w-xs">
              {(error as Error)?.message ??
                "Une erreur serveur est survenue. Veuillez réessayer ou contacter l'administrateur."}
            </p>
          </div>
        ) : !page || page.items.length === 0 ? (
          <div className="card">
            <EmptyState
              titre="Aucune entrée dans le journal"
              description={
                aDesFiltresActifs
                  ? "Aucune action ne correspond aux filtres sélectionnés. Modifiez vos critères."
                  : "Le journal d'audit est vide. Les actions des utilisateurs apparaîtront ici."
              }
              icone={ScrollText}
              taille="lg"
            />
          </div>
        ) : (
          <>
            {/* Tableau */}
            <div className="card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-minpostel-navy text-white">
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          Date / Heure
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5" />
                          Utilisateur
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider hidden md:table-cell">
                        Rôle
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Action
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider hidden lg:table-cell">
                        <div className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          Dossier
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider hidden xl:table-cell">
                        Détails
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {page.items.map((entree, index) => {
                      const { date, heure } = formaterDateHeure(
                        entree.dateHeure,
                      );
                      const labelRole =
                        ROLE_META[entree.role]?.libelleAbrege ?? entree.role;

                      return (
                        <tr
                          key={entree.id}
                          className={cn(
                            "hover:bg-slate-50 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50/40",
                          )}
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="block text-xs font-mono font-medium text-minpostel-navy">
                              {date}
                            </span>
                            <span className="block text-xs font-mono text-slate-400">
                              {heure}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="block text-xs font-medium text-minpostel-navy">
                              {entree.utilisateurPrenom} {entree.utilisateurNom}
                            </span>
                            <span className="block text-xs font-mono text-slate-400">
                              {entree.utilisateurLogin}
                            </span>
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-minpostel-navy/10 text-minpostel-navy">
                              {labelRole}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium",
                                getCouleurAction(entree.typeAction),
                              )}
                            >
                              {ACTION_LABELS[entree.typeAction] ??
                                entree.typeAction}
                            </span>
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell">
                            {entree.referenceDossier ? (
                              <a
                                href={`/dossiers/${entree.dossierId}`}
                                className="font-mono text-xs text-minpostel-blue hover:underline"
                              >
                                {entree.referenceDossier}
                              </a>
                            ) : (
                              <span className="text-slate-300 text-xs">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 hidden xl:table-cell max-w-xs">
                            <span
                              className="text-xs text-slate-500 line-clamp-2"
                              title={entree.details}
                            >
                              {entree.details}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── Pagination ─────────────────────────────────────────── */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <p className="text-xs text-slate-500">
                Page{" "}
                <span className="font-semibold text-minpostel-navy">
                  {(filtres.page ?? 0) + 1}
                </span>{" "}
                sur{" "}
                <span className="font-semibold text-minpostel-navy">
                  {page.totalPages}
                </span>{" "}
                —{" "}
                <span className="font-semibold text-minpostel-navy">
                  {page.totalElements.toLocaleString("fr-FR")}
                </span>{" "}
                entrée{page.totalElements !== 1 ? "s" : ""} au total
              </p>

              <div className="flex items-center gap-2">
                {/* Taille de page */}
                <select
                  value={filtres.pageSize ?? PAGE_SIZE_DEFAUT}
                  onChange={(e) =>
                    setFiltres((prev) => ({
                      ...prev,
                      pageSize: Number(e.target.value),
                      page: 0,
                    }))
                  }
                  className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white
                             focus:outline-none focus:ring-2 focus:ring-minpostel-blue/30 text-slate-600"
                >
                  {[10, 20, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n} / page
                    </option>
                  ))}
                </select>

                {/* Précédent */}
                <button
                  onClick={() =>
                    setFiltres((prev) => ({
                      ...prev,
                      page: (prev.page ?? 0) - 1,
                    }))
                  }
                  disabled={(filtres.page ?? 0) === 0}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg
                             border border-slate-200 bg-white text-slate-600 hover:bg-slate-50
                             disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Précédent
                </button>

                {/* Pages numérotées */}
                <div className="flex items-center gap-1">
                  {Array.from(
                    { length: Math.min(5, page.totalPages) },
                    (_, i) => {
                      const pageCourante = filtres.page ?? 0;
                      const moitie = 2;
                      let debut = Math.max(0, pageCourante - moitie);
                      const fin = Math.min(page.totalPages - 1, debut + 4);
                      debut = Math.max(0, fin - 4);
                      const numPage = debut + i;
                      if (numPage > fin) return null;
                      return (
                        <button
                          key={numPage}
                          onClick={() =>
                            setFiltres((prev) => ({ ...prev, page: numPage }))
                          }
                          className={cn(
                            "w-8 h-8 rounded-lg text-xs font-medium transition-colors",
                            numPage === pageCourante
                              ? "bg-minpostel-navy text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                          )}
                        >
                          {numPage + 1}
                        </button>
                      );
                    },
                  )}
                </div>

                {/* Suivant */}
                <button
                  onClick={() =>
                    setFiltres((prev) => ({
                      ...prev,
                      page: (prev.page ?? 0) + 1,
                    }))
                  }
                  disabled={(filtres.page ?? 0) >= page.totalPages - 1}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg
                             border border-slate-200 bg-white text-slate-600 hover:bg-slate-50
                             disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </PageWrapper>
  );
}
