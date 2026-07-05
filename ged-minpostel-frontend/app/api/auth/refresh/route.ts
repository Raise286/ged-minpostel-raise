// ============================================================
// API Route Next.js — Proxy renouvellement de token
// CHEMIN : app/api/auth/refresh/route.ts
//
// Renouvelle l'access token à partir du refresh token httpOnly.
// Appelé automatiquement par l'intercepteur Axios sur erreur 401.
//
// MODE MOCK :
//   Renouvellement direct via mockRefreshToken() — AUCUN fetch
//   réseau (cf. lib/mock/mockAuth.ts).
//
// MODE RÉEL :
//   Transmission au backend Spring Boot via NEXT_PUBLIC_API_BASE_URL.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { mockRefreshToken } from "@/lib/mock/mockAuth";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export async function POST(_request: NextRequest) {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("ged_refresh_token")?.value;

  if (!refreshToken) {
    return NextResponse.json(
      {
        success: false,
        message: "Session expirée. Reconnectez-vous.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 401 },
    );
  }

  try {
    let newAccessToken: string | undefined;

    if (USE_MOCK) {
      // ------------------------------------------------------
      // MODE MOCK — renouvellement direct, sans réseau
      // ------------------------------------------------------
      const token = mockRefreshToken(refreshToken);

      if (!token) {
        const errorResponse = NextResponse.json(
          {
            success: false,
            message: "Session expirée. Reconnectez-vous.",
            data: null,
            timestamp: new Date().toISOString(),
          },
          { status: 401 },
        );
        errorResponse.cookies.set("ged_access_token", "", {
          maxAge: 0,
          path: "/",
        });
        errorResponse.cookies.set("ged_refresh_token", "", {
          maxAge: 0,
          path: "/api/auth/refresh",
        });
        return errorResponse;
      }

      newAccessToken = token;
    } else {
      // ------------------------------------------------------
      // MODE RÉEL — transmission au backend Spring Boot
      // ------------------------------------------------------
      const backendResponse = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${refreshToken}`,
        },
      });

      const data = await backendResponse.json();

      if (!backendResponse.ok) {
        // Refresh échoué → on supprime les cookies
        const errorResponse = NextResponse.json(data, { status: 401 });
        errorResponse.cookies.set("ged_access_token", "", {
          maxAge: 0,
          path: "/",
        });
        errorResponse.cookies.set("ged_refresh_token", "", {
          maxAge: 0,
          path: "/api/auth/refresh",
        });
        return errorResponse;
      }

      newAccessToken = data?.data?.accessToken;
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Token renouvelé.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 200 },
    );

    if (newAccessToken) {
      response.cookies.set("ged_access_token", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60, // 1 heure
      });
    }

    return response;
  } catch (error) {
    console.error("[API Route /auth/refresh] Erreur :", error);
    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors du renouvellement de session.",
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
