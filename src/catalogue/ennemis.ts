import type { TypeBatiment } from './batiments.ts'
import type { Bien } from './biens.ts'

/** Ce qu'on trouve dans un village de La Flemme, selon sa Grande Salle. Il vit de ce qu'il a pris aux autres. */
export const COMPOSITION: Partial<Record<TypeBatiment, number[]>> = {
  maison: [2, 3, 4, 5, 6, 7, 7, 7, 7, 7], champ: [1, 1, 2, 2, 2, 2, 2, 2, 2, 2], etable: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], scierie: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1], bar: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], cuisine: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1], forge: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
  boutique: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2], marche: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1], depot: [1, 1, 1, 2, 2, 3, 3, 3, 3, 3], frigo: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2], vestiaire: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
  disques: [1, 2, 2, 3, 4, 5, 5, 5, 5, 5], elastiques: [0, 1, 2, 3, 4, 5, 5, 5, 5, 5], catapulte: [0, 0, 1, 1, 2, 3, 3, 3, 3, 3], ventilo: [0, 0, 0, 1, 1, 2, 2, 2, 2, 2], enceinte: [0, 0, 0, 0, 1, 2, 2, 2, 2, 2], banane: [0, 0, 2, 3, 4, 5, 5, 5, 5, 5], tapis: [0, 0, 1, 2, 3, 4, 4, 4, 4, 4],
}

/** Villages voisins : on peut y retourner, ils refont leurs réserves. Chacun a sa spécialité, donc son butin. */
export interface Voisin { id: string; nom: string; dit: string; bien: Bien; special: TypeBatiment; /** Grande Salle à partir de laquelle on le connaît. */ salle: number; /** Écart de niveau avec le joueur. */ ecart: number; /** Place sur la carte, en pourcentage. */ x: number; y: number }
export const VOISINS: Voisin[] = [
  { id: 'ronfle', nom: 'Ronfleville', dit: 'On les entend d’ici. Leurs vaches aussi.', bien: 'lait', special: 'etable', salle: 1, ecart: 0, x: 17, y: 66 },
  { id: 'sieste', nom: 'Bourg-la-Sieste', dit: 'Fermé entre midi et dix-huit heures. Le reste du temps aussi.', bien: 'bois', special: 'scierie', salle: 1, ecart: 0, x: 40, y: 82 },
  { id: 'demain', nom: 'On-verra-demain', dit: 'Le panneau d’entrée est encore dans son carton.', bien: 'fonte', special: 'fonderie', salle: 2, ecart: 0, x: 66, y: 72 },
  { id: 'oreiller', nom: 'Saint-Oreiller', dit: 'Leur poulailler tient le village éveillé. Ils portent plainte contre le coq.', bien: 'oeufs', special: 'poulailler', salle: 2, ecart: 0, x: 88, y: 58 },
  { id: 'plage', nom: 'Transat-les-Bains', dit: 'La mer est à trois cents kilomètres, mais les transats sont là.', bien: 'bananes', special: 'serre', salle: 3, ecart: 0, x: 80, y: 30 },
  { id: 'pyjama', nom: 'Pyjama-sur-Couette', dit: 'La mairie reçoit en chaussons.', bien: 'coton', special: 'coton', salle: 4, ecart: 0, x: 52, y: 20 },
  { id: 'rempli', nom: 'Fort-Mollasson', dit: 'Un cran au-dessus de toi. Bien gardé, bien rempli.', bien: 'haltere', special: 'forge', salle: 3, ecart: 1, x: 24, y: 28 },
  { id: 'hamac', nom: 'Hamac-les-Pins', dit: 'Leur menuisier n’a jamais fini une seule chaise. Il les teste.', bien: 'box', special: 'menuiserie', salle: 6, ecart: 0, x: 10, y: 44 },
  { id: 'peignoir', nom: 'Peignoir-le-Vieux', dit: 'On y coud des peignoirs. On n’y porte que ça.', bien: 'debardeur', special: 'couture', salle: 7, ecart: 0, x: 62, y: 44 },
  { id: 'dimanche', nom: 'Dimanche-Soir', dit: 'Un cran au-dessus. Ils promettent de s’y mettre demain matin.', bien: 'kettlebell', special: 'forge', salle: 8, ecart: 1, x: 38, y: 52 },
]
/** Le trophée de chaque quartier, remis avec le sixième village libéré. */
export const TROPHEE_DE = { salon: 'canapedor', chambre: 'reveilgeant', bureau: 'cafetiere', canapeville: 'couronne' } as const
/** Butin de spécialité des villages de La Flemme : il tourne, pour varier. */
export const BUTIN_CAMPAGNE: Bien[] = ['bois', 'lait', 'fonte', 'oeufs', 'shaker', 'bananes']
