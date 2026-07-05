// ============================================================
// MSW Handlers : Module Traitement / Corrections
// CHEMIN : lib/mock/handlers/corrections.handlers.ts
// GED-MINPOSTEL
//
// Endpoints couverts :
//   GET  */api/v1/corrections
//   GET  */api/v1/corrections/:id/documents/actifs
//   POST */api/v1/corrections/:id/documents/sauvegarder
//   GET  */api/v1/corrections/:id/documents/versions
//   GET  */api/v1/corrections/:id/annotations
//   POST */api/v1/corrections/:id/annotations
// ============================================================

import { http, delay } from "msw";
import { ok, err, LATENCE_MOCK } from "./_helpers";
import { MOCK_DOSSIERS_RESUME, MOCK_UTILISATEURS } from "../data/referentiel";
import { StatutDossier } from "@/lib/types";
import {
  STATUT_VERS_ROLE_CORRECTEUR,
  STATUT_VERS_ROLE_SOUMETTEUR,
  STATUTS_EN_CORRECTION,
} from "@/lib/constants/workflow";
import type {
  IDossierEnCorrection,
  IVersionDocument,
  IAnnotationCorrection,
  ISauvegarderDocumentPayload,
  IDemanderCorrectionPayload,
} from "@/lib/types/correction.types";
import { trouverDossier, ajouterNotification } from "./_store";

// ──────────────────────────────────────────────────────────────
// Mémoire in-process (versions et annotations par dossier)
// ──────────────────────────────────────────────────────────────

/** versions[idDossier] → liste des versions sauvegardées */
const versionsEnMemoire: Record<string, IVersionDocument[]> = {};

/** annotations[idDossier] → liste des annotations de correction */
const annotationsEnMemoire: Record<string, IAnnotationCorrection[]> = {};

// ──────────────────────────────────────────────────────────────
// Logique : quels statuts sont "en correction" ?
// ──────────────────────────────────────────────────────────────

/** Statut précédent dans la chaîne (pour revenir en arrière sur demande de correction) */
const STATUT_RETOUR_CORRECTION: Partial<Record<StatutDossier, StatutDossier>> =
  {
    [StatutDossier.REPONSE_PRODUITE]: StatutDossier.EN_TRAITEMENT, // Chef renvoie au Cadre
    [StatutDossier.VALID_CHEF_SVC]: StatutDossier.REPONSE_PRODUITE, // Sous-Dir renvoie au Chef
    [StatutDossier.VALID_SSDIR]: StatutDossier.VALID_CHEF_SVC, // Dir renvoie au Sous-Dir
  };

function buildDossierEnCorrection(
  dossier: (typeof MOCK_DOSSIERS_RESUME)[number],
): IDossierEnCorrection | null {
  const roleCorrecteur = STATUT_VERS_ROLE_CORRECTEUR[dossier.statutActuel];
  if (!roleCorrecteur) return null;

  const roleSoumetteur = STATUT_VERS_ROLE_SOUMETTEUR[dossier.statutActuel];
  const soumetteur = MOCK_UTILISATEURS.find((u) => u.role === roleSoumetteur);

  const valideur = soumetteur
    ? MOCK_UTILISATEURS.find((u) => u.id === soumetteur.idSuperieurHierarchique)
    : undefined;

  const annotationsEnAttente = (annotationsEnMemoire[dossier.id] ?? []).filter(
    (a) => !a.estTraite,
  ).length;

  const versions = versionsEnMemoire[dossier.id] ?? [];
  const derniereVersion =
    versions.length > 0 ? versions[versions.length - 1] : null;

  return {
    idDossier: dossier.id,
    numeroReference: dossier.numeroReference,
    objet: dossier.objet,
    directionAssignee: dossier.directionAssignee?.sigle ?? null,
    statutActuel: dossier.statutActuel,
    idSoumetteur: soumetteur?.id ?? "inconnu",
    nomSoumetteur: soumetteur
      ? `${soumetteur.prenom} ${soumetteur.nom}`
      : "Acteur inconnu",
    roleSoumetteur: soumetteur?.role ?? "",
    idValideur: valideur?.id ?? "inconnu",
    nomValideur: valideur
      ? `${valideur.prenom} ${valideur.nom}`
      : "Acteur inconnu",
    roleValideur: valideur?.role ?? roleCorrecteur,
    datesoumission: dossier.dateEnregistrement,
    annotationsEnAttente,
    derniereVersion,
  };
}

// ──────────────────────────────────────────────────────────────
// Handlers
// ──────────────────────────────────────────────────────────────

export const correctionsHandlers = [
  http.get("*/api/v1/corrections", async () => {
    await delay(LATENCE_MOCK);

    const dossiers = MOCK_DOSSIERS_RESUME.filter((d) =>
      STATUTS_EN_CORRECTION.includes(d.statutActuel),
    )
      .map(buildDossierEnCorrection)
      .filter((d): d is IDossierEnCorrection => d !== null);

    return ok(dossiers);
  }),

  http.get("*/api/v1/corrections/:id/documents/actifs", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const id = params.id as string;
    const versions = versionsEnMemoire[id] ?? [];

    const noteInterne =
      [...versions].reverse().find((v) => v.typeDocument === "NOTE_INTERNE") ??
      null;

    const propositionReponse =
      [...versions]
        .reverse()
        .find((v) => v.typeDocument === "PROPOSITION_REPONSE") ?? null;

    return ok({ noteInterne, propositionReponse });
  }),

  /** POST /api/v1/corrections/:id/soumettre-global */
  http.post(
    "*/api/v1/corrections/:id/soumettre-global",
    async ({ params, request }) => {
      await delay(400);
      const id = params.id as string;
      const dossier = trouverDossier(id);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json()) as {
        idSuperieur: string;
        idActeur: string;
      };
      const valideur = MOCK_UTILISATEURS.find((u) => u.id === body.idSuperieur);
      const soumetteur = MOCK_UTILISATEURS.find((u) => u.id === body.idActeur);

      const oldStatus = dossier.statutActuel;

      // Fait avancer le statut vers le haut
      if (oldStatus === StatutDossier.EN_TRAITEMENT) {
        dossier.statutActuel = StatutDossier.REPONSE_PRODUITE;
      } else if (oldStatus === StatutDossier.SERVICE_RECEPTION) {
        dossier.statutActuel = StatutDossier.VALID_CHEF_SVC;
      } else if (oldStatus === StatutDossier.SSDIR_RECEPTION) {
        dossier.statutActuel = StatutDossier.VALID_SSDIR;
      } else if (oldStatus === StatutDossier.DIR_RECEPTION) {
        dossier.statutActuel = StatutDossier.VALID_DIR;
      }

      if (valideur && soumetteur) {
        // Notification reçue pour le supérieur
        ajouterNotification({
          idDestinataire: valideur.id,
          type: "VALIDATION_REQUISE",
          titre: "Document soumis en correction",
          contenu: `Le document ${dossier.numeroReference} vous a été soumis en correction par ${soumetteur.prenom} ${soumetteur.nom}.`,
          idDossierConcerne: dossier.id,
          numeroReference: dossier.numeroReference,
        });

        // Notification envoyée pour l'acteur courant
        ajouterNotification({
          idDestinataire: soumetteur.id,
          type: "NOUVEAU_DOSSIER", // Raccourci pour utiliser l'icône bleue existante
          titre: "Document envoyé en correction",
          contenu: `Vous avez envoyé le document ${dossier.numeroReference} en correction à ${valideur.prenom} ${valideur.nom}.`,
          idDossierConcerne: dossier.id,
          numeroReference: dossier.numeroReference,
        });
      }

      return ok(
        { statutActuel: dossier.statutActuel },
        "Soumis en correction avec succès",
      );
    },
  ),
  http.post(
    "*/api/v1/corrections/:id/documents/sauvegarder",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const id = params.id as string;
      const dossier = trouverDossier(id);
      if (!dossier) return err("Dossier introuvable", 404);

      const payload = (await request.json()) as ISauvegarderDocumentPayload;
      if (!payload.contenuHtml?.trim()) {
        return err("Le contenu du document est obligatoire.", 422);
      }

      const versions = versionsEnMemoire[id] ?? [];
      const memeType = versions.filter(
        (v) => v.typeDocument === payload.typeDocument,
      );

      const nouvelleVersion: IVersionDocument = {
        id: `version-${id}-${Date.now()}`,
        idDossier: id,
        typeDocument: payload.typeDocument,
        contenuHtml: payload.contenuHtml,
        resume:
          payload.resume ||
          payload.contenuHtml.replace(/<[^>]+>/g, "").slice(0, 200),
        idRedacteur: "user-courant",
        nomRedacteur: "Utilisateur connecté",
        roleRedacteur: "ROLE_COURANT",
        statutDossierSnapshot: dossier.statutActuel,
        horodatage: new Date().toISOString(),
        estSoumise: payload.soumettre,
        numeroVersion: memeType.length + 1,
      };

      versionsEnMemoire[id] = [...versions, nouvelleVersion];

      if (payload.soumettre) {
        const destinataire = payload.idDestinataire
          ? MOCK_UTILISATEURS.find((u) => u.id === payload.idDestinataire)
          : undefined;

        const toutesVersionsSoumises = versionsEnMemoire[id].filter(
          (v) => v.estSoumise,
        );
        const notesSoumises = toutesVersionsSoumises.some(
          (v) => v.typeDocument === "NOTE_INTERNE",
        );
        const propositionsSoumises = toutesVersionsSoumises.some(
          (v) => v.typeDocument === "PROPOSITION_REPONSE",
        );

        if (notesSoumises && propositionsSoumises) {
          const oldStatus = dossier.statutActuel;

          // 1. Fait avancer le statut spécifiquement vers l'étape du supérieur choisi
          if (destinataire) {
            switch (destinataire.role) {
              case "CHEF_SERVICE":
                dossier.statutActuel = StatutDossier.REPONSE_PRODUITE;
                break;
              case "SOUS_DIRECTEUR":
                dossier.statutActuel = StatutDossier.VALID_CHEF_SVC;
                break;
              case "DIRECTEUR":
                dossier.statutActuel = StatutDossier.VALID_SSDIR;
                break;
              case "SECRETAIRE_GENERAL":
                dossier.statutActuel = StatutDossier.VALID_DIR;
                break;
              case "MINISTRE":
                dossier.statutActuel = StatutDossier.VALID_SG;
                break;
            }
          }

          if (oldStatus !== dossier.statutActuel) {
            // 2. Notification au supérieur destinataire
            if (destinataire) {
              ajouterNotification({
                idDestinataire: destinataire.id,
                type: "VALIDATION_REQUISE",
                titre: "Document soumis pour correction",
                contenu: `Le document ${dossier.numeroReference} vous a été soumis pour correction/validation.`,
                idDossierConcerne: dossier.id,
                numeroReference: dossier.numeroReference,
              });

              // 3. Notification à l'agent expéditeur lui-même (Dans sa liste "Envoyées")
              if (payload.idExpediteur) {
                ajouterNotification({
                  idDestinataire: payload.idExpediteur,
                  type: "DOCUMENT_ENVOYE",
                  titre: "Document envoyé en correction",
                  contenu: `Vous avez envoyé le document numéro ${dossier.numeroReference} en correction à ${destinataire.prenom} ${destinataire.nom}.`,
                  idDossierConcerne: dossier.id,
                  numeroReference: dossier.numeroReference,
                });
              }
            }
          }
        }
      }

      return ok(
        nouvelleVersion,
        payload.soumettre
          ? "Document soumis au supérieur hiérarchique."
          : "Brouillon sauvegardé.",
      );
    },
  ),

  http.get(
    "*/api/v1/corrections/:id/documents/versions",
    async ({ params }) => {
      await delay(LATENCE_MOCK);
      const id = params.id as string;
      const versions = [...(versionsEnMemoire[id] ?? [])].reverse();
      return ok(versions);
    },
  ),

  // ──────────────────────────────────────────────────────────
  // CORRECTION ICI : la route était en http.post au lieu de get
  // ──────────────────────────────────────────────────────────
  http.get("*/api/v1/corrections/:id/annotations", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const id = params.id as string;
    const annotations = annotationsEnMemoire[id] ?? [];
    return ok([...annotations].reverse());
  }),

  // POST correct pour ajouter une annotation
  http.post(
    "*/api/v1/corrections/:id/annotations",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const id = params.id as string;
      const dossier = trouverDossier(id);
      if (!dossier) return err("Dossier introuvable", 404);

      const payload = (await request.json()) as IDemanderCorrectionPayload;
      if (!payload.pointsACorrection?.length) {
        return err("Au moins un point à corriger est requis.", 422);
      }
      if (!payload.typeDocument) {
        return err("Le document visé par la correction est obligatoire.", 422);
      }

      const nouvelleAnnotation: IAnnotationCorrection = {
        id: `annot-${id}-${Date.now()}`,
        idDossier: id,
        idAuteur: "user-courant",
        nomAuteur: "Utilisateur connecté",
        roleAuteur: "ROLE_COURANT",
        typeDocument: payload.typeDocument,
        pointsACorrection: payload.pointsACorrection,
        commentaireGeneral: payload.commentaireGeneral ?? null,
        statutDossierSnapshot: dossier.statutActuel,
        horodatage: new Date().toISOString(),
        estTraite: false,
      };

      annotationsEnMemoire[id] = [
        ...(annotationsEnMemoire[id] ?? []),
        nouvelleAnnotation,
      ];

      const statutRetour = STATUT_RETOUR_CORRECTION[dossier.statutActuel];
      const idCadreDestinataire =
        dossier.quotations?.[dossier.quotations.length - 1]?.idDestinataire;

      if (statutRetour) {
        dossier.statutActuel = statutRetour;
      } else {
        dossier.statutActuel = StatutDossier.REJETE_PARTIEL;
      }

      if (idCadreDestinataire) {
        const libelleDocument =
          payload.typeDocument === "NOTE_INTERNE"
            ? "la Note interne"
            : "la Proposition de réponse";

        ajouterNotification({
          idDestinataire: idCadreDestinataire,
          type: "CORRECTION_DEMANDEE",
          titre: "Corrections demandées",
          contenu: `Concernant le dossier ${dossier.numeroReference} : des corrections ont été demandées sur ${libelleDocument}.`,
          idDossierConcerne: dossier.id,
          numeroReference: dossier.numeroReference,
        });
      }

      return ok(
        { statutActuel: dossier.statutActuel },
        "Corrections demandées. Le dossier a été renvoyé au rédacteur.",
      );
    },
  ),
];
