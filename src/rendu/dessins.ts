import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { BIENS, TOUS_BIENS } from '../catalogue/biens.ts'
import { NATURE, PARCELLE, PARCELLES, ROUTE, TAILLE } from '../catalogue/economie.ts'
import { pretes } from '../domaine/production.ts'
import { occupation, surRoute } from '../domaine/terrain.ts'
import type { Partie } from '../domaine/types.ts'
import { capacite, enStock, remplissage, somme } from '../domaine/village.ts'
import type { Saison } from './ambiance.ts'
import { TETES, type Modele } from './batiments.ts'
import type { Dessin } from './scene.ts'

/** Ce que le doigt a touché. Les bâtiments gardent leur identifiant ; le reste a des numéros négatifs. */
export type Touche = { genre: 'batiment'; id: number } | { genre: 'nature'; x: number; y: number } | { genre: 'parcelle'; i: number } | { genre: 'dormeur'; id: number }
const NATURE_ = 10_000, DORMEUR = 1_000_000
export const idNature = (x: number, y: number): number => -(NATURE_ + y * TAILLE + x)
export const idParcelle = (i: number): number => -(100 + i)
export const idDormeur = (id: number): number => -(DORMEUR + id)
export function lireId(id: number): Touche {
  if (id > 0) return { genre: 'batiment', id }
  if (-id >= DORMEUR) return { genre: 'dormeur', id: -id - DORMEUR }
  if (-id >= NATURE_) { const c = -id - NATURE_; return { genre: 'nature', x: c % TAILLE, y: Math.floor(c / TAILLE) } }
  return { genre: 'parcelle', i: -id - 100 }
}

/** Petits hasards d'une case, toujours les mêmes. */
const des = (c: number, k: number): number => { const v = Math.imul((c + 1) * 73_856_093 ^ (k + 1) * 19_349_663, 1_274_126_177); return ((v ^ (v >>> 15)) >>> 0) / 4_294_967_296 }
/** Les réserves se remplissent à l'œil : la part la plus haute parmi les biens gardés là. */
function reserve(p: Partie, garde: 'frais' | 'sec'): number {
  const l = TOUS_BIENS.filter((b) => (BIENS[b].garde === 'frais') === (garde === 'frais'))
  return Math.min(1, somme(l.map((b) => Math.min(1, enStock(p, b) / Math.max(1, capacite(p, b))))) / Math.max(1, l.length * 0.6))
}
const palier = (k: number): number => (k <= 0.02 ? 0 : Math.min(4, Math.ceil(k * 4)))

/** Bâtiment neuf au bout du doigt, avant d'être posé. */
export const NEUF = -1
export const dessinNeuf = (type: TypeBatiment, x: number, y: number): Dessin => ({ id: NEUF, modele: type, n: BATIMENTS[type].taille, x, y, niveau: 1, plein: 2, variante: 0, ...(TETES[type] && { tete: TETES[type]! }) })
/** Cases d'une parcelle. */
export const casesParcelle = (i: number): [number, number][] => Array.from({ length: PARCELLE * PARCELLE }, (_, k) => [(i % PARCELLES) * PARCELLE + (k % PARCELLE), Math.floor(i / PARCELLES) * PARCELLE + Math.floor(k / PARCELLE)])
/** Tout ce qui se voit du village : bâtiments, arbres, panneaux de terrain, dormeurs, clôture et petites herbes. */
export function dessinsVillage(p: Partie, saison: Saison): Dessin[] {
  const l: Dessin[] = [], o = occupation(p), aMoi = new Set(p.parcelles)
  for (const b of p.batiments) l.push({
    id: b.id, modele: b.type, n: BATIMENTS[b.type].taille, x: b.x, y: b.y, niveau: Math.max(1, b.niveau), variante: b.type === 'maison' ? b.id % 5 : 0,
    plein: b.type === 'frigo' ? palier(reserve(p, 'frais')) : b.type === 'depot' ? palier(reserve(p, 'sec')) : pretes(p, b).length ? 4 : palier(remplissage(p, b)),
    ...(b.chantier && { part: Math.min(1, Math.max(0, 1 - (b.chantier.fin - p.t) / b.chantier.duree)), neuf: !b.niveau }), ...(TETES[b.type] && { tete: TETES[b.type]! }),
  })
  for (const n of p.nature) { const c = n.y * TAILLE + n.x; l.push({ id: idNature(n.x, n.y), modele: n.g as Modele & keyof typeof NATURE, n: 1, x: n.x, y: n.y, niveau: n.g === 'arbre' ? saison + 1 : 1, variante: n.g === 'arbre' ? Math.floor(des(c, 1) * 3) : n.g === 'sapin' ? c % 2 : 0, ry: n.g === 'cartons' ? 0 : des(c, 2) * 6, k: 0.82 + des(c, 3) * 0.3 }) }
  for (const d of p.dormeurs.liste) l.push({ id: idDormeur(d.id), modele: d.g, n: 1, x: d.x, y: d.y, niveau: 1, ry: 0.5 })
  const voisine = (i: number) => p.parcelles.some((j) => Math.abs((j % PARCELLES) - (i % PARCELLES)) + Math.abs(Math.floor(j / PARCELLES) - Math.floor(i / PARCELLES)) === 1)
  for (let i = 0; i < PARCELLES * PARCELLES; i++) if (!aMoi.has(i) && voisine(i)) l.push({ id: idParcelle(i), modele: 'avendre', n: 1, x: (i % PARCELLES) * PARCELLE + 3, y: Math.floor(i / PARCELLES) * PARCELLE + 3, niveau: 1, k: 1.35 })
  // Clôture : un pas par bord de case entre chez soi et le reste, sauf sur la route.
  const moi = (x: number, y: number) => x >= 0 && y >= 0 && x < TAILLE && y < TAILLE && aMoi.has(Math.floor(y / PARCELLE) * PARCELLES + Math.floor(x / PARCELLE))
  let m = -3_000_000
  const pas = (x: number, y: number, ry: number) => l.push({ id: m--, modele: 'palissade', n: 0, x, y, niveau: 1, ry, muet: true })
  for (let y = -1; y < TAILLE; y++) for (let x = -1; x < TAILLE; x++) {
    const a = moi(x, y)
    if (a !== moi(x, y + 1) && !(x === ROUTE && !a)) pas(x + 0.5, y + 1, 0)
    if (a !== moi(x + 1, y)) pas(x + 1, y + 0.5, Math.PI / 2)
  }
  // Touffes et cailloux dans l'herbe libre
  for (let y = 0; y < TAILLE; y++) for (let x = 0; x < TAILLE; x++) {
    const c = y * TAILLE + x, a = des(c, 5), u = moi(x, y)
    if (o[c]! > 0 || o[c] === -1 || p.chemins[c] || (!u && surRoute(x, y)) || a > (u ? 0.09 : 0.3) || (x % PARCELLE === 3 && y % PARCELLE === 3)) continue
    l.push({ id: -4_000_000 - c, modele: a < 0.02 ? 'caillou' : 'epi', n: 0, x: x + 0.2 + des(c, 6) * 0.6, y: y + 0.2 + des(c, 7) * 0.6, niveau: 1, ry: a * 70, k: 0.8 + des(c, 8) * 0.6, muet: true })
  }
  return l
}
