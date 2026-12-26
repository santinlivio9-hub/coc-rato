/* Le vestiaire : ce qui est à tout le monde, ce qui se gagne, et à quel prix. Les vêtements eux-mêmes sont dans `mascotte/garderobe.ts`. */
import { EXCLUSIFS } from '../mascotte/exclusifs.ts'
import { article, LOOK_DEFAUT, RAYONS, TENUES, type Article, type Habits, type Perso, type Rayon, type Tenue } from '../mascotte/garderobe.ts'
import { ALLURES } from './allures.ts'

export type Rarete = 'base' | 'commun' | 'rare' | 'epique' | 'or'
export const RARETES: Record<Rarete, { nom: string; prix: number }> = {
  base: { nom: 'À tout le monde', prix: 0 }, commun: { nom: 'Courant', prix: 12 }, rare: { nom: 'Rare', prix: 30 }, epique: { nom: 'Épique', prix: 60 }, or: { nom: 'Légendaire', prix: 120 },
}
/** Coiffures, couleurs de cheveux et barbes : à tout le monde. */
export const OUVERTS: readonly Rayon[] = ['cheveux', 'couleurs', 'barbe']
/** Ce que portent les gens du village, et de quoi composer dès le premier jour. */
const DE_BASE = new Set([
  ...Object.values(ALLURES).flatMap((a) => Object.entries({ ...TENUES.find((t) => t.id === a.tenue)!.habits, ...a.habits }).map(([r, id]) => `${r}/${id}`)),
  ...Object.values(LOOK_DEFAUT).flatMap((l) => Object.entries(l.habits).map(([r, id]) => `${r}/${id}`)),
  'hauts/torse-nu', 'hauts/tshirt-blanc', 'hauts/tshirt-noir', 'hauts/tshirt-gris', 'hauts/sweat-gris', 'hauts/debardeur-blanc', 'hauts/compression', 'hauts/qamis-blanc', 'bas/jogging-gris', 'bas/short-blanc', 'bas/pantalon-blanc', 'bas/legging',
  'chaussures/pieds-nus', 'chaussures/claquettes', 'chaussures/chaussettes', 'chaussures/baskets-rouges', 'chapeaux/casquette-noire', 'chapeaux/bonnet-noir', 'lunettes/carrees-noires', 'accessoires/serviette', 'mains/shaker', 'mains/haltere',
])
const EPIQUES = /^(qamis-|costume|kimono|perfecto|cape|ailes|couronne|lauriers|viking|sorcier|haut-de-forme|medaille|trophee|montre-or|pantalon-cuir|aureole)/
const SIMPLES = new Set([undefined, 'uni', 'cotes', 'denim', 'suede'])
export function rareteDe(r: Rayon, a: Article): Rarete {
  if (EXCLUSIFS[r]?.some((e) => e.id === a.id)) return OUVERTS.includes(r) ? 'rare' : 'or'
  if (a.id === 'rien' || OUVERTS.includes(r) || DE_BASE.has(`${r}/${a.id}`)) return 'base'
  return EPIQUES.test(a.id) ? 'epique' : SIMPLES.has(a.l[0]?.t.m) ? 'commun' : 'rare'
}
export const DECORS_RARES = ['volcan', 'trone', 'arene', 'dojo', 'disco', 'aurore', 'cyber', 'podium'] as const
export const PRIX_DECOR = 60
/** Tout ce qui se gagne, avec sa rareté. Clé : `rayon/article`, ou `decor/nom`. */
export const A_GAGNER: ReadonlyMap<string, Rarete> = new Map([
  ...(Object.keys(RAYONS) as Rayon[]).flatMap((r) => RAYONS[r].map((a) => [`${r}/${a.id}`, rareteDe(r, a)] as const)).filter(([, q]) => q !== 'base'),
  ...DECORS_RARES.map((d) => [`decor/${d}`, 'epique'] as const),
])
export const prixArticle = (id: string): number => { const q = A_GAGNER.get(id); return q ? RARETES[q].prix : 0 }
export const nomArticle = (id: string, decors: readonly { id: string; nom: string }[] = []): string => { const [r, a] = id.split('/') as [Rayon, string]; return r in RAYONS ? article(r, a).nom : decors.find((d) => d.id === a)?.nom ?? a }
/** Remise quand on prend plusieurs pièces d'un coup. */
export const REMISE_TENUE = 0.8

/** Bobines de fil gagnées en jouant. */
export const BOBINES = { depart: 40, chantier: 1, mission: 4, succes: 5, commande: 1, disque: 1, nouveauDisque: 4 }
export const TEXTE_MAX = 12
export const TENUES_MAX = 60

/** Qui s'habille : les deux héros, l'équipe, et les gens du village. */
export const NOMS: Record<string, string> = {
  fermier: 'Fermier', cuisinier: 'Cuisinier', bucheron: 'Bûcheron', couturiere: 'Couturière', vendeur: 'Vendeur', livreur: 'Livreur', etudiant: 'Étudiant', randonneur: 'Randonneur', ancien: 'Ancien', pyjama: 'Dormeur',
}
export const PERSO_DE = (qui: string): Perso => ALLURES[qui]!.perso
export const habitsDe = (qui: string): Habits => { const a = ALLURES[qui]!; return { ...LOOK_DEFAUT[a.perso].habits, ...TENUES.find((t) => t.id === a.tenue)!.habits, ...a.habits } }
export const TENUES_PRETES: readonly Tenue[] = TENUES

/** Couleurs proposées pour teindre un vêtement. */
export const PALETTE: readonly (readonly [string, string])[] = [
  ['#f4f1ea', 'Blanc'], ['#c9c6c0', 'Gris clair'], ['#85888f', 'Gris'], ['#3a3d45', 'Anthracite'], ['#1d1c20', 'Noir'], ['#7b1a2b', 'Bordeaux'], ['#c8202b', 'Rouge'], ['#ff5d6c', 'Corail'],
  ['#f0661c', 'Orange'], ['#ff9a2e', 'Abricot'], ['#f3c019', 'Jaune'], ['#e6ab2e', 'Or'], ['#a9c93a', 'Anis'], ['#1f7a4a', 'Vert'], ['#1f4a38', 'Sapin'], ['#38c0a8', 'Turquoise'],
  ['#4fb8f0', 'Ciel'], ['#1f56b8', 'Bleu'], ['#1b2a5c', 'Marine'], ['#5a2d91', 'Violet'], ['#9a6cf0', 'Lilas'], ['#e58fa8', 'Rose'], ['#d9a55c', 'Sable'], ['#6b4226', 'Marron'],
]
