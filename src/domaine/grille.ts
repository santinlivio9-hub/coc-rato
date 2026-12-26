import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { TAILLE } from '../catalogue/economie.ts'

export interface Pose { type: TypeBatiment; x: number; y: number }
export type Occupation = Int32Array
export const taille = (t: TypeBatiment): number => BATIMENTS[t].taille

/** Qui occupe chaque case : identifiant du bâtiment, 0 si elle est libre. */
export function occuper(l: readonly (Pose & { id: number })[], sauf?: ReadonlySet<number>): Occupation {
  const o = new Int32Array(TAILLE * TAILLE)
  for (const b of l) {
    if (sauf?.has(b.id)) continue
    const n = taille(b.type)
    for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) if (dedans(x, y)) o[y * TAILLE + x] = b.id
  }
  return o
}
export const dedans = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < TAILLE && y < TAILLE
export function libre(o: Occupation, type: TypeBatiment, x: number, y: number): boolean {
  const n = taille(type)
  if (!Number.isInteger(x) || !Number.isInteger(y) || !dedans(x, y) || !dedans(x + n - 1, y + n - 1)) return false
  for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (o[j * TAILLE + i]) return false
  return true
}
export const borner = (type: TypeBatiment, x: number, y: number): [number, number] => {
  const m = TAILLE - taille(type)
  return [Math.min(m, Math.max(0, Math.round(x))), Math.min(m, Math.max(0, Math.round(y)))]
}
/** Place libre la plus proche d'un point, en tournant autour. */
export function placeLibre(o: Occupation, type: TypeBatiment, cx: number, cy: number): [number, number] | null {
  let m: [number, number] | null = null, d = Infinity
  for (let y = 0; y < TAILLE; y++) for (let x = 0; x < TAILLE; x++) {
    const e = (x - cx) * (x - cx) + (y - cy) * (y - cy)
    if (e < d && libre(o, type, x, y)) { d = e; m = [x, y] }
  }
  return m
}
/**
 * Murs tracés d'un geste : les cases d'un point à l'autre, en équerre, sans trou ni diagonale.
 * La grande longueur d'abord : le tracé suit le doigt.
 */
export function ligne(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const r: [number, number][] = [[x0, y0]]
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0)
  let x = x0, y = y0
  const horizontal = Math.abs(x1 - x0) >= Math.abs(y1 - y0)
  const enX = () => { while (x !== x1) { x += dx; r.push([x, y]) } }, enY = () => { while (y !== y1) { y += dy; r.push([x, y]) } }
  if (horizontal) { enX(); enY() } else { enY(); enX() }
  return r
}
/** Rangée d'un mur : tous les murs qui le prolongent sans coude, dans le sens le plus long. */
export function rangee<T extends Pose & { id: number }>(l: readonly T[], id: number): T[] {
  const murs = new Map(l.filter((b) => b.type === 'mur').map((b) => [b.y * TAILLE + b.x, b]))
  const m = l.find((b) => b.id === id)
  if (!m) return []
  const suite = (dx: number, dy: number) => {
    const r: T[] = []
    for (const s of [-1, 1]) for (let k = s; ; k += s) { const x = m.x + dx * k, y = m.y + dy * k, v = dedans(x, y) ? murs.get(y * TAILLE + x) : undefined; if (!v) break; r.push(v) }
    return [m, ...r]
  }
  const h = suite(1, 0), v = suite(0, 1)
  return h.length >= v.length ? h : v
}
/** Côtés où un mur se raccorde : 1 à droite (x + 1), 2 en bas (y + 1). Les deux autres viennent des voisins. */
export function raccords(l: readonly Pose[]): number[] {
  const s = new Set(l.map((m) => m.y * TAILLE + m.x))
  return l.map((m) => (m.x + 1 < TAILLE && s.has(m.y * TAILLE + m.x + 1) ? 1 : 0) + (s.has((m.y + 1) * TAILLE + m.x) ? 2 : 0))
}
