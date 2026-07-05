# GED-MINPOSTEL — Frontend

Application de Gestion Électronique de Documents  
**Ministère des Postes et Télécommunications du Cameroun**

---

## Démarrage rapide

### Prérequis
- Node.js ≥ 18.17
- npm ≥ 9

### Installation

```bash
npm install

# Initialiser le Service Worker MSW (une seule fois)
npm run msw:init
```

### Configuration

```bash
cp .env.local.example .env.local
```

Ouvrir `.env.local` et choisir le mode de fonctionnement.

### Lancer en développement

```bash
npm run dev
# → http://localhost:3000
```

---

## Basculer entre données mockées et API réelle

Le switch se fait dans **`.env.local`**, une seule variable suffit :

| Variable | Valeur | Comportement |
|---|---|---|
| `NEXT_PUBLIC_USE_MOCK_API` | `true` | MSW intercepte toutes les requêtes HTTP — aucun backend requis |
| `NEXT_PUBLIC_USE_MOCK_API` | `false` | Les requêtes partent vers `NEXT_PUBLIC_API_BASE_URL` (Spring Boot) |

Après modification, relancer `npm run dev`.

**En mode mock**, un panneau de comptes de test apparaît sur la page de connexion.

---

## Architecture

```
ged-minpostel-frontend/
│
├── app/                          # Next.js App Router
│   ├── (auth)/login/             # Page de connexion (route publique)
│   ├── (dashboard)/              # Pages internes (protégées)
│   │   ├── layout.tsx            # Layout avec Sidebar + Header
│   │   ├── tableau-de-bord/      # Dashboard KPI
│   │   ├── dossiers/             # Liste + détail des dossiers
│   │   ├── usagers/              # Référentiel usagers
│   │   ├── corrections/          # Module collaboration
│   │   ├── suivi-beneficiaires/  # Suivi terrain
│   │   ├── analyse-reponses/     # Analyse §3.8
│   │   └── statistiques/         # Tableaux de bord stats
│   ├── layout.tsx                # Root layout (Providers)
│   └── globals.css               # Tokens CSS MINPOSTEL
│
├── components/
│   ├── layout/                   # Sidebar, Header, PageWrapper
│   ├── shared/                   # Providers, composants partagés
│   ├── dossiers/                 # Composants spécifiques aux dossiers
│   ├── workflow/                 # Visualisation circuit documentaire
│   └── statistiques/             # Graphiques et tableaux de bord
│
├── lib/
│   ├── api/client.ts             # Axios + switch mock/API
│   ├── auth/permissions.ts       # Matrice RBAC (Annexe A du CDC)
│   ├── constants/                # Rôles, statuts, routes, workflow
│   ├── hooks/                    # useAuth, usePermissions
│   ├── mock/                     # Données et handlers MSW
│   ├── stores/                   # Zustand (auth, notifications, UI)
│   ├── types/                    # Types TypeScript globaux
│   └── utils/                    # cn, formatters
│
├── middleware.ts                 # Protection des routes Next.js
├── tailwind.config.ts            # Tokens Tailwind MINPOSTEL
└── .env.local.example            # Template variables d'environnement
```

---

## Charte graphique

| Token | Valeur | Usage |
|---|---|---|
| `cm-vert` | `#007A5E` | Actions positives, succès, Cameroun |
| `cm-rouge` | `#CE1126` | Erreurs, rejets, danger |
| `cm-jaune` | `#FCD116` | Alertes, avertissements, délais |
| `minpostel-navy` | `#0D2B5E` | Fond sidebar, titres principaux |
| `minpostel-blue` | `#1A4A8A` | Liens, éléments actifs |

Polices :
- **Display** : Playfair Display (titres institutionnels h1, h2)
- **Body** : Source Sans 3 (texte courant)
- **Mono** : JetBrains Mono (numéros de référence, codes)

---

## Rôles et comptes de test (mode mock)

| Login | Mot de passe | Rôle |
|---|---|---|
| `admin` | `admin123` | Administrateur |
| `s.mvondo` | `courrier123` | Agent Courrier Central |
| `mc.biyong` | `secmin123` | Secrétaire du Ministre |
| `ministre` | `ministre123` | Ministre |
| `jp.obama` | `sg123` | Secrétaire Général |
| `jb.owona` | `dir123` | Directeur DRP |
| `b.ekani` | `ssdir123` | Sous-Directeur |
| `p.nguema` | `chefsvc123` | Chef de Service |
| `r.talla` | `cadre123` | Cadre Traitant |

---

## Phases de développement

- [x] **Phase 1** — Fondations (types, constantes, auth, layout, mock API)
- [ ] **Phase 2** — Enregistrement Courrier Central (formulaire + récépissé)
- [ ] **Phase 3** — Circuit documentaire (workflow, actions, timeline)
- [ ] **Phase 4** — Production de réponses (éditeur riche, validation hiérarchique)
- [ ] **Phase 5** — Statistiques et tableaux de bord
- [ ] **Phase 6** — Module Corrections (collaboration §3.7)
- [ ] **Phase 7** — Analyse des réponses (§3.8) + Suivi terrain

---

*Document technique — MINPOSTEL Cameroun — 2026*