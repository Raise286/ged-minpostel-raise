// ============================================================
// Composant : RecepissePDF
// CHEMIN    : components/dossiers/RecepissePDF.tsx
// GED-MINPOSTEL — Récépissé d'enregistrement officiel (PDF)
//
// Génère un PDF A4 conforme à la charte MINPOSTEL avec :
//   - En-tête armoiries + mentions institutionnelles
//   - Numéro de référence en grand + QR Code
//   - Informations de l'usager et de la demande
//   - Mention "À conserver précieusement"
//   - Footer avec mention légale
// ============================================================

"use client";

import * as React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
} from "@react-pdf/renderer";
import type { IReponseEnregistrement } from "@/lib/api/dossiers.api";
import type { TypeDemande, TypeUsager } from "@/lib/types";

// ----------------------------------------------------------
// Enregistrement des polices
// On utilise les polices système disponibles via @react-pdf/renderer
// ----------------------------------------------------------

Font.register({
  family: "Helvetica",
  fonts: [{ src: "Helvetica" }, { src: "Helvetica-Bold", fontWeight: "bold" }],
});

// ----------------------------------------------------------
// Couleurs MINPOSTEL (identiques à tailwind.config.ts)
// ----------------------------------------------------------

const COULEURS = {
  navyProfond: "#0D2B5E",
  bleuInstitutionnel: "#1A4A8A",
  vertCamerounais: "#007A5E",
  rougeCamerounais: "#CE1126",
  jauneCamerounais: "#FCD116",
  grisArdoise: "#4A5568",
  grisClair: "#F7F8FA",
  blanc: "#FFFFFF",
  bordure: "#E2E8F0",
} as const;

// ----------------------------------------------------------
// Styles du document PDF
// ----------------------------------------------------------

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    backgroundColor: COULEURS.blanc,
    paddingTop: 0,
    paddingBottom: 30,
    paddingHorizontal: 0,
  },

  // Bandeau tricolore supérieur
  bandeauTricolore: {
    flexDirection: "row",
    height: 6,
  },
  bandeVert: { flex: 1, backgroundColor: COULEURS.vertCamerounais },
  bandeRouge: { flex: 1, backgroundColor: COULEURS.rougeCamerounais },
  bandeJaune: { flex: 1, backgroundColor: COULEURS.jauneCamerounais },

  // En-tête institutionnel
  entete: {
    backgroundColor: COULEURS.navyProfond,
    paddingVertical: 20,
    paddingHorizontal: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  armoiries: {
    width: 55,
    height: 55,
  },
  enteteTexte: {
    flex: 1,
  },
  republiqueTexte: {
    color: COULEURS.jauneCamerounais,
    fontSize: 9,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  deviseTexte: {
    color: "#93C5FD",
    fontSize: 7.5,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  ministereTexte: {
    color: COULEURS.blanc,
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 0.3,
  },
  directionTexte: {
    color: "#CBD5E1",
    fontSize: 8,
    marginTop: 2,
  },

  // Corps du document
  corps: {
    paddingHorizontal: 40,
    paddingTop: 24,
  },

  // Titre du récépissé
  titrePrincipal: {
    textAlign: "center",
    marginBottom: 4,
  },
  titrePrincipalTexte: {
    fontSize: 16,
    fontWeight: "bold",
    color: COULEURS.navyProfond,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  sousTitreTexte: {
    fontSize: 10,
    color: COULEURS.grisArdoise,
    textAlign: "center",
    marginBottom: 20,
  },

  // Numéro de référence + QR code
  zoneReference: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COULEURS.navyProfond,
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
  },
  referenceGauche: {
    flex: 1,
  },
  referenceLabelTexte: {
    color: "#93C5FD",
    fontSize: 8,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  referenceNumeroTexte: {
    color: COULEURS.jauneCamerounais,
    fontSize: 26,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  referenceDateTexte: {
    color: "#CBD5E1",
    fontSize: 8.5,
    marginTop: 6,
  },
  qrCodeZone: {
    backgroundColor: COULEURS.blanc,
    padding: 6,
    borderRadius: 4,
    width: 75,
    height: 75,
    alignItems: "center",
    justifyContent: "center",
  },
  qrCodeImage: {
    width: 63,
    height: 63,
  },

  // Ligne de séparation
  separateur: {
    height: 1,
    backgroundColor: COULEURS.bordure,
    marginVertical: 16,
  },

  // Section info
  sectionTitre: {
    fontSize: 9,
    fontWeight: "bold",
    color: COULEURS.bleuInstitutionnel,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingBottom: 4,
    borderBottom: `1px solid ${COULEURS.bleuInstitutionnel}`,
  },

  // Grille d'informations
  grilleInfo: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 0,
    marginBottom: 12,
  },
  champInfo: {
    width: "50%",
    marginBottom: 10,
    paddingRight: 10,
  },
  champInfoLabel: {
    fontSize: 7.5,
    color: COULEURS.grisArdoise,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  champInfoValeur: {
    fontSize: 9.5,
    color: "#1E293B",
    fontWeight: "bold",
  },
  champInfoLarge: {
    width: "100%",
    marginBottom: 10,
  },

  // Alerte "à conserver"
  alerteConserver: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COULEURS.jauneCamerounais + "22",
    borderLeft: `3px solid ${COULEURS.jauneCamerounais}`,
    borderRadius: 4,
    padding: 10,
    marginTop: 16,
    marginBottom: 8,
    gap: 8,
  },
  alerteTexte: {
    fontSize: 9,
    color: "#92400E",
    flex: 1,
    lineHeight: 1.5,
  },
  alerteTitre: {
    fontWeight: "bold",
    fontSize: 9,
    color: "#78350F",
    marginBottom: 3,
  },

  // Bandeau tricolore inférieur + footer
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  footerSeparateur: {
    height: 1,
    backgroundColor: COULEURS.bordure,
    marginHorizontal: 40,
    marginBottom: 8,
  },
  footerTexte: {
    textAlign: "center",
    fontSize: 7.5,
    color: COULEURS.grisArdoise,
    marginBottom: 6,
  },
  bandeauTricoloreBottom: {
    flexDirection: "row",
    height: 4,
  },
});

// ----------------------------------------------------------
// Helpers de formatage
// ----------------------------------------------------------

function formaterDate(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateIso));
  } catch {
    return dateIso;
  }
}

function libellTypeUsager(type: TypeUsager): string {
  const map: Record<string, string> = {
    ENTREPRISE: "Entreprise",
    STARTUP: "Startup / Jeune Pousse",
    PARTICULIER: "Particulier",
    AUTRE: "Autre",
  };
  return map[type] ?? type;
}

function libellTypeDemande(type: TypeDemande): string {
  const map: Record<string, string> = {
    ACCOMPAGNEMENT_INSTITUTIONNEL: "Accompagnement institutionnel",
    ACCOMPAGNEMENT_BUDGETAIRE: "Accompagnement budgétaire",
    AUTRE: "Autre demande",
  };
  return map[type] ?? type;
}

// ----------------------------------------------------------
// Props
// ----------------------------------------------------------

export interface RecepissePDFProps {
  reponse: IReponseEnregistrement;
  /** URL du QR code généré (base64 data URL) */
  qrCodeDataUrl: string;
  /** URL des armoiries (SVG depuis /public) */
  armoiriesUrl?: string;
}

// ----------------------------------------------------------
// Composant Document PDF
// ----------------------------------------------------------

export function RecepissePDF({
  reponse,
  qrCodeDataUrl,
  armoiriesUrl = "/armoiries.svg",
}: RecepissePDFProps) {
  const { dossier, numeroReference, dateEnregistrement, agentEnregistrement } =
    reponse;

  const denominationUsager =
    dossier.usager.denominationAffichable || "Non renseigné";

  return (
    <Document
      title={`Récépissé — ${numeroReference}`}
      author="MINPOSTEL — Courrier Central"
      subject="Récépissé d'enregistrement de courrier"
    >
      <Page size="A4" style={styles.page}>
        {/* Bandeau tricolore supérieur */}
        <View style={styles.bandeauTricolore}>
          <View style={styles.bandeVert} />
          <View style={styles.bandeRouge} />
          <View style={styles.bandeJaune} />
        </View>

        {/* En-tête institutionnel */}
        <View style={styles.entete}>
          <Image src={armoiriesUrl} style={styles.armoiries} />
          <View style={styles.enteteTexte}>
            <Text style={styles.republiqueTexte}>République du Cameroun</Text>
            <Text style={styles.deviseTexte}>Paix — Travail — Patrie</Text>
            <Text style={styles.ministereTexte}>
              Ministère des Postes et Télécommunications
            </Text>
            <Text style={styles.directionTexte}>
              Courrier Central — Gestion Électronique de Documents
            </Text>
          </View>
        </View>

        {/* Corps principal */}
        <View style={styles.corps}>
          {/* Titre */}
          <View style={styles.titrePrincipal}>
            <Text style={styles.titrePrincipalTexte}>
              Récépissé d'enregistrement
            </Text>
          </View>
          <Text style={styles.sousTitreTexte}>
            Ce document atteste de l'enregistrement officiel du courrier au
            Courrier Central du MINPOSTEL
          </Text>

          {/* Zone numéro de référence + QR code */}
          <View style={styles.zoneReference}>
            <View style={styles.referenceGauche}>
              <Text style={styles.referenceLabelTexte}>
                Numéro de référence
              </Text>
              <Text style={styles.referenceNumeroTexte}>{numeroReference}</Text>
              <Text style={styles.referenceDateTexte}>
                Enregistré le {formaterDate(dateEnregistrement)}
              </Text>
              <Text style={[styles.referenceDateTexte, { marginTop: 2 }]}>
                Par : {agentEnregistrement}
              </Text>
            </View>
            <View style={styles.qrCodeZone}>
              <Image src={qrCodeDataUrl} style={styles.qrCodeImage} />
            </View>
          </View>

          {/* Séparateur */}
          <View style={styles.separateur} />

          {/* Section : Informations de l'usager */}
          <Text style={styles.sectionTitre}>Informations de l'usager</Text>
          <View style={styles.grilleInfo}>
            <View style={styles.champInfo}>
              <Text style={styles.champInfoLabel}>Dénomination</Text>
              <Text style={styles.champInfoValeur}>{denominationUsager}</Text>
            </View>
            <View style={styles.champInfo}>
              <Text style={styles.champInfoLabel}>Type d'usager</Text>
              <Text style={styles.champInfoValeur}>
                {libellTypeUsager(dossier.usager.typeUsager)}
              </Text>
            </View>
          </View>

          {/* Section : Détails de la demande */}
          <Text style={styles.sectionTitre}>Détails de la demande</Text>
          <View style={styles.grilleInfo}>
            <View style={styles.champInfo}>
              <Text style={styles.champInfoLabel}>Type de demande</Text>
              <Text style={styles.champInfoValeur}>
                {libellTypeDemande(dossier.typeDemande)}
              </Text>
            </View>
            <View style={styles.champInfo}>
              <Text style={styles.champInfoLabel}>Statut initial</Text>
              <Text
                style={[
                  styles.champInfoValeur,
                  { color: COULEURS.bleuInstitutionnel },
                ]}
              >
                Enregistré — En attente de traitement
              </Text>
            </View>
            <View style={styles.champInfoLarge}>
              <Text style={styles.champInfoLabel}>Objet de la demande</Text>
              <Text style={styles.champInfoValeur}>{dossier.objet}</Text>
            </View>
          </View>

          {/* Alerte "à conserver précieusement" */}
          <View style={styles.alerteConserver}>
            <View>
              <Text style={styles.alerteTitre}>
                ⚠ À conserver précieusement
              </Text>
              <Text style={styles.alerteTexte}>
                Ce récépissé est votre justificatif d'enregistrement.
                Conservez-le pour toute demande de suivi. Vous pouvez consulter
                l'état de votre dossier sur le portail public du MINPOSTEL en
                saisissant votre numéro de référence.
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerSeparateur} />
          <Text style={styles.footerTexte}>
            Ministère des Postes et Télécommunications — GED-MINPOSTEL © 2026 |
            Document généré automatiquement — Valide sans signature manuscrite
          </Text>
          <View style={styles.bandeauTricoloreBottom}>
            <View style={styles.bandeVert} />
            <View style={styles.bandeRouge} />
            <View style={styles.bandeJaune} />
          </View>
        </View>
      </Page>
    </Document>
  );
}
