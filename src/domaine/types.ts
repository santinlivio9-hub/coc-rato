import type { TypeBatiment, TypeTrophee } from '../catalogue/batiments.ts'
import type { Bien, Produit } from '../catalogue/biens.ts'
import type { Revetement, TypeNature } from '../catalogue/economie.ts'
import type { Sac } from '../catalogue/jour.ts'
import type { Garde } from './garde.ts'
import type { TypeAide, TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'

/** Tous les temps sont en secondes de temps de jeu (voir temps.ts). */
export interface Fournee { recette: Produit; n: number; fin: number; duree: number }
/** `prix` : 0 soldé, 1 normal, 2 cher. `reste` baisse tout seul, au rythme des ventes. */
export interface Rayon { bien: Bien; reste: number; prix: 0 | 1 | 2 }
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
  /** Ateliers : fournées lancées, dans l'ordre. Celles qui sont finies attendent d'être ramassées. */
  file?: Fournee[]
  /** Boutique : rayons et caisse, comptés jusqu'à `depuis`. */
  vente?: { depuis: number; caisse: number; rayons: (Rayon | null)[] }
  /** Arrêté par le joueur : il n'occupe plus personne. */
  pause?: boolean
}
export interface Place { id: number; x: number; y: number }
export interface Nature { x: number; y: number; g: TypeNature }
export type Equipe = Partial<Record<TypeEquipier, number>>
export type Aides = Partial<Record<TypeAide, number>>
export type Stock = Partial<Record<Bien, number>>
export interface Lot { bien: Bien; n: number }
export interface Commande { id: number; qui: number; mot: number; lots: Lot[]; pieces: number; medailles: number }
/** Un flemmard endormi quelque part dans le village. */
export interface Dormeur { id: number; x: number; y: number; g: 'canape' | 'couette' | 'reveil' }
export type Source = 'boutique' | 'commandes' | 'marche' | 'pillage' | 'divers'
export type Compte = { jour: number } & Record<Source, number>

/** Rendez-vous du jour et de la semaine. Les dates sont celles du téléphone, AAAA-MM-JJ. */
export interface Jour {
  date: string
  /** `de` : le compteur au matin. */
  seances: { id: string; de: number; but: number; prise: boolean }[]
  vitrine: string[]
  /** Cadeaux de présence déjà pris, et le jour du dernier. */
  presence: number
  pointe: string
  semaine: { cle: string; faites: number; prises: number }
}

/** La saison du mois AAAA-MM : jetons déjà gagnés à son ouverture, paliers pris. */
export interface Saison { cle: string; depart: number; prises: number[] }

export interface Partie {
  version: number
  nom: string
  /** Temps de jeu écoulé, et dernière heure lue sur l'horloge (ms). */
  t: number
  horloge: number
  suivant: number
  /** Graine de naissance du village : terrain, habitants, prix du jour. Ne change jamais. */
  naissance: number
  /** Graine des combats et des commandes : avance à chaque raid. */
  graine: number
  pieces: number
  medailles: number
  stock: Stock
  batiments: Batiment[]
  /** Case (y × 28 + x) → revêtement. */
  chemins: Record<string, Revetement>
  parcelles: number[]
  nature: Nature[]
  repas: { plat: Bien; fin: number; bonus: number } | null
  dernierPlat: Bien | null
  /** Places du quai : une commande, ou l'heure où la suivante arrive. */
  quai: (Commande | { retour: number })[]
  dormeurs: { liste: Dormeur[]; prochain: number }
  /** Missions terminées et payées. */
  /** Étape du tutoriel (catalogue/tuto.ts), 99 quand il est fini. */
  tuto: number
  missions: string[]
  trophees: TypeTrophee[]
  equipe: Equipe
  modele: Equipe
  aides: Aides
  /** Niveau de chaque équipier au-dessus de 1. */
  niveaux: Partial<Record<TypeEquipier, number>>
  cours: { type: TypeEquipier; fin: number; duree: number } | null
  /** Fin du repos de chaque héros battu. */
  repos: Partial<Record<TypeHeros, number>>
  /** Meilleurs disques obtenus sur chaque village de La Flemme. */
  campagne: Record<string, number>
  /** Villages voisins déjà pillés : quand, et la part de réserve qui y restait. */
  voisins: Record<string, { quand: number; part: number; fois: number }>
  succes: string[]
  compteurs: Compteurs
  comptes: Compte[]
  /** Vestiaire : bobines, vêtements gagnés, tenues de chacun. */
  garde: Garde
  jour: Jour
  saison: Saison
  /** Cafés en poche : chacun avance tous les chantiers. */
  cafes: number
  /** Sacs pas encore ouverts, et nombre déjà ouverts (fait avancer leur hasard). */
  sacs: Record<Sac, number>
  tires: number
  /** Dernier niveau de carrière payé, étages gagnés à la Tournée, étoiles du village. */
  rang: number
  etage: number
  etoiles: number
  /** Dernier jour (AAAA-MM-JJ) où la victoire du jour a été payée. */
  jourVictoire: string
}
export interface Compteurs {
  recoltes: number; fabriques: number; ventes: number; commandes: number; marche: number; gagne: number
  raids: number; victoires: number; troisDisques: number; butin: number; detruits: number; pouvoirs: number
  reveils: number; degages: number; repas: number; ameliorations: number; garnis: number; seances: number
}
export type Resultat<T = Partie> = { ok: true; partie: T } | { ok: false; raison: string }
