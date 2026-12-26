import type { TypeBatiment } from '../catalogue/batiments.ts'
import type { TypeAide, TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'

/** Tous les temps sont en secondes de temps de jeu (voir temps.ts). */
export interface Batiment {
  id: number
  type: TypeBatiment
  x: number
  y: number
  /** 0 pendant la toute première construction. */
  niveau: number
  /** Chantier en cours : fin et durée prévues. */
  chantier?: { fin: number; duree: number }
  /** Producteurs : moment depuis lequel la réserve se remplit, et ce qu'elle contenait alors. */
  plein?: { depuis: number; reste: number }
}
export interface Place { id: number; x: number; y: number }
export interface Plan { nom: string; places: Place[] }
export type Equipe = Partial<Record<TypeEquipier, number>>
export type Aides = Partial<Record<TypeAide, number>>

export interface Partie {
  version: number
  /** Temps de jeu écoulé, et dernière heure lue sur l'horloge (ms). */
  t: number
  horloge: number
  suivant: number
  graine: number
  fonte: number
  proteines: number
  medailles: number
  batiments: Batiment[]
  plans: (Plan | null)[]
  equipe: Equipe
  modele: Equipe
  aides: Aides
  /** Niveau de chaque équipier au-dessus de 1. */
  niveaux: Partial<Record<TypeEquipier, number>>
  cours: { type: TypeEquipier; fin: number; duree: number } | null
  /** Fin du repos de chaque héros battu. */
  repos: Partial<Record<TypeHeros, number>>
  /** Meilleurs disques obtenus sur chaque base de campagne. */
  campagne: Record<string, number>
  guide: number
  succes: string[]
  compteurs: Compteurs
  /** Dernier jour (AAAA-MM-JJ) où la victoire du jour a été payée. */
  jourVictoire: string
  /** Attaques de La Flemme : jour de jeu, nombre ce jour-là. */
  flemme: { jour: number; nombre: number }
}
export interface Compteurs { recoltes: number; raids: number; victoires: number; troisDisques: number; butin: number; detruits: number; murs: number; repoussees: number; pouvoirs: number }
export type Resultat<T = Partie> = { ok: true; partie: T } | { ok: false; raison: string }
