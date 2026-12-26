import { COUT_BASE, COUT_MUR, COUT_PIEGE, COUT_SALLE, DUREE_BASE, DUREE_SALLE, type Ressource } from './economie.ts'

export type TypeBatiment =
  | 'salle' | 'fonderie' | 'bar' | 'depot' | 'frigo' | 'vestiaire' | 'entrainement' | 'coach' | 'podium'
  | 'disques' | 'elastiques' | 'catapulte' | 'ventilo' | 'enceinte' | 'mur' | 'banane' | 'tapis' | 'plante' | 'neon' | 'statue'
export type Famille = 'coeur' | 'ressources' | 'equipe' | 'defense' | 'mur' | 'piege' | 'decor'

export interface FicheBatiment {
  nom: string
  famille: Famille
  taille: number
  /** Nombre permis selon la Grande Salle, de 1 à 6. */
  nombre: number[]
  role: string
  paie: Ressource | 'medailles'
  /** Prix pour atteindre chaque niveau, et durée en secondes. */
  cout: number[]
  duree: number[]
  pv: number[]
  /** Nom à employer dans une phrase, avec son article. */
  le: string
}

const arrondi = (n: number) => { const p = n < 1000 ? 10 : n < 10_000 ? 100 : 500; return Math.round(n / p) * p }
const fois = (l: number[], k: number) => l.map((n) => arrondi(n * k))
const secondes = (k: number) => DUREE_BASE.map((n) => Math.round(n * k))
const PV = [1.6, 1.9, 2.9, 3.5, 5.5, 6.7]
const pv = (base: number) => PV.map((k) => Math.round(base * k))

export const BATIMENTS: Record<TypeBatiment, FicheBatiment> = {
  salle: { nom: 'Grande Salle', le: 'la Grande Salle', famille: 'coeur', taille: 4, nombre: [1, 1, 1, 1, 1, 1], role: 'Le cœur de la base. Aucun bâtiment ne dépasse son niveau.', paie: 'fonte', cout: COUT_SALLE, duree: DUREE_SALLE, pv: pv(1500) },
  fonderie: { nom: 'Fonderie', le: 'la Fonderie', famille: 'ressources', taille: 3, nombre: [1, 2, 3, 4, 4, 5], role: 'Produit de la fonte, même quand tu dors.', paie: 'proteines', cout: fois(COUT_BASE, 0.6), duree: secondes(0.5), pv: pv(400) },
  bar: { nom: 'Bar à shakers', le: 'le Bar à shakers', famille: 'ressources', taille: 3, nombre: [1, 2, 3, 4, 4, 5], role: 'Produit des protéines en continu.', paie: 'fonte', cout: fois(COUT_BASE, 0.6), duree: secondes(0.5), pv: pv(400) },
  depot: { nom: 'Dépôt de fonte', le: 'le Dépôt de fonte', famille: 'ressources', taille: 3, nombre: [1, 1, 2, 2, 3, 3], role: 'Agrandit la réserve de fonte.', paie: 'proteines', cout: fois(COUT_BASE, 0.8), duree: secondes(0.5), pv: pv(600) },
  frigo: { nom: 'Frigo géant', le: 'le Frigo géant', famille: 'ressources', taille: 3, nombre: [1, 1, 2, 2, 3, 3], role: 'Agrandit la réserve de protéines.', paie: 'fonte', cout: fois(COUT_BASE, 0.8), duree: secondes(0.5), pv: pv(600) },
  vestiaire: { nom: 'Vestiaire', le: 'le Vestiaire', famille: 'equipe', taille: 3, nombre: [1, 1, 2, 2, 3, 3], role: 'Donne des places dans l’équipe.', paie: 'proteines', cout: fois(COUT_BASE, 1), duree: secondes(0.8), pv: pv(450) },
  entrainement: { nom: 'Salle d’entraînement', le: 'la Salle d’entraînement', famille: 'equipe', taille: 3, nombre: [1, 1, 1, 1, 1, 1], role: 'Chaque niveau débloque de nouveaux équipiers.', paie: 'proteines', cout: fois(COUT_BASE, 1.2), duree: secondes(1), pv: pv(500) },
  coach: { nom: 'Bureau du coach', le: 'le Bureau du coach', famille: 'equipe', taille: 3, nombre: [0, 0, 1, 1, 1, 1], role: 'Améliore les équipiers, un à la fois.', paie: 'proteines', cout: fois(COUT_BASE, 1.4), duree: secondes(1), pv: pv(450) },
  podium: { nom: 'Podium', le: 'le Podium', famille: 'equipe', taille: 2, nombre: [0, 1, 1, 1, 1, 1], role: 'La place des héros : Livio, puis Rato à la Grande Salle 4.', paie: 'proteines', cout: fois(COUT_BASE, 1.5), duree: secondes(1.2), pv: pv(500) },
  disques: { nom: 'Lance-disques', le: 'le Lance-disques', famille: 'defense', taille: 2, nombre: [1, 2, 2, 3, 4, 5], role: 'Tire des disques de fonte sur ce qui court au sol.', paie: 'fonte', cout: fois(COUT_BASE, 1), duree: secondes(0.8), pv: pv(420) },
  elastiques: { nom: 'Tour à élastiques', le: 'la Tour à élastiques', famille: 'defense', taille: 2, nombre: [0, 1, 2, 3, 4, 5], role: 'Longue portée, touche au sol et en l’air.', paie: 'fonte', cout: fois(COUT_BASE, 1.1), duree: secondes(0.9), pv: pv(380) },
  catapulte: { nom: 'Catapulte à kettlebells', le: 'la Catapulte à kettlebells', famille: 'defense', taille: 3, nombre: [0, 0, 1, 1, 2, 3], role: 'Écrase toute une zone. Aveugle de près.', paie: 'fonte', cout: fois(COUT_BASE, 1.5), duree: secondes(1.1), pv: pv(400) },
  ventilo: { nom: 'Ventilo géant', le: 'le Ventilo géant', famille: 'defense', taille: 2, nombre: [0, 0, 0, 1, 1, 2], role: 'Repousse et ralentit, au sol comme en l’air.', paie: 'fonte', cout: fois(COUT_BASE, 1.4), duree: secondes(1), pv: pv(420) },
  enceinte: { nom: 'Enceinte à basses', le: 'l’Enceinte à basses', famille: 'defense', taille: 2, nombre: [0, 0, 0, 0, 1, 2], role: 'Une onde qui frappe tout autour d’elle.', paie: 'fonte', cout: fois(COUT_BASE, 1.6), duree: secondes(1.2), pv: pv(480) },
  mur: { nom: 'Mur', le: 'le Mur', famille: 'mur', taille: 1, nombre: [0, 20, 40, 70, 100, 125], role: 'Un rack en acier qui bloque le passage. Trace-les d’un seul geste.', paie: 'fonte', cout: COUT_MUR, duree: [0, 0, 0, 0, 0, 0], pv: [220, 380, 640, 1000, 1500, 2200] },
  banane: { nom: 'Peau de banane', le: 'la Peau de banane', famille: 'piege', taille: 1, nombre: [0, 0, 2, 3, 4, 5], role: 'Fait glisser le premier qui passe. Se remet en place toute seule.', paie: 'fonte', cout: COUT_PIEGE.slice(2, 3), duree: [0], pv: [1] },
  tapis: { nom: 'Tapis de course', le: 'le Tapis de course', famille: 'piege', taille: 1, nombre: [0, 0, 1, 2, 3, 4], role: 'Renvoie en arrière ceux qui montent dessus.', paie: 'fonte', cout: COUT_PIEGE.slice(3, 4), duree: [0], pv: [1] },
  plante: { nom: 'Plante', le: 'la Plante', famille: 'decor', taille: 1, nombre: [4, 6, 8, 10, 12, 14], role: 'Elle fait plus d’efforts que ta couette.', paie: 'medailles', cout: [2], duree: [0], pv: [1] },
  neon: { nom: 'Néon', le: 'le Néon', famille: 'decor', taille: 1, nombre: [1, 2, 3, 4, 5, 6], role: 'Pour s’entraîner tard. Aucun avantage en combat.', paie: 'medailles', cout: [6], duree: [0], pv: [1] },
  statue: { nom: 'Statue', le: 'la Statue', famille: 'decor', taille: 2, nombre: [0, 1, 1, 2, 2, 3], role: 'À la gloire de ceux qui n’ont pas repoussé leur réveil.', paie: 'medailles', cout: [15], duree: [0], pv: [1] },
}
export const TYPES = Object.keys(BATIMENTS) as TypeBatiment[]

/** Équipiers débloqués à chaque niveau de la Salle d'entraînement. */
export const niveauMaxDe = (t: TypeBatiment): number => BATIMENTS[t].cout.length
export const estPlein = (t: TypeBatiment): boolean => !['piege', 'decor', 'mur'].includes(BATIMENTS[t].famille)
