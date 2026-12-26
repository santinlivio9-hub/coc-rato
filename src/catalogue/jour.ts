import type { Rarete } from './garde.ts'
import type { Partie } from '../domaine/types.ts'
import type { Dessin, Image } from '../rendu/images.ts'

/* Ce qui fait revenir : un cadeau par venue, trois séances par jour, une semaine, une carrière. Rien ne se perd si l'on saute un jour. */

/** Sacs de sport : on ne sait pas ce qu'il y a dedans, mais jamais rien de déjà possédé. */
export type Sac = 'toile' | 'cuir' | 'or'
export interface FicheSac {
  nom: string
  image: Image
  /** Pièces, en part du butin d'un village de son niveau. */
  pieces: number
  bobines: readonly [number, number]
  medailles: number
  /** Chance d'y trouver un vêtement, puis part de chaque rareté. */
  vetement: number
  parts: Partial<Record<Rarete, number>>
  /** Prix en médailles. */
  prix: number
}
export const SACS: Record<Sac, FicheSac> = {
  toile: { nom: 'Sac de toile', image: 'sac1', pieces: 0.4, bobines: [4, 9], medailles: 0, vetement: 0.4, parts: { commun: 0.75, rare: 0.25 }, prix: 8 },
  cuir: { nom: 'Sac de cuir', image: 'sac2', pieces: 1.2, bobines: [10, 18], medailles: 2, vetement: 1, parts: { commun: 0.35, rare: 0.45, epique: 0.2 }, prix: 25 },
  or: { nom: 'Sac en or', image: 'sac3', pieces: 3, bobines: [25, 45], medailles: 8, vetement: 1, parts: { epique: 0.6, or: 0.4 }, prix: 75 },
}
export const TYPES_SACS = Object.keys(SACS) as Sac[]

/** `pieces` : en part du butin d'un village. Le reste, tel quel. */
export interface Cadeau { pieces?: number; medailles?: number; bobines?: number; cafes?: number; sac?: Sac }
/** Carnet de présence : 28 cases, une par venue. Il attend son propriétaire, puis recommence. */
export const PRESENCE: readonly Cadeau[] = [
  { pieces: 0.8 }, { bobines: 10 }, { medailles: 3 }, { sac: 'toile' }, { pieces: 1.2 }, { bobines: 15 }, { sac: 'cuir' },
  { pieces: 1.2 }, { bobines: 12 }, { medailles: 5 }, { sac: 'toile' }, { pieces: 1.6 }, { bobines: 20 }, { sac: 'cuir' },
  { pieces: 1.6 }, { bobines: 15 }, { medailles: 6 }, { sac: 'toile' }, { pieces: 2 }, { bobines: 25 }, { sac: 'cuir' },
  { pieces: 2 }, { bobines: 20 }, { medailles: 8 }, { sac: 'toile' }, { pieces: 3 }, { medailles: 12 }, { sac: 'or' },
]

export interface Seance {
  id: string
  nom: string
  dit: (n: string) => string
  image: Dessin
  mesure: keyof Partie['compteurs']
  /** Selon la Grande Salle, de 1 à 10. */
  but: readonly number[]
  possible?: (p: Partie) => boolean
  /** Une seule séance de pillage par jour. */
  raid?: boolean
  ou: '/' | '/reserve' | '/commandes' | '/piller'
}
const a = (t: string) => (p: Partie) => p.batiments.some((b) => b.type === t && b.niveau > 0)
const pilleur = (p: Partie) => a('vestiaire')(p) && a('entrainement')(p) && p.compteurs.raids > 0
export const SEANCES: readonly Seance[] = [
  { id: 'recolter', nom: 'Tour des champs', dit: (n) => `Récolte ${n} matières.`, image: 'avoine', mesure: 'recoltes', but: [80, 300, 800, 1_800, 3_500, 6_000, 9_000, 13_000, 18_000, 25_000], ou: '/' },
  { id: 'fabriquer', nom: 'Mains à la pâte', dit: (n) => `Fabrique ${n} produits.`, image: 'shaker', mesure: 'fabriques', but: [15, 40, 70, 100, 130, 160, 200, 240, 280, 320], ou: '/' },
  { id: 'livrer', nom: 'Tournée de livraison', dit: (n) => `Livre ${n} commandes.`, image: 'calepin', mesure: 'commandes', but: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4], possible: a('quai'), ou: '/commandes' },
  { id: 'vendre', nom: 'Bonjour, ce sera tout ?', dit: (n) => `Encaisse ${n} pièces en boutique.`, image: 'pieces', mesure: 'ventes', but: [100, 400, 1_200, 3_000, 6_000, 10_000, 16_000, 25_000, 38_000, 55_000], possible: a('boutique'), ou: '/' },
  { id: 'garnir', nom: 'Mise en rayon', dit: (n) => `Remplis ${n} rayons.`, image: 'barre', mesure: 'garnis', but: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5], possible: a('boutique'), ou: '/' },
  { id: 'reveiller', nom: 'Service réveil', dit: (n) => `Réveille ${n} flemmard${n === '1' ? '' : 's'}.`, image: 'habitants', mesure: 'reveils', but: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2], ou: '/' },
  { id: 'repas', nom: 'C’est ma tournée', dit: () => 'Offre un repas au village.', image: 'pancakes', mesure: 'repas', but: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], possible: a('cuisine'), ou: '/reserve' },
  { id: 'piller', nom: 'Sortie d’équipe', dit: () => 'Gagne un pillage.', image: 'drapeau', mesure: 'victoires', but: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], possible: pilleur, raid: true, ou: '/piller' },
  { id: 'demolir', nom: 'Déménageurs', dit: (n) => `Démolis ${n} bâtiments de La Flemme.`, image: 'marteau', mesure: 'detruits', but: [6, 8, 10, 12, 14, 16, 18, 20, 20, 20], possible: pilleur, raid: true, ou: '/piller' },
]
export const SEANCES_PAR_JOUR = 3
export const GAIN_SEANCE: Cadeau = { pieces: 0.4, bobines: 5 }
/** Les trois séances faites. */
export const GAIN_JOUR: Cadeau = { sac: 'toile' }
/** Quinze séances sur vingt et une suffisent : il reste deux jours pour souffler. */
export const SEMAINE: readonly { n: number; gain: Cadeau }[] = [{ n: 5, gain: { bobines: 20 } }, { n: 10, gain: { medailles: 8 } }, { n: 15, gain: { sac: 'cuir' } }]

/** Boutique du jour : quelques vêtements en promotion. */
export const VITRINE = { nombre: 6, remise: 0.7 }

/** Carrière : tout ce qu'on fait compte. Le niveau n'a pas de plafond. */
export const POINTS = { /** × niveau², par bâtiment */ batiment: 8, commandes: 6, raids: 8, troisDisques: 6, reveils: 2, repas: 4, seances: 15, disque: 15, etage: 12, etoile: 150, mission: 10, succes: 20 }
export const seuil = (n: number): number => 25 * (n - 1) * (n + 2)
export const gainNiveau = (n: number): Cadeau => (n % 10 === 0 ? { sac: 'or' } : n % 5 === 0 ? { sac: 'cuir' } : n % 2 ? { bobines: 10 } : { medailles: 3 })
export const TITRES = ['Débutant', 'Régulier', 'Habitué', 'Lève-tôt', 'Sérieux', 'Infatigable', 'Pilier de salle', 'Coach', 'Légende locale', 'Maître du fort', 'Hors catégorie']
export const titre = (n: number): string => TITRES[Math.min(TITRES.length - 1, Math.floor(n / 10))]!

/** La Tournée : des villages de plus en plus durs, à l'infini. Un étage gagné ne se refait pas. */
export const TOURNEE = { salle: 2, /** Étages par niveau de Grande Salle. */ parNiveau: 6 }
export const gainEtage = (n: number): Cadeau => (n % 20 === 0 ? { sac: 'or' } : n % 10 === 0 ? { sac: 'cuir' } : n % 5 === 0 ? { sac: 'toile' } : { bobines: 6, medailles: 1 })

/** Étoiles : les grands travaux d'un village au complet, chacun un peu plus cher. */
export const ETOILE = { salle: 10, pieces: 3_000_000, bois: 12_000, fonte: 9_000, hausse: 0.12, gain: { sac: 'or' } as Cadeau }
