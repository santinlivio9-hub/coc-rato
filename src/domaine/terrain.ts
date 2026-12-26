import { BATIMENTS, estPlein, type TypeBatiment } from '../catalogue/batiments.ts'
import type { Bien } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { non, oui, payer } from './caisse.ts'
import { evenement } from './commerce.ts'
import { gagner } from './comptes.ts'
import { dedans, libre, occuper, placeLibre, rues, taille, type Occupation, type Pose } from './grille.ts'
import { hasard } from './hasard.ts'
import type { Nature, Partie, Resultat } from './types.ts'
import { niveauSalle, parcelleDe, ranger, solder, village } from './village.ts'

export const NATURE_ICI = -1, PAS_A_MOI = -2
/** Qui occupe chaque case du village : un bâtiment (son identifiant), un arbre ou un rocher (−1), une parcelle pas achetée (−2). */
export function occupation(p: Partie, sauf?: ReadonlySet<number>): Occupation {
  const o = occuper(p.batiments, sauf), aMoi = new Set(p.parcelles)
  for (let y = 0; y < E.TAILLE; y++) for (let x = 0; x < E.TAILLE; x++) if (!aMoi.has(parcelleDe(x, y))) o[y * E.TAILLE + x] = PAS_A_MOI
  for (const n of p.nature) if (o[n.y * E.TAILLE + n.x] === 0) o[n.y * E.TAILLE + n.x] = NATURE_ICI
  return o
}
/** Pourquoi on ne peut pas poser ici, ou `null` si on peut. */
export function obstacle(p: Partie, type: TypeBatiment, x: number, y: number, sauf?: ReadonlySet<number>): string | null {
  const o = occupation(p, sauf)
  if (libre(o, type, x, y)) return null
  const n = taille(type), vus = new Set<number>()
  for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) vus.add(dedans(i, j) ? o[j * E.TAILLE + i]! : PAS_A_MOI)
  return vus.has(PAS_A_MOI) ? 'Cette parcelle n’est pas à toi.' : [...vus].some((v) => v > 0) ? 'La place est prise.' : 'Il faut d’abord dégager la place.'
}
/** Place libre la plus proche. On garde si possible une case de vide autour des bâtiments : le village respire. */
export function placeChezMoi(p: Partie, type: TypeBatiment, x: number, y: number, large = false): [number, number] | null {
  const o = occupation(p), aere = new Int32Array(o)
  if (taille(type) > 1) for (const b of p.batiments) { const n = taille(b.type); if (n > 1) for (let j = b.y - 1; j <= b.y + n; j++) for (let i = b.x - 1; i <= b.x + n; i++) if (dedans(i, j)) aere[j * E.TAILLE + i] ||= b.id }
  return placeLibre(aere, type, x, y) ?? (large ? null : placeLibre(o, type, x, y))
}

/** La route du nord, avant le village : rien n'y pousse, et on y passe même sans posséder la parcelle. */
export const surRoute = (x: number, y: number): boolean => x === E.ROUTE && y < E.FIN_ROUTE
/** Arbres, rochers et cartons d'un village neuf. Peu au milieu, davantage sur les parcelles à acheter. */
export function semer(naissance: number, occupees: readonly Pose[]): Nature[] {
  const h = hasard(naissance * 131 + 17), o = occuper(occupees.map((b, i) => ({ ...b, id: i + 1 }))), l: Nature[] = [], pris = new Set<number>()
  for (let k = 0; k < E.PARCELLES * E.PARCELLES; k++) {
    const milieu = E.PARCELLES_DEPART.includes(k), n = milieu ? 3 : h.entier(9, 14), px = (k % E.PARCELLES) * E.PARCELLE, py = Math.floor(k / E.PARCELLES) * E.PARCELLE
    for (let i = 0; i < n; i++) {
      const x = px + h.entier(0, E.PARCELLE - 1), y = py + h.entier(0, E.PARCELLE - 1), c = y * E.TAILLE + x, r = h()
      if (o[c] || pris.has(c) || surRoute(x, y)) continue
      pris.add(c)
      l.push({ x, y, g: milieu ? (i === 0 ? 'cartons' : i === 1 ? 'rocher' : 'arbre') : r < 0.4 ? 'arbre' : r < 0.68 ? 'sapin' : r < 0.8 ? 'rocher' : r < 0.92 ? 'souche' : 'cartons' })
    }
  }
  return l
}
export interface Degagement { partie: Partie; pieces: number; bien: Bien | null; n: number }
export const gainNature = (p: Partie, g: Nature['g']): { pieces: number; bien: Bien | null; n: number } => {
  const f = E.NATURE[g], [bien, n] = (Object.entries(f.gain) as [Bien, number][])[0] ?? [null, 0]
  return { pieces: (f.pieces ?? 0) * niveauSalle(p), bien, n: n * niveauSalle(p) }
}
export const coutNature = (p: Partie, g: Nature['g']): number => E.NATURE[g].cout * niveauSalle(p)
export function degager(p0: Partie, x: number, y: number): Resultat {
  const n = p0.nature.find((e) => e.x === x && e.y === y)
  if (!n) return non('Il n’y a rien à dégager ici.')
  if (!p0.parcelles.includes(parcelleDe(x, y))) return non('Cette parcelle n’est pas à toi.')
  const q = payer(solder(p0), 'pieces', coutNature(p0, n.g))
  if (!q.ok) return q
  const g = gainNature(p0, n.g)
  let r: Partie = { ...q.partie, nature: q.partie.nature.filter((e) => e !== n), compteurs: { ...q.partie.compteurs, degages: q.partie.compteurs.degages + 1 } }
  if (g.bien) r = ranger(r, g.bien, g.n).partie
  return oui(gagner(r, 'divers', g.pieces))
}

/* Parcelles */
export const prixParcelle = (p: Partie): number => Math.round((E.PRIX_PARCELLE[p.parcelles.length - E.PARCELLES_DEPART.length] ?? 0) * (evenement(p).terrain ?? 1))
export function parcelleFermee(p: Partie, i: number): string | null {
  if (p.parcelles.includes(i)) return 'Elle est déjà à toi.'
  const x = i % E.PARCELLES, y = Math.floor(i / E.PARCELLES)
  if (!p.parcelles.some((j) => Math.abs((j % E.PARCELLES) - x) + Math.abs(Math.floor(j / E.PARCELLES) - y) === 1)) return 'Achète d’abord une parcelle voisine.'
  if (p.parcelles.length >= E.PARCELLES_MAX[niveauSalle(p) - 1]!) return `Il faut la Grande Salle ${E.PARCELLES_MAX.findIndex((n) => n > p.parcelles.length) + 1}.`
  return null
}
export function acheterParcelle(p0: Partie, i: number): Resultat {
  const f = i >= 0 && i < E.PARCELLES * E.PARCELLES ? parcelleFermee(p0, i) : 'Cette parcelle n’existe pas.'
  if (f) return non(f)
  const q = payer(solder(p0), 'pieces', prixParcelle(p0))
  if (!q.ok) return q
  const r: Partie = { ...q.partie, parcelles: [...q.partie.parcelles, i] }
  const y0 = Math.floor(i / E.PARCELLES) * E.PARCELLE
  if (i % E.PARCELLES !== Math.floor(E.ROUTE / E.PARCELLE) || y0 >= E.FIN_ROUTE) return oui(r)
  // La route qui traversait la parcelle vient avec.
  const o = occupation(r), chemins = { ...r.chemins }
  for (let y = y0; y < y0 + E.PARCELLE; y++) { const c = y * E.TAILLE + E.ROUTE; if (!o[c]) chemins[c] ??= 1 }
  return oui({ ...r, chemins })
}

/* Chemins */
/** Revêt d'un geste une suite de cases. Celles qui sont prises sont sautées. */
export function tracer(p0: Partie, cases: readonly (readonly [number, number])[], r: E.Revetement): Resultat {
  const p = solder(p0), o = occupation(p), chemins = { ...p.chemins }
  let n = 0, cout = 0
  for (const [x, y] of cases) {
    const c = y * E.TAILLE + x
    if (!dedans(x, y) || o[c] || chemins[c] === r) continue
    if (p.pieces < cout + E.REVETEMENTS[r].cout) break
    chemins[c] = r; cout += E.REVETEMENTS[r].cout; n++
  }
  if (!n) return cases.some(([x, y]) => dedans(x, y) && !o[y * E.TAILLE + x] && chemins[y * E.TAILLE + x] !== r) ? payer(p, 'pieces', E.REVETEMENTS[r].cout) : non('Rien à tracer ici.')
  const q = payer(p, 'pieces', cout)
  return q.ok ? oui({ ...q.partie, chemins }) : q
}
export function effacer(p0: Partie, cases: readonly (readonly [number, number])[]): Resultat {
  const p = solder(p0), chemins = { ...p.chemins }
  let n = 0
  for (const [x, y] of cases) if (dedans(x, y) && chemins[y * E.TAILLE + x]) { delete chemins[y * E.TAILLE + x]; n++ }
  return n ? oui({ ...p, chemins }) : non('Pas de chemin ici.')
}
/** Relie d'un coup tous les bâtiments à la Grande Salle, au plus court. */
export function relierTout(p: Partie, r: E.Revetement): Resultat {
  // Les chemins déjà là servent d'abord : on ne trace que ce qui manque.
  const v = village(p), isoles = p.batiments.filter((b) => b.type === 'salle' || (estPlein(b.type) && !v.relies.has(b.id)))
  if (isoles.length < 2) return non('Tout est déjà relié.')
  const manque = rues(isoles, occupation(p), p.chemins).filter((c) => !p.chemins[c])
  return manque.length ? tracer(p, manque.map((c) => [c % E.TAILLE, Math.floor(c / E.TAILLE)] as const), r) : non('Pas de passage libre jusqu’à eux.')
}
/** Retire les chemins passés sous un bâtiment. */
export function sousBatiment(chemins: Partie['chemins'], b: Pose): Partie['chemins'] {
  const n = BATIMENTS[b.type].taille
  let r = chemins
  for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) if (r[y * E.TAILLE + x]) { if (r === chemins) r = { ...chemins }; delete r[y * E.TAILLE + x] }
  return r
}
