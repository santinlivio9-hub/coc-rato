import type { TypeBatiment } from '../../catalogue/batiments.ts'
import type { Bien } from '../../catalogue/biens.ts'
import type { TypeAide, TypeCombattant, TypeHeros } from '../../catalogue/equipiers.ts'
import type { Nature } from '../types.ts'

export interface BatimentPose { type: TypeBatiment; niveau: number; x: number; y: number }
/** Des pièces, et des caisses qu'on ouvre en rentrant : leur contenu dépend du village. */
export interface Butin { pieces: number; caisses: number }
export interface BaseCombat {
  batiments: BatimentPose[]
  butin: Butin
  /** Spécialité du village : c'est elle qu'on trouve dans les caisses. */
  bien?: Bien
  /** Pour l'image seulement : cases de rue, arbres et rochers. Le combat les ignore. */
  chemins?: number[]
  nature?: Nature[]
}
export interface Troupe { type: TypeCombattant; niveau: number; nombre: number }
export interface Attaquant { troupes: Troupe[]; heros: { type: TypeHeros; niveau: number }[]; aides: Partial<Record<TypeAide, number>> }
export interface Config { version: number; graine: number; base: BaseCombat; attaquant: Attaquant }

/** `t` : pas du combat (20 par seconde) avant lequel l'action s'applique. */
export type Action =
  | { t: number; a: 'pose'; type: TypeCombattant; x: number; y: number }
  | { t: number; a: 'aide'; type: TypeAide; x: number; y: number }
  | { t: number; a: 'pouvoir'; type: TypeHeros }
  | { t: number; a: 'arret' }

export interface Bilan {
  pourcent: number
  disques: number
  salle: boolean
  butin: Butin
  /** Combattants posés, par type : ils ne reviennent pas. */
  poses: Partial<Record<TypeCombattant, number>>
  aides: Partial<Record<TypeAide, number>>
  battus: TypeHeros[]
  detruits: number
  pouvoirs: number
  duree: number
}
export interface Rapport { id: number; quand: number; genre: 'campagne' | 'voisin' | 'tournee'; nom: string; config: Config; actions: Action[]; bilan: Bilan; /** Ce qui est revenu au village, caisses ouvertes. */ gains?: { pieces: number; lots: [string, number][] } }

/** Ce qui vient de se passer, pour l'image et le son. Sans effet sur le combat. */
export type Evenement =
  | { e: 'pose'; u: number }
  | { e: 'tir'; de: number; x: number; y: number }
  | { e: 'coup'; x: number; y: number; fort: boolean }
  | { e: 'impact'; x: number; y: number; zone: number }
  | { e: 'onde'; x: number; y: number; rayon: number }
  | { e: 'chute'; u: number }
  | { e: 'detruit'; b: number }
  | { e: 'soin'; x: number; y: number }
  | { e: 'aide'; type: TypeAide; x: number; y: number }
  | { e: 'pouvoir'; type: TypeHeros; x: number; y: number }
  | { e: 'piege'; b: number }
  | { e: 'disque'; n: number }
  | { e: 'fin' }
