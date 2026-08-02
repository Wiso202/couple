# Complices — Jeux à deux

Site statique (HTML/CSS/JS + Bootstrap) hébergeable sur **Vercel**, données et temps réel via **Supabase**.

## 1. Configurer Supabase

1. Crée un projet sur [supabase.com](https://supabase.com).
2. Va dans **Authentication > Providers** et active **Anonymous Sign-Ins**.
3. Va dans **SQL Editor**, colle le contenu de `supabase/schema.sql` et exécute-le.
4. Va dans **Project Settings > API**, récupère :
   - `Project URL`
   - `anon public key`
5. Ouvre `js/supabase-client.js` et remplace :
   ```js
   const SUPABASE_URL = "https://TON-PROJET.supabase.co";
   const SUPABASE_ANON_KEY = "TON-ANON-KEY";
   ```

## 2. Tester en local

Comme c'est un site 100% statique, il suffit de le servir avec n'importe quel serveur simple :

```bash
cd couple-games
npx serve .
# ou
python3 -m http.server 5500
```

Ouvre `http://localhost:5500`.

## 3. Déployer sur Vercel

**Option A — via CLI :**
```bash
npm i -g vercel
cd couple-games
vercel
```

**Option B — via GitHub :**
1. Pousse ce dossier dans un repo GitHub.
2. Sur [vercel.com](https://vercel.com), clique "Add New Project", importe le repo.
3. Aucune commande de build n'est nécessaire (site statique) — laisse les champs par défaut.
4. Déploie.

## 4. Utilisation

1. Un des deux joueurs va sur le site, clique **Créer** une salle → obtient un code à 6 caractères.
2. Il partage le code (message, appel...) à sa partenaire.
3. Elle va sur le site, entre le code dans **Rejoindre**.
4. Les jeux débloqués apparaissent pour les deux, synchronisés via Supabase.

## Structure du projet

```
couple-games/
├── index.html              # Accueil / lobby (création & jonction de salle)
├── css/style.css            # Design system (couleurs, typo, composants)
├── js/
│   ├── supabase-client.js   # Config Supabase + gestion des salles
│   └── lobby.js              # Logique de la page d'accueil
├── games/
│   ├── roue/                 # 🎡 Roue du Désir — jouable
│   ├── quiz/                  # 💫 Compatibilité & Fantasmes — jouable
│   ├── labyrinthe/            # 🗝️ Labyrinthe Complice — scaffold + plan
│   ├── kart/                  # 🏎️ Mini Kart — scaffold + plan
│   └── catch/                 # 🥊 Catch 2D — scaffold + plan
├── supabase/schema.sql       # Schéma complet (tables + RLS + Realtime)
└── vercel.json
```

## État des jeux

| Jeu | État | Notes |
|---|---|---|
| Sauteur Doré (plateforme) | ✅ Jouable | 6 niveaux thématiques (Prairie, Crépuscule, Glacier, Volcan, Nuit étoilée, Château céleste), difficulté progressive, parallax, particules d'ambiance, ombres portées |
| Roue du Désir | ✅ Jouable | Segments personnalisables, spin synchronisé en temps réel |
| Compatibilité & Fantasmes | ✅ Jouable | Réponses privées via RLS, révélation + % de match |
| Labyrinthe Complice | ✅ Jouable | Labyrinthe généré identiquement des deux côtés (seed partagée), rôle capturé(e)/guide, portes à débloquer en direct |
| Mini Kart | ✅ Jouable | Piste ovale, physique simple, boosts, 3 tours, karts synchronisés en temps réel, classement par salle |
| Catch 2D | ✅ Jouable | Choix simultané attaque/parade/spécial, résolution façon pierre-papier-ciseaux, barres de vie synchronisées |

**Important — si tu avais déjà exécuté `schema.sql` une première fois** avant cette mise à jour, exécute dans l'ordre `supabase/migration_2.sql`, `supabase/migration_3.sql` puis `supabase/migration_4.sql` dans le SQL Editor. Si c'est un premier déploiement, `schema.sql` seul suffit, ignore les migrations.

*Note sur "Sauteur Doré" : c'est un jeu de plateforme 100% original (personnage, décor, ennemis et nom propres à ce projet) — je ne peux pas reproduire le personnage Mario ni les visuels Nintendo, qui sont des marques déposées. Les 6 niveaux se débloquent progressivement (le niveau suivant s'ouvre quand le précédent est terminé) ; la progression est enregistrée dans le navigateur de chaque joueur.*

## Sécurité / vie privée

- Chaque joueur a un id anonyme stable (Supabase Anonymous Auth), pas de mot de passe à gérer.
- Les réponses du Quiz Miroir sont protégées par **Row Level Security** : impossible de voir la réponse du partenaire avant d'avoir soi-même répondu à la même question.
- N'importe qui connaissant le code à 6 caractères peut rejoindre une salle — c'est volontaire (facile à partager), mais évite de le publier publiquement si tu veux garder la salle privée à vous deux.
