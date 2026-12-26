import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { TAILLE } from '../catalogue/economie.ts'

export interface Pose { type: TypeBatiment; x: number; y: number }
export type Occupation = Int32Array
export const taille = (t: TypeBatiment): number => BATIMENTS[t].taille

/* `N` : le côté du terrain, celui du village sauf demande contraire. */
/** Qui occupe chaque case : identifiant du bâtiment, 0 si elle est libre. */
export function occuper(l: readonly (Pose & { id: number })[], sauf?: ReadonlySet<number>, N = TAILLE): Occupation {
  const o = new Int32Array(N * N)
  for (const b of l) {
    if (sauf?.has(b.id)) continue
    const n = taille(b.type)
    for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) if (dedans(x, y, N)) o[y * N + x] = b.id
  }
  return o
}
export const dedans = (x: number, y: number, N = TAILLE): boolean => x >= 0 && y >= 0 && x < N && y < N
export function libre(o: Occupation, type: TypeBatiment, x: number, y: number, N = TAILLE): boolean {
  const n = taille(type)
  if (!Number.isInteger(x) || !Number.isInteger(y) || !dedans(x, y, N) || !dedans(x + n - 1, y + n - 1, N)) return false
  for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (o[j * N + i]) return false
  return true
}
export const borner = (type: TypeBatiment, x: number, y: number): [number, number] => {
  const m = TAILLE - taille(type)
  return [Math.min(m, Math.max(0, Math.round(x))), Math.min(m, Math.max(0, Math.round(y)))]
}
/** Place libre la plus proche d'un point, en tournant autour. */
export function placeLibre(o: Occupation, type: TypeBatiment, cx: number, cy: number, N = TAILLE): [number, number] | null {
  let m: [number, number] | null = null, d = Infinity
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const e = (x - cx) * (x - cx) + (y - cy) * (y - cy)
    if (e < d && libre(o, type, x, y, N)) { d = e; m = [x, y] }
  }
  return m
}
/**
 * Chemin tracé d'un geste : les cases d'un point à l'autre, en équerre, sans trou ni diagonale.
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
/** Les quatre voisines d'une case, sans sortir du terrain. */
export function voisines(c: number, N = TAILLE): number[] {
  const x = c % N, y = Math.floor(c / N), r: number[] = []
  if (x > 0) r.push(c - 1)
  if (x < N - 1) r.push(c + 1)
  if (y > 0) r.push(c - N)
  if (y < N - 1) r.push(c + N)
  return r
}
/** Cases qui touchent un bâtiment par un côté. */
export function contour(b: Pose, N = TAILLE): number[] {
  const n = taille(b.type), r: number[] = []
  for (let k = 0; k < n; k++) for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + n], [b.x - 1, b.y + k], [b.x + n, b.y + k]] as const) if (dedans(x, y, N)) r.push(y * N + x)
  return r
}
/** Rues au plus court entre la Grande Salle et chaque bâtiment. Une rue déjà là ne coûte rien : on la suit dès qu'on peut. */
export function rues(l: readonly Pose[], o: Int32Array, deja: Readonly<Record<string, unknown>> = {}, N = TAILLE): number[] {
  const salle = l.find((b) => b.type === 'salle')!, avant = new Int32Array(N * N).fill(-2), dist = new Int32Array(N * N).fill(1 << 29), r = new Set<number>()
  let ici = contour(salle, N).filter((c) => !o[c]), loin: number[] = []
  for (const c of ici) { dist[c] = deja[c] ? 0 : 1; avant[c] = -1 }
  ici.sort((a, b) => dist[a]! - dist[b]!)
  while (ici.length) {
    for (let k = 0; k < ici.length; k++) {
      const c = ici[k]!
      for (const v of voisines(c, N)) { const d = dist[c]! + (deja[v] ? 0 : 1); if (!o[v] && d < dist[v]!) { dist[v] = d; avant[v] = c; (deja[v] ? ici : loin).push(v) } }
    }
    ici = loin; loin = []
  }
  for (const b of l) {
    if (b === salle || ['piege', 'decor', 'trophee'].includes(BATIMENTS[b.type].famille)) continue
    const depart = contour(b, N).filter((c) => avant[c] !== -2 && !o[c]).sort((x, y) => dist[x]! - dist[y]!)[0]
    for (let c = depart ?? -1; c >= 0 && !r.has(c); c = avant[c]!) r.add(c)
  }
  return [...r]
}
