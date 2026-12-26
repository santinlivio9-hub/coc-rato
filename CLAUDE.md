# Rato Fort : règles du projet

Jeu de base et de raids, PWA iPhone, en français, hors ligne, sans compte. Univers de Rato Track. Plan et décisions : `PLAN.md`.

## Commandes
- `npm run dev` : développement
- `npm run verifier` : types, lint, tests unitaires (dont la simulation des 22 jours et l'équilibrage des raids)
- `npm run build`, puis `npm run e2e` : tests Playwright sur la version construite
- `npm run captures` : tous les écrans, paysage et portrait, clair et sombre, dans `captures/` (build d'abord)
- `npm run fluidite` : appels de dessin, triangles et temps par image avec la base la plus lourde (build d'abord)
- `npm run planches` : refait les planches de personnages (`public/planches/`) à partir de `src/mascotte/` et `atelier/mascottes/`
- `npm run vignettes` : refait les images de bâtiments (`public/vignettes/`) après un changement de `rendu/batiments.ts`
- `npm run pieces` : choisit les pièces 3D des deux héros (`public/mascottes/`)
- `npm run icones` : refait les icônes de l'appli
- `npm run equilibre` : chiffres détaillés des raids par niveau de Grande Salle

## Conventions
- Code, fichiers et textes en français, sans accents dans les identifiants.
- `src/domaine/` : calculs purs, testés, sans React, base ni 3D. `src/catalogue/` : toutes les valeurs du jeu, jamais dans les écrans. `src/db/` : seul endroit qui écrit. `src/rendu/` : seul endroit qui connaît `three`.
- Un temps = un horodatage en temps de jeu (`partie.t`, voir `domaine/temps.ts`). Jamais de compteur, jamais `Date.now()` dans le domaine.
- Schéma Dexie jamais modifié en place : nouvelle `version(n)`. Format de partie : `VERSION_PARTIE` et une migration dans `domaine/migrations.ts`, avec son test.
- Un bouton visible fonctionne.

## Combat
- `src/domaine/combat/` est déterministe : pas fixe de 1/20 s, hasard à graine, et seulement `+ - * /` et `Math.sqrt` (pas de `sin`, `hypot`, `pow` : ils varient d'un navigateur à l'autre).
- Un combat se garde en graine + actions. Tout changement qui modifie un résultat augmente `VERSION_COMBAT` : les anciens combats ne se revoient plus, au lieu de mentir.
- Équilibrage vérifié par `equilibre.test.ts`. S'il échoue, on corrige le catalogue, pas le test. Pareil pour `simulation.test.ts`.

## Rendu
- Un seul moteur WebGL (`rendu/moteur.ts`). Bâtiment : 1 500 triangles au plus, groupé par instances. 80 appels de dessin au plus.
- Pas de personnage 3D sur le terrain : des planches. La vraie 3D ne sert qu'à la fiche des héros, un personnage à la fois.
- Dessiner seulement si quelque chose bouge ; couper quand la page est cachée.

## Interface
- Paysage d'abord (choix de Livio), le portrait marche aussi. Style Braise de Rato Track, couleurs par les variables de `styles.css`, contraste AA.
- Verre flou seulement pour ce qui flotte sur le terrain. Au plus 6 éléments posés dessus. Zones tactiles de 48 px.
- Jamais d'information par la couleur seule. Pas d'emoji. Animations coupées par « réduire les animations ».
- Textes : on se moque de la flemme et des excuses, jamais du physique ni du poids.
- Dessins, sons, noms et textes originaux. Rien de Supercell, aucune marque.

## Limites
- Rato Track (`basic-app`) : lecture seule.
- Noms figés, car l'adresse est partagée avec Rato Track : base Dexie `rato-fort`, clés `rato-fort-*`, cache `rato-fort`.
- Premier envoi sur GitHub, mise en ligne, dépense, compte ou service : demander à Livio.
