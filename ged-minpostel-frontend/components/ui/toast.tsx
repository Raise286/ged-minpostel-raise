// ============================================================
// Composant : Toast (helpers)
// CHEMIN    : components/ui/toast.tsx
// GED-MINPOSTEL — Wrappers autour de react-hot-toast
//
// Centralise les messages récurrents pour éviter la duplication.
// Utilisation : import { toastSucces, toastErreur } from "@/components/ui/toast"
// ============================================================

import toast from "react-hot-toast";

// ----------------------------------------------------------
// Helpers toast standards
// ----------------------------------------------------------

/** Toast de succès vert camerounais */
export function toastSucces(message: string) {
  return toast.success(message, {
    iconTheme: { primary: "#007A5E", secondary: "#FFFFFF" },
  });
}

/** Toast d'erreur rouge camerounais */
export function toastErreur(message: string) {
  return toast.error(message, {
    duration: 6000,
    iconTheme: { primary: "#CE1126", secondary: "#FFFFFF" },
  });
}

/** Toast d'avertissement jaune camerounais */
export function toastAvertissement(message: string) {
  return toast(message, {
    icon: "⚠️",
    style: { borderLeft: "4px solid #FCD116" },
  });
}

/** Toast d'information bleu institutionnel */
export function toastInfo(message: string) {
  return toast(message, {
    icon: "ℹ️",
    style: { borderLeft: "4px solid #1A4A8A" },
  });
}

// ----------------------------------------------------------
// Messages d'erreur HTTP standardisés (CDC §Gestion des erreurs)
// ----------------------------------------------------------

/** Affiche le toast d'erreur correspondant au code HTTP reçu */
export function toastErreurHttp(status: number) {
  const messages: Record<number, string> = {
    401: "Votre session a expiré. Veuillez vous reconnecter.",
    403: "Vous n'êtes pas autorisé à effectuer cette action.",
    404: "L'élément demandé est introuvable.",
    422: "Données invalides. Vérifiez les champs du formulaire.",
    500: "Une erreur serveur est survenue. Veuillez réessayer ou contacter l'administrateur.",
  };

  const message =
    messages[status] ??
    "Une erreur inattendue est survenue. Veuillez réessayer.";

  return toastErreur(message);
}

/** Toast pour erreur réseau (pas de connexion) */
export function toastErreurReseau() {
  return toastErreur("Connexion impossible. Vérifiez votre accès internet.");
}

// ----------------------------------------------------------
// Re-export de react-hot-toast pour usage direct si besoin
// ----------------------------------------------------------

export { toast };
export { Toaster } from "react-hot-toast";
