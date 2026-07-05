// ============================================================
// Hook : usePermissions
// GED-MINPOSTEL — Vérification des droits d'accès dans les composants
// ============================================================

"use client";

import { useAuthStore } from "@/lib/stores/auth.store";
import {
  aLaPermission,
  getPermissions,
  type PermissionId,
} from "@/lib/auth/permissions";
import { Role } from "@/lib/types";

/**
 * Hook fournissant les utilitaires RBAC à n'importe quel composant.
 *
 * @example
 * const { peutFaire, role, estMinistre } = usePermissions();
 * if (peutFaire("attribuer_direction")) { ... }
 */
export function usePermissions() {
  const utilisateur = useAuthStore((s) => s.utilisateur);
  const role = utilisateur?.role ?? null;

  /** Vérifie si l'utilisateur a une permission donnée */
  const peutFaire = (permission: PermissionId): boolean => {
    if (!role) return false;
    return aLaPermission(role, permission);
  };

  /** Vérifie si l'utilisateur a au moins un des rôles fournis */
  const aLUnDesRoles = (...roles: Role[]): boolean => {
    if (!role) return false;
    return roles.includes(role);
  };

  /** Retourne toutes les permissions de l'utilisateur */
  const toutesLesPermissions = role ? getPermissions(role) : [];

  return {
    role,
    utilisateur,
    peutFaire,
    aLUnDesRoles,
    toutesLesPermissions,
    // Raccourcis pratiques pour les rôles clés
    estAdmin: role === Role.ADMIN,
    estMinistre: role === Role.MINISTRE,
    estSG: role === Role.SECRETAIRE_GENERAL,
    estDirecteur: role === Role.DIRECTEUR,
    estCadre: role === Role.CADRE_TRAITANT,
    estCourrierCentral: role === Role.COURRIER_CENTRAL,
    estUsager: role === Role.USAGER,
  };
}
