import { ROUTE, TAILLE } from '../catalogue/economie.ts'
import { surRoute } from '../domaine/terrain.ts'

export type Pas = [x: number, y: number]
const N = TAILLE * TAILLE
/** Case d'où l'on arrive, au bord nord du terrain. */
export const ENTREE = ROUTE

/**
 * Où l'on peut marcher : 0 interdit, sinon le prix d'une case (1 sur un chemin, 3 dans l'herbe).
 * Les gens préfèrent les chemins, mais coupent par l'herbe quand le détour est trop long.
 */
export function sols(occupation: ArrayLike<number>, chemins: Readonly<Record<string, unknown>>): Uint8Array {
  const r = new Uint8Array(N)
  // La route, au nord du village, passe aussi par les parcelles qui ne sont pas à soi.
  for (let c = 0; c < N; c++) r[c] = chemins[c] ? 1 : occupation[c] === 0 ? 3 : occupation[c]! < 0 && surRoute(c % TAILLE, Math.floor(c / TAILLE)) ? 1 : 0
  return r
}
/** Chemin le moins cher jusqu'à la première case voulue, de milieu en milieu de case. Vide si l'on y est, `null` s'il n'y a pas de passage. */
export function aller(s: Uint8Array, x: number, y: number, voulu: (c: number) => boolean): Pas[] | null {
  const depart = Math.floor(y) * TAILLE + Math.floor(x), avant = new Int16Array(N).fill(-2), cout = new Uint16Array(N).fill(65_535), seaux: number[][] = [[depart]]
  avant[depart] = -1; cout[depart] = 0
  for (let d = 0; d < seaux.length; d++) for (const c of seaux[d] ?? []) {
    if (cout[c] !== d) continue
    if (voulu(c)) { const r: Pas[] = []; for (let k = c; k !== depart; k = avant[k]!) r.unshift([(k % TAILLE) + 0.5, Math.floor(k / TAILLE) + 0.5]); return r }
    const i = c % TAILLE
    for (const v of [i > 0 ? c - 1 : -1, i < TAILLE - 1 ? c + 1 : -1, c - TAILLE, c + TAILLE]) if (v >= 0 && v < N && s[v] && d + s[v]! < cout[v]!) { cout[v] = d + s[v]!; avant[v] = c; (seaux[cout[v]!] ??= []).push(v) }
  }
  return null
}
