import { BATIMENTS, type TypeBatiment } from '../../catalogue/batiments.ts'
import type { Bien } from '../../catalogue/biens.ts'
import { BUTIN, CAISSES, CHAMP } from '../../catalogue/economie.ts'
import { COMPOSITION } from '../../catalogue/ennemis.ts'
import { hasard, melanger, type Hasard } from '../hasard.ts'
import type { Nature } from '../types.ts'
import type { BaseCombat, BatimentPose } from './types.ts'

/** Rues d'un village, en suites de points, et le coin de sa Grande Salle. Le reste vient se coller le long des rues. */
interface Plan { rues: [number, number][][]; salle: [number, number] }
const carre = (a: number, b: number, c: number, d: number): [number, number][] => [[a, b], [c, b], [c, d], [a, d], [a, b]]
export const PLANS: Record<string, Plan> = {
  carrefour: { rues: [[[2, 13], [25, 13]], [[13, 2], [13, 25]]], salle: [14, 14] },
  rue: { rues: [[[1, 13], [26, 13]], [[5, 6], [5, 20]], [[13, 5], [13, 21]], [[21, 6], [21, 20]]], salle: [14, 9] },
  place: { rues: [carre(9, 9, 18, 18), [[13, 1], [13, 9]], [[13, 18], [13, 26]], [[1, 13], [9, 13]], [[18, 13], [26, 13]]], salle: [12, 12] },
  hameaux: { rues: [carre(4, 4, 11, 11), carre(16, 16, 23, 23), [[11, 11], [16, 11], [16, 16]], [[1, 4], [4, 4]], [[23, 23], [26, 23]]], salle: [6, 6] },
  peigne: { rues: [[[4, 2], [4, 25]], [[4, 6], [24, 6]], [[4, 13], [25, 13]], [[4, 20], [24, 20]]], salle: [11, 9] },
  escalier: { rues: [[[2, 3], [10, 3], [10, 11], [17, 11], [17, 18], [25, 18], [25, 25]], [[10, 11], [3, 11], [3, 19]], [[17, 11], [23, 11], [23, 5]]], salle: [12, 13] },
}
const cle = (x: number, y: number) => y * CHAMP + x

/** Chaque bâtiment doit pouvoir être touché depuis une case où l'on arrive à pied. */
export function toutAccessible(l: readonly BatimentPose[]): boolean {
  const plein = new Set<number>(), dehors = CHAMP + 2, id = (x: number, y: number) => (y + 1) * dehors + x + 1
  const corps = l.filter((b) => !['piege', 'decor', 'trophee'].includes(BATIMENTS[b.type].famille))
  for (const b of corps) { const n = BATIMENTS[b.type].taille; for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) plein.add(id(x, y)) }
  const vu = new Set([0]), file = [0]
  while (file.length) {
    const c = file.pop()!, x = c % dehors, y = Math.floor(c / dehors)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const i = x + dx, j = y + dy, v = j * dehors + i; if (i >= 0 && j >= 0 && i < dehors && j < dehors && !vu.has(v) && !plein.has(v)) { vu.add(v); file.push(v) } }
  }
  return corps.every((b) => { const n = BATIMENTS[b.type].taille; for (let k = 0; k < n; k++) for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + n], [b.x - 1, b.y + k], [b.x + n, b.y + k]] as const) if (vu.has(id(x, y))) return true; return false })
}

/** Près de la Grande Salle d'abord : ce qui la garde et ce qui a de la valeur. Le reste s'étale vers les champs. */
const PRES: TypeBatiment[] = ['catapulte', 'enceinte', 'depot', 'elastiques', 'boutique', 'ventilo', 'disques', 'frigo']
const LOIN: TypeBatiment[] = ['bar', 'cuisine', 'forge', 'marche', 'vestiaire', 'maison', 'etable', 'scierie', 'fonderie', 'poulailler', 'serre', 'coton', 'champ', 'menuiserie', 'couture']

function essai(h: Hasard, salle: number, force: number, special?: TypeBatiment): Omit<BaseCombat, 'butin'> | null {
  const nombre = (t: TypeBatiment) => (COMPOSITION[t]?.[salle - 1] ?? 0) + (t === special ? 2 : 0)
  // Autour de sa force : une part de bâtiments au niveau de la Grande Salle, le reste un cran dessous.
  const niveau = () => Math.max(1, h() < force ? salle : salle - 1)
  const plan = PLANS[h.choix(Object.keys(PLANS))]!, tourne = h() < 0.5, mx = h() < 0.5, my = h() < 0.5
  // Le même plan, tourné ou en miroir, donne huit villages différents.
  const place = (x: number, y: number, n = 1): [number, number] => { const i = mx ? CHAMP - n - x : x, j = my ? CHAMP - n - y : y; return tourne ? [j, i] : [i, j] }
  const rues = new Set<number>(), pris = new Set<number>(), l: BatimentPose[] = []
  for (const r of plan.rues) for (let k = 0; k + 1 < r.length; k++) {
    const [x0, y0] = r[k]!, [x1, y1] = r[k + 1]!, n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= n; i++) { const c = cle(...place(x0 + Math.sign(x1 - x0) * i, y0 + Math.sign(y1 - y0) * i)); rues.add(c); pris.add(c) }
  }
  const tient = (x: number, y: number, n: number) => {
    if (x < 1 || y < 1 || x + n > CHAMP - 1 || y + n > CHAMP - 1) return false
    for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (pris.has(cle(i, j))) return false
    return true
  }
  const borde = (x: number, y: number, n: number) => { for (let k = 0; k < n; k++) if (rues.has(cle(x + k, y - 1)) || rues.has(cle(x + k, y + n)) || rues.has(cle(x - 1, y + k)) || rues.has(cle(x + n, y + k))) return true; return false }
  const poser = (type: TypeBatiment, x: number, y: number, nv = niveau()) => {
    const n = BATIMENTS[type].taille
    for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) pris.add(cle(i, j))
    l.push({ type, niveau: Math.min(nv, BATIMENTS[type].cout.length), x, y })
  }
  const [sx, sy] = place(...plan.salle, 4)
  if (!tient(sx, sy, 4)) return null
  poser('salle', sx, sy, salle)
  const loger = (type: TypeBatiment, pres: number): boolean => {
    const n = BATIMENTS[type].taille
    let m: [number, number] | null = null, d = Infinity
    for (let y = 1; y < CHAMP - n; y++) for (let x = 1; x < CHAMP - n; x++) {
      if (!tient(x, y, n)) continue
      const e = (Math.abs(x + n / 2 - sx - 2) + Math.abs(y + n / 2 - sy - 2)) * pres + h() * 9 + (borde(x, y, n) ? 0 : 30)
      if (e < d) { d = e; m = [x, y] }
    }
    if (m) poser(type, m[0], m[1])
    return !!m
  }
  const liste = (t: TypeBatiment[]) => t.flatMap((e) => Array<TypeBatiment>(nombre(e)).fill(e))
  for (const t of liste(PRES)) if (!loger(t, 0.9)) return null
  for (const t of melanger(liste(LOIN), h)) if (!loger(t, 0.25)) return null
  for (const t of ['banane', 'tapis'] as const) { const c = melanger([...rues], h).filter((v) => !l.some((b) => cle(b.x, b.y) === v)); for (let k = 0; k < nombre(t); k++) if (c[k] !== undefined) l.push({ type: t, niveau: 1, x: c[k]! % CHAMP, y: Math.floor(c[k]! / CHAMP) }) }
  if (!toutAccessible(l)) return null
  const nature: Nature[] = []
  for (let k = 0; k < 46; k++) { const x = h.entier(0, CHAMP - 1), y = h.entier(0, CHAMP - 1), r = h(); if (!pris.has(cle(x, y))) { pris.add(cle(x, y)); nature.push({ x, y, g: r < 0.45 ? 'arbre' : r < 0.75 ? 'sapin' : r < 0.88 ? 'rocher' : 'souche' }) } }
  return { batiments: l, chemins: [...rues], nature }
}
/** Village à piller. `force`, de 0 à 1 : part des bâtiments au niveau de la Grande Salle. */
export function generer(graine: number, salle: number, force = 0.5, special?: { type: TypeBatiment; bien: Bien }): BaseCombat {
  const h = hasard(graine)
  for (let k = 0; k < 200; k++) {
    const b = essai(h, salle, force, special?.type)
    if (b) return { ...b, bien: special?.bien ?? 'bois', butin: { pieces: Math.round((BUTIN[salle - 1]! * (0.85 + h() * 0.35)) / 10) * 10, caisses: CAISSES[salle - 1]! } }
  }
  throw new Error(`Aucun village pour la graine ${graine}`)
}
