/** Équipiers, héros, aides et troupes de La Flemme. Vitesses en cases par seconde, portées en cases, durées en secondes. */
export type TypeEquipier = 'debutant' | 'basketteur' | 'coureur' | 'ouvrier' | 'boxeur' | 'haltero' | 'sorcier' | 'ange'
export type TypeHeros = 'livio' | 'rato'
export type TypeFlemme = 'canape' | 'couette' | 'reveil'
export type TypeCombattant = TypeEquipier | TypeHeros | TypeFlemme
export type TypeAide = 'shaker' | 'musique'
export type Cible = 'proche' | 'ressources' | 'defense' | 'allies'

export interface FicheCombattant {
  nom: string
  role: string
  places: number
  /** Shakers, au niveau 1. */
  cout: number
  pv: number
  degats: number
  cadence: number
  vitesse: number
  portee: number
  cible: Cible
  zone?: number
  vole?: boolean
  /** Dégâts multipliés contre les réserves et les boutiques. */
  demonte?: number
  /** Taille à l'écran, 1 = un équipier normal. */
  gabarit?: number
}
export const EQUIPIERS: Record<TypeEquipier, FicheCombattant> = {
  debutant: { nom: 'Débutant', role: 'Attaque ce qu’il a sous le nez.', places: 1, cout: 1, pv: 62, degats: 11, cadence: 0.9, vitesse: 2.1, portee: 0.6, cible: 'proche' },
  basketteur: { nom: 'Basketteur', role: 'Tire de loin, mais fragile.', places: 1, cout: 1, pv: 30, degats: 10, cadence: 0.95, vitesse: 2.3, portee: 3.6, cible: 'proche' },
  coureur: { nom: 'Coureur', role: 'Très rapide, fonce sur les ressources.', places: 1, cout: 2, pv: 42, degats: 13, cadence: 0.8, vitesse: 3.9, portee: 0.6, cible: 'ressources' },
  ouvrier: { nom: 'Ouvrier', role: 'Démonte les réserves en trois coups de clé.', places: 2, cout: 3, pv: 80, degats: 14, cadence: 0.8, vitesse: 2.7, portee: 0.6, cible: 'ressources', demonte: 4 },
  boxeur: { nom: 'Boxeur', role: 'Gros dégâts, cherche les défenses.', places: 3, cout: 5, pv: 230, degats: 42, cadence: 0.75, vitesse: 2.5, portee: 0.6, cible: 'defense' },
  haltero: { nom: 'Haltéro', role: 'Encaisse tout, prend son temps.', places: 5, cout: 8, pv: 860, degats: 46, cadence: 1.4, vitesse: 1.45, portee: 0.7, cible: 'defense', gabarit: 1.25 },
  sorcier: { nom: 'Sorcier', role: 'Frappe toute une zone à distance.', places: 4, cout: 8, pv: 135, degats: 52, cadence: 1.3, vitesse: 2, portee: 3.2, cible: 'proche', zone: 1.1 },
  ange: { nom: 'Ange', role: 'Vole au-dessus de tout et soigne l’équipe.', places: 6, cout: 12, pv: 330, degats: 22, cadence: 0.8, vitesse: 2.1, portee: 3.6, cible: 'allies', zone: 1.6, vole: true },
}
export const TYPES_EQUIPIERS = Object.keys(EQUIPIERS) as TypeEquipier[]

/** Équipiers débloqués à chaque niveau de la Salle d'entraînement. */
export const DEBLOQUE: Record<TypeEquipier, number> = { debutant: 1, basketteur: 1, coureur: 2, ouvrier: 2, boxeur: 3, haltero: 3, sorcier: 4, ange: 5 }

export const HEROS: Record<TypeHeros, FicheCombattant & { pouvoir: string; dit: string; salle: number }> = {
  livio: { nom: 'Livio', role: 'Mène l’équipe et vise les défenses.', pouvoir: 'Dernière série', dit: 'Ses voisins frappent plus vite pendant 6 s.', salle: 2, places: 0, cout: 0, pv: 620, degats: 48, cadence: 0.9, vitesse: 2.2, portee: 0.8, cible: 'proche', gabarit: 1.2 },
  rato: { nom: 'Rato', role: 'Rapide, vise les défenses.', pouvoir: 'Queue tournante', dit: 'Un grand coup tout autour de lui.', salle: 4, places: 0, cout: 0, pv: 760, degats: 62, cadence: 0.8, vitesse: 2.8, portee: 0.8, cible: 'defense', gabarit: 1.2 },
}
export const TYPES_HEROS = Object.keys(HEROS) as TypeHeros[]
export const POUVOIR = { livio: { duree: 6, rayon: 5, cadence: 1.8 }, rato: { rayon: 2.6, degats: 4 } }

export const AIDES: Record<TypeAide, { nom: string; role: string; salle: number; cout: number; rayon: number; duree: number; /** PV rendus par seconde. */ soin?: number; elan?: number }> = {
  shaker: { nom: 'Shaker', role: 'Soigne toute la zone pendant 8 s.', salle: 2, cout: 6, rayon: 3.5, duree: 8, soin: 26 },
  musique: { nom: 'Musique à fond', role: 'Plus vite et plus fort dans la zone pendant 8 s.', salle: 3, cout: 8, rayon: 3.5, duree: 8, elan: 1.45 },
}
export const TYPES_AIDES = Object.keys(AIDES) as TypeAide[]
/** Aides emportées dans un raid, selon la Grande Salle. */
export const AIDES_MAX = [0, 1, 2, 2, 3, 4, 4, 5, 5, 6]

export const FLEMMES: Record<TypeFlemme, FicheCombattant> = {
  canape: { nom: 'Canapé', role: 'Avance lentement et s’assoit sur les défenses.', places: 5, cout: 0, pv: 700, degats: 40, cadence: 1.5, vitesse: 1.3, portee: 0.8, cible: 'defense', gabarit: 1.2 },
  couette: { nom: 'Couette', role: 'Enveloppe le premier bâtiment venu.', places: 1, cout: 0, pv: 60, degats: 11, cadence: 1, vitesse: 1.9, portee: 0.6, cible: 'proche' },
  reveil: { nom: 'Réveil repoussé', role: 'Court après les réserves en sonnant.', places: 1, cout: 0, pv: 40, degats: 14, cadence: 0.8, vitesse: 3.4, portee: 0.6, cible: 'ressources' },
}
export const COMBATTANTS: Record<TypeCombattant, FicheCombattant> = { ...EQUIPIERS, ...HEROS, ...FLEMMES }

/** Force d'un combattant selon son niveau, de 1 à 10 : PV et dégâts. */
export const FORCE = [1, 1.22, 1.48, 1.8, 2.18, 2.65, 3.2, 3.85, 4.65, 5.6]
export const COUT_NIVEAU = [1, 1.3, 1.7, 2.2, 2.8, 3.5, 4.3, 5.2, 6.3, 7.5]

/** Amélioration au Bureau du coach, vers les niveaux 2 à 10. En pièces. */
export const COURS_COUT = [0, 1_500, 6_000, 16_000, 36_000, 70_000, 130_000, 260_000, 500_000, 950_000]
export const COURS_DUREE = [0, 20 * 60, 2 * 3600, 5 * 3600, 10 * 3600, 16 * 3600, 30 * 3600, 48 * 3600, 72 * 3600, 96 * 3600]
