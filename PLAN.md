# Rato Fort : plan

Un village à faire grandir (style tycoon), des voisins à piller. Personne n'attaque chez toi.

- [x] **Version 1** : base, défenses, murs et raids. Remplacée, à la demande de Livio.
- [x] **Phase 1, le village** : ressources, ateliers, boutique, commandes, marché, habitants, bonheur, terrain à acheter, missions, pillage de 7 voisins et 24 villages, personnages en 3D
- [x] **Phase 2, la garde-robe** : tous les vêtements de Rato Track, pour les 20 personnages, couleurs et texte au choix, photos, tenues gardées, visibles dans le village et en pillage
- [x] **Phase 3, un jeu de plusieurs mois** : niveaux 7 à 10, piscine et stade, carnet de présence, trois séances par jour, semaine, sacs de sport, promos du jour, carrière, Tournée, étoiles
- [x] **Phase 4, la finition** : objets 3D à la place des pictogrammes du menu et de la barre, icône de l'appli, détails
- Plus tard, pas commencé : combats entre amis, clans, bonus Rato Track
- [x] **Phase 6, retours de Livio sur iPhone** : vrai paysage, tutoriel obligatoire, tout en plus petit, menus rangés en six rubriques, icône en armure

Chaque phase finit par une mise en ligne (accord permanent de Livio : « Mets en ligne à chaque phase »).

## Décisions
- **Pas de défense obligatoire ni de remparts** : chez soi, on ne perd rien. Les défenses n'existent que chez La Flemme et les voisins.
- **Durée** : un joueur parfait (quatre passages par jour, tout pris) arrive au bout de la Grande Salle 10 en 100 jours environ ; `simulation.test.ts` impose 90 à 150. Avant, c'était 23 jours : la cible a changé parce que Livio veut un jeu très long. Ensuite : carrière sans plafond, Tournée sans dernier étage, étoiles.
- **Rendez-vous** (`catalogue/jour.ts`, `domaine/jour.ts`) : un jour manqué ne remet rien à zéro. Ce qui est gagné mais pas pris se range tout seul le lendemain. Quinze séances sur vingt et une suffisent pour la semaine. Une horloge reculée ne redonne rien.
- **Sacs de sport** : jamais achetables en argent réel, chances affichées, jamais un vêtement déjà possédé.
- **Images des menus** : sculptées comme les biens (`rendu/biens.ts`) et rangées dans `biens.webp` ; `npm run vignettes -- biens` après un changement.
- **La Tournée** : un étage perdu se rejoue à l'identique, un étage gagné ne se refait pas.
- **Rien n'expire** : ni mission, ni commande. L'évènement du jour ne donne que des bonus.
- **Paysage** : le jeu ne se couche plus en CSS (barre d'état de travers, zones sûres fausses). Debout, il demande de tourner le téléphone. iOS ne laisse pas une appli web ignorer la rotation verrouillée : seule une appli native le pourrait.
- **Menus** : six rubriques, les mêmes sur le village et dans les fenêtres. Le bouton Menu a disparu, « Mes bâtiments » et « Aménager » sont dans Construire.
- **Tutoriel** : treize étapes, on fait chaque geste pour de vrai et rien d'autre ne répond. Il reprend où il s'est arrêté, se revoit depuis les Réglages, et une étape impossible peut se passer. Les parties de moins de trois missions le voient aussi.
- **Village aéré** : terrain de 42 × 42 cases, 36 parcelles de 7 × 7. La place proposée garde une case libre autour de chaque bâtiment. Les combats restent sur 28 × 28.
- **Personnages en vraie 3D** sur le terrain : les mascottes habillées, refondues en une pièce légère (`npm run gens`), 16 os animés par le processeur graphique, groupées par allure.
- Le terrain ne se dessine plus quand une page le couvre : c'est de la batterie gagnée.
- Temps de jeu à part (`partie.t`) : il avance de l'écart entre deux lectures de l'horloge, jamais en arrière. La production se calcule à la lecture, sans compteur.
- **Producteurs** : ils continuent à produire pendant leur chantier, à l'ancien rythme.
- **Grande Salle** : sa réserve suffit toujours au prochain achat, sinon la partie se bloquerait.
- **Relié à la Grande Salle par un chemin** : 10 % plus vite. « Tout relier » est gratuit.
- **Appui long** : le bâtiment se soulève et suit le doigt ; rien n'est posé sans « Poser ici ». En « Aménager », rien ne bouge pour de vrai avant « Garder ».
- **Cadence** : 30 images par seconde quand le village vit seul, 60 dès qu'on touche ou en combat. Si le téléphone peine, l'image devient moins fine plutôt que saccadée.
- **Combat** : 20 pas par seconde, graine + actions. `VERSION_COMBAT` augmente dès qu'un résultat change.
- **Repérage** : partir avant d'avoir posé quelqu'un ne coûte rien. Les équipiers posés ne reviennent pas, les autres si.
- **Fermer l'appli en plein pillage** : il n'a pas eu lieu, l'équipe est intacte.
- **Voisins** : leurs réserves se refont avec le temps, leur village se rebâtit autrement. **Campagne** : un village s'ouvre avec un disque sur le précédent ; six villages libérés donnent le trophée du quartier.
- **Bobines** : elles se gagnent partout (chantier, mission, commande, pillage, succès) et ouvrent 191 vêtements et décors. Coiffures, teintures, barbes et basiques sont à tout le monde. Tout s'essaie avant.
- **Changement de tenue** : le personnage du village est refait sur le téléphone (`rendu/tailleur.ts`) et gardé dans la base. La partie ne garde que la tenue : après un import, tout se refait seul.
- **Vêtements hors ligne** : 13 Mo, trop lourds pour la première ouverture. Le jeu les met de côté 20 s après, dans un cache à eux.
- **Anciennes parties** : reprises par `domaine/migrations.ts`. Les murs et les défenses sont remboursés.
- **Mesure de fluidité** : `npm run fluidite`. Ici la carte graphique est simulée : seuls les appels de dessin, les triangles et le temps processeur comptent.

- **Écran de chargement** : sa barre suit de vraies étapes (code, partie, village dessiné). Il ne bloque jamais plus de 12 s.
- **Ramassage** : toucher une bulle vide aussi tous les bâtiments du même bien.
- **Saison** : 30 paliers par mois, 150 jetons chacun, gagnés en jouant. Cinq avantages valent jusqu'à la fin du mois. Pas de piste payante. Un palier atteint se prend quand on veut ; à la fin du mois, ce qui reste se range tout seul.
- **Café** : une heure de moins sur tous les chantiers en cours.
- **Arbres, souches et cartons** : jusqu'à trois repoussent par jour, dix au plus.

## À voir sur un vrai iPhone

Passage de debout à couché (bande vide en bas quand l'appli s'ouvre déjà couchée, défaut connu d'iOS), fluidité réelle et chauffe avec les personnages 3D, sons, pincement à deux doigts, bords près de l'encoche en paysage, installation sur l'écran d'accueil.
