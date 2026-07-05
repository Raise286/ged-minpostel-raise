// ============================================================
// Utilitaires : QR Code
// CHEMIN : lib/utils/qrcode.ts
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// Fonctions de génération de QR codes pour les récépissés PDF
// et le portail public. Utilise la librairie "qrcode" (node)
// et "qrcode.react" (composant React) déjà en dépendances.
// ============================================================

import QRCode from "qrcode";

// ----------------------------------------------------------
// Configuration par défaut des QR codes MINPOSTEL
// ----------------------------------------------------------

const OPTIONS_QR_PAR_DEFAUT: QRCode.QRCodeToDataURLOptions = {
  errorCorrectionLevel: "M", // Niveau M : bon compromis taille/résilience
  margin: 2,
  color: {
    dark: "#0D2B5E", // Bleu marine MINPOSTEL
    light: "#FFFFFF", // Fond blanc
  },
  width: 200,
};

// ----------------------------------------------------------
// Génération d'un QR code en base64 (DataURL PNG)
// ----------------------------------------------------------

/**
 * Génère un QR code encodant le contenu fourni et retourne
 * une chaîne base64 (data:image/png) utilisable dans un <img> ou PDF.
 *
 * @param contenu   - Texte ou URL à encoder dans le QR code
 * @param options   - Options optionnelles (taille, couleurs, etc.)
 * @returns         - Chaîne "data:image/png;base64,..."
 *
 * @example
 * const src = await genererQrCodeBase64("CC-2026-00001");
 * <img src={src} alt="QR code dossier CC-2026-00001" />
 */
export async function genererQrCodeBase64(
  contenu: string,
  options?: Partial<QRCode.QRCodeToDataURLOptions>,
): Promise<string> {
  try {
    return await QRCode.toDataURL(contenu, {
      ...OPTIONS_QR_PAR_DEFAUT,
      ...options,
    });
  } catch (erreur) {
    console.error("[GED-MINPOSTEL] Erreur génération QR code :", erreur);
    throw new Error("Impossible de générer le QR code.");
  }
}

// ----------------------------------------------------------
// Génération de l'URL du portail public pour un dossier
// ----------------------------------------------------------

/**
 * Construit l'URL de suivi public pour un dossier donné.
 * Cette URL est encodée dans le QR code du récépissé.
 *
 * @param numeroReference - Ex: "CC-2026-00001"
 * @returns URL complète vers le portail public
 */
export function construireUrlSuiviPublic(numeroReference: string): string {
  // En production : utiliser le domaine réel MINPOSTEL
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXTAUTH_URL ?? "https://ged.minpostel.gov.cm");

  return `${baseUrl}/portail-public?ref=${encodeURIComponent(numeroReference)}`;
}

// ----------------------------------------------------------
// Génération d'un QR code pour le récépissé d'un dossier
// ----------------------------------------------------------

/**
 * Génère le QR code d'un récépissé à partir du numéro de référence.
 * Le QR code pointe vers la page de suivi public du dossier.
 *
 * @param numeroReference - Ex: "CC-2026-00001"
 * @returns Chaîne base64 du QR code PNG
 */
export async function genererQrCodeReceipisse(
  numeroReference: string,
): Promise<string> {
  const urlSuivi = construireUrlSuiviPublic(numeroReference);
  return genererQrCodeBase64(urlSuivi, { width: 160 });
}

// ----------------------------------------------------------
// Validation d'un numéro de référence (format CC-AAAA-NNNNN)
// ----------------------------------------------------------

/**
 * Vérifie que la chaîne respecte le format de référence MINPOSTEL.
 * Alias de la fonction définie dans validators.ts pour éviter les imports croisés.
 */
export function estNumeroReferenceValide(ref: string): boolean {
  return /^CC-\d{4}-\d{5}$/.test(ref.trim().toUpperCase());
}
