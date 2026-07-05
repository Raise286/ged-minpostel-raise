// CHEMIN : components/shared/Providers.tsx
// ============================================================
// Composant : Providers
// GED-MINPOSTEL — Initialisation des providers globaux
//
// ⚠️  Corrections React Query v5 :
//     - Les options onSuccess/onError dans QueryClient ne sont plus
//       supportées au niveau global → retirées
//     - L'API reste identique dans useQuery/useMutation
// ============================================================

"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import { USE_MOCK_API } from "@/lib/api/client";

/** Création du QueryClient avec configuration optimisée (React Query v5) */
function creerQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 2 * 60 * 1000, // Données fraîches 2 minutes
        retry: 3,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
        refetchOnWindowFocus: false,
        // ⚠️ v5 : onSuccess/onError sont retirés des defaultOptions
        // Utiliser ces callbacks directement dans chaque useQuery()
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => creerQueryClient());
  const [mockPret, setMockPret] = useState(!USE_MOCK_API);

  useEffect(() => {
    if (!USE_MOCK_API) return;

    import("@/lib/mock/browser")
      .then(({ demarrerMockApi }) => demarrerMockApi())
      .then(() => setMockPret(true))
      .catch((err) => {
        console.error("[MSW] Échec d'initialisation :", err);
        setMockPret(true);
      });
  }, []);

  if (!mockPret) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-minpostel-navy">
        <div className="text-center">
          <div className="flex gap-1.5 justify-center mb-4">
            {(["bg-cm-vert", "bg-cm-rouge", "bg-cm-jaune"] as const).map(
              (couleur, i) => (
                <div
                  key={i}
                  className={`w-3 h-10 rounded-sm ${couleur} animate-pulse`}
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ),
            )}
          </div>
          <p className="text-blue-200 text-sm">Initialisation du système…</p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {children}

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: "var(--font-body)",
            fontSize: "14px",
            maxWidth: "420px",
            borderRadius: "10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
          },
          success: {
            iconTheme: { primary: "#007A5E", secondary: "#FFFFFF" },
          },
          error: {
            iconTheme: { primary: "#CE1126", secondary: "#FFFFFF" },
            duration: 6000,
          },
        }}
      />

      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
