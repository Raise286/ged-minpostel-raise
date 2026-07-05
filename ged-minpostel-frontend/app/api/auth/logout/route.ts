// ============================================================
// API Route Next.js — Proxy déconnexion
// CHEMIN : app/api/auth/logout/route.ts
//
// Supprime les cookies httpOnly et invalide la session côté backend.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_BASE =
  process.env.NEXT_PUBLIC_USE_MOCK_API === "true"
    ? `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/v1`
    : (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1");

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("ged_access_token")?.value;

  // Notification au backend (best-effort — on déconnecte côté client dans tous les cas)
  if (accessToken) {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch {
      // Silencieux — la suppression du cookie suffit côté client
    }
  }

  const response = NextResponse.json(
    {
      success: true,
      message: "Déconnexion réussie.",
      data: null,
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );

  // Suppression des cookies httpOnly
  response.cookies.set("ged_access_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  response.cookies.set("ged_refresh_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth/refresh",
    maxAge: 0,
  });

  return response;
}
