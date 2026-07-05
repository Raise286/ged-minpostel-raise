// ============================================================
// Page : Gestion des utilisateurs
// CHEMIN : app/(dashboard)/administration/utilisateurs/page.tsx
// GED-MINPOSTEL — Module Administration (réservé au rôle ADMIN)
//
// Fonctionnalités :
//   - Tableau paginé des comptes utilisateurs avec recherche
//     et filtres (rôle, statut du compte)
//   - Création d'un nouvel utilisateur (mot de passe temporaire
//     généré et affiché à l'administrateur)
//   - Modification des informations d'un utilisateur
//   - Suspension / réactivation d'un compte
//   - Réinitialisation du mot de passe d'un utilisateur
// ============================================================

"use client";

import * as React from "react";
import { useDebounce } from "use-debounce";
import {
  Search,
  UserPlus,
  RefreshCw,
  Pencil,
  KeyRound,
  Ban,
  CheckCircle2,
  Copy,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge-statut";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Table, Pagination, type ColonneTable } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { UtilisateurFormModal } from "@/components/administration/UtilisateurFormModal";

import {
  useUtilisateursListe,
  useUtilisateurs,
} from "@/lib/hooks/useUtilisateurs";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { ROLE_META } from "@/lib/constants";
import { Role } from "@/lib/types";
import { formaterDateRelative } from "@/lib/utils/formatters";
import type { IUtilisateur } from "@/lib/types";
import type {
  ICreerUtilisateurPayload,
  IModifierUtilisateurPayload,
} from "@/lib/api/utilisateurs.api";

const PAGE_SIZE = 12;

// ----------------------------------------------------------
// Options de filtre
// ----------------------------------------------------------

const OPTIONS_ROLE_FILTRE = [
  { valeur: "", libelle: "Tous les rôles" },
  ...Object.values(Role)
    .filter((role) => role !== Role.USAGER)
    .map((role) => ({ valeur: role, libelle: ROLE_META[role].libelle })),
];

const OPTIONS_STATUT_FILTRE = [
  { valeur: "", libelle: "Tous les statuts" },
  { valeur: "ACTIF", libelle: "Actif" },
  { valeur: "SUSPENDU", libelle: "Suspendu" },
  { valeur: "INACTIF", libelle: "Inactif" },
];

// ----------------------------------------------------------
// Badge de statut de compte
// ----------------------------------------------------------

function BadgeStatutCompte({
  statut,
}: {
  statut: IUtilisateur["statutCompte"];
}) {
  const config: Record<
    IUtilisateur["statutCompte"],
    { libelle: string; variante: "succes" | "erreur" | "neutre" }
  > = {
    ACTIF: { libelle: "Actif", variante: "succes" },
    SUSPENDU: { libelle: "Suspendu", variante: "erreur" },
    INACTIF: { libelle: "Inactif", variante: "neutre" },
  };
  const { libelle, variante } = config[statut];
  return <Badge variante={variante}>{libelle}</Badge>;
}

// ----------------------------------------------------------
// Badge de rôle (couleur dynamique issue de ROLE_META)
// ----------------------------------------------------------

function BadgeRole({ role }: { role: Role }) {
  const meta = ROLE_META[role];
  return (
    <span
      className="badge whitespace-nowrap"
      style={{ backgroundColor: `${meta.couleur}1A`, color: meta.couleur }}
      title={meta.description}
    >
      {meta.libelleAbrege}
    </span>
  );
}

// ----------------------------------------------------------
// Dialogue d'affichage du mot de passe temporaire généré
// ----------------------------------------------------------

function MotDePasseGenereDialog({
  motDePasse,
  onFermer,
}: {
  motDePasse: string | null;
  onFermer: () => void;
}) {
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(motDePasse ?? "");
      toast.success("Mot de passe copié dans le presse-papiers.");
    } catch {
      toast.error("Impossible de copier automatiquement.");
    }
  };

  return (
    <Dialog
      ouvert={Boolean(motDePasse)}
      onFermer={onFermer}
      titre="Mot de passe temporaire"
      taille="sm"
    >
      <DialogBody>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-cm-jaune/20 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Communiquez ce mot de passe à l&apos;agent de manière sécurisée. Il
            devra le modifier dès sa première connexion.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
          <code className="flex-1 font-mono text-sm text-minpostel-navy tracking-wide">
            {motDePasse}
          </code>
          <button
            onClick={copier}
            className="p-1.5 rounded-lg text-slate-400 hover:text-minpostel-blue hover:bg-white transition-colors"
            aria-label="Copier le mot de passe"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </DialogBody>

      <DialogFooter>
        <Button variante="primary" taille="sm" onClick={onFermer}>
          J&apos;ai noté le mot de passe
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// ----------------------------------------------------------
// Page principale
// ----------------------------------------------------------

export default function PageGestionUtilisateurs() {
  const { peutFaire } = usePermissions();

  // États des filtres
  const [recherche, setRecherche] = React.useState("");
  const [roleFiltre, setRoleFiltre] = React.useState("");
  const [statutFiltre, setStatutFiltre] = React.useState("");
  const [page, setPage] = React.useState(0);

  const [rechercheDebounce] = useDebounce(recherche, 300);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(0);
  }, [rechercheDebounce, roleFiltre, statutFiltre]);

  // États des modales / dialogues
  const [modaleOuverte, setModaleOuverte] = React.useState(false);
  const [utilisateurEnEdition, setUtilisateurEnEdition] =
    React.useState<IUtilisateur | null>(null);
  const [confirmationStatut, setConfirmationStatut] =
    React.useState<IUtilisateur | null>(null);
  const [confirmationReinit, setConfirmationReinit] =
    React.useState<IUtilisateur | null>(null);
  const [motDePasseGenere, setMotDePasseGenere] = React.useState<string | null>(
    null,
  );

  // Données
  const filtres = {
    recherche: rechercheDebounce || undefined,
    role: (roleFiltre || undefined) as Role | undefined,
    statutCompte: (statutFiltre || undefined) as
      | IUtilisateur["statutCompte"]
      | undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, isError, refetch } =
    useUtilisateursListe(filtres);

  const {
    creer,
    creationEnCours,
    modifier,
    modificationEnCours,
    changerStatut,
    changementStatutEnCours,
    reinitialiserMdp,
    reinitialisationEnCours,
  } = useUtilisateurs();

  const utilisateurs = data?.contenu ?? [];

  // ----------------------------------------------------------
  // Vérification d'accès — réservé à l'ADMIN
  // ----------------------------------------------------------

  if (!peutFaire("gerer_utilisateurs")) {
    return (
      <PageWrapper titre="Accès refusé">
        <EmptyState
          icone={ShieldAlert}
          titre="Vous n'êtes pas autorisé"
          description="Seul un administrateur peut accéder à la gestion des utilisateurs."
        />
      </PageWrapper>
    );
  }

  // ----------------------------------------------------------
  // Actions
  // ----------------------------------------------------------

  const ouvrirCreation = () => {
    setUtilisateurEnEdition(null);
    setModaleOuverte(true);
  };

  const ouvrirEdition = (utilisateur: IUtilisateur) => {
    setUtilisateurEnEdition(utilisateur);
    setModaleOuverte(true);
  };

  const fermerModaleFormulaire = () => {
    if (creationEnCours || modificationEnCours) return;
    setModaleOuverte(false);
    setUtilisateurEnEdition(null);
  };

  const handleCreer = (payload: ICreerUtilisateurPayload) => {
    creer(payload, {
      onSuccess: (resultat) => {
        setModaleOuverte(false);
        setMotDePasseGenere(resultat.motDePasseTemporaire);
      },
    });
  };

  const handleModifier = (payload: IModifierUtilisateurPayload) => {
    if (!utilisateurEnEdition) return;
    modifier(
      { id: utilisateurEnEdition.id, payload },
      { onSuccess: () => setModaleOuverte(false) },
    );
  };

  const confirmerChangementStatut = () => {
    if (!confirmationStatut) return;
    const nouveauStatut =
      confirmationStatut.statutCompte === "SUSPENDU" ? "ACTIF" : "SUSPENDU";
    changerStatut(
      { id: confirmationStatut.id, statutCompte: nouveauStatut },
      { onSuccess: () => setConfirmationStatut(null) },
    );
  };

  const confirmerReinitialisation = () => {
    if (!confirmationReinit) return;
    reinitialiserMdp(confirmationReinit.id, {
      onSuccess: (resultat) => {
        setConfirmationReinit(null);
        setMotDePasseGenere(resultat.motDePasseTemporaire);
      },
    });
  };

  // ----------------------------------------------------------
  // Définition des colonnes du tableau
  // ----------------------------------------------------------

  const colonnes: ColonneTable<IUtilisateur>[] = [
    {
      cle: "utilisateur",
      entete: "Utilisateur",
      rendu: (u) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-cm-vert flex items-center justify-center text-white text-xs font-bold shrink-0">
            {u.prenom[0]}
            {u.nom[0]}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-slate-800 text-sm leading-tight truncate">
              {u.prenom} {u.nom}
            </p>
            <p className="text-xs text-slate-400 font-mono truncate">
              {u.login}
            </p>
          </div>
        </div>
      ),
    },
    {
      cle: "role",
      entete: "Rôle",
      rendu: (u) => <BadgeRole role={u.role} />,
      masquerMobile: true,
    },
    {
      cle: "entite",
      entete: "Entité de rattachement",
      rendu: (u) => (
        <span className="text-sm text-slate-600 truncate max-w-[220px] block">
          {u.libelleEntiteRattachement ?? "—"}
        </span>
      ),
      masquerMobile: true,
    },
    {
      cle: "statut",
      entete: "Statut",
      rendu: (u) => <BadgeStatutCompte statut={u.statutCompte} />,
    },
    {
      cle: "derniereConnexion",
      entete: "Dernière connexion",
      rendu: (u) => (
        <span className="text-sm text-slate-500">
          {formaterDateRelative(u.derniereConnexion)}
        </span>
      ),
      masquerMobile: true,
    },
    {
      cle: "actions",
      entete: "",
      alignement: "right",
      largeur: "w-32",
      rendu: (u) => (
        <div className="flex items-center justify-end gap-1">
          {/* Modifier */}
          <button
            onClick={() => ouvrirEdition(u)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-minpostel-blue hover:bg-minpostel-blue/10 transition-colors"
            aria-label={`Modifier ${u.prenom} ${u.nom}`}
            title="Modifier"
          >
            <Pencil className="w-4 h-4" />
          </button>

          {/* Réinitialiser le mot de passe */}
          <button
            onClick={() => setConfirmationReinit(u)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-minpostel-blue hover:bg-minpostel-blue/10 transition-colors"
            aria-label={`Réinitialiser le mot de passe de ${u.prenom} ${u.nom}`}
            title="Réinitialiser le mot de passe"
          >
            <KeyRound className="w-4 h-4" />
          </button>

          {/* Suspendre / Réactiver */}
          <button
            onClick={() => setConfirmationStatut(u)}
            className={`p-1.5 rounded-lg transition-colors ${
              u.statutCompte === "SUSPENDU"
                ? "text-slate-400 hover:text-cm-vert hover:bg-cm-vert/10"
                : "text-slate-400 hover:text-cm-rouge hover:bg-cm-rouge/10"
            }`}
            aria-label={
              u.statutCompte === "SUSPENDU"
                ? `Réactiver ${u.prenom} ${u.nom}`
                : `Suspendre ${u.prenom} ${u.nom}`
            }
            title={u.statutCompte === "SUSPENDU" ? "Réactiver" : "Suspendre"}
          >
            {u.statutCompte === "SUSPENDU" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Ban className="w-4 h-4" />
            )}
          </button>
        </div>
      ),
    },
  ];

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <PageWrapper
      titre="Gestion des utilisateurs"
      sousTitre={
        data
          ? `${data.totalElements} compte${data.totalElements > 1 ? "s" : ""} utilisateur${
              data.totalElements > 1 ? "s" : ""
            }`
          : undefined
      }
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Administration", href: "/administration/parametres" },
            { libelle: "Utilisateurs" },
          ]}
        />
      }
      actions={
        <Button
          variante="primary"
          taille="sm"
          iconeGauche={<UserPlus className="w-4 h-4" />}
          onClick={ouvrirCreation}
        >
          Nouvel utilisateur
        </Button>
      }
    >
      <div className="card overflow-hidden">
        {/* ── Barre d'outils ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-4 py-3 border-b border-slate-100">
          {/* Recherche */}
          <div className="relative flex-1 w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="search"
              placeholder="Rechercher un utilisateur…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="input-field pl-9 text-sm"
              aria-label="Rechercher un utilisateur"
            />
          </div>

          {/* Filtre rôle */}
          <Select
            options={OPTIONS_ROLE_FILTRE}
            value={roleFiltre}
            onChange={(e) => setRoleFiltre(e.target.value)}
            className="text-sm w-full sm:w-auto"
            aria-label="Filtrer par rôle"
          />

          {/* Filtre statut */}
          <Select
            options={OPTIONS_STATUT_FILTRE}
            value={statutFiltre}
            onChange={(e) => setStatutFiltre(e.target.value)}
            className="text-sm w-full sm:w-auto"
            aria-label="Filtrer par statut"
          />

          {/* Actualiser */}
          <Button
            variante="ghost"
            taille="sm"
            onClick={() => refetch()}
            chargement={isFetching && !isLoading}
            iconeGauche={<RefreshCw className="w-4 h-4" />}
            aria-label="Actualiser"
          />
        </div>

        {/* ── Tableau ── */}
        <Table
          donnees={utilisateurs}
          colonnes={colonnes}
          cle={(u) => u.id}
          chargement={isLoading}
          etatVide={
            isError ? (
              <p className="text-sm text-cm-rouge">
                Impossible de charger les utilisateurs. Veuillez actualiser.
              </p>
            ) : (
              <EmptyState
                titre="Aucun utilisateur trouvé"
                description={
                  recherche
                    ? `Aucun résultat pour "${recherche}".`
                    : "Aucun compte ne correspond aux filtres sélectionnés."
                }
              />
            )
          }
        />

        {/* ── Pagination ── */}
        {data && (
          <Pagination
            pageCourante={page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            pageSize={PAGE_SIZE}
            onChangerPage={setPage}
            chargement={isFetching}
          />
        )}
      </div>

      {/* ── Modale création / modification ── */}
      <UtilisateurFormModal
        ouvert={modaleOuverte}
        utilisateur={utilisateurEnEdition}
        enCours={creationEnCours || modificationEnCours}
        onFermer={fermerModaleFormulaire}
        onCreer={handleCreer}
        onModifier={handleModifier}
      />

      {/* ── Confirmation suspension / réactivation ── */}
      <ConfirmDialog
        ouvert={Boolean(confirmationStatut)}
        type={
          confirmationStatut?.statutCompte === "SUSPENDU" ? "info" : "danger"
        }
        titre={
          confirmationStatut?.statutCompte === "SUSPENDU"
            ? "Réactiver le compte ?"
            : "Suspendre le compte ?"
        }
        message={
          confirmationStatut?.statutCompte === "SUSPENDU"
            ? `${confirmationStatut?.prenom} ${confirmationStatut?.nom} pourra de nouveau se connecter à l'application.`
            : `${confirmationStatut?.prenom} ${confirmationStatut?.nom} ne pourra plus se connecter jusqu'à réactivation du compte.`
        }
        libelleConfirmer={
          confirmationStatut?.statutCompte === "SUSPENDU"
            ? "Réactiver"
            : "Suspendre"
        }
        varianteConfirmer={
          confirmationStatut?.statutCompte === "SUSPENDU" ? "primary" : "danger"
        }
        onConfirmer={confirmerChangementStatut}
        onAnnuler={() => setConfirmationStatut(null)}
        enCours={changementStatutEnCours}
      />

      {/* ── Confirmation réinitialisation mot de passe ── */}
      <ConfirmDialog
        ouvert={Boolean(confirmationReinit)}
        type="avertissement"
        titre="Réinitialiser le mot de passe ?"
        message={`Un nouveau mot de passe temporaire sera généré pour ${confirmationReinit?.prenom} ${confirmationReinit?.nom}. L'ancien mot de passe sera immédiatement invalidé.`}
        libelleConfirmer="Réinitialiser"
        varianteConfirmer="secondary"
        onConfirmer={confirmerReinitialisation}
        onAnnuler={() => setConfirmationReinit(null)}
        enCours={reinitialisationEnCours}
      />

      {/* ── Affichage du mot de passe temporaire généré ── */}
      <MotDePasseGenereDialog
        motDePasse={motDePasseGenere}
        onFermer={() => setMotDePasseGenere(null)}
      />
    </PageWrapper>
  );
}
