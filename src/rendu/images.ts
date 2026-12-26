import { TOUS_BIENS, type Bien } from '../catalogue/biens.ts'

/** Ordre des images dans `public/biens.webp`. */
export const IMAGES = [...TOUS_BIENS, 'pieces', 'medailles', 'habitants', 'caisse', 'bobines', 'sac1', 'sac2', 'sac3'] as const
export type Image = Bien | 'pieces' | 'medailles' | 'habitants' | 'caisse' | 'bobines' | 'sac1' | 'sac2' | 'sac3'
export const COLONNES_BIENS = 6
export const rangImage = (b: Image): number => IMAGES.indexOf(b)

/** Hauteur de la caméra du jeu. */
export const ELEVATION = (38 * Math.PI) / 180
/** Habitants du village. */
export const VILLAGEOIS = ['fermier', 'cuisinier', 'bucheron', 'couturiere', 'vendeur', 'livreur', 'etudiant', 'randonneur', 'ancien', 'pyjama'] as const
export type Villageois = (typeof VILLAGEOIS)[number]
/** Ce qu'un habitant tient quand il travaille. Quelques dizaines de triangles chacun. */
export const OUTILS = ['marteau', 'fourche', 'hache', 'poele', 'ballon', 'baton', 'barre', 'balai'] as const
export type NomOutil = (typeof OUTILS)[number]
