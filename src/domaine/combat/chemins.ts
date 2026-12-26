import { TAILLE } from '../../catalogue/economie.ts'

/** Le terrain et une bordure d'où l'on arrive. */
export const MARGE = 4
export const COTE = TAILLE + 2 * MARGE
export const VIDE = 0, MUR = 1, PLEIN = 2
export const casier = (x: number, y: number): number => (Math.floor(y) + MARGE) * COTE + Math.floor(x) + MARGE
export const dansChamp = (x: number, y: number): boolean => x >= -MARGE && y >= -MARGE && x < TAILLE + MARGE && y < TAILLE + MARGE

/** Traverser un mur « coûte » autant qu'un détour de cette longueur (en dixièmes de case) : plus court, on contourne ; plus long, on casse. */
const PRIX_MUR = 110, PRIX_PLEIN = 260
const VOISINS: [number, number, number][] = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]]

/** Pour chaque case : la suivante sur le chemin du but, et la distance qui reste. Un seul calcul sert à tous ceux qui y vont. */
export interface Champ { suite: Int32Array; dist: Int32Array; version: number; t: number }

// File à seaux : les distances sont de petits entiers, aucun tri n'est nécessaire.
const SEAUX = 320
const seaux: number[][] = Array.from({ length: SEAUX }, () => [])

/** Dijkstra depuis le but, vers l'extérieur. `casseur` : les murs ne comptent pas. */
export function tracer(sol: Uint8Array, bx: number, by: number, n: number, casseur: boolean): { suite: Int32Array; dist: Int32Array } {
  const N = COTE * COTE, dist = new Int32Array(N).fill(1 << 29), suite = new Int32Array(N).fill(-1)
  for (const s of seaux) s.length = 0
  let reste = 0
  for (let y = by; y < by + n; y++) for (let x = bx; x < bx + n; x++) { const c = casier(x, y); dist[c] = 0; suite[c] = c; seaux[0]!.push(c); reste++ }
  const mur = casseur ? 2 : PRIX_MUR
  for (let d = 0; reste > 0; d++) {
    const s = seaux[d % SEAUX]!
    for (let k = 0; k < s.length; k++) {
      const c = s[k]!
      reste--
      if (dist[c] !== d) continue
      const x = c % COTE, y = (c - x) / COTE
      // Prix pour entrer dans la case d'où l'on vient d'arriver : celui de ce qu'elle porte.
      const entree = d === 0 ? 0 : sol[c] === MUR ? mur : sol[c] === PLEIN ? PRIX_PLEIN : 0
      for (const [dx, dy, p] of VOISINS) {
        const vx = x + dx, vy = y + dy
        if (vx < 0 || vy < 0 || vx >= COTE || vy >= COTE) continue
        const v = vy * COTE + vx
        // En diagonale, il faut que les deux côtés soient libres : personne ne passe entre deux murs.
        if (dx && dy && (sol[y * COTE + vx] || sol[vy * COTE + x] || sol[c] || sol[v])) continue
        const e = d + p + entree
        if (e < dist[v]!) { dist[v] = e; suite[v] = c; seaux[e % SEAUX]!.push(v); reste++ }
      }
    }
    s.length = 0
  }
  return { suite, dist }
}
