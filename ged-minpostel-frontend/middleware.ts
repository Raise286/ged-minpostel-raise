// ============================================================
// Middleware Next.js — Protection des routes
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Vérifie la présence et la validité du cookie de session JWT
// avant chaque requête vers les pages protégées.
//
// Routes publiques (sans auth) :
//   /login, /portail-public, /api/auth/*, /_next/*, /favicon.ico
//
// Routes restreintes par rôle :
//   /administration         → ADMIN uniquement
//   /journal-audit          → ADMIN, MINISTRE, SG
//   /analyse-reponses       → MINISTRE, SG, DIRECTEUR
//   /suivi-beneficiaires    → ADMIN, MINISTRE, SG, DIRECTEUR
//   /statistiques           → ADMIN, MINISTRE, SG, DIRECTEUR
// ============================================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Role } from "@/lib/types";
import { ROUTES_RESTREINTES } from "@/lib/auth/permissions";

// ----------------------------------------------------------
// Constantes
// ----------------------------------------------------------

const ROUTES_PUBLIQUES = ["/login", "/portail-public"];
const COOKIE_SESSION = "ged_session"; // Nom du cookie httpOnly défini par Spring Boot ou Next.js API Route

// ----------------------------------------------------------
// Helper : Décoder le rôle depuis le cookie de session
// (le token JWT est opaque côté middleware — on lit le claim role)
// ----------------------------------------------------------

function extraireRoleDepuisToken(token: string): Role | null {
  try {
    // JWT = header.payload.signature (base64url)
    const payload = token.split(".")[1];
    if (!payload) return null;
    // Décodage base64url → JSON
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8"),
    );
    return (decoded.role as Role) ?? null;
  } catch {
    return null;
  }
}

// ----------------------------------------------------------
// Middleware
// ----------------------------------------------------------

export function middleware(request: NextRequest) {

  

   if (process.env.NEXT_PUBLIC_USE_MOCK_API === "true") {
     return NextResponse.next();
   }

  const { pathname } = request.nextUrl;

  // Laisser passer les ressources statiques, API routes internes et _next
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/v1") || // MSW en mode mock
    pathname === "/favicon.ico" ||
    pathname === "/mockServiceWorker.js"
  ) {
    return NextResponse.next();
  }

  // Laisser passer les routes publiques
  if (ROUTES_PUBLIQUES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Vérifier le token de session
  const sessionToken = request.cookies.get(COOKIE_SESSION)?.value;

  // Pas de session → redirection vers login
  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Extraire le rôle du JWT
  const role = extraireRoleDepuisToken(sessionToken);

  // Token invalide ou expiré → redirection vers login
  if (!role) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const response = NextResponse.redirect(loginUrl);
    // Supprimer le cookie invalide
    response.cookies.delete(COOKIE_SESSION);
    return response;
  }

  // Vérifier les restrictions de rôle sur les routes sensibles
  for (const [routeRestreinte, rolesAutorises] of Object.entries(
    ROUTES_RESTREINTES,
  )) {
    if (pathname.startsWith(routeRestreinte) && rolesAutorises) {
      if (!rolesAutorises.includes(role)) {
        // Accès interdit → redirection vers tableau de bord avec message
        const dashboardUrl = new URL("/tableau-de-bord", request.url);
        dashboardUrl.searchParams.set("acces_refuse", "1");
        return NextResponse.redirect(dashboardUrl);
      }
    }
  }

  // Accès autorisé — ajouter le rôle dans les headers pour les Server Components
  const response = NextResponse.next();
  response.headers.set("x-user-role", role);
  return response;
}

// ----------------------------------------------------------
// Configuration du matcher — Routes soumises au middleware
// ----------------------------------------------------------

export const config = {
  matcher: [
    /*
     * Appliquer le middleware à toutes les routes sauf :
     * - _next/static (fichiers statiques)
     * - _next/image (optimisation images)
     * - favicon.ico
     * - images publiques
     */
    "/((?!_next/static|_next/image|favicon.ico|images/).*)",
  ],
};
