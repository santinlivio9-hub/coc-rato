# Rato Fort : règles du projet

Village à faire grandir et pillages, PWA iPhone, en français, hors ligne, sans compte. Univers de Rato Track. Plan et décisions : `PLAN.md`.

## Commandes
- `npm run dev` : développement
- `npm run verifier` : types, lint, tests unitaires (dont la simulation de la progression et l'équilibrage des pillages)
- `npm run build`, puis `npm run e2e` : tests Playwright sur la version construite
- `npm run captures` : tous les écrans, en paysage et sur un téléphone tenu debout, clair et sombre, dans `captures/` (build d'abord)
- `npm run fluidite` : appels de dessin, triangles et temps par image avec le village le plus lourd (build d'abord)
- `npm run hors-ligne` : coupe le réseau et ouvre les écrans, garde-robe comprise (build d'abord)
- `npm run gens` : refait les personnages 3D du village (`public/gens/`) à partir de `src/mascotte/` et `src/catalogue/allures.ts`, puis `npm run portraits` pour leurs images
- `npm run vignettes` : refait les images de bâtiments (`public/vignettes/`) après un changement de `rendu/batiments.ts`
- `npm run affiche` : refait l'image de l'écran de chargement (`public/images/chargement.webp`, build d'abord)
- `npm run icones` : refait les icônes de l'appli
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
- Toujours en paysage (choix de Livio, dont le téléphone est verrouillé debout) : tenu debout, le jeu pivote en CSS. Donc jamais de `vw`, `vh`, `env()` ni de variante `sm:`/`landscape:` : prendre `--l`, `--h`, `--sh`, `--sd`, `--sb`, `--sg`. Un doigt ou un `getBoundingClientRect` passe par `rendu/ecran.ts`. Tout ce qui s'ouvre au-dessus de la page (dialogue, popover) pivote par son propre bloc en bas de `styles.css`.
- Écran de chargement dans `index.html`, barre poussée par `ui/chargement.ts`, phrases dans `catalogue/astuces.ts`.
- Style Braise de Rato Track, couleurs par les variables de `styles.css`, contraste AA.
- Verre flou seulement pour ce qui flotte sur le terrain. Au plus 6 éléments posés dessus. Zones tactiles de 48 px.
- Écrans aérés : une page par sujet (`Panneau plein`), cartes dans une `.etagere`, onglets dans l'en-tête. Tout doit tenir dans 844 × 390.
- Jamais d'information par la couleur seule. Pas d'emoji. Animations coupées par « réduire les animations ».
- Textes : on se moque de la flemme et des excuses, jamais du physique ni du poids.
- Dessins, sons, noms et textes originaux. Rien de Supercell, aucune marque.

## Limites
- Rato Track (`basic-app`) : lecture seule.
- Noms figés, car l'adresse est partagée avec Rato Track : base Dexie `rato-fort`, clés `rato-fort-*`, cache `rato-fort`.
- Mise en ligne à chaque phase finie : accord permanent de Livio (action « Vérifier et publier » sur `main`). Dépense, compte ou service : lui demander.
