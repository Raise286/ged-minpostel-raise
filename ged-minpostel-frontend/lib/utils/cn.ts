// ============================================================
// Utilitaires : cn (class names)
// GED-MINPOSTEL
// ============================================================

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Fusionne les classes Tailwind en gérant les conflits */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
