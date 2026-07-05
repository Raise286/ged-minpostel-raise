// ============================================================
// Page : Portail Public Usager
// CHEMIN : app/(auth)/portail-public/page.tsx
// GED-MINPOSTEL — Suivi de dossier sans authentification
//
// Rôles autorisés : Tous (public, sans connexion)
// Fonctionnalités :
//   - Saisie numéro de référence (format CC-AAAA-NNNNN)
//   - Affichage statut synthétique du dossier
//   - Téléchargement réponse si dossier clôturé (CLOTURE_FAV)
//   - Interface bilingue français / anglais
//   - Fond drapeau camerounais en filigrane
// ============================================================

"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Archive,
  Download,
  QrCode,
  Globe,
  ArrowLeft,
  Loader2,
} from "lucide-react";

// ----------------------------------------------------------
// Types locaux
// ----------------------------------------------------------

type StatutPublic = "ENREGISTRE" | "EN_COURS" | "CLOTURE" | "REJETE";

interface IResultatSuivi {
  numeroReference: string;
  dateEnregistrement: string;
  objet: string;
  statutPublic: StatutPublic;
  messageStatut: string;
  urlReponse?: string; // Disponible uniquement si clôturé favorablement
}

// ----------------------------------------------------------
// Langue de l'interface
// ----------------------------------------------------------

type Langue = "fr" | "en";

const TRADUCTIONS: Record<Langue, Record<string, string>> = {
  fr: {
    titre: "Suivi de votre dossier",
    sousTitre:
      "Entrez votre numéro de référence pour connaître l'état de traitement de votre demande.",
    labelRef: "Numéro de référence",
    placeholder: "Ex. : CC-2026-00042",
    boutonRechercher: "Rechercher",
    boutonReinitialiser: "Nouvelle recherche",
    erreurFormat:
      "Format invalide. Le numéro doit respecter le format CC-AAAA-NNNNN (ex. CC-2026-00042).",
    erreurIntrouvable:
      "Aucun dossier trouvé pour cette référence. Vérifiez le numéro figurant sur votre récépissé.",
    erreurReseau:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    statutEnregistre: "Dossier enregistré",
    statutEnCours: "En cours de traitement",
    statutCloture: "Dossier clôturé — Réponse disponible",
    statutRejete: "Dossier clôturé — Sans suite",
    telechargerReponse: "Télécharger la réponse officielle",
    dateEnreg: "Date d'enregistrement",
    objet: "Objet de la demande",
    loginLien: "Accéder à l'espace agent",
    accueilCmr:
      "RÉPUBLIQUE DU CAMEROUN — Ministère des Postes et Télécommunications",
    deviseMinpostel: "Pour une connectivité au service du développement",
    footer: "Ministère des Postes et Télécommunications — © 2026",
    conseil:
      "Conservez précieusement votre récépissé d'enregistrement. Il contient le numéro de référence nécessaire pour suivre votre dossier.",
  },
  en: {
    titre: "Track your application",
    sousTitre:
      "Enter your reference number to check the processing status of your request.",
    labelRef: "Reference number",
    placeholder: "E.g. : CC-2026-00042",
    boutonRechercher: "Search",
    boutonReinitialiser: "New search",
    erreurFormat:
      "Invalid format. The number must follow the pattern CC-YYYY-NNNNN (e.g. CC-2026-00042).",
    erreurIntrouvable:
      "No application found for this reference. Please check the number on your receipt.",
    erreurReseau:
      "Unable to reach the server. Check your connection and try again.",
    statutEnregistre: "Application registered",
    statutEnCours: "Being processed",
    statutCloture: "Closed — Response available",
    statutRejete: "Closed — No further action",
    telechargerReponse: "Download official response",
    dateEnreg: "Registration date",
    objet: "Subject of request",
    loginLien: "Agent login",
    accueilCmr:
      "REPUBLIC OF CAMEROON — Ministry of Posts and Telecommunications",
    deviseMinpostel: "Connectivity at the service of development",
    footer: "Ministry of Posts and Telecommunications — © 2026",
    conseil:
      "Keep your registration receipt safe. It contains the reference number needed to track your application.",
  },
};

// ----------------------------------------------------------
// Expression régulière pour le format de référence
// ----------------------------------------------------------
const REGEX_REFERENCE = /^CC-\d{4}-\d{5}$/;

// ----------------------------------------------------------
// Simulation de l'appel API (portail public, pas de JWT)
// ----------------------------------------------------------

async function rechercherDossierPublic(
  reference: string,
): Promise<IResultatSuivi> {
  const response = await fetch(
    `/api/v1/suivi-public?reference=${encodeURIComponent(reference)}`,
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("INTROUVABLE");
    }
    throw new Error("RESEAU");
  }

  const json = await response.json();
  return json.data as IResultatSuivi;
}

// ----------------------------------------------------------
// Badge de statut public
// ----------------------------------------------------------

function BadgeStatutPublic({
  statut,
  t,
}: {
  statut: StatutPublic;
  t: Record<string, string>;
}) {
  const config: Record<
    StatutPublic,
    {
      icone: React.ComponentType<{ className?: string }>;
      libelle: string;
      classes: string;
    }
  > = {
    ENREGISTRE: {
      icone: FileText,
      libelle: t.statutEnregistre,
      classes: "bg-blue-50 border-blue-200 text-blue-700",
    },
    EN_COURS: {
      icone: Clock,
      libelle: t.statutEnCours,
      classes: "bg-amber-50 border-amber-200 text-amber-700",
    },
    CLOTURE: {
      icone: CheckCircle2,
      libelle: t.statutCloture,
      classes: "bg-emerald-50 border-emerald-200 text-emerald-700",
    },
    REJETE: {
      icone: AlertCircle,
      libelle: t.statutRejete,
      classes: "bg-red-50 border-red-200 text-red-700",
    },
  };

  const { icone: Icone, libelle, classes } = config[statut];

  return (
    <span
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold ${classes}`}
    >
      <Icone className="w-4 h-4" />
      {libelle}
    </span>
  );
}

// ----------------------------------------------------------
// Résultat de la recherche
// ----------------------------------------------------------

function ResultatSuivi({
  resultat,
  t,
}: {
  resultat: IResultatSuivi;
  t: Record<string, string>;
}) {
  const dateFormatee = new Date(resultat.dateEnregistrement).toLocaleDateString(
    "fr-FR",
    { day: "2-digit", month: "long", year: "numeric" },
  );

  return (
    <div className="mt-6 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* En-tête du résultat */}
      <div className="px-6 py-4 bg-[#0D2B5E] text-white flex items-center justify-between">
        <div>
          <p className="text-xs text-blue-200 uppercase tracking-widest mb-0.5 font-mono">
            Référence
          </p>
          <p className="font-mono text-xl font-bold tracking-wide">
            {resultat.numeroReference}
          </p>
        </div>
        <QrCode className="w-8 h-8 text-blue-300 opacity-60" />
      </div>

      {/* Corps */}
      <div className="px-6 py-5 space-y-4">
        {/* Statut */}
        <div>
          <BadgeStatutPublic statut={resultat.statutPublic} t={t} />
          {resultat.messageStatut && (
            <p className="mt-2 text-sm text-slate-500">
              {resultat.messageStatut}
            </p>
          )}
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          {/* Objet */}
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">
              {t.objet}
            </p>
            <p className="text-sm text-slate-700 font-medium">
              {resultat.objet}
            </p>
          </div>

          {/* Date d'enregistrement */}
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">
              {t.dateEnreg}
            </p>
            <p className="text-sm text-slate-700">{dateFormatee}</p>
          </div>
        </div>

        {/* Téléchargement si clôturé favorablement */}
        {resultat.statutPublic === "CLOTURE" && resultat.urlReponse && (
          <div className="border-t border-slate-100 pt-4">
            <a
              href={resultat.urlReponse}
              download
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#007A5E] text-white text-sm font-semibold hover:bg-[#006048] transition-colors"
            >
              <Download className="w-4 h-4" />
              {t.telechargerReponse}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant principal
// ----------------------------------------------------------

export default function PagePortailPublic() {
  const [langue, setLangue] = React.useState<Langue>("fr");
  const [reference, setReference] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [chargement, setChargement] = React.useState(false);
  const [resultat, setResultat] = React.useState<IResultatSuivi | null>(null);

  const t = TRADUCTIONS[langue];

  // ----------------------------------------------------------
  // Recherche du dossier
  // ----------------------------------------------------------

  const handleRechercher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setResultat(null);

    const ref = reference.trim().toUpperCase();

    // Validation format
    if (!REGEX_REFERENCE.test(ref)) {
      setErreur(t.erreurFormat);
      return;
    }

    setChargement(true);

    try {
      const data = await rechercherDossierPublic(ref);
      setResultat(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message === "INTROUVABLE"
          ? t.erreurIntrouvable
          : t.erreurReseau;
      setErreur(message);
    } finally {
      setChargement(false);
    }
  };

  const handleReinitialiser = () => {
    setReference("");
    setResultat(null);
    setErreur(null);
  };

  // ----------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 relative overflow-hidden">
      {/* Filigrane drapeau camerounais */}
      <div
        className="absolute inset-0 pointer-events-none select-none"
        aria-hidden="true"
      >
        {/* Bandes verticales vert-rouge-jaune très atténuées */}
        <div className="absolute left-0 top-0 bottom-0 w-1/3 bg-[#007A5E]/5" />
        <div className="absolute left-1/3 top-0 bottom-0 w-1/3 bg-[#CE1126]/4" />
        <div className="absolute left-2/3 top-0 bottom-0 w-1/3 bg-[#FCD116]/5" />
      </div>

      {/* ---- HEADER ---- */}
      <header className="relative z-10 bg-[#0D2B5E] text-white">
        {/* Bandeau tricolore */}
        <div className="flex h-1">
          <div className="flex-1 bg-[#007A5E]" />
          <div className="flex-1 bg-[#CE1126]" />
          <div className="flex-1 bg-[#FCD116]" />
        </div>

        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* Logo + identité */}
          <div className="flex items-center gap-3">
            {/* Armoiries SVG */}
            <div className="w-10 h-10 flex items-center justify-center shrink-0">
              <Image
                src="/armoiries.svg"
                alt="Armoiries de la République du Cameroun"
                width={40}
                height={40}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-blue-200 leading-none mb-0.5">
                {t.accueilCmr}
              </p>
              <p className="font-display text-base font-bold leading-none text-white">
                GED-MINPOSTEL
              </p>
            </div>
          </div>

          {/* Sélecteur de langue + lien agent */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLangue(langue === "fr" ? "en" : "fr")}
              className="flex items-center gap-1.5 text-xs text-blue-200 hover:text-white transition-colors px-2 py-1 rounded"
              aria-label="Changer de langue"
            >
              <Globe className="w-3.5 h-3.5" />
              {langue === "fr" ? "EN" : "FR"}
            </button>

            <Link
              href="/login"
              className="hidden sm:flex items-center gap-1.5 text-xs text-blue-200 hover:text-white transition-colors px-3 py-1.5 border border-blue-400/30 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.loginLien}
            </Link>
          </div>
        </div>
      </header>

      {/* ---- CONTENU PRINCIPAL ---- */}
      <main className="relative z-10 flex-1 flex items-start justify-center pt-12 pb-16 px-4">
        <div className="w-full max-w-lg">
          {/* Titre de section */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-[#0D2B5E] rounded-2xl mb-4 shadow-lg">
              <Search className="w-7 h-7 text-white" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0D2B5E] mb-2">
              {t.titre}
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
              {t.sousTitre}
            </p>
          </div>

          {/* Carte principale */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden">
            <div className="px-6 py-6">
              {/* Formulaire de recherche */}
              {!resultat ? (
                <form onSubmit={handleRechercher} noValidate>
                  <label
                    htmlFor="reference"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    {t.labelRef}
                  </label>

                  <div className="flex gap-2">
                    <input
                      id="reference"
                      type="text"
                      value={reference}
                      onChange={(e) => {
                        setReference(e.target.value.toUpperCase());
                        setErreur(null);
                      }}
                      placeholder={t.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={14}
                      className={`
                        flex-1 font-mono text-sm px-4 py-2.5 rounded-lg border
                        focus:outline-none focus:ring-2 focus:ring-[#0D2B5E]/30
                        transition-colors placeholder:text-slate-300
                        ${erreur ? "border-[#CE1126] bg-red-50" : "border-slate-300 bg-white"}
                      `}
                      aria-describedby={erreur ? "erreur-ref" : undefined}
                      aria-invalid={!!erreur}
                    />

                    <button
                      type="submit"
                      disabled={chargement || reference.trim().length === 0}
                      className="
                        px-5 py-2.5 bg-[#0D2B5E] text-white text-sm font-semibold
                        rounded-lg hover:bg-[#1A4A8A] disabled:opacity-50
                        disabled:cursor-not-allowed transition-colors
                        flex items-center gap-2 shrink-0
                      "
                    >
                      {chargement ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {t.boutonRechercher}
                      </span>
                    </button>
                  </div>

                  {/* Message d'erreur */}
                  {erreur && (
                    <p
                      id="erreur-ref"
                      role="alert"
                      className="mt-2 text-sm text-[#CE1126] flex items-start gap-1.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      {erreur}
                    </p>
                  )}
                </form>
              ) : (
                /* Bouton réinitialiser */
                <button
                  onClick={handleReinitialiser}
                  className="
                    w-full px-4 py-2.5 text-sm font-medium text-[#0D2B5E]
                    border border-[#0D2B5E]/30 rounded-lg hover:bg-slate-50
                    transition-colors flex items-center justify-center gap-2
                  "
                >
                  <Search className="w-4 h-4" />
                  {t.boutonReinitialiser}
                </button>
              )}

              {/* Résultat */}
              {resultat && <ResultatSuivi resultat={resultat} t={t} />}
            </div>

            {/* Conseil bas de carte */}
            <div className="px-6 py-4 bg-amber-50 border-t border-amber-100 flex items-start gap-2">
              <Archive className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">{t.conseil}</p>
            </div>
          </div>

          {/* Devise MINPOSTEL */}
          <p className="text-center text-xs text-slate-400 mt-6 italic">
            {t.deviseMinpostel}
          </p>
        </div>
      </main>

      {/* ---- FOOTER ---- */}
      <footer className="relative z-10 text-center py-4 border-t border-slate-200 bg-white/80 backdrop-blur-sm">
        <p className="text-xs text-slate-400">{t.footer}</p>
      </footer>
    </div>
  );
}
