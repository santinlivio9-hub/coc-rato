# Rato Fort : plan

- [x] **0. Préparation** : Rato Track lu (dépôt `basic-app`, lecture seule), skills copiés, règles écrites
- [x] **1. Le terrain** : grille 28 × 28, caméra, pose, déplacement, sauvegarde, 4 bâtiments, mesure de fluidité
- [x] **2. L'économie** : tous les bâtiments, ouvriers, chantiers, temps hors ligne, simulation des 22 jours
- [x] **3. Le combat** : moteur à graine, 4 équipiers, 4 défenses, murs, une base ennemie, revoir un combat
- [x] **4. Le contenu** : 8 équipiers, 2 héros, 2 aides, 24 bases, raids libres, attaques de La Flemme
- [x] **5. La finition** : guidage, succès, sons, effets, clair et sombre, accessibilité, installation
- Plus tard, pas commencé : combats entre amis, clans, bonus Rato Track

## Décisions
- **Paysage d'abord** (demandé en tête du prompt, l'emporte sur « portrait d'abord ») ; le portrait marche aussi.
- Temps de jeu à part (`partie.t`) : il avance de l'écart entre deux lectures de l'horloge, jamais en arrière.
- Bâtiments sculptés par le code et groupés par instances ; personnages en planches d'images, 8 directions.
- **Équipiers** : les personnages de Rato Track, rhabillés avec leur garde-robe. Marche, coup et chute créés ici, l'original n'en avait pas.
- **Murs** : posés gratuitement au niveau 1, sans ouvrier ni attente. Seules les améliorations se paient.
- **Producteurs** : ils continuent à produire pendant leur chantier, à l'ancien rythme.
- **Grande Salle** : sa réserve suffit toujours au prochain achat, sinon la partie se bloquerait. Les dépôts servent à épargner plus.
- **Places de l'équipe** : barème par rang de vestiaire, pour tomber juste sur 20, 25, 40, 50, 75, 90.
- **Appui long** sur un bâtiment : il se soulève et suit le doigt ; rien n'est posé sans « Poser ici ». En « Aménager », rien ne bouge pour de vrai avant « Garder ».
- **Cadence** : 30 images par seconde quand la base vit seule, 60 dès qu'on touche ou en combat. Si le téléphone peine, l'image devient moins fine plutôt que saccadée.
- **Mesure de fluidité** : voir `npm run fluidite`. Ici la carte graphique est simulée, seuls les appels de dessin et le temps processeur comptent.
- **Combat** : 20 pas par seconde, graine + actions. `VERSION_COMBAT` augmente dès qu'un résultat change : un vieux combat ne se revoit plus, au lieu de mentir.
- **Repérage** : partir avant d'avoir posé quelqu'un ne coûte rien. Les équipiers posés ne reviennent pas, les autres si.
- **Fermer l'appli en plein raid** : le raid n'a pas eu lieu, l'équipe est intacte.
- **Campagne** : 24 bases écrites en une ligne chacune (`catalogue/campagne.ts`). Un test vérifie que rien ne se chevauche, que tout s'atteint et que chaque base est gagnable à la force conseillée. Une base s'ouvre avec un disque sur la précédente. Après trois disques, il ne reste qu'un quart du butin.
- **La Flemme** : elle vient seulement après 4 h d'absence, deux fois par jour au plus, jamais les trois premiers jours. Les deux visites réunies ne prennent pas plus de 10 %. La base est réparée aussitôt.
- **Héros** : leur niveau est celui du Podium. Fiche en vraie 3D, pièces chargées seulement là (`npm run pieces` les choisit).
- **Guidage** : l'étape se lit dans la partie (a récolté, a une défense, a gagné), rien à retenir. « Passer » l'arrête pour de bon.
- **Doigt tenu en raid** : un seul type d'équipier sort à la fois. Le suivant demande un nouvel appui.
- **Médailles** : victoire du jour (3) et 14 succès. Elles ne servent qu'à finir un chantier ou un cours.
- **Mise en ligne** : `.github/workflows/deployer.yml` est prêt, mais ne se lance qu'à la main. Rien ne part sans l'accord de Livio.

## À voir sur un vrai iPhone

Fluidité réelle et chauffe, sons, pincement à deux doigts, bords près de l'encoche en paysage, installation sur l'écran d'accueil.
