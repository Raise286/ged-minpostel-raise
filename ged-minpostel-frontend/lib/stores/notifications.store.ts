// ============================================================
// Store Zustand — Notifications
// GED-MINPOSTEL
// ============================================================

import { create } from "zustand";
import type { INotification } from "@/lib/types";

interface INotificationsState {
  notifications: INotification[];
  nombreNonLues: number;
  setNotifications: (
    notifications: INotification[],
    nombreNonLues: number,
  ) => void;
  marquerCommeLue: (id: string) => void;
  marquerToutesCommeLues: () => void;
}

export const useNotificationsStore = create<INotificationsState>((set) => ({
  notifications: [],
  nombreNonLues: 0,

  setNotifications: (notifications, nombreNonLues) =>
    set({ notifications, nombreNonLues }),

  marquerCommeLue: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, lue: true } : n,
      ),
      nombreNonLues: Math.max(0, state.nombreNonLues - 1),
    })),

  marquerToutesCommeLues: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, lue: true })),
      nombreNonLues: 0,
    })),
}));

// ============================================================
// Store Zustand — UI (sidebar, thème, etc.)
// ============================================================

interface IUiState {
  /** Sidebar réduite sur tablette */
  sidebarReduite: boolean;
  /** Menu mobile ouvert */
  menuMobileOuvert: boolean;

  setSidebarReduite: (reduite: boolean) => void;
  toggleSidebar: () => void;
  setMenuMobileOuvert: (ouvert: boolean) => void;
}

export const useUiStore = create<IUiState>((set) => ({
  sidebarReduite: false,
  menuMobileOuvert: false,

  setSidebarReduite: (reduite) => set({ sidebarReduite: reduite }),
  toggleSidebar: () =>
    set((state) => ({ sidebarReduite: !state.sidebarReduite })),
  setMenuMobileOuvert: (ouvert) => set({ menuMobileOuvert: ouvert }),
}));
