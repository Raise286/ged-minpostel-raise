// ============================================================
// Page : Notifications
// CHEMIN : app/(dashboard)/notifications/page.tsx
// GED-MINPOSTEL — Centre complet de gestion des notifications
//
// Accessible à tous les rôles authentifiés.
// Affiche la liste complète des notifications avec filtres.
// ============================================================

"use client";

import { PageWrapper } from "@/components/layout/PageWrapper";
import { BreadCrumb } from "@/components/layout/BreadCrumb";
import { CentreNotifications } from "@/components/notifications/CentreNotifications";
import { ROUTES } from "@/lib/constants";

export default function PageNotifications() {
  return (
    <PageWrapper
      titre="Notifications"
      sousTitre="Suivez l'activité et les alertes liées à vos dossiers"
      breadcrumb={
        <BreadCrumb
          items={[
            { libelle: "Tableau de bord", href: ROUTES.TABLEAU_DE_BORD },
            { libelle: "Notifications" },
          ]}
        />
      }
    >
      {/* Le composant CentreNotifications gère ses propres états */}
      <div className="card h-full min-h-[500px] overflow-hidden p-0">
        <CentreNotifications />
      </div>
    </PageWrapper>
  );
}
