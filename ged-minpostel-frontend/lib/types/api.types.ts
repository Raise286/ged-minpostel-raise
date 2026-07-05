// ============================================================
// Types : Réponses API
// CHEMIN : lib/types/api.types.ts
// GED-MINPOSTEL — Types communs liés aux échanges avec l'API
// ============================================================

/** Enveloppe standard des réponses API Spring Boot */
export interface IApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
  timestamp: string;
}

/** Réponse d'erreur API */
export interface IApiError {
  success: false;
  message: string;
  /** Erreurs de validation par champ (ex: { "telephone": "Format invalide" }) */
  erreurs: Record<string, string> | null;
  code: number;
  timestamp: string;
}

/** Réponse paginée générique */
export interface IPageResponse<T> {
  contenu: T[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  dernierePage: boolean;
}

/** Paramètres de pagination communs */
export interface IParamsPagination {
  page?: number;
  pageSize?: number;
  tri?: string;
  ordre?: "ASC" | "DESC";
}
