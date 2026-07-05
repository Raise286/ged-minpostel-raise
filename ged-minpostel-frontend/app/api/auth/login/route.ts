// ============================================================
// API Route Next.js — Proxy connexion
// CHEMIN : app/api/auth/login/route.ts
//
// Ce proxy est le SEUL point d'entrée pour la connexion.
// Il reçoit les credentials du frontend, les transmet au backend
// (Spring Boot réel, ou logique mock en mode
// NEXT_PUBLIC_USE_MOCK_API=true), puis pose le JWT dans un cookie
// httpOnly inaccessible au JavaScript.
//
// MODE MOCK :
//   Appel DIRECT à mockLogin() — AUCUN fetch réseau. Voir
//   lib/mock/mockAuth.ts pour le détail du problème résolu
//   (MSW ne peut pas intercepter un fetch fait côté serveur Node
//   depuis cette Route Handler vers elle-même, ce qui provoquait
//   une erreur 500).
//
// MODE RÉEL :
//   Transmission au backend Spring Boot via NEXT_PUBLIC_API_BASE_URL.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { mockLogin } from "@/lib/mock/mockAuth";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    let accessToken: string | undefined;
    let refreshToken: string | undefined;
    let utilisateur: unknown;
    let deuxFacteursRequis = false;

    if (USE_MOCK) {
      // ------------------------------------------------------
      // MODE MOCK — appel direct, sans réseau
      // ------------------------------------------------------
      const resultat = mockLogin(body.login, body.motDePasse);

      if (!resultat) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Identifiants incorrects. Vérifiez votre login et mot de passe.",
            data: null,
            timestamp: new Date().toISOString(),
          },
          { status: 401 },
        );
      }

      accessToken = resultat.accessToken;
      refreshToken = resultat.refreshToken;
      utilisateur = resultat.utilisateur;
      deuxFacteursRequis = resultat.deuxFacteursRequis;
    } else {
      // ------------------------------------------------------
      // MODE RÉEL — transmission au backend Spring Boot
      // ------------------------------------------------------
      const backendResponse = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await backendResponse.json();

      if (!backendResponse.ok) {
        return NextResponse.json(data, { status: backendResponse.status });
      }

      accessToken = data?.data?.accessToken;
      refreshToken = data?.data?.refreshToken;
      utilisateur = data?.data?.utilisateur;
      deuxFacteursRequis = data?.data?.deuxFacteursRequis ?? false;
    }

    // Construction de la réponse — on renvoie les infos utilisateur
    // mais PAS le token (il reste dans le cookie httpOnly)
    const responseBody = {
      success: true,
      data: {
        utilisateur,
        deuxFacteursRequis,
      },
      message: "Connexion réussie.",
      timestamp: new Date().toISOString(),
    };

    const response = NextResponse.json(responseBody, { status: 200 });

    // Pose du cookie httpOnly — le JWT ne sera JAMAIS accessible via JS
    if (accessToken) {
      response.cookies.set("ged_access_token", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60, // 1 heure
      });
    }

    if (refreshToken) {
      response.cookies.set("ged_refresh_token", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/auth/refresh",
        maxAge: 60 * 60 * 24 * 7, // 7 jours
      });
    }

    return response;
  } catch (error) {
    console.error("[API Route /auth/login] Erreur :", error);
    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur lors de la connexion.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
