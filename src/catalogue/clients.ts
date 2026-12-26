/** Ceux qui passent commande au quai. On se moque de la flemme et des excuses, jamais du physique. */
export interface Client { nom: string; metier: string; mots: string[] }
export const CLIENTS: Client[] = [
  { nom: 'Mado', metier: 'retraitée, première arrivée tous les matins', mots: ['C’est pour mon petit-fils. Il commence lundi, comme tous les lundis.', 'Je passe à six heures. Oui, du matin.', 'Mettez-en un de plus, on ne sait jamais qui se réveille.'] },
  { nom: 'Kévin', metier: 'livreur de pizzas', mots: ['Je livre des pizzas toute la journée, il me faut de quoi compenser.', 'Vite, je suis garé en double file. Depuis hier.', 'Si je ne reviens pas, c’est que j’ai repris mon scooter.'] },
  { nom: 'Awa', metier: 'capitaine de l’équipe de hand', mots: ['On joue samedi. L’autre équipe a déjà trouvé ses excuses.', 'Quatorze joueuses, zéro certificat médical bidon.', 'C’est pour la troisième mi-temps. La saine.'] },
  { nom: 'Monsieur Perrin', metier: 'prof de sport', mots: ['Trois élèves ont « oublié leurs affaires ». Je vais leur en donner.', 'Une dispense de sport pour cause de lundi, j’aurai tout vu.', 'C’est pour l’interro surprise de gainage.'] },
  { nom: 'Lina', metier: 'étudiante en génie mécanique', mots: ['Je révise en faisant la chaise. Contre le mur, pas assise.', 'Le TP commence à huit heures. J’y serai. Le groupe, je ne sais pas.', 'C’est pour tenir jusqu’au rendu. Il est pour hier.'] },
  { nom: 'Papi René', metier: 'champion de pétanque', mots: ['Le cochonnet, c’est de l’haltérophilie de précision.', 'De mon temps, on n’avait pas de flemme. On n’avait pas le temps.', 'C’est pour l’équipe. On a remplacé l’apéro. Enfin, un des deux.'] },
  { nom: 'Sofiane', metier: 'coiffeur', mots: ['Mes clients me racontent leurs séances. J’ai arrêté de compter celles qui existent.', 'Pour le salon. Celui de coiffure, pas celui de La Flemme.', 'Je coiffe, je soulève, je recommence.'] },
  { nom: 'Madame Costa', metier: 'boulangère', mots: ['Debout depuis trois heures. Et vous ?', 'Je troque contre des croissants, mais pas officiellement.', 'Le pain lève, moi aussi.'] },
  { nom: 'Théo', metier: 'gardien de nuit', mots: ['Je suis le seul à ne pas dormir ici, il me faut du solide.', 'Bonne nuit. Enfin, bonjour. Enfin, livrez.', 'Je fais des pompes à chaque ronde. Il y a huit rondes.'] },
  { nom: 'Inès', metier: 'cycliste', mots: ['Quatre-vingts bornes dimanche. Le vent sera de face, comme toujours.', 'Tout doit rentrer dans la poche du maillot.', 'Celui qui a dit « sortie tranquille » mentait.'] },
  { nom: 'Bruno', metier: 'déménageur', mots: ['Quatrième étage sans ascenseur. Le canapé, c’est moi qui le porte.', 'J’ai croisé un canapé qui allait chez vous. Méfiance.', 'Mon échauffement, c’est une armoire.'] },
  { nom: 'Yuna', metier: 'danseuse', mots: ['Six heures de répétition. On appelle ça « marquer ».', 'La souplesse, ça se travaille. La flemme, ça s’étire toute seule.', 'Pour la troupe, on répète jusqu’à ce que ce soit beau.'] },
  { nom: 'Le facteur', metier: 'à pied par tous les temps', mots: ['Vingt mille pas par jour, et le chien du 12.', 'J’ai une lettre pour La Flemme. Elle n’a jamais ouvert la porte.', 'Signez ici. Et là. Et pour les squats aussi.'] },
  { nom: 'Docteur Faye', metier: 'médecin du village', mots: ['Je prescris trente minutes de marche. Mes patients demandent un générique.', 'Une ordonnance pour de l’avoine, ça se tente.', 'La flemmingite, ce n’est pas une maladie. J’ai vérifié.'] },
  { nom: 'Gaspard', metier: 'DJ du kiosque', mots: ['Il me faut de l’énergie, je joue du 180 battements par minute.', 'La basse, c’est dans les jambes.', 'Dernière chanson. Promis. Comme la dernière série.'] },
  { nom: 'La maire du village d’à côté', metier: 'jalouse mais correcte', mots: ['Chez nous, on inaugure des bancs. Pour s’asseoir.', 'C’est pour un ami. Un ami de deux mille habitants.', 'Livrez de nuit, personne ne doit savoir qu’on s’y met.'] },
]

/** Noms, goûts et pensées des habitants. Tirés de la graine du village : toujours les mêmes d'un jour à l'autre. */
export const PRENOMS = ['Adèle', 'Bilal', 'Capucine', 'Dario', 'Elsa', 'Farid', 'Gisèle', 'Hugo', 'Imane', 'Jules', 'Karim', 'Louane', 'Malik', 'Nadia', 'Oscar', 'Paulette', 'Quentin', 'Rosa', 'Samir', 'Thaïs', 'Ulysse', 'Violette', 'Walid', 'Xavier', 'Yasmine', 'Zoé', 'Armand', 'Brune', 'Côme', 'Djibril', 'Élio', 'Fatou', 'Gaël', 'Héloïse', 'Isaac', 'Jeanne', 'Kenza', 'Léon', 'Mina', 'Noé', 'Ondine', 'Pablo', 'Rania', 'Sacha', 'Tom', 'Uma', 'Victor', 'Wendy', 'Yanis', 'Zélie']
export const PENSEES = {
  content: ['J’ai fait mon lit ce matin. Record personnel.', 'Le chemin est joli, j’ai failli courir.', 'Trois séances cette semaine. Je le dis à tout le monde.', 'Je dors mieux depuis que je me lève.', 'On vit bien ici. Même le réveil a l’air sympa.', 'J’ai repris l’escalier. L’ascenseur boude.', 'Aujourd’hui, aucune excuse. J’en avais préparé deux.'],
  moyen: ['Je commence demain. Enfin, demain matin. Enfin, vers midi.', 'Il manque un petit quelque chose. Une fontaine ?', 'J’ai mis mes baskets. C’est déjà ça.', 'Ça sent bon la cuisine. Ou alors je rêve.', 'On pourrait planter des fleurs, non ?', 'Je m’étire. Ça compte comme une séance ?'],
  triste: ['C’est un peu gris, ici. Un massif de fleurs, peut-être ?', 'J’ai croisé La Flemme. On s’est assis. Je ne me suis pas relevé tout de suite.', 'On travaille à trois pour cinq. Une maison de plus ne serait pas du luxe.', 'Un repas offert, et je repeins la Grande Salle.', 'Je regarde l’herbe pousser. Elle est plus active que moi.'],
}
/** Ce que disent ceux qui ne font que passer. */
export const PASSAGE = ['Je visite. Chez moi, on inaugure des ronds-points.', 'C’est par ici, la boutique ? On m’a parlé des shakers.', 'J’ai marché six kilomètres. Aller simple.', 'Joli village. Vous dormez quand ?', 'Je regarde seulement. Bon, d’accord, j’en prends deux.', 'Je cherche un hôtel. On me répond « lève-toi ».']
