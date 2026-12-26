/** Tout ce qui se récolte, se fabrique et se vend. Les prix sont en pièces, à l'unité. */
export type Matiere = 'avoine' | 'lait' | 'oeufs' | 'bananes' | 'bois' | 'fonte' | 'coton'
export type Produit = 'shaker' | 'smoothie' | 'porridge' | 'omelette' | 'barre' | 'pancakes' | 'haltere' | 'kettlebell' | 'box' | 'banc' | 'serviette' | 'debardeur' | 'sac' | 'granola' | 'natte' | 'olympique' | 'rameur'
export type Bien = Matiere | Produit
/** « frais » va au Frigo géant, « dur » au Dépôt. */
export type Garde = 'frais' | 'dur'

export interface FicheBien {
  nom: string
  /** Pour une phrase : « 12 bottes d'avoine ». */
  plusieurs: string
  valeur: number
  garde: Garde
  /** Un plat s'offre aux habitants. */
  plat?: boolean
  dit: string
}
export const BIENS: Record<Bien, FicheBien> = {
  avoine: { nom: 'Avoine', plusieurs: 'avoine', valeur: 1, garde: 'frais', dit: 'La base du petit-déjeuner de ceux qui se lèvent.' },
  lait: { nom: 'Lait', plusieurs: 'lait', valeur: 2, garde: 'frais', dit: 'Livré par des vaches très motivées.' },
  oeufs: { nom: 'Œufs', plusieurs: 'œufs', valeur: 3, garde: 'frais', dit: 'Ramassés avant le premier rappel du réveil.' },
  bois: { nom: 'Bois', plusieurs: 'bois', valeur: 3, garde: 'dur', dit: 'Pour bâtir. Le canapé, lui, ne compte pas.' },
  fonte: { nom: 'Fonte', plusieurs: 'fonte', valeur: 4, garde: 'dur', dit: 'Lourde, froide, honnête.' },
  coton: { nom: 'Coton', plusieurs: 'coton', valeur: 5, garde: 'dur', dit: 'Doux, mais pas pour faire une sieste.' },
  bananes: { nom: 'Bananes', plusieurs: 'bananes', valeur: 6, garde: 'frais', dit: 'Mange-la. Ne laisse pas la peau par terre.' },
  shaker: { nom: 'Shaker', plusieurs: 'shakers', valeur: 7, garde: 'frais', plat: true, dit: 'Bien secoué. Paie aussi les équipiers.' },
  porridge: { nom: 'Porridge', plusieurs: 'porridges', valeur: 9, garde: 'frais', plat: true, dit: 'Il tient au corps. Et au bol, si tu oublies de le laver.' },
  smoothie: { nom: 'Smoothie banane', plusieurs: 'smoothies', valeur: 15, garde: 'frais', plat: true, dit: 'Le shaker des jours de fête.' },
  omelette: { nom: 'Omelette', plusieurs: 'omelettes', valeur: 15, garde: 'frais', plat: true, dit: 'On ne la fait pas sans casser sa routine.' },
  barre: { nom: 'Barre de céréales', plusieurs: 'barres', valeur: 18, garde: 'frais', plat: true, dit: 'Finie avant même d’être sortie du sac.' },
  pancakes: { nom: 'Pancakes', plusieurs: 'pancakes', valeur: 38, garde: 'frais', plat: true, dit: 'La récompense officielle du dimanche.' },
  serviette: { nom: 'Serviette', plusieurs: 'serviettes', valeur: 19, garde: 'dur', dit: 'À poser sur le banc. Pas pour le réserver.' },
  haltere: { nom: 'Haltère', plusieurs: 'haltères', valeur: 28, garde: 'dur', dit: 'Se range après usage. Oui, toi.' },
  box: { nom: 'Box de saut', plusieurs: 'box de saut', valeur: 34, garde: 'dur', dit: 'Le plus dur, c’est de monter la première fois.' },
  debardeur: { nom: 'Débardeur', plusieurs: 'débardeurs', valeur: 40, garde: 'dur', dit: 'Porté dès le premier rayon de soleil, soit 9 degrés.' },
  kettlebell: { nom: 'Kettlebell', plusieurs: 'kettlebells', valeur: 44, garde: 'dur', dit: 'Personne ne sait l’écrire du premier coup.' },
  banc: { nom: 'Banc', plusieurs: 'bancs', valeur: 75, garde: 'dur', dit: 'Le lundi, il n’y en a jamais assez.' },
  granola: { nom: 'Granola', plusieurs: 'bols de granola', valeur: 62, garde: 'frais', plat: true, dit: 'Fait maison. Le bol se vide tout seul, étrangement.' },
  natte: { nom: 'Tapis de yoga', plusieurs: 'tapis de yoga', valeur: 130, garde: 'dur', dit: 'Se déroule. S’endormir dessus ne compte pas.' },
  olympique: { nom: 'Barre olympique', plusieurs: 'barres olympiques', valeur: 170, garde: 'dur', dit: 'Vingt kilos à vide. On commence par là, sans rougir.' },
  rameur: { nom: 'Rameur', plusieurs: 'rameurs', valeur: 190, garde: 'dur', dit: 'Il n’avance pas. Toi, si.' },
  sac: { nom: 'Sac de frappe', plusieurs: 'sacs de frappe', valeur: 95, garde: 'dur', dit: 'Il encaisse tes excuses sans broncher.' },
}
const DU: Record<Matiere, string> = { avoine: 'de l’avoine', lait: 'du lait', oeufs: 'des œufs', bananes: 'des bananes', bois: 'du bois', fonte: 'de la fonte', coton: 'du coton' }
/** « du lait », « des haltères ». */
export const du = (b: Bien): string => (b in DU ? DU[b as Matiere] : `des ${BIENS[b].plusieurs}`)
export const TOUS_BIENS = Object.keys(BIENS) as Bien[]
export const MATIERES: Matiere[] = ['avoine', 'lait', 'oeufs', 'bananes', 'bois', 'fonte', 'coton']
export const estMatiere = (b: Bien): b is Matiere => (MATIERES as Bien[]).includes(b)
export const PLATS = TOUS_BIENS.filter((b) => BIENS[b].plat)

export type TypeAtelier = 'bar' | 'cuisine' | 'forge' | 'menuiserie' | 'couture'
export interface Recette { atelier: TypeAtelier; /** Niveau d'atelier demandé. */ niveau: number; pour: Partial<Record<Bien, number>> }
/** De quoi fabriquer une pièce de chaque produit. */
export const RECETTES: Record<Produit, Recette> = {
  shaker: { atelier: 'bar', niveau: 1, pour: { lait: 2 } },
  smoothie: { atelier: 'bar', niveau: 3, pour: { lait: 1, bananes: 1 } },
  porridge: { atelier: 'cuisine', niveau: 1, pour: { avoine: 3, lait: 1 } },
  omelette: { atelier: 'cuisine', niveau: 2, pour: { oeufs: 3 } },
  barre: { atelier: 'cuisine', niveau: 3, pour: { avoine: 3, bananes: 1 } },
  pancakes: { atelier: 'cuisine', niveau: 4, pour: { avoine: 2, oeufs: 2, bananes: 1, lait: 1 } },
  haltere: { atelier: 'forge', niveau: 1, pour: { fonte: 4 } },
  kettlebell: { atelier: 'forge', niveau: 4, pour: { fonte: 6 } },
  box: { atelier: 'menuiserie', niveau: 1, pour: { bois: 6 } },
  banc: { atelier: 'menuiserie', niveau: 5, pour: { bois: 8, fonte: 4 } },
  serviette: { atelier: 'couture', niveau: 1, pour: { coton: 2 } },
  debardeur: { atelier: 'couture', niveau: 3, pour: { coton: 4 } },
  sac: { atelier: 'couture', niveau: 5, pour: { coton: 6, bois: 4 } },
  granola: { atelier: 'cuisine', niveau: 7, pour: { avoine: 5, lait: 3, bananes: 1 } },
  natte: { atelier: 'couture', niveau: 7, pour: { coton: 10 } },
  olympique: { atelier: 'forge', niveau: 8, pour: { fonte: 16 } },
  rameur: { atelier: 'menuiserie', niveau: 9, pour: { bois: 14, fonte: 8 } },
}
export const PRODUITS = Object.keys(RECETTES) as Produit[]
export const recettesDe = (a: TypeAtelier): Produit[] => PRODUITS.filter((p) => RECETTES[p].atelier === a)
