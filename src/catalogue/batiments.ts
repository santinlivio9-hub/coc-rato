import type { Matiere, TypeAtelier } from './biens.ts'
import * as E from './economie.ts'

export type TypeProducteur = 'champ' | 'etable' | 'scierie' | 'fonderie' | 'poulailler' | 'serre' | 'coton'
export type TypeService = 'fontaine' | 'sauna' | 'kiosque' | 'parc' | 'piscine' | 'stade'
export type TypeDecor = 'fleurs' | 'plante' | 'bancpublic' | 'lampadaire' | 'haie' | 'neon' | 'sapinfete' | 'statue' | 'arche'
export type TypeTrophee = 'canapedor' | 'reveilgeant' | 'cafetiere' | 'couronne'
/** Ce que l'on ne trouve que chez La Flemme. */
export type TypeDefense = 'disques' | 'elastiques' | 'catapulte' | 'ventilo' | 'enceinte' | 'banane' | 'tapis'
export type TypeBatiment =
  | 'salle' | TypeProducteur | TypeAtelier | 'boutique' | 'quai' | 'marche' | 'maison' | TypeService
  | 'frigo' | 'depot' | 'vestiaire' | 'entrainement' | 'coach' | 'podium' | TypeDecor | TypeTrophee | TypeDefense
export type Famille = 'coeur' | 'ferme' | 'atelier' | 'commerce' | 'vie' | 'service' | 'reserve' | 'equipe' | 'decor' | 'trophee' | 'defense' | 'piege'

export interface FicheBatiment {
  nom: string
  /** Nom à employer dans une phrase, avec son article. */
  le: string
  famille: Famille
  taille: number
  /** Nombre permis selon la Grande Salle, de 1 à 10. */
  nombre: number[]
  role: string
  /** Prix pour atteindre chaque niveau : pièces, bois, fonte. */
  cout: number[]
  bois: number[]
  fonte: number[]
  /** Payé en médailles plutôt qu'en pièces. */
  medailles?: boolean
  duree: number[]
  /** Solidité, quand il se trouve chez La Flemme. */
  pv: number[]
  /** Points de charme donnés au village. */
  charme?: number
}

const arrondi = (n: number) => { const p = n < 100 ? 5 : n < 1000 ? 10 : n < 10_000 ? 100 : 500; return Math.round(n / p) * p }
const PV = [1.6, 1.9, 2.9, 3.5, 5.5, 6.7, 8.2, 10, 12.2, 14.8]
const pv = (base: number) => PV.map((k) => Math.round(base * k))
/** Complète une liste jusqu'au niveau 10 : en gardant la dernière valeur, ou en gardant le même pas. */
const dix = (l: number[]): number[] => Array.from({ length: E.NIVEAU_MAX }, (_, i) => l[i] ?? l.at(-1)!)
const suite = (l: number[]): number[] => Array.from({ length: E.NIVEAU_MAX }, (_, i) => l[i] ?? l.at(-1)! + (i - l.length + 1) * (l.at(-1)! - l.at(-2)!))
const zeros = (n: number) => Array.from({ length: n }, () => 0)
/** Bâtiment ordinaire : son prix et sa durée suivent la base commune, à un facteur près. */
const bati = (nom: string, le: string, famille: Famille, taille: number, nombre: number[], k: number, d: number, solide: number, role: string, plus: Partial<FicheBatiment> = {}): FicheBatiment => ({
  nom, le, famille, taille, nombre: dix(nombre), role, cout: E.COUT_BASE.map((n) => arrondi(n * k)), bois: E.BOIS_BASE.map((n) => Math.round(n * k)), fonte: E.FONTE_BASE.map((n) => Math.round(n * k)),
  duree: E.DUREE_BASE.map((n) => Math.round(n * d)), pv: pv(solide), ...plus,
})
/** Service : trois niveaux, qui s'ouvrent avec la Grande Salle. */
const service = (nom: string, le: string, taille: number, nombre: number[], depuis: number, role: string, plus: Partial<FicheBatiment> = {}): FicheBatiment => {
  const n = [depuis, depuis + 1, depuis + 2].map((s) => Math.min(E.NIVEAU_MAX - 1, s))
  return { nom, le, famille: 'service', taille, nombre: dix(nombre), role, cout: n.map((i, k) => arrondi(E.COUT_BASE[i]! * (1 + k * 0.5))), bois: n.map((i) => E.BOIS_BASE[i]!), fonte: n.map((i) => E.FONTE_BASE[i]!), duree: n.map((i) => Math.round(E.DUREE_BASE[i]! * 0.7)), pv: pv(300), ...plus }
}
const decor = (nom: string, le: string, taille: number, nombre: number[], cout: number, charme: number, role: string, plus: Partial<FicheBatiment> = {}): FicheBatiment => ({ nom, le, famille: 'decor', taille, nombre: suite(nombre), role, cout: [cout], bois: [0], fonte: [0], duree: [0], pv: [1], charme, ...plus })
const trophee = (nom: string, le: string, role: string): FicheBatiment => ({ ...decor(nom, le, 2, zeros(E.NIVEAU_MAX), 0, 12, role), famille: 'trophee' })
const ennemi = (nom: string, le: string, taille: number, solide: number, role: string, famille: Famille = 'defense'): FicheBatiment => ({ nom, le, famille, taille, nombre: zeros(E.NIVEAU_MAX), role, cout: zeros(E.NIVEAU_MAX), bois: zeros(E.NIVEAU_MAX), fonte: zeros(E.NIVEAU_MAX), duree: zeros(E.NIVEAU_MAX), pv: famille === 'piege' ? dix([1]) : pv(solide) })
const UN = dix([1])

export const BATIMENTS: Record<TypeBatiment, FicheBatiment> = {
  salle: { nom: 'Grande Salle', le: 'la Grande Salle', famille: 'coeur', taille: 4, nombre: UN, role: 'Le cœur du village. Aucun bâtiment ne dépasse son niveau.', cout: E.COUT_SALLE, bois: E.BOIS_SALLE, fonte: E.FONTE_SALLE, duree: E.DUREE_SALLE, pv: pv(1500), charme: 4 },

  champ: bati('Champ d’avoine', 'le Champ d’avoine', 'ferme', 3, [2, 2, 3, 3, 4, 4, 4, 5], 0.6, 0.5, 250, 'Donne de l’avoine, même quand tu dors.'),
  etable: bati('Étable', 'l’Étable', 'ferme', 3, [1, 2, 2, 2, 3, 3], 0.8, 0.5, 400, 'Donne du lait, base des shakers.'),
  scierie: bati('Scierie', 'la Scierie', 'ferme', 3, [1, 1, 1, 2, 2, 2], 0.8, 0.5, 420, 'Donne du bois, pour bâtir et pour les meubles.'),
  fonderie: bati('Fonderie', 'la Fonderie', 'ferme', 3, [1, 1, 1, 2, 2, 2], 1, 0.6, 450, 'Donne de la fonte, pour bâtir et pour les haltères.'),
  poulailler: bati('Poulailler', 'le Poulailler', 'ferme', 3, [0, 1, 1, 2, 2, 2], 0.9, 0.5, 350, 'Donne des œufs. Et un réveil gratuit.'),
  serre: bati('Serre à bananes', 'la Serre à bananes', 'ferme', 3, [0, 0, 1, 1, 2, 2], 1.1, 0.6, 320, 'Donne des bananes, même en décembre.'),
  coton: bati('Champ de coton', 'le Champ de coton', 'ferme', 3, [0, 0, 0, 1, 1, 2], 1.1, 0.6, 250, 'Donne du coton pour l’atelier de couture.'),

  bar: bati('Bar à shakers', 'le Bar à shakers', 'atelier', 3, UN, 1, 0.7, 400, 'Transforme le lait en shakers.'),
  cuisine: bati('Cuisine', 'la Cuisine', 'atelier', 3, [0, 1, 1, 1, 1, 1], 1.2, 0.7, 420, 'Porridges, omelettes, barres et pancakes.'),
  forge: bati('Forge', 'la Forge', 'atelier', 3, [0, 0, 1, 1, 1, 1], 1.3, 0.8, 480, 'Transforme la fonte en haltères.'),
  menuiserie: bati('Menuiserie', 'la Menuiserie', 'atelier', 3, [0, 0, 0, 1, 1, 1], 1.3, 0.8, 450, 'Transforme le bois en box de saut et en bancs.'),
  couture: bati('Atelier de couture', 'l’Atelier de couture', 'atelier', 3, [0, 0, 0, 0, 1, 1], 1.4, 0.8, 420, 'Transforme le coton en serviettes, débardeurs et sacs de frappe.'),

  boutique: bati('Boutique', 'la Boutique', 'commerce', 3, [1, 1, 2, 2, 3, 3], 1.1, 0.7, 450, 'Vend ce que tu mets en rayon, même en ton absence.'),
  quai: bati('Quai des commandes', 'le Quai des commandes', 'commerce', 3, UN, 1, 0.6, 400, 'Des gens commandent. Ça paie mieux que la boutique.'),
  marche: bati('Marché', 'le Marché', 'commerce', 3, [0, 1, 1, 1, 1, 1], 1, 0.6, 350, 'Vend tout, tout de suite, au prix du jour. Achète aussi des matières.'),

  maison: bati('Maison', 'la Maison', 'vie', 2, [2, 3, 4, 5, 6, 7, 8, 8, 9], 0.7, 0.5, 260, 'Loge des habitants. Sans eux, personne ne travaille.', { charme: 1 }),
  fontaine: service('Fontaine à eau', 'la Fontaine à eau', 2, [0, 1, 1, 1, 1, 1], 1, 'On s’y raconte ses séances. Surtout celles qu’on n’a pas faites.'),
  sauna: service('Douches et sauna', 'les Douches et le sauna', 3, [0, 0, 1, 1, 1, 1], 2, 'Tout le monde sort d’ici de bonne humeur.'),
  kiosque: service('Kiosque à musique', 'le Kiosque à musique', 3, [0, 0, 0, 1, 1, 1], 3, 'La playlist tourne en boucle depuis l’ouverture.'),
  parc: service('Aire de jeux', 'l’Aire de jeux', 3, [0, 0, 0, 0, 1, 1], 4, 'Barres parallèles pour les grands, toboggan pour tout le monde.'),
  piscine: service('Piscine', 'la Piscine', 3, [0, 0, 0, 0, 0, 0, 1], 6, 'Vingt-cinq mètres. Le bonnet est obligatoire, l’excuse non.', { charme: 10 }),
  stade: service('Stade', 'le Stade', 4, [0, 0, 0, 0, 0, 0, 0, 0, 1], 8, 'Un tour de piste fait 400 m. Personne n’a dit combien de tours.', { charme: 18 }),

  frigo: bati('Frigo géant', 'le Frigo géant', 'reserve', 3, [1, 1, 1, 2, 2, 2], 0.9, 0.5, 600, 'Garde plus de chaque produit frais.'),
  depot: bati('Dépôt', 'le Dépôt', 'reserve', 3, [1, 1, 1, 2, 2, 2], 0.9, 0.5, 600, 'Garde plus de bois, de fonte, de coton et d’objets.'),

  vestiaire: bati('Vestiaire', 'le Vestiaire', 'equipe', 3, [1, 1, 1, 2, 2, 2], 1, 0.7, 450, 'Donne des places dans l’équipe de pillage.'),
  entrainement: bati('Salle d’entraînement', 'la Salle d’entraînement', 'equipe', 3, UN, 1.1, 0.8, 500, 'Chaque niveau débloque de nouveaux équipiers.'),
  coach: bati('Bureau du coach', 'le Bureau du coach', 'equipe', 3, [0, 0, 1, 1, 1, 1], 1.2, 0.8, 450, 'Améliore les équipiers, un à la fois.'),
  podium: bati('Podium', 'le Podium', 'equipe', 2, [0, 1, 1, 1, 1, 1], 1.2, 0.9, 500, 'La place des héros : Livio, puis Rato à la Grande Salle 4.', { charme: 2 }),

  fleurs: decor('Massif de fleurs', 'le Massif de fleurs', 1, [6, 10, 14, 18, 22, 26], 30, 1, 'Planté par quelqu’un qui s’est levé tôt.'),
  plante: decor('Plante en pot', 'la Plante en pot', 1, [4, 6, 8, 10, 12, 14], 40, 1, 'Elle fait plus d’efforts que ta couette.'),
  bancpublic: decor('Banc public', 'le Banc public', 1, [2, 4, 6, 8, 10, 12], 80, 1.5, 'Pour souffler. Cinq minutes, pas l’après-midi.'),
  lampadaire: decor('Lampadaire', 'le Lampadaire', 1, [2, 4, 6, 8, 10, 12], 120, 2, 'S’allume le soir, pour les séances tardives.'),
  haie: decor('Haie taillée', 'la Haie taillée', 1, [0, 8, 12, 16, 20, 24], 60, 1, 'Taillée au cordeau, comme un planning tenu.'),
  sapinfete: decor('Sapin décoré', 'le Sapin décoré', 1, [1, 1, 2, 2, 3, 3], 250, 3, 'Les boules sont des kettlebells peintes.'),
  neon: decor('Néon', 'le Néon', 1, [1, 2, 3, 4, 5, 6], 6, 4, 'Pour s’entraîner tard, avec style.', { medailles: true }),
  statue: decor('Statue', 'la Statue', 2, [0, 1, 1, 2, 2, 3], 15, 9, 'À la gloire de ceux qui n’ont pas repoussé leur réveil.', { medailles: true }),
  arche: decor('Arche de départ', 'l’Arche de départ', 2, [0, 0, 1, 1, 1, 1], 20, 10, 'Départ, arrivée : c’est la même, ça motive.', { medailles: true }),

  canapedor: trophee('Canapé en or', 'le Canapé en or', 'Pris au Salon. On ne s’assoit pas dessus.'),
  reveilgeant: trophee('Réveil géant', 'le Réveil géant', 'Pris à la Chambre. Le bouton « encore 5 min » a été soudé.'),
  cafetiere: trophee('Cafetière monumentale', 'la Cafetière monumentale', 'Prise au Bureau. Elle a vu passer toutes les réunions.'),
  couronne: trophee('Couronne de La Flemme', 'la Couronne de La Flemme', 'Prise à Canapéville. Elle est rembourrée, évidemment.'),

  disques: ennemi('Lance-disques', 'le Lance-disques', 2, 420, 'Tire des disques de fonte sur ce qui court au sol.'),
  elastiques: ennemi('Tour à élastiques', 'la Tour à élastiques', 2, 380, 'Longue portée, touche au sol et en l’air.'),
  catapulte: ennemi('Catapulte à kettlebells', 'la Catapulte à kettlebells', 3, 400, 'Écrase toute une zone. Aveugle de près.'),
  ventilo: ennemi('Ventilo géant', 'le Ventilo géant', 2, 420, 'Repousse et ralentit, au sol comme en l’air.'),
  enceinte: ennemi('Enceinte à basses', 'l’Enceinte à basses', 2, 480, 'Une onde qui frappe tout autour d’elle.'),
  banane: ennemi('Peau de banane', 'la Peau de banane', 1, 1, 'Fait glisser le premier qui passe.', 'piege'),
  tapis: ennemi('Tapis de course', 'le Tapis de course', 1, 1, 'Renvoie en arrière ceux qui montent dessus.', 'piege'),
}
export const TYPES = Object.keys(BATIMENTS) as TypeBatiment[]
/** Ce que le joueur peut avoir chez lui. */
export const MIENS = TYPES.filter((t) => !['defense', 'piege'].includes(BATIMENTS[t].famille))

/** Ce que donne chaque producteur, par heure au niveau 1. */
export const PRODUCTION: Record<TypeProducteur, { bien: Matiere; heure: number }> = {
  champ: { bien: 'avoine', heure: 60 }, etable: { bien: 'lait', heure: 45 }, scierie: { bien: 'bois', heure: 30 }, fonderie: { bien: 'fonte', heure: 24 },
  poulailler: { bien: 'oeufs', heure: 36 }, serre: { bien: 'bananes', heure: 20 }, coton: { bien: 'coton', heure: 22 },
}
export const estProducteur = (t: TypeBatiment): t is TypeProducteur => BATIMENTS[t].famille === 'ferme'
export const estAtelier = (t: TypeBatiment): t is TypeAtelier => BATIMENTS[t].famille === 'atelier'
export const niveauMaxDe = (t: TypeBatiment): number => BATIMENTS[t].cout.length
/** Vrai pour ce qui demande un ouvrier et un chantier : tout, sauf les décors et les pièges. */
export const estPlein = (t: TypeBatiment): boolean => !['piege', 'decor', 'trophee'].includes(BATIMENTS[t].famille)
/** Postes de travail à pourvoir, selon le niveau. */
export const emplois = (t: TypeBatiment, niveau: number): number => {
  const n = Math.ceil(niveau / 2)
  switch (BATIMENTS[t].famille) { case 'ferme': return n; case 'atelier': return n + 1; case 'commerce': return t === 'boutique' ? n : Math.min(1, n); default: return 0 }
}
