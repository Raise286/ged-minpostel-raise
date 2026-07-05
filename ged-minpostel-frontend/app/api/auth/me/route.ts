// ============================================================
// API Route Next.js — Proxy profil utilisateur connecté
// CHEMIN : app/api/auth/me/route.ts
//
// Récupère les informations de l'utilisateur connecté.
// Lit le JWT dans le cookie httpOnly et interroge le backend.
// Utilisé par useAuth() au chargement de l'application pour
// vérifier et restaurer la session.
//
// MODE MOCK :
//   Décodage direct du token mock via mockGetUtilisateurFromToken()
//   — AUCUN fetch réseau (cf. lib/mock/mockAuth.ts).
//
// MODE RÉEL :
//   Transmission au backend Spring Boot via NEXT_PUBLIC_API_BASE_URL.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { mockGetUtilisateurFromToken } from "@/lib/mock/mockAuth";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export async function GET(_request: NextRequest) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("ged_access_token")?.value;

  if (!accessToken) {
    return NextResponse.json(
      {
        success: false,
        message: "Non authentifié.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 401 },
    );
  }

  try {
    if (USE_MOCK) {
      // ------------------------------------------------------
      // MODE MOCK — décodage direct, sans réseau
      // ------------------------------------------------------
      const utilisateur = mockGetUtilisateurFromToken(accessToken);

      if (!utilisateur) {
        return NextResponse.json(
          {
            success: false,
            message: "Session invalide.",
            data: null,
            timestamp: new Date().toISOString(),
          },
          { status: 401 },
        );
      }

      return NextResponse.json(
        {
          success: true,
          data: utilisateur,
          message: null,
          timestamp: new Date().toISOString(),
        },
        { status: 200 },
      );
    }

    // ------------------------------------------------------
    // MODE RÉEL — transmission au backend Spring Boot
    // ------------------------------------------------------
    const backendResponse = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      // Pas de cache : toujours vérifier la validité du token
      cache: "no-store",
    });

    const data = await backendResponse.json();
    return NextResponse.json(data, { status: backendResponse.status });
  } catch (error) {
    console.error("[API Route /auth/me] Erreur :", error);
    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
