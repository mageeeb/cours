# CourseOS 🎓

Plateforme de cours interactive pour Nanouchka — Next.js 15 + Supabase + Claude AI

## Stack technique

- **Next.js 15** (App Router, TypeScript)
- **Supabase** (Auth + PostgreSQL + Row Level Security)
- **Anthropic Claude** (assistant IA intégré)
- **Tailwind CSS** (thème cyberpunk/neon)
- **Sonner** (toasts)

---

## 🚀 Installation

### 1. Cloner et installer les dépendances

```bash
git clone <ton-repo>
cd courseos
npm install
```

### 2. Configurer Supabase

1. Crée un projet sur [supabase.com](https://supabase.com)
2. Va dans **SQL Editor** et exécute le fichier `supabase-schema.sql`
3. Récupère tes clés dans **Settings → API**

### 3. Variables d'environnement

Copie `.env.local` et remplis les valeurs :

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ANTHROPIC_API_KEY=sk-ant-...
```

### 4. Créer ton compte admin

1. Lance l'app : `npm run dev`
2. Va sur `/auth/login`
3. **Inscris-toi avec `nanouchkaly@yahoo.fr`** — le trigger SQL t'attribue automatiquement le rôle `admin`

> ⚠️ Si tu t'inscris via Supabase Dashboard directement, le trigger handle_new_user s'exécute automatiquement.

### 5. Lancer en dev

```bash
npm run dev
# → http://localhost:3000
```

---

## 📁 Structure du projet

```
src/
├── app/
│   ├── admin/                  # Espace admin (toi)
│   │   ├── page.tsx            # Dashboard
│   │   ├── courses/            # Liste + éditeur de cours
│   │   │   ├── new/            # Créer un cours
│   │   │   └── [id]/           # Éditeur de cours
│   │   └── students/           # Gestion des étudiants
│   ├── student/                # Espace étudiant
│   │   ├── page.tsx            # Liste des cours
│   │   └── courses/[id]/       # Visionneuse de cours
│   ├── auth/login/             # Page de connexion
│   └── api/
│       ├── ai/chat/            # API Claude chat assistant
│       ├── ai/generate-course-meta/  # Génération auto métadonnées
│       └── students/           # CRUD comptes étudiants
├── components/
│   ├── admin/
│   │   ├── AdminNav.tsx        # Navigation admin
│   │   ├── CourseEditorClient.tsx  # Éditeur complet
│   │   ├── SlideList.tsx       # Liste slides (drag & drop)
│   │   ├── SlideEditor.tsx     # Éditeur de slide
│   │   ├── AiAssistant.tsx     # Panel assistant Claude
│   │   ├── CourseSettings.tsx  # Paramètres cours
│   │   ├── PresentationMode.tsx # Mode présentation fullscreen
│   │   └── StudentsClient.tsx  # Gestion étudiants
│   └── student/
│       ├── StudentNav.tsx
│       └── StudentCourseViewer.tsx  # Visionneuse avec tracking
├── lib/
│   ├── supabase/               # Clients (browser, server, admin)
│   └── utils.ts
└── types/index.ts              # Types TypeScript
```

---

## ✨ Fonctionnalités

### Espace Admin (toi)

| Feature | Description |
|--------|-------------|
| 📊 Dashboard | Stats en temps réel, accès rapide |
| 📝 Éditeur de cours | CRUD complet avec 6 types de slides |
| 🤖 Assistant Claude | Panel IA intégré dans l'éditeur |
| 🎮 Mode présentation | Fullscreen, navigation clavier ← → |
| 👩‍🎓 Gestion étudiants | Créer des comptes, donner accès aux cours |
| 🎨 Personnalisation | Couleurs, niveaux, durées, tags |

### Types de slides

| Type | Contenu |
|------|---------|
| `title` | Slide d'intro avec overline, sous-titre, méta-infos |
| `concept` | Corps de texte + points clés avec icônes |
| `code` | Bloc de code coloré avec filename + note |
| `exercise` | Étapes interactives checkables + tip |
| `resource` | Grille de liens/ressources |
| `quote` | Citation avec auteur |

### Assistant IA Claude

L'assistant dans l'éditeur peut :
- **Générer des slides complètes** à partir d'une description
- **Améliorer** le contenu existant
- **Créer des exercices** progressifs
- **Suggérer des exemples** de code commentés
- **Reformuler** des explications

Actions rapides disponibles :
- Améliorer cette slide
- Slide concept sur ce sujet
- Slide code d'exemple
- Exercice pratique

### Espace Étudiant

| Feature | Description |
|--------|-------------|
| 📚 Catalogue | Liste des cours auxquels ils ont accès |
| 📖 Visionneuse | Navigation slide par slide |
| ✅ Suivi progression | Checkboxes exercices, % de complétion |
| 💾 Reprise auto | Reprend où ils en étaient |

---

## 🗄️ Schéma base de données

```
profiles         — Utilisateurs (admin + étudiants)
courses          — Cours avec métadonnées
slides           — Slides d'un cours (JSONB content)
enrollments      — Accès étudiant → cours + progression
slide_views      — Tracking des slides vues
```

RLS activé sur toutes les tables :
- Admin : accès total
- Étudiant : voit uniquement ses cours publiés

---

## 🔧 Déploiement (Vercel)

```bash
# 1. Push sur GitHub
git add . && git commit -m "init courseos" && git push

# 2. Import sur vercel.com
# 3. Ajouter les env vars dans Vercel Dashboard
# 4. Deploy !
```

Compatible aussi avec ton VPS Hetzner via Docker si tu veux.

---

## 📝 Workflow recommandé

1. **Créer un cours** → remplir titre + sujet → laisser l'IA générer la description
2. **Ajouter des slides** → utiliser l'assistant Claude pour générer le contenu
3. **Affiner** → éditer manuellement dans l'éditeur
4. **Ajouter des notes formateur** → privées, visibles seulement en mode présentation
5. **Créer les comptes étudiants** → onglet Étudiants
6. **Donner l'accès** → dans l'éditeur du cours, onglet étudiants → cocher
7. **Publier** → bouton PUBLIER en haut de l'éditeur
8. **Présenter** → bouton PRÉSENTER → mode fullscreen + notes

---

## 🆘 Troubleshooting

**"invalid claim: missing sub claim"** → Vide les cookies du navigateur

**Trigger SQL ne s'exécute pas** → Vérifie que le trigger `on_auth_user_created` est bien créé dans Supabase

**API Claude ne répond pas** → Vérifie `ANTHROPIC_API_KEY` dans `.env.local`

**RLS bloque les requêtes** → Vérifie que ton profil a bien `role = 'admin'` dans la table `profiles`
