// ============================================================
// Client HTTP — Axios avec switch Mock / API réelle
// CHEMIN : lib/api/client.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// SWITCH DE MODE :
//   NEXT_PUBLIC_USE_MOCK_API=true  → appels métier vers /api/v1/* (interceptés par MSW)
//   NEXT_PUBLIC_USE_MOCK_API=false → appels métier vers le Spring Boot réel
//
// ARCHITECTURE SÉCURISÉE (cookie httpOnly) :
//   Les appels d'authentification (/auth/login, /auth/logout, /auth/me, /auth/refresh)
//   passent TOUJOURS par les API Routes Next.js (/api/auth/*) qui gèrent les cookies
//   httpOnly. Les appels métier transmettent automatiquement le cookie via
//   withCredentials:true — le JWT n'est jamais accessible en JavaScript.
//
// Pour basculer vers la vraie API :
//   1. NEXT_PUBLIC_USE_MOCK_API=false dans .env.local
//   2. NEXT_PUBLIC_API_BASE_URL=http://votre-spring-boot:8080/api/v1
//   3. Relancer npm run dev
// ============================================================

import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  AxiosError,
} from "axios";
import toast from "react-hot-toast";

// ----------------------------------------------------------
// Configuration des modes de fonctionnement
// ----------------------------------------------------------

/** true = données mockées (MSW intercepte), false = vraie API Spring Boot */
export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

/**
 * URL de base pour les appels métier.
 * En mode mock : MSW intercepte /api/v1/* côté navigateur.
 * En mode réel : appels vers le Spring Boot distant.
 */
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

const MOCK_BASE_URL = "/api/v1";

/** URL effectivement utilisée selon le mode */
export const BASE_URL = USE_MOCK_API ? MOCK_BASE_URL : API_BASE_URL;

// ----------------------------------------------------------
// Messages d'erreur standard (CDC §Gestion des erreurs)
// ----------------------------------------------------------

const MESSAGES_ERREUR: Record<number, string> = {
  401: "Votre session a expiré. Veuillez vous reconnecter.",
  403: "Vous n'êtes pas autorisé à effectuer cette action.",
  404: "L'élément demandé est introuvable.",
  422: "Données invalides. Vérifiez les champs du formulaire.",
  500: "Une erreur serveur est survenue. Veuillez réessayer ou contacter l'administrateur.",
};

const MESSAGE_RESEAU = "Connexion impossible. Vérifiez votre accès internet.";

// ----------------------------------------------------------
// Instance Axios principale — appels métier
// ----------------------------------------------------------

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  // Transmet les cookies httpOnly (dont le JWT) automatiquement
  withCredentials: true,
});

// ----------------------------------------------------------
// Intercepteur de requête — debug en développement uniquement
// ----------------------------------------------------------

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(
        `[API ${USE_MOCK_API ? "MOCK" : "RÉELLE"}] ${config.method?.toUpperCase()} ${config.url}`,
      );
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

// ----------------------------------------------------------
// Intercepteur de réponse — gestion centralisée des erreurs
// ----------------------------------------------------------

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

/** Traite la file d'attente après un refresh de token */
const processQueue = (error: AxiosError | null): void => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(undefined);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Pas de connexion réseau
    if (!error.response) {
      toast.error(MESSAGE_RESEAU);
      return Promise.reject(error);
    }

    const status = error.response.status;

    // Tentative de renouvellement du token sur 401 (une seule fois)
    if (status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => apiClient(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Le refresh passe par l'API Route Next.js — jamais directement au backend
        await axios.post("/api/auth/refresh", {}, { withCredentials: true });
        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(error);
        toast.error(MESSAGES_ERREUR[401]);
        // Nettoyage via API Route (supprime les cookies httpOnly)
        try {
          await axios.post("/api/auth/logout", {}, { withCredentials: true });
        } catch {
          /* silencieux */
        }
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Affichage du message d'erreur adapté au code HTTP (sauf 401 déjà traité)
    if (status !== 401) {
      const message =
        MESSAGES_ERREUR[status] ?? `Erreur inattendue (${status})`;
      toast.error(message);
    }

    return Promise.reject(error);
  },
);

export default apiClient;

// ----------------------------------------------------------
// Helpers pour les appels métier courants
// ----------------------------------------------------------

/** GET typé */
export const get = async <T>(url: string, params?: object): Promise<T> => {
  const response = await apiClient.get<T>(url, { params });
  return response.data;
};

/** POST typé */
export const post = async <T>(url: string, data?: unknown): Promise<T> => {
  const response = await apiClient.post<T>(url, data);
  return response.data;
};

/** PUT typé */
export const put = async <T>(url: string, data?: unknown): Promise<T> => {
  const response = await apiClient.put<T>(url, data);
  return response.data;
};

/** PATCH typé */
export const patch = async <T>(url: string, data?: unknown): Promise<T> => {
  const response = await apiClient.patch<T>(url, data);
  return response.data;
};

/** DELETE typé */
export const del = async <T>(url: string): Promise<T> => {
  const response = await apiClient.delete<T>(url);
  return response.data;
};

/** Upload multipart/form-data */
export const upload = async <T>(
  url: string,
  formData: FormData,
): Promise<T> => {
  const response = await apiClient.post<T>(url, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
