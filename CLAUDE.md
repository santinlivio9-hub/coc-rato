# Rato Fort : règles du projet

Village à faire grandir et pillages, PWA iPhone, en français, hors ligne, sans compte. Univers de Rato Track. Plan et décisions : `PLAN.md`.

## Commandes
- `npm run dev` : développement
- `npm run verifier` : types, lint, tests unitaires (dont la simulation de la progression et l'équilibrage des pillages)
- `npm run build`, puis `npm run e2e` : tests Playwright sur la version construite
- `npm run captures` : tous les écrans, avec et sans encoche, clair et sombre, dans `captures/`, et recherche des chevauchements (build d'abord)
- `npm run fluidite` : appels de dessin, triangles et temps par image avec le village le plus lourd (build d'abord)
- `npm run hors-ligne` : coupe le réseau et ouvre les écrans, garde-robe comprise (build d'abord)
- `npm run gens` : refait les personnages 3D du village (`public/gens/`) à partir de `src/mascotte/` et `src/catalogue/allures.ts`, puis `npm run portraits` pour leurs images
- `npm run vignettes` : refait les images de bâtiments (`public/vignettes/`) après un changement de `rendu/batiments.ts`
- `npm run affiche` : refait l'image de l'écran de chargement (`public/images/chargement.webp`, build d'abord)
- `npm run icones` : refait les icônes de l'appli (Rato en armure, photographié en 3D)
- `npm run equilibre` : chiffres détaillés des raids par niveau de Grande Salle

## Conventions
- Code, fichiers et textes en français, sans accents dans les identifiants.
- `src/domaine/` : calculs purs, testés, sans React, base ni 3D. `src/catalogue/` : toutes les valeurs du jeu, jamais dans les écrans. `src/db/` : seul endroit qui écrit. `src/rendu/` : seul endroit qui connaît `three`.
- Un temps = un horodatage en temps de jeu (`partie.t`, voir `domaine/temps.ts`). Jamais de compteur, jamais `Date.now()` dans le domaine.
- Schéma Dexie jamais modifié en place : nouvelle `version(n)`. Format de partie : `VERSION_PARTIE` et une migration dans `domaine/migrations.ts`, avec son test.
- Un bouton visible fonctionne.
- Rendez-vous du jour : valeurs dans `catalogue/jour.ts`, règles dans `domaine/jour.ts`. Rien ne se perd en sautant un jour, rien ne se paie en argent réel, les chances d'un sac sont affichées.

- Saison : une piste par mois (`catalogue/saison.ts`, `domaine/saison.ts`). Les jetons viennent de compteurs déjà tenus, jamais d'un compteur à part.

## Combat
- `src/domaine/combat/` est déterministe : pas fixe de 1/20 s, hasard à graine, et seulement `+ - * /` et `Math.sqrt` (pas de `sin`, `hypot`, `pow` : ils varient d'un navigateur à l'autre).
- Un combat se garde en graine + actions. Tout changement qui modifie un résultat augmente `VERSION_COMBAT` : les anciens combats ne se revoient plus, au lieu de mentir.
- Équilibrage vérifié par `equilibre.test.ts`. S'il échoue, on corrige le catalogue, pas le test. Pareil pour `simulation.test.ts`.

## Rendu
- Un seul moteur WebGL (`rendu/moteur.ts`). Bâtiment : 1 500 triangles au plus, groupé par instances. 80 appels de dessin au plus.
- Personnages du terrain : en 3D légère (3 000 triangles, 5 000 pour Livio et Rato), groupés par allure dans `rendu/gens.ts`. La mascotte complète ne sert qu'aux fiches et au vestiaire, une à la fois.
- Le terrain fait `TAILLE` cases chez soi et `CHAMP` en combat : passer `cote` à `Terrain`.
- Garde-robe : vêtements dans `mascotte/garderobe.ts`, prix et raretés dans `catalogue/garde.ts`, règles dans `domaine/garde.ts`. Une pièce 3D ajoutée va dans `public/mascottes/`.
- Niveaux 7-8 en émeraude, 9-10 en violet : `AGES` et `parure()` de `rendu/batiments.ts`, dans la limite des 1 500 triangles.
- Dessiner seulement si quelque chose bouge ; couper quand la page est cachée ou couverte par un panneau.

## Interface
- Vrai paysage, jamais de rotation en CSS (refusée par Livio). Debout, `#tourne` (`index.html`) demande de tourner le téléphone et le jeu se met en pause (`debout()` de `rendu/ecran.ts`). iOS n'autorise pas une appli web à forcer le sens. Tailles et marges : `--l`, `--h`, `--sh`, `--sd`, `--sb`, `--sg`, jamais `vw`, `vh` ni `env()`.
- Menus : une seule liste, `ui/rubriques.ts` (Piller, Cadeaux, Habitants, Commerce, Construire, Réglages et leurs pages). La barre du village et la colonne des fenêtres la lisent toutes les deux : mêmes noms, mêmes images, même ordre. Une page = une adresse. Une nouvelle page s'ajoute là, pas ailleurs.
- Tutoriel obligatoire : phrases dans `catalogue/tuto.ts`, règles dans `domaine/tuto.ts`, écran `ecrans/Tuto.tsx`. Ce qu'il montre porte `data-tuto` ou `data-guide` : ne pas les retirer. `e2e/tuto.spec.ts` le joue en entier.
- Écran de chargement dans `index.html`, barre poussée par `ui/chargement.ts`, phrases dans `catalogue/astuces.ts`.
- Style Braise de Rato Track, couleurs par les variables de `styles.css`, contraste AA.
- Verre flou seulement pour ce qui flotte sur le terrain. Au plus 6 éléments posés dessus. Boutons petits (34 à 40 px, texte de 12 à 14 px, choix de Livio), mais zone tactile de 48 px par `.cible`.
- Fenêtres : `ui/Panneau.tsx`, un sujet par page, cartes dans `.etagere` ou `.deux`, choix propres à la page dans `rayons`. Tout doit tenir dans 740 × 360. `npm run captures` signale ce qui dépasse, se coupe ou se chevauche : zéro ligne « À REVOIR ».
- Jamais d'information par la couleur seule. Pas d'emoji. Animations coupées par « réduire les animations ».
- Textes : on se moque de la flemme et des excuses, jamais du physique ni du poids.
- Dessins, sons, noms et textes originaux. Rien de Supercell, aucune marque.

## Limites
- Rato Track (`basic-app`) : lecture seule.
- Noms figés, car l'adresse est partagée avec Rato Track : base Dexie `rato-fort`, clés `rato-fort-*`, cache `rato-fort`.
- Mise en ligne à chaque phase finie : accord permanent de Livio (action « Vérifier et publier » sur `main`). Dépense, compte ou service : lui demander.
