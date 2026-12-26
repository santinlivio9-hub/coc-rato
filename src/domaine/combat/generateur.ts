import { BATIMENTS, type TypeBatiment } from '../../catalogue/batiments.ts'
import { BUTIN, TAILLE } from '../../catalogue/economie.ts'
import { hasard, melanger, type Hasard } from '../hasard.ts'
import type { BaseCombat, BatimentPose } from './types.ts'

export type Rect = [x: number, y: number, l: number, h: number]
export const PLANS = ['coffre', 'croix', 'deux-cours', 'couloir', 'eventail', 'chicane'] as const
export type NomPlan = (typeof PLANS)[number]

/** Salles closes de chaque plan, dans un carré de côté `c` centré. Deux salles voisines partagent leur mur. */
function salles(plan: NomPlan, c: number, h: Hasard): Rect[] {
  const m = Math.floor((TAILLE - c) / 2), d = c - 1, k = Math.floor(d / 2), petit = Math.max(6, k + 1)
  if (c < 9 || plan === 'coffre') return [[m, m, c, c]]
  if (plan === 'croix') return c < 13 ? [[m, m, c, c]] : [[m, m, k + 1, k + 1], [m + k, m, d - k + 1, k + 1], [m, m + k, k + 1, d - k + 1], [m + k, m + k, d - k + 1, d - k + 1]]
  if (plan === 'deux-cours') return h() < 0.5 ? [[m, m, petit + 1, c], [m + petit, m, c - petit, c]] : [[m, m, c, petit + 1], [m, m + petit, c, c - petit]]
  if (plan === 'couloir') return [[m - 2, m + 2, c + 4, Math.max(7, c - 4)]]
  if (plan === 'eventail') return [[m + 1, m + 1, Math.max(7, c - 3), Math.max(7, c - 3)], [m + c - 3, m + 1, 6, 6], [m + 1, m + c - 3, 6, 6]]
  return [[m, m + 2, c, Math.max(7, c - 4)], [m + 2, m - 3, Math.max(6, c - 5), 6]]
}
const tour = ([x, y, l, h]: Rect): [number, number][] => {
  const r: [number, number][] = []
  for (let i = x; i < x + l; i++) r.push([i, y], [i, y + h - 1])
  for (let j = y + 1; j < y + h - 1; j++) r.push([x, j], [x + l - 1, j])
  return r
}
const cle = (x: number, y: number) => y * TAILLE + x

/** Chaque bâtiment doit pouvoir être touché depuis une case où l'on arrive à pied, murs cassés ou non. */
export function toutAccessible(l: readonly BatimentPose[]): boolean {
  const plein = new Set<number>(), dehors = TAILLE + 2, id = (x: number, y: number) => (y + 1) * dehors + x + 1
  const corps = l.filter((b) => !['mur', 'banane', 'tapis'].includes(b.type) && BATIMENTS[b.type].famille !== 'decor')
  for (const b of corps) { const n = BATIMENTS[b.type].taille; for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) plein.add(id(x, y)) }
  const vu = new Set([0]), file = [0]
  while (file.length) {
    const c = file.pop()!, x = c % dehors, y = Math.floor(c / dehors)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const i = x + dx, j = y + dy, v = j * dehors + i; if (i >= 0 && j >= 0 && i < dehors && j < dehors && !vu.has(v) && !plein.has(v)) { vu.add(v); file.push(v) } }
  }
  return corps.every((b) => { const n = BATIMENTS[b.type].taille; for (let k = 0; k < n; k++) for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + n], [b.x - 1, b.y + k], [b.x + n, b.y + k]] as const) if (vu.has(id(x, y))) return true; return false })
}

/** Ce qui mérite d'être derrière les murs, du plus précieux au moins précieux. */
const DEDANS: TypeBatiment[] = ['catapulte', 'enceinte', 'depot', 'frigo', 'elastiques', 'ventilo', 'disques', 'podium', 'vestiaire', 'coach']
const DEHORS: TypeBatiment[] = ['fonderie', 'bar', 'entrainement']

function essai(h: Hasard, salle: number, force: number): BaseCombat | null {
  const permis = (t: TypeBatiment) => BATIMENTS[t].nombre[salle - 1]!
  // Autour de sa force : une part de bâtiments au niveau de la Grande Salle, le reste un cran dessous.
  const niveau = () => Math.max(1, h() < force ? salle : salle - 1)
  const plan = h.choix(PLANS), murs = new Set<number>(), pieces: Rect[] = []
  for (let c = 19; c >= 6; c--) {
    const r = salles(plan, c, h), m = new Set(r.flatMap(tour).map(([x, y]) => cle(x, y)))
    if (m.size > permis('mur') || r.some(([x, y, l, k]) => x < 1 || y < 1 || x + l > TAILLE - 1 || y + k > TAILLE - 1)) continue
    if (r.some(([, , l, k]) => l < 6 || k < 6)) continue
    m.forEach((v) => murs.add(v)); pieces.push(...r)
    break
  }
  const pris = new Set(murs), l: BatimentPose[] = []
  const tient = (x: number, y: number, n: number, bord: number) => {
    if (x < 1 || y < 1 || x + n > TAILLE - 1 || y + n > TAILLE - 1) return false
    for (let j = y - bord; j < y + n + bord; j++) for (let i = x - bord; i < x + n + bord; i++) if (pris.has(cle(i, j))) return false
    return true
  }
  const poser = (type: TypeBatiment, x: number, y: number, nv = niveau()) => {
    const n = BATIMENTS[type].taille
    for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) pris.add(cle(i, j))
    l.push({ type, niveau: Math.min(nv, BATIMENTS[type].cout.length), x, y })
  }
  const dedans = (type: TypeBatiment, centre: boolean): boolean => {
    const n = BATIMENTS[type].taille, c: [number, number, number][] = []
    for (const [x, y, w, k] of pieces) for (let j = y + 1; j <= y + k - 1 - n; j++) for (let i = x + 1; i <= x + w - 1 - n; i++) if (tient(i, j, n, 0)) c.push([i, j, centre ? Math.abs(i + n / 2 - TAILLE / 2) + Math.abs(j + n / 2 - TAILLE / 2) + h() * 3 : h()])
    if (!c.length) return false
    const [x, y] = c.reduce((a, b) => (b[2] < a[2] ? b : a))
    poser(type, x, y, type === 'salle' ? salle : undefined)
    return true
  }
  const dehors = (type: TypeBatiment): boolean => {
    const n = BATIMENTS[type].taille
    let m: [number, number] | null = null, d = Infinity
    for (let k = 0; k < 90; k++) {
      const x = h.entier(1, TAILLE - 1 - n), y = h.entier(1, TAILLE - 1 - n)
      if (!tient(x, y, n, 1)) continue
      const e = Math.max(Math.abs(x + n / 2 - TAILLE / 2), Math.abs(y + n / 2 - TAILLE / 2)) + h() * 5
      if (e < d) { d = e; m = [x, y] }
    }
    // Base bien remplie : on accepte que deux bâtiments se touchent. L'accès de chacun est vérifié à la fin.
    if (!m) for (let y = 1; y < TAILLE - n; y++) for (let x = 1; x < TAILLE - n; x++) if (tient(x, y, n, 0)) { const e = h(); if (e < d) { d = e; m = [x, y] } }
    if (m) poser(type, m[0], m[1])
    return !!m
  }
  if (!dedans('salle', true) && !dehors('salle')) return null
  const suite = [...DEDANS.flatMap((t) => Array<TypeBatiment>(permis(t)).fill(t)), ...melanger(DEHORS.flatMap((t) => Array<TypeBatiment>(permis(t)).fill(t)), h)]
  for (const t of suite) {
    // Une base trop bien rangée serait la même à chaque fois : un bâtiment sur cinq reste dehors.
    if (!(DEDANS.includes(t) && h() < 0.82 && dedans(t, false)) && !dehors(t)) return null
  }
  for (const v of murs) l.push({ type: 'mur', niveau: niveau(), x: v % TAILLE, y: Math.floor(v / TAILLE) })
  for (const t of ['banane', 'tapis'] as const) for (let k = 0; k < permis(t); k++) for (let e = 0; e < 40; e++) { const x = h.entier(5, 22), y = h.entier(5, 22); if (tient(x, y, 1, 0)) { poser(t, x, y); break } }
  if (!toutAccessible(l)) return null
  const butin = () => Math.round((BUTIN[salle - 1]! * (0.8 + h() * 0.45)) / 10) * 10
  return { batiments: l, butin: { fonte: butin(), proteines: butin() } }
}
/** Base d'un raid libre. `force`, de 0 à 1 : part des bâtiments au niveau de la Grande Salle. */
export function generer(graine: number, salle: number, force = 0.5): BaseCombat {
  const h = hasard(graine)
  for (let k = 0; k < 200; k++) { const b = essai(h, salle, force); if (b) return b }
  throw new Error(`Aucune base pour la graine ${graine}`)
}
