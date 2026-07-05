// ============================================================
// Handlers MSW — Simulation de l'API Spring Boot
// GED-MINPOSTEL — Ministère des Postes et Télécommunications
//
// ⚠️ FICHIER COMPLET DE REMPLACEMENT pour :
//    lib/mock/handlers/index.ts
//
// CHANGEMENTS PAR RAPPORT À LA VERSION PRÉCÉDENTE :
//  1. MOCK_DOSSIERS_RESUME est copié dans un store mutable
//     (dossiersEnMemoire) afin que les nouveaux dossiers et les
//     changements de statut PERSISTENT pendant la session.
//  2. POST /api/v1/dossiers ajoute réellement le nouveau dossier
//     au store (avec etapesCircuit générées) → "Voir le dossier"
//     fonctionne, le dossier apparaît dans la liste.
//  3. GET /api/v1/dossiers/:id renvoie l'historique complet via
//     genererEtapesCircuit().
//  4. HANDLERS WORKFLOW :
//       POST /api/v1/dossiers/:id/workflow/valider
//       POST /api/v1/dossiers/:id/workflow/rejeter
//       POST /api/v1/dossiers/:id/workflow/attribuer
//       POST /api/v1/dossiers/:id/workflow/expedier
//       POST /api/v1/dossiers/:id/workflow/cloturer
//     Chacun fait progresser dossier.statutActuel selon l'ordre
//     canonique du circuit (ENREG → TRANS_SM → CABINET/ATTRIB →
//     DIR_RECEPTION → SSDIR_RECEPTION → SERVICE_RECEPTION →
//     EN_TRAITEMENT → REPONSE_PRODUITE → VALID_SSDIR → VALID_DIR
//     → VALID_SG → VALID_MINISTRE → EXPEDIE → CLOTURE_FAV/DEF).
//     L'historique (etapesCircuit) est régénéré automatiquement
//     par genererEtapesCircuit() à chaque GET, donc CHAQUE action
//     d'un agent (Courrier Central, Sec. Ministre, Ministre, Sec.
//     Général, Directeur, Sous-Directeur, Chef de Service, Cadre
//     Traitant) fait apparaître une nouvelle étape dans l'historique
//     ET dans le CircuitProgressBar.
//  5. NOUVEAU — Module Statistiques complété :
//       GET /api/v1/statistiques/repartition-statuts
//       GET /api/v1/statistiques/classement-directions
//     Les deux endpoints étaient appelés par la page Statistiques
//     (DossiersParStatutChart, ClassementDirectionsChart) sans
//     handler correspondant. Les données sont désormais calculées
//     DYNAMIQUEMENT à partir de dossiersEnMemoire (même store que
//     les autres handlers), afin que toute création de dossier ou
//     action de workflow se reflète immédiatement dans les deux
//     graphiques concernés.
// ============================================================

import { http, HttpResponse, delay } from "msw";
import {
  MOCK_CREDENTIALS,
  MOCK_UTILISATEURS,
  MOCK_DOSSIERS_RESUME,
  MOCK_USAGERS,
  MOCK_DIRECTIONS,
  
  genererEtapesCircuit,
} from "@/lib/mock/data/referentiel";
import {notificationsEnMemoire} from "./_store"
import {
  StatutDossier,
  TypeDemande,
  TypeUsager,
  TypeReponse,
} from "@/lib/types";
import type {
  IDossierResume,
  IRepartitionStatut,
  IClassementDirection,
} from "@/lib/types";
import { ROLE_META, STATUT_META } from "@/lib/constants";
import type { ISuiviTerrain } from "@/lib/types";
import type { IEntreeJournalAudit } from "@/lib/api/journal-audit.api";
import { correctionsHandlers } from "./corrections.handlers";
import { ok, err, LATENCE_MOCK } from "./_helpers";
import {
  dossiersEnMemoire,
  genererNumeroReference,
  trouverDossier
} from "./_store";
// ----------------------------------------------------------
// STORE MUTABLE EN MÉMOIRE
//
// MOCK_DOSSIERS_RESUME (référentiel.ts) reste la donnée de
// démarrage immuable. On la copie ici dans un tableau mutable
// qui vit pendant toute la session du navigateur (MSW tourne
// dans un Service Worker / contexte JS persistant tant que
// l'onglet reste ouvert).
//
// ⚠️ Limite assumée du mock : un rechargement complet de la page
// réinitialise ce store. C'est suffisant pour les démonstrations
// et les tests fonctionnels en local.
// ----------------------------------------------------------


// ----------------------------------------------------------
// PROGRESSION CANONIQUE DU CIRCUIT
//
// Ordre des statuts traversés par un dossier "normal" (sans
// rejet). Chaque action de workflow fait avancer le dossier
// d'un cran dans cette liste. genererEtapesCircuit() reconstitue
// ensuite TOUTES les étapes intermédiaires (Sec. Général, Sec.
// Ministre, Courrier de liaison, etc.) à partir du statut courant.
// ----------------------------------------------------------

const PROGRESSION_CIRCUIT: StatutDossier[] = [
  // Phase 1 — Aller
  StatutDossier.ENREG, // CC enregistre
  StatutDossier.TRANS_SM, // SG reçoit et transmet
  StatutDossier.CABINET, // SecMin reçoit et présente au Ministre
  StatutDossier.ATTRIB, // Ministre attribue une direction
  // Phase 1 — Retour
  StatutDossier.RETOUR_SEC_MIN_P1, // SecMin retransmet vers SG
  StatutDossier.RETOUR_SG_P1, // SG retransmet vers CC
  // Phase 2 — Aller (traitement interne) — répété via passageTraitementInterne
  StatutDossier.DIR_RECEPTION, // CC → Direction
  StatutDossier.SSDIR_RECEPTION, // Dir → Sous-Dir
  StatutDossier.SERVICE_RECEPTION, // Sous-Dir → Chef Svc
  StatutDossier.EN_TRAITEMENT, // Chef → Cadre
  // Phase 2 — Retour
  StatutDossier.REPONSE_PRODUITE, // Cadre → Chef Svc
  StatutDossier.VALID_CHEF_SVC, // Chef → Sous-Dir
  StatutDossier.VALID_SSDIR, // Sous-Dir → Dir
  StatutDossier.VALID_DIR, // Dir → CC (fin phase 2)
  // Phase 3 — Aller (validation) — répété via passageValidation
  StatutDossier.VAL_CC, // CC → SG
  StatutDossier.VAL_SG_ALLER, // SG → SecMin
  StatutDossier.VALID_SG, // SecMin → Ministre
  // Phase 3 — Retour
  StatutDossier.VALID_MINISTRE, // Ministre valide → SecMin
  StatutDossier.RETOUR_SEC_MIN_VAL, // SecMin → SG
  StatutDossier.RETOUR_SG_VAL, // SG → CC
  StatutDossier.EXPEDIE, // CC expédie à l'usager
];

// ──────────────────────────────────────────────────────────
// 2. statutSuivant() — gère le cas REJETE_MINISTRE
//    (le dossier repart en phase 2 depuis DIR_RECEPTION)
// ──────────────────────────────────────────────────────────
 
function statutSuivant(statutActuel: StatutDossier): StatutDossier | null {
  // Cas spécial : après rejet du Ministre, le dossier repart
  // en phase 2 (le handler /rejeter incrémente le compteur).
  if (statutActuel === StatutDossier.REJETE_MINISTRE) {
    return StatutDossier.DIR_RECEPTION;
  }
  // Cas spécial : après rejet partiel, on revient au Chef de Service
  if (statutActuel === StatutDossier.REJETE_PARTIEL) {
    return StatutDossier.SERVICE_RECEPTION;
  }
 
  const index = PROGRESSION_CIRCUIT.indexOf(statutActuel);
  if (index === -1 || index === PROGRESSION_CIRCUIT.length - 1) return null;
  return PROGRESSION_CIRCUIT[index + 1];
}
 



// ----------------------------------------------------------
// Handlers d'authentification
// ----------------------------------------------------------

const authHandlers = [
  /** POST /api/v1/auth/login */
  http.post("*/api/v1/auth/login", async ({ request }) => {
    await delay(LATENCE_MOCK);
    const body = (await request.json()) as {
      login: string;
      motDePasse: string;
    };

    const credential = MOCK_CREDENTIALS.find(
      (c) => c.login === body.login && c.motDePasse === body.motDePasse,
    );

    if (!credential) {
      return err(
        "Identifiants incorrects. Vérifiez votre login et mot de passe.",
        401,
      );
    }

    const utilisateur = MOCK_UTILISATEURS.find(
      (u) => u.id === credential.idUtilisateur,
    );

    return ok({
      accessToken: `mock-jwt-token-${utilisateur?.id}-${Date.now()}`,
      refreshToken: `mock-refresh-${utilisateur?.id}`,
      utilisateur,
      deuxFacteursRequis: false, // Simplifié en mode mock
    });
  }),

  /** POST /api/v1/auth/logout */
  http.post("*/api/v1/auth/logout", async () => {
    await delay(200);
    return ok(null, "Déconnexion effectuée");
  }),

  /** POST /api/v1/auth/refresh */
  http.post("*/api/v1/auth/refresh", async () => {
    await delay(200);
    return ok({ accessToken: `mock-jwt-refreshed-${Date.now()}` });
  }),

  /** GET /api/v1/auth/me */
  http.get("*/api/v1/auth/me", async () => {
    await delay(LATENCE_MOCK);
    // Retourne le premier utilisateur par défaut en mode mock
    return ok(MOCK_UTILISATEURS[0]);
  }),
];

// ----------------------------------------------------------
// Handlers des dossiers
// ----------------------------------------------------------

const dossiersHandlers = [
  /** GET /api/v1/dossiers — Liste paginée avec filtres */
  http.get("*/api/v1/dossiers", async ({ request }) => {
    await delay(LATENCE_MOCK);
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") ?? "0");
    const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10");
    const statut = url.searchParams.get("statut") as StatutDossier | null;

    // Tri par date d'enregistrement décroissante (les plus récents en premier)
    let dossiers = [...dossiersEnMemoire].sort(
      (a, b) =>
        new Date(b.dateEnregistrement).getTime() -
        new Date(a.dateEnregistrement).getTime(),
    );

    // Filtre par statut
    if (statut) {
      dossiers = dossiers.filter((d) => d.statutActuel === statut);
    }

    const totalElements = dossiers.length;
    const contenu = dossiers.slice(page * pageSize, (page + 1) * pageSize);

    return ok({
      contenu,
      page,
      pageSize,
      totalElements,
      totalPages: Math.ceil(totalElements / pageSize),
      dernierePage: (page + 1) * pageSize >= totalElements,
    });
  }),

  /** GET /api/v1/dossiers/:id — Détail d'un dossier */
  http.get("*/api/v1/dossiers/:id", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const dossierResume = trouverDossier(params.id as string);

    if (!dossierResume) {
      return err("Dossier introuvable", 404);
    }

    const usager = MOCK_USAGERS.find((u) => u.id === dossierResume.usager.id);

    return ok({
      ...dossierResume,
      usagerComplet: usager,
      documents: [
        {
          id: "doc-001",
          idDossier: dossierResume.id,
          typeDocument: "ORIGINAL",
          nomFichier: "demande_originale.pdf",
          cheminFichier: "/mock/documents/demande_originale.pdf",
          taille: 245760,
          dateUpload: dossierResume.dateEnregistrement,
          idActeurUpload: "user-courrier",
          nomActeurUpload: "Samuel MVONDO",
        },
      ],
      // Historique complet régénéré dynamiquement à partir du statut
      // actuel du dossier (cf. lib/mock/data/referentiel.ts) : montre
      // TOUTES les étapes franchies — Courrier Central → Sec. Général
      // → Sec. Ministre → Cabinet → (retour) Sec. Ministre → Sec.
      // Général → Courrier Central → Direction assignée → ... →
      // (remontée validation) → Cabinet → Courrier Central
      // (expédition / clôture).
      etapesCircuit: genererEtapesCircuit(dossierResume),
      annotations: (dossierResume.quotations ?? []).map((q, i) => ({
        id: `quot-${dossierResume.id}-${i}`,
        idDossier: dossierResume.id,
        idActeur: q.idQuoteur,
        nomActeur: q.nomQuoteur,
        roleActeur: q.roleQuoteur,
        contenu:
          `${q.nomQuoteur} (${ROLE_META[q.roleQuoteur]?.libelle ?? q.roleQuoteur}) ` +
          `a quoté ce dossier à ${q.nomDestinataire} ` +
          `(${ROLE_META[q.roleDestinataire]?.libelle ?? q.roleDestinataire})` +
          (q.annotation ? ` — ${q.annotation}` : "") +
          ".",
        dateCreation: q.dateQuotation,
        visibilite: "ALL" as const,
      })),
    });
  }),

  /** POST /api/v1/dossiers — Enregistrement d'un nouveau dossier (Courrier Central) */
  http.post("*/api/v1/dossiers", async ({ request }) => {
    await delay(LATENCE_MOCK * 2);

    // Le formulaire envoie un FormData (multipart) — on extrait les
    // champs texte nécessaires pour construire le résumé du dossier.
    let objetDemande = "Demande enregistrée au Courrier Central";
    let typeDemande: TypeDemande = TypeDemande.AUTRE;
    let denominationAffichable = "Usager enregistré";
    let typeUsager: TypeUsager = TypeUsager.PARTICULIER;

    try {
      const formData = await request.formData();

      const objet = formData.get("objetDemande");
      if (typeof objet === "string" && objet.trim()) {
        objetDemande = objet.trim();
      }

      const type = formData.get("typeDemande");
      if (
        typeof type === "string" &&
        Object.values(TypeDemande).includes(type as TypeDemande)
      ) {
        typeDemande = type as TypeDemande;
      }

      const tUsager = formData.get("typeUsager");
      if (
        typeof tUsager === "string" &&
        Object.values(TypeUsager).includes(tUsager as TypeUsager)
      ) {
        typeUsager = tUsager as TypeUsager;
      }

      const raisonSociale = formData.get("raisonSociale");
      const nomPrenom = formData.get("nomPrenom");
      if (typeof raisonSociale === "string" && raisonSociale.trim()) {
        denominationAffichable = raisonSociale.trim();
      } else if (typeof nomPrenom === "string" && nomPrenom.trim()) {
        denominationAffichable = nomPrenom.trim();
      }
    } catch {
      // Si le corps n'est pas un FormData valide, on garde les valeurs par défaut
    }

    const maintenant = new Date().toISOString();
    const numeroReference = genererNumeroReference();
    const id = `dossier-${Date.now()}`;

    const nouveauDossier: IDossierResume = {
      id,
      numeroReference,
      dateEnregistrement: maintenant,
      objet: objetDemande,
      typeDemande,
      statutActuel: StatutDossier.ENREG,
      usager: {
        id: `usager-${Date.now()}`,
        denominationAffichable,
        typeUsager,
      },
      directionAssignee: null,
      delaiDepasse: false,
      dateCloture: null,
      typeReponse: null,
      reference: "",
    };

    // ✅ PERSISTANCE : le nouveau dossier est ajouté au store mutable.
    // Il apparaîtra immédiatement dans GET /dossiers et sera
    // accessible via GET /dossiers/:id (bouton "Voir le dossier").
    dossiersEnMemoire.unshift(nouveauDossier);

    return ok(
      {
        dossier: nouveauDossier,
        numeroReference,
        dateEnregistrement: maintenant,
        agentEnregistrement: "Samuel MVONDO",
      },
      "Dossier enregistré avec succès",
    );
  }),

  /**
   * POST /api/v1/dossiers/:id/workflow/quoter
   * Délégation nominative : Directeur→Sous-Directeur,
   * Sous-Directeur→Chef de Service, Chef de Service→Cadre Traitant.
   */
  http.post(
    "*/api/v1/dossiers/:id/workflow/quoter",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const dossier = trouverDossier(params.id as string);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json().catch(() => ({}))) as {
        idDestinataire?: string;
        annotation?: string;
        idActeur?: string;
        nomActeur?: string;
        roleActeur?: string;
      };

      if (!body.idDestinataire) {
        return err("Le destinataire de la quotation est obligatoire.", 422, {
          idDestinataire: "Ce champ est requis.",
        });
      }

      const destinataire = MOCK_UTILISATEURS.find(
        (u) => u.id === body.idDestinataire,
      );
      if (!destinataire) return err("Destinataire introuvable.", 404);

      const suivant = statutSuivant(dossier.statutActuel);
      if (!suivant) {
        return err("Ce dossier ne peut plus être quoté à ce stade.", 422);
      }

      const quotation = {
        idQuoteur: body.idActeur ?? "",
        nomQuoteur: body.nomActeur ?? "",
        roleQuoteur: body.roleActeur ?? "",
        idDestinataire: destinataire.id,
        nomDestinataire: `${destinataire.prenom} ${destinataire.nom}`,
        roleDestinataire: destinataire.role,
        dateQuotation: new Date().toISOString(),
        annotation: body.annotation?.trim() || null,
        statutOrigine: dossier.statutActuel,
      };

      dossier.quotations = [...(dossier.quotations ?? []), quotation];
      dossier.statutActuel = suivant;

      return ok(
        { statutActuel: dossier.statutActuel, quotation },
        "Dossier quoté avec succès",
      );
    },
  ),
  /**
   * POST /api/v1/dossiers/:id/workflow/traiter
   * Prise en charge personnelle : l'acteur en poste (Directeur,
   * Sous-Directeur, Chef de Service) choisit de traiter lui-même
   * le dossier plutôt que de le quoter. NE FAIT PAS avancer le
   * statut — seule dossier.priseEnCharge est renseigné, ce qui
   * suffit pour que le dossier apparaisse dans /dossiers/a-traiter
   * (voir dossierNecessiteActionDe).
   */
  http.post(
    "*/api/v1/dossiers/:id/workflow/traiter",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const dossier = trouverDossier(params.id as string);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json().catch(() => ({}))) as {
        idActeur?: string;
        nomActeur?: string;
        roleActeur?: string;
      };

      if (!body.idActeur) {
        return err("Acteur manquant.", 422);
      }

      if (dossier.priseEnCharge) {
        return err("Ce dossier est déjà pris en charge.", 409);
      }

      dossier.priseEnCharge = {
        idActeur: body.idActeur,
        nomActeur: body.nomActeur ?? "",
        roleActeur: body.roleActeur ?? "",
        dateAction: new Date().toISOString(),
      };

      return ok(
        { priseEnCharge: dossier.priseEnCharge },
        "Dossier pris en charge avec succès",
      );
    },
  ),

  /** GET /api/v1/dossiers/recents — Derniers dossiers enregistrés (tableau de bord) */
  http.get("*/api/v1/dossiers/recents", async ({ request }) => {
    await delay(LATENCE_MOCK);
    const url = new URL(request.url);
    const limite = parseInt(url.searchParams.get("limite") ?? "5");

    const recents = [...dossiersEnMemoire]
      .sort(
        (a, b) =>
          new Date(b.dateEnregistrement).getTime() -
          new Date(a.dateEnregistrement).getTime(),
      )
      .slice(0, limite);

    return ok(recents);
  }),

  /** POST /api/v1/dossiers/:id/annotations — Ajout d'une annotation */
  http.post("*/api/v1/dossiers/:id/annotations", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const dossier = trouverDossier(params.id as string);
    if (!dossier) return err("Dossier introuvable", 404);
    return ok(null, "Annotation ajoutée");
  }),

  // ----------------------------------------------------------
  // ⚙️ WORKFLOW — Actions du circuit documentaire
  //
  // Chacun des handlers ci-dessous fait progresser
  // dossier.statutActuel d'une position dans PROGRESSION_CIRCUIT.
  // L'historique (etapesCircuit) est ensuite recalculé à chaque
  // GET /dossiers/:id par genererEtapesCircuit(), donc l'action
  // de CHAQUE agent (Sec. Ministre, Ministre, Sec. Général,
  // Directeur, Sous-Directeur, Chef de Service, Cadre Traitant,
  // Courrier Central) apparaît immédiatement dans :
  //   - la timeline d'historique (HistoriqueTimeline)
  //   - le circuit visuel (CircuitProgressBar)
  // ----------------------------------------------------------

  /**
   * POST /api/v1/dossiers/:id/workflow/valider
   * Validation générique de l'étape courante (Sec. Ministre,
   * Sec. Général, Directeur, Sous-Directeur, Chef de Service,
   * selon le statut actuel du dossier).
   */
  http.post("*/api/v1/dossiers/:id/workflow/valider", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const dossier = trouverDossier(params.id as string);
    if (!dossier) return err("Dossier introuvable", 404);

    const suivant = statutSuivant(dossier.statutActuel);
    if (!suivant) {
      return err("Aucune étape suivante disponible pour ce dossier.", 422);
    }

    // Quand la direction remet le dossier au CC pour validation (VALID_DIR → VAL_CC),
    // on incrémente le compteur de passage de validation.
    if (dossier.statutActuel === StatutDossier.VALID_DIR) {
      dossier.passageValidation = (dossier.passageValidation ?? 1) + 1;
    }

    dossier.statutActuel = suivant;

    return ok(
      {
        statutActuel: dossier.statutActuel,
        passageTraitementInterne: dossier.passageTraitementInterne,
        passageValidation: dossier.passageValidation,
      },
      "Étape validée avec succès",
    );
  }),

  /**
   * POST /api/v1/dossiers/:id/workflow/rejeter
   * Rejet de l'étape courante avec motif obligatoire.
   * - Rejet par le Ministre (étape de validation finale, position 15)
   *   → REJETE_MINISTRE
   * - Rejet à une étape de validation intermédiaire
   *   → REJETE_PARTIEL (renvoyé à la direction pour complément)
   */
  http.post(
    "*/api/v1/dossiers/:id/workflow/rejeter",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const dossier = trouverDossier(params.id as string);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json().catch(() => ({}))) as {
        motifRejet?: string;
      };
      if (!body.motifRejet?.trim()) {
        return err("Le motif du rejet est obligatoire.", 422, {
          motifRejet: "Ce champ est requis.",
        });
      }

      if (dossier.statutActuel === StatutDossier.VALID_MINISTRE) {
        // Rejet par le Ministre → déclenche un nouveau cycle de traitement interne
        dossier.statutActuel = StatutDossier.REJETE_MINISTRE;
        dossier.passageTraitementInterne =
          (dossier.passageTraitementInterne ?? 1) + 1;
        // Note : passageValidation reste à sa valeur car un nouveau cycle de
        // validation démarrera après le prochain traitement interne.
      } else {
        // Rejet partiel en cours de remontée interne
        dossier.statutActuel = StatutDossier.REJETE_PARTIEL;
      }

      return ok(
        {
          statutActuel: dossier.statutActuel,
          passageTraitementInterne: dossier.passageTraitementInterne,
          passageValidation: dossier.passageValidation,
        },
        "Étape rejetée. Le motif a été enregistré.",
      );
    },
  ),

  /**
   * POST /api/v1/dossiers/:id/workflow/attribuer
   * Attribution d'une direction par le Ministre (Cabinet → Direction).
   * Fait progresser le dossier de CABINET/ATTRIB vers DIR_RECEPTION.
   */
  http.post(
    "*/api/v1/dossiers/:id/workflow/attribuer",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const dossier = trouverDossier(params.id as string);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json().catch(() => ({}))) as {
        idDirection?: string;
      };
      if (!body.idDirection) {
        return err("La direction à assigner est obligatoire.", 422, {
          idDirection: "Ce champ est requis.",
        });
      }

      const direction = MOCK_DIRECTIONS.find((d) => d.id === body.idDirection);
      if (!direction) return err("Direction introuvable.", 404);

      dossier.directionAssignee = {
        id: direction.id,
        sigle: direction.sigle,
        intituleComplet: direction.intituleComplet,
      };
      // Initialise le statut de transition phase 1 retour
      dossier.statutActuel = StatutDossier.ATTRIB;

      return ok(
        {
          statutActuel: dossier.statutActuel,
          directionAssignee: dossier.directionAssignee,
        },
        "Direction assignée avec succès",
      );
    },
  ),

  /**
   * POST /api/v1/dossiers/:id/workflow/expedier
   * Expédition de la réponse à l'usager par le Courrier Central
   * (dossier validé par le Ministre → EXPEDIE).
   */
  http.post("*/api/v1/dossiers/:id/workflow/expedier", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const dossier = trouverDossier(params.id as string);
    if (!dossier) return err("Dossier introuvable", 404);

    if (dossier.statutActuel !== StatutDossier.VALID_MINISTRE) {
      return err(
        "Seul un dossier validé par le Ministre peut être expédié.",
        422,
      );
    }

    dossier.statutActuel = StatutDossier.EXPEDIE;
    return ok(
      { statutActuel: dossier.statutActuel },
      "Réponse expédiée à l'usager",
    );
  }),

  /**
   * POST /api/v1/dossiers/:id/workflow/cloturer
   * Clôture définitive du dossier (Courrier Central, après
   * accusé de réception de l'usager ou archivage administratif).
   */
  http.post(
    "*/api/v1/dossiers/:id/workflow/cloturer",
    async ({ params, request }) => {
      await delay(LATENCE_MOCK);
      const dossier = trouverDossier(params.id as string);
      if (!dossier) return err("Dossier introuvable", 404);

      const body = (await request.json().catch(() => ({}))) as {
        typeReponse?: "FAVORABLE" | "DEFAVORABLE";
      };

      if (
        dossier.statutActuel !== StatutDossier.EXPEDIE &&
        dossier.statutActuel !== StatutDossier.VALID_MINISTRE
      ) {
        return err("Seul un dossier expédié ou validé peut être clôturé.", 422);
      }

      const typeReponseDemande = body.typeReponse ?? "FAVORABLE";
      dossier.statutActuel =
        typeReponseDemande === "FAVORABLE"
          ? StatutDossier.CLOTURE_FAV
          : StatutDossier.CLOTURE_DEF;
      dossier.dateCloture = new Date().toISOString();
      dossier.typeReponse =
        typeReponseDemande === "FAVORABLE"
          ? TypeReponse.FAVORABLE
          : TypeReponse.DEFAVORABLE;

      const message =
        typeReponseDemande === "FAVORABLE"
          ? "Dossier clôturé favorablement"
          : "Dossier clôturé défavorablement";

      return ok({ statutActuel: dossier.statutActuel }, message);
    },
  ),
];

// ----------------------------------------------------------
// Handlers des usagers
// ----------------------------------------------------------

const usagersHandlers = [
  /** GET /api/v1/usagers */
  http.get("*/api/v1/usagers", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      contenu: MOCK_USAGERS,
      page: 0,
      pageSize: 10,
      totalElements: MOCK_USAGERS.length,
      totalPages: 1,
      dernierePage: true,
    });
  }),

  /** GET /api/v1/usagers/:id */
  http.get("*/api/v1/usagers/:id", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const usager = MOCK_USAGERS.find((u) => u.id === params.id);
    if (!usager) return err("Usager introuvable", 404);
    return ok(usager);
  }),
];



// ----------------------------------------------------------
// Handlers des utilisateurs (agents internes)
// ----------------------------------------------------------

const utilisateursHandlers = [
  /** GET /api/v1/utilisateurs — Liste paginée (Admin) */
  http.get("*/api/v1/utilisateurs", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      items: MOCK_UTILISATEURS,
      page: 1,
      pageSize: MOCK_UTILISATEURS.length,
      total: MOCK_UTILISATEURS.length,
      totalPages: 1,
    });
  }),

  /** GET /api/v1/utilisateurs/superieurs/:idUtilisateur */
  http.get(
    "*/api/v1/utilisateurs/superieurs/:idUtilisateur",
    async ({ params }) => {
      await delay(400);
      const idUtilisateur = params.idUtilisateur as string;
      const demandeur = MOCK_UTILISATEURS.find((u) => u.id === idUtilisateur);

      if (!demandeur || !demandeur.idEntiteRattachement) return ok([]);

      // Les supérieurs possibles selon le rôle
      const rolesSuperieurs =
        {
          CADRE_TRAITANT: ["CHEF_SERVICE", "SOUS_DIRECTEUR", "DIRECTEUR"],
          CHEF_SERVICE: ["SOUS_DIRECTEUR", "DIRECTEUR"],
          SOUS_DIRECTEUR: ["DIRECTEUR"],
          DIRECTEUR: ["SECRETAIRE_GENERAL", "MINISTRE"],
        }[demandeur.role] || [];

      const superieurs = MOCK_UTILISATEURS.filter(
        (u) =>
          // Doivent être dans la même entité, ou au sommet (SG/Cabinet)
          (u.idEntiteRattachement === demandeur.idEntiteRattachement ||
            u.idEntiteRattachement === "sg" ||
            u.idEntiteRattachement === "cabinet") &&
          rolesSuperieurs.includes(u.role),
      );

      return ok(superieurs);
    },
  ),
  /** GET /api/v1/utilisateurs/subordonnes/:idSuperieur
   * Subordonnés directs d'un Directeur/Sous-Dir/Chef de Service.
   * Utilisé par QuotationModal pour peupler la liste des destinataires.
   */
  http.get(
    "*/api/v1/utilisateurs/subordonnes/:idSuperieur",
    async ({ params }) => {
      await delay(LATENCE_MOCK);
      const idSuperieur = params.idSuperieur as string;
      const subordonnes = MOCK_UTILISATEURS.filter(
        (u) => u.idSuperieurHierarchique === idSuperieur,
      );
      return ok(subordonnes);
    },
  ),

  /** GET /api/v1/utilisateurs/:id */
  http.get("*/api/v1/utilisateurs/:id", async ({ params }) => {
    await delay(LATENCE_MOCK);
    const utilisateur = MOCK_UTILISATEURS.find((u) => u.id === params.id);
    if (!utilisateur) return err("Utilisateur introuvable", 404);
    return ok(utilisateur);
  }),
];
// ----------------------------------------------------------
// Handlers des directions
// ----------------------------------------------------------

const directionsHandlers = [
  /** GET /api/v1/directions */
  http.get("*/api/v1/directions", async () => {
    await delay(LATENCE_MOCK);
    return ok(MOCK_DIRECTIONS);
  }),
];

// ----------------------------------------------------------
// Handlers des notifications
// ----------------------------------------------------------

const notificationsHandlers = [
  http.get("*/api/v1/notifications", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      contenu: notificationsEnMemoire,
      nonLues: notificationsEnMemoire.filter((n) => !n.lue).length,
    });
  }),

  http.patch("*/api/v1/notifications/:id/lue", async ({ params }) => {
    await delay(200);
    const notif = notificationsEnMemoire.find((n) => n.id === params.id);
    if (notif) notif.lue = true;
    return ok(null, "Notification marquée comme lue");
  }),
];

// ----------------------------------------------------------
// Handlers des statistiques
//
// repartition-statuts et classement-directions sont CALCULÉS
// dynamiquement à partir de dossiersEnMemoire (et non de tableaux
// statiques) afin de rester cohérents avec le reste de l'état mock :
// créer un dossier, l'attribuer à une direction ou le clôturer
// modifie immédiatement les deux graphiques correspondants sur la
// page Statistiques, sans nécessiter de rechargement.
// ----------------------------------------------------------

/**
 * Calcule la répartition des dossiers du store mutable par statut,
 * en réutilisant les libellés et couleurs déjà définis dans
 * STATUT_META (lib/constants/statuts.ts) pour rester cohérent avec
 * BadgeStatut, DossierTable, etc.
 */
function calculerRepartitionStatuts(): IRepartitionStatut[] {
  const compteurs = new Map<StatutDossier, number>();

  for (const dossier of dossiersEnMemoire) {
    compteurs.set(
      dossier.statutActuel,
      (compteurs.get(dossier.statutActuel) ?? 0) + 1,
    );
  }

  return Array.from(compteurs.entries())
    .map(([statut, count]) => ({
      statut,
      libelle: STATUT_META[statut]?.libelle ?? statut,
      count,
      couleur: STATUT_META[statut]?.couleurHex ?? "#718096",
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Calcule le classement des directions par volume de dossiers
 * traités, avec délai moyen (en jours depuis l'enregistrement) et
 * taux de réponses favorables parmi les dossiers clôturés de chaque
 * direction. Seules les directions ayant au moins un dossier assigné
 * apparaissent dans le classement.
 */
function calculerClassementDirections(): IClassementDirection[] {
  const idsDirectionsAvecDossiers = new Set(
    dossiersEnMemoire
      .map((d) => d.directionAssignee?.id)
      .filter((id): id is string => Boolean(id)),
  );

  return MOCK_DIRECTIONS.filter((direction) =>
    idsDirectionsAvecDossiers.has(direction.id),
  )
    .map((direction) => {
      const dossiersDirection = dossiersEnMemoire.filter(
        (d) => d.directionAssignee?.id === direction.id,
      );

      const dossiersClotures = dossiersDirection.filter(
        (d) =>
          d.statutActuel === StatutDossier.CLOTURE_FAV ||
          d.statutActuel === StatutDossier.CLOTURE_DEF,
      );
      const dossiersFavorables = dossiersClotures.filter(
        (d) => d.typeReponse === TypeReponse.FAVORABLE,
      );

      const delais = dossiersDirection.map((d) =>
        Math.max(
          1,
          Math.round(
            (Date.now() - new Date(d.dateEnregistrement).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        ),
      );
      const delaiMoyen =
        delais.reduce((acc, jours) => acc + jours, 0) / delais.length;

      const tauxFavorable =
        dossiersClotures.length > 0
          ? Math.round(
              (dossiersFavorables.length / dossiersClotures.length) * 1000,
            ) / 10
          : 0;

      return {
        idDirection: direction.id,
        sigle: direction.sigle,
        intituleComplet: direction.intituleComplet,
        nombreDossiers: dossiersDirection.length,
        delaiMoyen: Math.round(delaiMoyen * 10) / 10,
        tauxFavorable,
      };
    })
    .sort((a, b) => b.nombreDossiers - a.nombreDossiers);
}

const statistiquesHandlers = [
  /** GET /api/v1/statistiques/kpi */
  http.get("*/api/v1/statistiques/kpi", async () => {
    await delay(LATENCE_MOCK);
    return ok({
      totalDossiers: dossiersEnMemoire.length,
      dossiersCeMois: dossiersEnMemoire.filter((d) => {
        const date = new Date(d.dateEnregistrement);
        const maintenant = new Date();
        return (
          date.getMonth() === maintenant.getMonth() &&
          date.getFullYear() === maintenant.getFullYear()
        );
      }).length,
      dossiersEnCours: dossiersEnMemoire.filter(
        (d) =>
          ![
            StatutDossier.CLOTURE_FAV,
            StatutDossier.CLOTURE_DEF,
            StatutDossier.ARCHIVE,
          ].includes(d.statutActuel),
      ).length,
      dossiersClotures: dossiersEnMemoire.filter((d) =>
        [StatutDossier.CLOTURE_FAV, StatutDossier.CLOTURE_DEF].includes(
          d.statutActuel,
        ),
      ).length,
      dossiersEnRetard: dossiersEnMemoire.filter((d) => d.delaiDepasse).length,
      tauxReponseFavorable: 78.3,
      delaiMoyenTraitementJours: 14.2,
    });
  }),

  /** GET /api/v1/statistiques/evolution */
  http.get("*/api/v1/statistiques/evolution", async () => {
    await delay(LATENCE_MOCK);
    return ok([
      { periode: "Jan 2026", enregistres: 8, clotures: 5, favorables: 4 },
      { periode: "Fév 2026", enregistres: 11, clotures: 7, favorables: 6 },
      { periode: "Mar 2026", enregistres: 9, clotures: 6, favorables: 5 },
      { periode: "Avr 2026", enregistres: 12, clotures: 3, favorables: 2 },
      { periode: "Mai 2026", enregistres: 7, clotures: 3, favorables: 3 },
    ]);
  }),

  /** GET /api/v1/statistiques/repartition-usagers */
  http.get("*/api/v1/statistiques/repartition-usagers", async () => {
    await delay(LATENCE_MOCK);
    return ok([
      { type: "Entreprise", count: 22, pourcentage: 46.8 },
      { type: "Startup", count: 15, pourcentage: 31.9 },
      { type: "Particulier", count: 8, pourcentage: 17.0 },
      { type: "Autre", count: 2, pourcentage: 4.3 },
    ]);
  }),

  /**
   * GET /api/v1/statistiques/repartition-statuts
   * Répartition des dossiers du store mutable par statut — alimente
   * DossiersParStatutChart sur la page Statistiques.
   */
  http.get("*/api/v1/statistiques/repartition-statuts", async () => {
    await delay(LATENCE_MOCK);
    return ok(calculerRepartitionStatuts());
  }),

  /**
   * GET /api/v1/statistiques/classement-directions
   * Classement des directions par volume — alimente
   * ClassementDirectionsChart, réservé aux rôles avancés.
   */
  http.get("*/api/v1/statistiques/classement-directions", async () => {
    await delay(LATENCE_MOCK);
    return ok(calculerClassementDirections());
  }),
];


// ============================================================
// PATCH MSW : Handlers suivi-terrain + analyse-reponses
// À FUSIONNER dans lib/mock/handlers/index.ts
//
// Instructions :
//   1. Ajouter les données mock MOCK_SUIVIS_TERRAIN juste après
//      les autres constantes MOCK_* en haut du fichier handlers/index.ts.
//   2. Ajouter les deux blocs de handlers (suiviTerrainHandlers et
//      analyseReponsesHandlers) avant la constante `handlers` finale.
//   3. Inclure ...suiviTerrainHandlers et ...analyseReponsesHandlers
//      dans le tableau export const handlers = [...].
// ============================================================

// ----------------------------------------------------------
// ÉTAPE 1 — Données mock (à placer avec les autres MOCK_*)
// ----------------------------------------------------------

// Données initiales de suivis terrain
// Liées aux dossiers MOCK_DOSSIERS_RESUME déjà clôturés favorablement.
export const MOCK_SUIVIS_TERRAIN: ISuiviTerrain[] = [
  {
    id: "suivi-001",
    idUsager: "usr-001",
    denominationUsager: "MTN Cameroon S.A.",
    idDossierOrigine: "dos-004",
    numeroReferenceDossier: "CC-2025-00004",
    typeAccompagnement: "INSTITUTIONNEL",
    dateProgrammee: "2026-06-30",
    dateEffective: null,
    idAgentMinpostel: "usr-006",
    nomAgentMinpostel: "Jean-Baptiste Owona",
    observations:
      "Vérifier l'avancement du déploiement infrastructure 5G dans les zones rurales.",
    rapportUrl: null,
    statutSuivi: "PLANIFIE",
    dateCreation: "2026-06-01T09:00:00",
  },
  {
    id: "suivi-002",
    idUsager: "usr-002",
    denominationUsager: "Orange Cameroun",
    idDossierOrigine: "dos-007",
    numeroReferenceDossier: "CC-2025-00007",
    typeAccompagnement: "BUDGETAIRE",
    dateProgrammee: "2026-05-15",
    dateEffective: "2026-05-15",
    idAgentMinpostel: "usr-007",
    nomAgentMinpostel: "Bertrand Ekani",
    observations:
      "Visite effectuée. L'entreprise a reçu le financement et lancé la construction de 3 antennes relais.",
    rapportUrl: null,
    statutSuivi: "EFFECTUE",
    dateCreation: "2026-04-10T14:30:00",
  },
  {
    id: "suivi-003",
    idUsager: "usr-003",
    denominationUsager: "CAMTEL",
    idDossierOrigine: "dos-010",
    numeroReferenceDossier: "CC-2026-00010",
    typeAccompagnement: "INSTITUTIONNEL",
    dateProgrammee: null,
    dateEffective: null,
    idAgentMinpostel: null,
    nomAgentMinpostel: null,
    observations: null,
    rapportUrl: null,
    statutSuivi: "A_PLANIFIER",
    dateCreation: "2026-06-10T11:00:00",
  },
  {
    id: "suivi-004",
    idUsager: "usr-004",
    denominationUsager: "Startupbootcamp Afrique",
    idDossierOrigine: "dos-013",
    numeroReferenceDossier: "CC-2026-00013",
    typeAccompagnement: "BUDGETAIRE",
    dateProgrammee: "2026-07-05",
    dateEffective: null,
    idAgentMinpostel: "usr-006",
    nomAgentMinpostel: "Jean-Baptiste Owona",
    observations:
      "Startup bénéficiaire de l'accompagnement budgétaire pour le programme d'incubation tech.",
    rapportUrl: null,
    statutSuivi: "PLANIFIE",
    dateCreation: "2026-06-12T10:00:00",
  },
];

// Tableau mutable pour les mises à jour
let suivisEnMemoire: ISuiviTerrain[] = [...MOCK_SUIVIS_TERRAIN];

// ----------------------------------------------------------
// ÉTAPE 2 — Handlers suivi terrain
// ----------------------------------------------------------

const suiviTerrainHandlers = [
  /** GET /api/v1/suivi-terrain — Liste paginée avec filtres */
  http.get("*/api/v1/suivi-terrain", async ({ request }) => {
    await delay(LATENCE_MOCK);

    const url = new URL(request.url);
    const statutSuivi = url.searchParams.get("statutSuivi");
    const typeAccompagnement = url.searchParams.get("typeAccompagnement");
    const page = parseInt(url.searchParams.get("page") ?? "0", 10);
    const pageSize = parseInt(url.searchParams.get("pageSize") ?? "12", 10);

    let resultats = [...suivisEnMemoire];

    if (statutSuivi) {
      resultats = resultats.filter((s) => s.statutSuivi === statutSuivi);
    }
    if (typeAccompagnement) {
      resultats = resultats.filter(
        (s) => s.typeAccompagnement === typeAccompagnement,
      );
    }

    const debut = page * pageSize;
    const contenu = resultats.slice(debut, debut + pageSize);
    const totalPages = Math.ceil(resultats.length / pageSize);

    return ok({
      contenu,
      page,
      pageSize,
      totalElements: resultats.length,
      totalPages,
      dernierePage: page >= totalPages - 1,
    });
  }),

  /** GET /api/v1/suivi-terrain/eligibles — Bénéficiaires sans suivi planifié */
  http.get("*/api/v1/suivi-terrain/eligibles", async () => {
    await delay(LATENCE_MOCK);

    // Retourne les dossiers clôturés favorablement qui n'ont pas encore
    // de suivi terrain actif (statut A_PLANIFIER ou sans entrée).
    const idsDejaSuivis = new Set(
      suivisEnMemoire.map((s) => s.idDossierOrigine),
    );
    const dossiersEligibles = dossiersEnMemoire.filter(
      (d) =>
        d.statutActuel === StatutDossier.CLOTURE_FAV &&
        !idsDejaSuivis.has(d.id),
    );

    // Convertir en ISuiviTerrain partiel pour l'affichage dans le formulaire
    const eligibles: ISuiviTerrain[] = dossiersEligibles.map((d) => ({
      id: "",
      idUsager: d.usager.id,
      denominationUsager: d.usager.denominationAffichable,
      idDossierOrigine: d.id,
      numeroReferenceDossier: d.numeroReference,
      typeAccompagnement:
        d.typeDemande === "ACCOMPAGNEMENT_BUDGETAIRE"
          ? "BUDGETAIRE"
          : "INSTITUTIONNEL",
      dateProgrammee: null,
      dateEffective: null,
      idAgentMinpostel: null,
      nomAgentMinpostel: null,
      observations: null,
      rapportUrl: null,
      statutSuivi: "A_PLANIFIER",
      dateCreation: new Date().toISOString(),
    }));

    return ok(eligibles);
  }),

  /** POST /api/v1/suivi-terrain — Créer un nouveau suivi */
  http.post("*/api/v1/suivi-terrain", async ({ request }) => {
    await delay(LATENCE_MOCK);

    const body = (await request.json()) as {
      idUsager: string;
      idDossierOrigine: string;
      dateProgrammee?: string;
      idAgentMinpostel?: string;
      observations?: string;
    };

    // Retrouver le dossier d'origine pour les infos d'affichage
    const dossier = dossiersEnMemoire.find(
      (d) => d.id === body.idDossierOrigine,
    );
    if (!dossier) return err("Dossier introuvable", 404);

    const nouveauSuivi: ISuiviTerrain = {
      id: `suivi-${Date.now()}`,
      idUsager: body.idUsager,
      denominationUsager: dossier.usager.denominationAffichable,
      idDossierOrigine: body.idDossierOrigine,
      numeroReferenceDossier: dossier.numeroReference,
      typeAccompagnement:
        dossier.typeDemande === "ACCOMPAGNEMENT_BUDGETAIRE"
          ? "BUDGETAIRE"
          : "INSTITUTIONNEL",
      dateProgrammee: body.dateProgrammee ?? null,
      dateEffective: null,
      idAgentMinpostel: body.idAgentMinpostel ?? null,
      nomAgentMinpostel: body.idAgentMinpostel ?? null,
      observations: body.observations ?? null,
      rapportUrl: null,
      statutSuivi: body.dateProgrammee ? "PLANIFIE" : "A_PLANIFIER",
      dateCreation: new Date().toISOString(),
    };

    suivisEnMemoire.push(nouveauSuivi);
    return ok(nouveauSuivi, "Suivi terrain créé avec succès");
  }),

  /** PUT /api/v1/suivi-terrain/:id — Mettre à jour un suivi */
  http.put("*/api/v1/suivi-terrain/:id", async ({ params, request }) => {
    await delay(LATENCE_MOCK);

    const suivi = suivisEnMemoire.find((s) => s.id === params.id);
    if (!suivi) return err("Suivi introuvable", 404);

    const body = (await request.json()) as Partial<{
      dateProgrammee: string;
      idAgentMinpostel: string;
      observations: string;
    }>;

    // Mise à jour des champs fournis
    const suiviMaj: ISuiviTerrain = {
      ...suivi,
      ...(body.dateProgrammee !== undefined
        ? { dateProgrammee: body.dateProgrammee }
        : {}),
      ...(body.idAgentMinpostel !== undefined
        ? {
            idAgentMinpostel: body.idAgentMinpostel,
            nomAgentMinpostel: body.idAgentMinpostel,
          }
        : {}),
      ...(body.observations !== undefined
        ? { observations: body.observations }
        : {}),
    };

    suivisEnMemoire = suivisEnMemoire.map((s) =>
      s.id === params.id ? suiviMaj : s,
    );

    return ok(suiviMaj, "Suivi terrain mis à jour");
  }),
];

// ----------------------------------------------------------
// ÉTAPE 3 — Handlers analyse des réponses
// ----------------------------------------------------------

const analyseReponsesHandlers = [
  /**
   * GET /api/v1/analyse-reponses
   * Retourne les dossiers clôturés favorablement avec filtres optionnels.
   * Calculé dynamiquement depuis dossiersEnMemoire pour rester cohérent
   * avec les actions workflow (clôture, etc.).
   */
  http.get("*/api/v1/analyse-reponses", async ({ request }) => {
    await delay(LATENCE_MOCK);

    const url = new URL(request.url);
    const typeAccompagnement = url.searchParams.get("typeAccompagnement");
    const secteurActivite = url.searchParams.get("secteurActivite");
    const periode = url.searchParams.get("periode");
    const page = parseInt(url.searchParams.get("page") ?? "0", 10);
    const pageSize = parseInt(url.searchParams.get("pageSize") ?? "15", 10);

    // Base : dossiers clôturés favorablement uniquement
    let resultats = dossiersEnMemoire.filter(
      (d) =>
        d.statutActuel === StatutDossier.CLOTURE_FAV &&
        d.typeReponse === TypeReponse.FAVORABLE,
    );

    // Filtre type accompagnement
    if (typeAccompagnement === "INSTITUTIONNEL") {
      resultats = resultats.filter(
        (d) => d.typeDemande === "ACCOMPAGNEMENT_INSTITUTIONNEL",
      );
    } else if (typeAccompagnement === "BUDGETAIRE") {
      resultats = resultats.filter(
        (d) => d.typeDemande === "ACCOMPAGNEMENT_BUDGETAIRE",
      );
    }

    // Filtre période (basé sur dateCloture)
    if (periode) {
      const maintenant = new Date();
      const debut = new Date();
      switch (periode) {
        case "MOIS":
          debut.setMonth(maintenant.getMonth() - 1);
          break;
        case "TRIMESTRE":
          debut.setMonth(maintenant.getMonth() - 3);
          break;
        case "SEMESTRE":
          debut.setMonth(maintenant.getMonth() - 6);
          break;
        case "ANNEE":
          debut.setFullYear(maintenant.getFullYear() - 1);
          break;
        default:
          break;
      }
      if (periode !== "TOUT") {
        resultats = resultats.filter((d) => {
          if (!d.dateCloture) return false;
          return new Date(d.dateCloture) >= debut;
        });
      }
    }

    // Pagination
    const debut = page * pageSize;
    const contenu = resultats.slice(debut, debut + pageSize);
    const totalPages = Math.ceil(resultats.length / pageSize);

    return ok({
      contenu,
      page,
      pageSize,
      totalElements: resultats.length,
      totalPages,
      dernierePage: page >= totalPages - 1,
    });
  }),
];

// ----------------------------------------------------------
// ÉTAPE 4 — Mise à jour de l'export final (remplacer l'existant)
//
// export const handlers = [
//   ...authHandlers,
//   ...dossiersHandlers,
//   ...usagersHandlers,
//   ...directionsHandlers,
//   ...notificationsHandlers,
//   ...statistiquesHandlers,
//   ...suiviTerrainHandlers,      ← AJOUTER
//   ...analyseReponsesHandlers,   ← AJOUTER
// ];
// ----------------------------------------------------------

const MOCK_JOURNAL_AUDIT: IEntreeJournalAudit[] = [
  // Dossier CC-2026-00142 : cycle complet
  {
    id: "aud-001",
    dateHeure: "2026-06-20T08:14:32Z",
    utilisateurId: MOCK_UTILISATEURS[0].id,
    utilisateurNom: MOCK_UTILISATEURS[0].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[0].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[0].login,
    role: MOCK_UTILISATEURS[0].role,
    typeAction: "ENREGISTREMENT",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details:
      "Enregistrement du dossier de demande d'agrément opérateur — CAMTEL SOLUTIONS.",
    adresseIp: "10.0.1.14",
  },
  {
    id: "aud-002",
    dateHeure: "2026-06-20T08:22:05Z",
    utilisateurId: MOCK_UTILISATEURS[1].id,
    utilisateurNom: MOCK_UTILISATEURS[1].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[1].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[1].login,
    role: MOCK_UTILISATEURS[1].role,
    typeAction: "RECEPTION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details: "Réception du dossier au niveau du Cabinet Ministre.",
    adresseIp: "10.0.1.22",
  },
  {
    id: "aud-003",
    dateHeure: "2026-06-20T09:05:17Z",
    utilisateurId: MOCK_UTILISATEURS[2].id,
    utilisateurNom: MOCK_UTILISATEURS[2].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[2].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[2].login,
    role: MOCK_UTILISATEURS[2].role,
    typeAction: "VISA",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details: "Visa accordé. Orienté vers la Direction des Infrastructures.",
    adresseIp: "10.0.1.5",
  },
  {
    id: "aud-004",
    dateHeure: "2026-06-20T09:30:44Z",
    utilisateurId: MOCK_UTILISATEURS[2].id,
    utilisateurNom: MOCK_UTILISATEURS[2].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[2].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[2].login,
    role: MOCK_UTILISATEURS[2].role,
    typeAction: "ATTRIBUTION_DIRECTION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details:
      "Attribution à la Direction des Infrastructures de Télécommunications (DIT).",
    adresseIp: "10.0.1.5",
  },
  {
    id: "aud-005",
    dateHeure: "2026-06-20T10:11:02Z",
    utilisateurId: MOCK_UTILISATEURS[3].id,
    utilisateurNom: MOCK_UTILISATEURS[3].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[3].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[3].login,
    role: MOCK_UTILISATEURS[3].role,
    typeAction: "DELEGATION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details: "Délégation vers la Sous-Direction des Agréments et Licences.",
    adresseIp: "10.0.2.31",
  },
  {
    id: "aud-006",
    dateHeure: "2026-06-20T11:48:29Z",
    utilisateurId: MOCK_UTILISATEURS[4].id,
    utilisateurNom: MOCK_UTILISATEURS[4].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[4].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[4].login,
    role: MOCK_UTILISATEURS[4].role,
    typeAction: "ASSIGNATION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details: "Assignation au Cadre Traitant pour instruction technique.",
    adresseIp: "10.0.2.45",
  },
  {
    id: "aud-007",
    dateHeure: "2026-06-20T14:05:00Z",
    utilisateurId: MOCK_UTILISATEURS[5].id,
    utilisateurNom: MOCK_UTILISATEURS[5].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[5].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[5].login,
    role: MOCK_UTILISATEURS[5].role,
    typeAction: "INSTRUCTION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details:
      "Instruction technique. Vérification des pièces justificatives : conformes.",
    adresseIp: "10.0.2.67",
  },
  {
    id: "aud-008",
    dateHeure: "2026-06-20T15:30:11Z",
    utilisateurId: MOCK_UTILISATEURS[5].id,
    utilisateurNom: MOCK_UTILISATEURS[5].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[5].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[5].login,
    role: MOCK_UTILISATEURS[5].role,
    typeAction: "PRODUCTION_REPONSE",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details:
      "Rédaction du projet de réponse favorable soumis à validation hiérarchique.",
    adresseIp: "10.0.2.67",
  },
  {
    id: "aud-009",
    dateHeure: "2026-06-20T16:20:58Z",
    utilisateurId: MOCK_UTILISATEURS[2].id,
    utilisateurNom: MOCK_UTILISATEURS[2].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[2].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[2].login,
    role: MOCK_UTILISATEURS[2].role,
    typeAction: "VALIDATION",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details:
      "Validation finale du Ministre. Réponse favorable signée électroniquement.",
    adresseIp: "10.0.1.5",
  },
  {
    id: "aud-010",
    dateHeure: "2026-06-20T17:00:00Z",
    utilisateurId: MOCK_UTILISATEURS[0].id,
    utilisateurNom: MOCK_UTILISATEURS[0].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[0].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[0].login,
    role: MOCK_UTILISATEURS[0].role,
    typeAction: "CLOTURE",
    referenceDossier: MOCK_DOSSIERS_RESUME[0]?.reference ?? "CC-2026-00142",
    dossierId: MOCK_DOSSIERS_RESUME[0]?.id ?? "dos-0001",
    details: "Clôture définitive. Statut final : CLÔTURÉ FAVORABLE.",
    adresseIp: "10.0.1.14",
  },
  // Actions système / admin
  {
    id: "aud-011",
    dateHeure: "2026-06-19T08:00:00Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "CONNEXION",
    referenceDossier: null,
    dossierId: null,
    details: "Connexion administrateur depuis le réseau interne MINPOSTEL.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-012",
    dateHeure: "2026-06-19T08:15:22Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "CREATION_UTILISATEUR",
    referenceDossier: null,
    dossierId: null,
    details:
      "Création du compte utilisateur Chef de Service — Direction des Infrastructures.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-013",
    dateHeure: "2026-06-19T09:40:05Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "REINITIALISATION_MDP",
    referenceDossier: null,
    dossierId: null,
    details: "Réinitialisation du mot de passe d'un directeur suite à demande.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-014",
    dateHeure: "2026-06-19T14:22:11Z",
    utilisateurId: MOCK_UTILISATEURS[3].id,
    utilisateurNom: MOCK_UTILISATEURS[3].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[3].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[3].login,
    role: MOCK_UTILISATEURS[3].role,
    typeAction: "REJET",
    referenceDossier: MOCK_DOSSIERS_RESUME[1]?.reference ?? "CC-2026-00138",
    dossierId: MOCK_DOSSIERS_RESUME[1]?.id ?? "dos-0002",
    details: "Rejet : pièces insuffisantes. Motif notifié à l'usager.",
    adresseIp: "10.0.2.31",
  },
  {
    id: "aud-015",
    dateHeure: "2026-06-18T11:00:00Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "EXPORT_DONNEES",
    referenceDossier: null,
    dossierId: null,
    details: "Export Excel du registre des dossiers — période : mai 2026.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-016",
    dateHeure: "2026-06-17T16:05:44Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "PARAMETRAGE_SYSTEME",
    referenceDossier: null,
    dossierId: null,
    details:
      "Modification du délai de traitement par défaut : 30 jours → 21 jours ouvrables.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-017",
    dateHeure: "2026-06-17T10:20:00Z",
    utilisateurId: MOCK_UTILISATEURS[4].id,
    utilisateurNom: MOCK_UTILISATEURS[4].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[4].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[4].login,
    role: MOCK_UTILISATEURS[4].role,
    typeAction: "ARCHIVAGE",
    referenceDossier: MOCK_DOSSIERS_RESUME[2]?.reference ?? "CC-2025-00987",
    dossierId: MOCK_DOSSIERS_RESUME[2]?.id ?? "dos-0003",
    details: "Archivage du dossier clôturé depuis plus de 6 mois.",
    adresseIp: "10.0.2.45",
  },
  {
    id: "aud-018",
    dateHeure: "2026-06-16T09:00:00Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "SUSPENSION_COMPTE",
    referenceDossier: null,
    dossierId: null,
    details: "Suspension du compte suite à 5 tentatives de connexion échouées.",
    adresseIp: "10.0.0.1",
  },
  {
    id: "aud-019",
    dateHeure: "2026-06-15T14:10:33Z",
    utilisateurId: MOCK_UTILISATEURS[5].id,
    utilisateurNom: MOCK_UTILISATEURS[5].nom,
    utilisateurPrenom: MOCK_UTILISATEURS[5].prenom,
    utilisateurLogin: MOCK_UTILISATEURS[5].login,
    role: MOCK_UTILISATEURS[5].role,
    typeAction: "INSTRUCTION",
    referenceDossier: MOCK_DOSSIERS_RESUME[3]?.reference ?? "CC-2026-00139",
    dossierId: MOCK_DOSSIERS_RESUME[3]?.id ?? "dos-0004",
    details:
      "Instruction en cours. Demande de pièces complémentaires émise à l'usager.",
    adresseIp: "10.0.2.67",
  },
  {
    id: "aud-020",
    dateHeure: "2026-06-14T11:30:00Z",
    utilisateurId: MOCK_UTILISATEURS[6]?.id ?? "usr-admin",
    utilisateurNom: MOCK_UTILISATEURS[6]?.nom ?? "ADMIN",
    utilisateurPrenom: MOCK_UTILISATEURS[6]?.prenom ?? "Système",
    utilisateurLogin: MOCK_UTILISATEURS[6]?.login ?? "admin.ged",
    role: MOCK_UTILISATEURS[6]?.role ?? "ADMIN",
    typeAction: "MODIFICATION_UTILISATEUR",
    referenceDossier: null,
    dossierId: null,
    details:
      "Modification de rôle : SOUS_DIRECTEUR → CADRE_TRAITANT pour un agent DIT.",
    adresseIp: "10.0.0.1",
  },
];

// ── Handler MSW ─────────────────────────────────────────────────────────────

const journalAuditHandlers = [
  // GET */api/v1/journal-audit — liste paginée + filtrable
  http.get("*/api/v1/journal-audit", async ({ request }) => {
    await delay(LATENCE_MOCK);

    const url = new URL(request.url);
    const params = url.searchParams;
    const page = parseInt(params.get("page") ?? "0", 10);
    const pageSize = parseInt(params.get("pageSize") ?? "20", 10);
    const recherche = params.get("recherche")?.toLowerCase() ?? "";
    const typeAction = params.get("typeAction") ?? "";
    const dateDebut = params.get("dateDebut") ?? "";
    const dateFin = params.get("dateFin") ?? "";

    // Filtrage
    let resultats = [...MOCK_JOURNAL_AUDIT];

    if (recherche) {
      resultats = resultats.filter((e) =>
        [
          e.utilisateurNom,
          e.utilisateurPrenom,
          e.utilisateurLogin,
          e.referenceDossier ?? "",
          e.details,
        ]
          .join(" ")
          .toLowerCase()
          .includes(recherche),
      );
    }

    if (typeAction) {
      resultats = resultats.filter((e) => e.typeAction === typeAction);
    }

    if (dateDebut) {
      const ts = new Date(dateDebut).getTime();
      resultats = resultats.filter(
        (e) => new Date(e.dateHeure).getTime() >= ts,
      );
    }

    if (dateFin) {
      const finJournee = new Date(dateFin);
      finJournee.setHours(23, 59, 59, 999);
      resultats = resultats.filter(
        (e) => new Date(e.dateHeure).getTime() <= finJournee.getTime(),
      );
    }

    // Tri : plus récent en premier
    resultats.sort(
      (a, b) =>
        new Date(b.dateHeure).getTime() - new Date(a.dateHeure).getTime(),
    );

    // Pagination
    const totalElements = resultats.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
    const items = resultats.slice(page * pageSize, (page + 1) * pageSize);

    return ok({ items, totalElements, totalPages, page, pageSize });
  }),

  // GET */api/v1/journal-audit/export — stub (retourne CSV)
  http.get("*/api/v1/journal-audit/export", async () => {
    await delay(LATENCE_MOCK);
    const csv =
      "id;dateHeure;utilisateur;role;typeAction;referenceDossier;details\n" +
      MOCK_JOURNAL_AUDIT.map((e) =>
        [
          e.id,
          e.dateHeure,
          `${e.utilisateurPrenom} ${e.utilisateurNom}`,
          e.role,
          e.typeAction,
          e.referenceDossier ?? "",
          `"${e.details.replace(/"/g, '""')}"`,
        ].join(";"),
      ).join("\n");

    return new HttpResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=journal-audit.csv",
      },
    });
  }),
];


// ----------------------------------------------------------
// Handlers corrections
// ----------------------------------------------------------

// ----------------------------------------------------------
// Export de tous les handlers
// ----------------------------------------------------------

export const handlers = [
  ...authHandlers,
  ...dossiersHandlers,
  ...utilisateursHandlers, // ← AJOUTER ICI
  ...usagersHandlers,
  ...directionsHandlers,
  ...notificationsHandlers,
  ...statistiquesHandlers,
  ...suiviTerrainHandlers,
  ...analyseReponsesHandlers,
  ...journalAuditHandlers,
  ...correctionsHandlers
];
