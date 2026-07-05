// ============================================================
// Store mutable partagé — Dossiers & Notifications (mock)
// CHEMIN : lib/mock/handlers/_store.ts
// GED-MINPOSTEL
// ============================================================

import { MOCK_DOSSIERS_RESUME, MOCK_NOTIFICATIONS } from "../data/referentiel";
import type { IDossierResume, INotification } from "@/lib/types";

export const dossiersEnMemoire: IDossierResume[] = [...MOCK_DOSSIERS_RESUME];

let compteurDossiers = dossiersEnMemoire.length;

export function genererNumeroReference(): string {
  const annee = new Date().getFullYear();
  compteurDossiers += 1;
  const numero = String(compteurDossiers).padStart(5, "0");
  return `CC-${annee}-${numero}`;
}

export function trouverDossier(id: string): IDossierResume | undefined {
  return dossiersEnMemoire.find((d) => d.id === id);
}

// ──────────────────────────────────────────────────────────────
// Notifications (mutable, pour pouvoir en créer dynamiquement —
// ex: quand un supérieur demande une correction sur un document)
// ──────────────────────────────────────────────────────────────

export const notificationsEnMemoire: INotification[] = [...MOCK_NOTIFICATIONS];

export function ajouterNotification(
  notification: Omit<INotification, "id" | "dateCreation" | "lue">,
): INotification {
  const nouvelle: INotification = {
    ...notification,
    id: `notif-${Date.now()}`,
    dateCreation: new Date().toISOString(),
    lue: false,
  };
  notificationsEnMemoire.unshift(nouvelle);
  return nouvelle;
}
