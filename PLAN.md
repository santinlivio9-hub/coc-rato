# Rato Fort : plan

- [x] **0. Préparation** : Rato Track lu (dépôt `basic-app`, lecture seule), skills copiés, règles écrites
- [x] **1. Le terrain** : grille 28 × 28, caméra, pose, déplacement, sauvegarde, 4 bâtiments, mesure de fluidité
- [x] **2. L'économie** : tous les bâtiments, ouvriers, chantiers, temps hors ligne, simulation des 22 jours
- [x] **3. Le combat** : moteur à graine, 4 équipiers, 4 défenses, murs, une base ennemie, revoir un combat
- [ ] **4. Le contenu** : 8 équipiers, 2 héros, 2 aides, 24 bases, raids libres, attaques de La Flemme
- [ ] **5. La finition** : guidage, succès, sons, effets, clair et sombre, accessibilité, installation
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
