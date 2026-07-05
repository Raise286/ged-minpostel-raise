// ============================================================
// Page : Connexion
// CHEMIN : app/(auth)/login/page.tsx
// GED-MINPOSTEL — Authentification des agents MINPOSTEL
//
// MODIFICATIONS style institutionnel MINPOSTEL :
//   - Panneau gauche : bannière institutionnelle complète
//     (fond bleu marine, armoiries SVG, bilingue FR/EN)
//     identique au Header, conformément aux sites ministériels
//   - Panneau droit : formulaire inchangé fonctionnellement
// ============================================================

"use client";

import { useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Lock, User, AlertCircle, Info } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { USE_MOCK_API } from "@/lib/api/client";
import { MOCK_CREDENTIALS } from "@/lib/mock/data/referentiel";
import { cn } from "@/lib/utils/cn";
import type { ILoginFormData } from "@/lib/types";

// ----------------------------------------------------------
// Schéma de validation Zod
// ----------------------------------------------------------

const schemaConnexion = z.object({
  login: z
    .string()
    .min(1, "Le login est obligatoire")
    .max(100, "Login trop long"),
  motDePasse: z
    .string()
    .min(1, "Le mot de passe est obligatoire")
    .min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

type FormConnexion = z.infer<typeof schemaConnexion>;

// ----------------------------------------------------------
// Composant : Panneau institutionnel gauche (style site officiel)
// ----------------------------------------------------------

function PanneauInstitutionnel() {
  return (
    <div
      className="hidden lg:flex flex-col h-full relative overflow-hidden"
      style={{
        background:
          "linear-gradient(160deg, #0D2B5E 0%, #1A4A8A 55%, #1565C0 100%)",
      }}
      aria-hidden="true"
    >
      {/* Motif grille de fond */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 28px, #fff 28px, #fff 29px), repeating-linear-gradient(90deg, transparent, transparent 28px, #fff 28px, #fff 29px)",
        }}
      />

      {/* Cercles décoratifs (héritage du design original) */}
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
        <div className="absolute top-0 left-0 w-72 h-72 border-[36px] border-white rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 border-[48px] border-white rounded-full translate-x-1/3 translate-y-1/3" />
      </div>

      {/* Bande tricolore gauche (3px) */}
      <div className="absolute left-0 top-0 bottom-0 flex flex-col w-[3px]">
        <div className="flex-1 bg-cm-vert" />
        <div className="flex-1 bg-cm-rouge" />
        <div className="flex-1 bg-cm-jaune" />
      </div>

      {/* Contenu principal */}
      <div className="relative z-10 flex flex-col h-full px-10 py-10">
        {/* ── Haut : Bloc institutionnel bilingue ── */}
        <div className="flex items-start justify-between gap-4">
          {/* FR */}
          <div>
            <p className="text-white font-semibold text-sm leading-snug">
              République du Cameroun
            </p>
            <p className="text-blue-300 text-xs italic leading-snug mt-0.5">
              Paix · Travail · Patrie
            </p>
            <p className="text-blue-100 text-xs mt-2 leading-snug">
              Ministère des Postes
              <br />
              et Télécommunications
            </p>
          </div>
          {/* EN */}
          <div className="text-right">
            <p className="text-white font-semibold text-sm leading-snug">
              Republic of Cameroon
            </p>
            <p className="text-blue-300 text-xs italic leading-snug mt-0.5">
              Peace · Work · Fatherland
            </p>
            <p className="text-blue-100 text-xs mt-2 leading-snug">
              Ministry of Posts
              <br />
              and Telecommunications
            </p>
          </div>
        </div>

        {/* ── Centre : Armoiries + Titre GED ── */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          {/* Armoiries */}
          <div className="drop-shadow-2xl">
            <Image
              src="/armoiries.svg"
              alt="Armoiries de la République du Cameroun"
              width={88}
              height={106}
              priority
            />
          </div>

          {/* Séparateur doré */}
          <div className="flex items-center gap-3 w-full max-w-[200px]">
            <div className="flex-1 h-px bg-cm-jaune/40" />
            <div className="w-1.5 h-1.5 rounded-full bg-cm-jaune/60" />
            <div className="flex-1 h-px bg-cm-jaune/40" />
          </div>

          {/* Titre */}
          <div className="text-center">
            <h1 className="text-white font-display text-3xl font-bold leading-tight tracking-wide">
              GED-MINPOSTEL
            </h1>
            <p className="text-blue-200 text-sm mt-2 leading-relaxed">
              Gestion Électronique de Documents
            </p>
            <p className="text-blue-400 text-xs mt-1">
              Plateforme de gestion du courrier administratif
            </p>
          </div>
        </div>

        {/* ── Bas : Mention légale ── */}
        <div className="border-t border-white/10 pt-5">
          <p className="text-blue-300 text-xs leading-relaxed">
            Accès réservé aux agents et cadres du MINPOSTEL. Toute tentative
            d'accès non autorisé est passible de poursuites.
          </p>
          <p className="text-blue-500 text-[10px] mt-2">
            © {new Date().getFullYear()} MINPOSTEL — Cameroun Numérique
            2020–2030
          </p>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant : Emblème mobile (panneau gauche absent sur mobile)
// ----------------------------------------------------------

function EmblemeMinpostelMobile() {
  return (
    <div className="lg:hidden flex flex-col items-center gap-3 mb-8">
      <Image
        src="/armoiries.svg"
        alt="Armoiries MINPOSTEL"
        width={48}
        height={58}
        priority
      />
      <div className="text-center">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-1">
          République du Cameroun
        </p>
        <h1 className="font-display text-2xl font-bold text-minpostel-navy leading-tight">
          MINPOSTEL
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Gestion Électronique de Documents
        </p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------
// Composant : Panneau des comptes de test (mode mock)
// ----------------------------------------------------------

function PanneauComptesTest({
  onSelectionner,
}: {
  onSelectionner: (login: string, motDePasse: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);

  return (
    <div className="mt-4 rounded-xl border border-cm-jaune/50 bg-amber-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-amber-100/50 transition-colors"
      >
        <Info className="w-4 h-4 text-amber-600 shrink-0" />
        <span className="text-xs font-semibold text-amber-700 flex-1">
          Mode développement — Comptes de test disponibles
        </span>
        <span className="text-amber-500 text-xs">{ouvert ? "▲" : "▼"}</span>
      </button>

      {ouvert && (
        <div className="px-4 pb-3 space-y-1 border-t border-cm-jaune/30">
          {MOCK_CREDENTIALS.map((cred) => (
            <button
              key={cred.login}
              type="button"
              onClick={() => onSelectionner(cred.login, cred.motDePasse)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg",
                "text-xs hover:bg-amber-100 transition-colors text-left",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400",
              )}
            >
              <span className="font-mono text-amber-800">{cred.login}</span>
              <span className="text-amber-600 font-medium">{cred.label}</span>
            </button>
          ))}
          <p className="text-[10px] text-amber-500 mt-2 pt-2 border-t border-cm-jaune/30">
            Cliquer sur un compte pour remplir automatiquement le formulaire.
          </p>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------
// Page de connexion principale
// ----------------------------------------------------------

export default function ConnexionPage() {
  const { connecter, connexionEnCours } = useAuth();
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormConnexion>({ resolver: zodResolver(schemaConnexion) });

  const onSoumettre = (data: FormConnexion) =>
    connecter(data as ILoginFormData);

  const remplirCompteTest = (login: string, motDePasse: string) => {
    setValue("login", login, { shouldValidate: true });
    setValue("motDePasse", motDePasse, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen flex">
      {/* ── Panneau gauche : Bannière institutionnelle (45% desktop) ── */}
      <div className="hidden lg:block w-[45%] shrink-0">
        <PanneauInstitutionnel />
      </div>

      {/* ── Panneau droit : Formulaire ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-slate-50">
        {/* Bandeau tricolore en haut sur mobile */}
        <div className="lg:hidden flex h-1 w-full fixed top-0 left-0">
          <div className="flex-1 bg-cm-vert" />
          <div className="flex-1 bg-cm-rouge" />
          <div className="flex-1 bg-cm-jaune" />
        </div>

        <div className="w-full max-w-sm">
          {/* Emblème mobile */}
          <EmblemeMinpostelMobile />

          {/* Titre du formulaire (desktop uniquement) */}
          <div className="hidden lg:block mb-8">
            <div className="flex items-center gap-2 mb-1">
              {/* Petit accent tricolore */}
              <div className="flex flex-col gap-0.5 h-6 justify-center">
                <div className="w-0.5 h-1.5 bg-cm-vert rounded-full" />
                <div className="w-0.5 h-1.5 bg-cm-rouge rounded-full" />
                <div className="w-0.5 h-1.5 bg-cm-jaune rounded-full" />
              </div>
              <h2 className="font-display text-2xl font-bold text-minpostel-navy">
                Connexion
              </h2>
            </div>
            <p className="text-sm text-slate-500 pl-3">
              Accès réservé aux agents MINPOSTEL
            </p>
          </div>

          {/* Formulaire */}
          <form
            onSubmit={handleSubmit(onSoumettre)}
            className="space-y-4"
            noValidate
          >
            {/* Identifiant */}
            <div>
              <label htmlFor="login" className="form-label">
                Identifiant
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="login"
                  type="text"
                  autoComplete="username"
                  placeholder="Votre identifiant"
                  className={cn(
                    "input-field pl-10",
                    errors.login && "border-cm-rouge focus:ring-cm-rouge",
                  )}
                  {...register("login")}
                />
              </div>
              {errors.login && (
                <p className="form-error flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.login.message}
                </p>
              )}
            </div>

            {/* Mot de passe */}
            <div>
              <label htmlFor="motDePasse" className="form-label">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="motDePasse"
                  type={motDePasseVisible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Votre mot de passe"
                  className={cn(
                    "input-field pl-10 pr-10",
                    errors.motDePasse && "border-cm-rouge focus:ring-cm-rouge",
                  )}
                  {...register("motDePasse")}
                />
                <button
                  type="button"
                  onClick={() => setMotDePasseVisible(!motDePasseVisible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus-visible:outline-none"
                  aria-label={
                    motDePasseVisible
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {motDePasseVisible ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.motDePasse && (
                <p className="form-error flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.motDePasse.message}
                </p>
              )}
            </div>

            {/* Bouton connexion */}
            <button
              type="submit"
              disabled={connexionEnCours}
              className={cn(
                "w-full btn-primary justify-center py-2.5 mt-2",
                connexionEnCours && "opacity-70 cursor-not-allowed",
              )}
            >
              {connexionEnCours ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion en cours…
                </>
              ) : (
                "Se connecter"
              )}
            </button>
          </form>

          {/* Comptes de test (mode mock) */}
          {USE_MOCK_API && (
            <PanneauComptesTest onSelectionner={remplirCompteTest} />
          )}

          {/* Pied de page */}
          <p className="text-center text-xs text-slate-400 mt-8">
            En cas de problème, contactez{" "}
            <span className="text-minpostel-blue">
              support@minpostel.gov.cm
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
