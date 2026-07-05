// ============================================================
// API : Notifications
// CHEMIN : lib/api/notifications.api.ts
// GED-MINPOSTEL — Récupération et marquage des notifications
// ============================================================

import { get, patch } from "@/lib/api/client";
import type { INotification, IApiResponse } from "@/lib/types";

export interface IReponseNotifications {
  contenu: INotification[];
  nonLues: number;
}

/**
 * Récupère les notifications de l'utilisateur connecté.
 */
export async function getNotifications(): Promise<IReponseNotifications> {
  const response =
    await get<IApiResponse<IReponseNotifications>>("/notifications");
  return response.data;
}

/**
 * Marque une notification comme lue.
 */
export async function marquerNotificationLue(id: string): Promise<void> {
  await patch(`/notifications/${id}/lue`);
}

/**
 * Marque toutes les notifications comme lues.
 */
export async function marquerToutesLues(): Promise<void> {
  await patch("/notifications/tout-lire");
}
