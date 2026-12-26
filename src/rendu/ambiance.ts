import { Color, type DirectionalLight, type HemisphereLight } from 'three'
import { NEIGE, NUIT, TEINTE } from './formes.ts'

/** 0 printemps, 1 été, 2 automne, 3 hiver. */
export type Saison = 0 | 1 | 2 | 3
export interface Ambiance { nuit: number; neige: number; saison: Saison; ciel: string; bas: string; soleil: string; forceCiel: number; forceSoleil: number }

type Teintes = [ciel: string, bas: string, soleil: string, forceCiel: number, forceSoleil: number]
const JOUR: Teintes = ['#e9ecff', '#8f7a5c', '#fff0d2', 2.05, 2.5], DORE: Teintes = ['#f0d9e0', '#8a5f4c', '#ffbd78', 1.8, 2.5], AUBE: Teintes = ['#dcdcff', '#75658a', '#ffd0b0', 1.7, 2], NUIT_: Teintes = ['#7f97e6', '#2b3468', '#a9bcff', 1.35, 0.95]
const doux = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const A = new Color(), B = new Color()
const mele = (a: string, b: string, k: number): string => `#${A.set(a).lerp(B.set(b), k).getHexString()}`
const meler = (a: Teintes, b: Teintes, k: number): Teintes => [mele(a[0], b[0], k), mele(a[1], b[1], k), mele(a[2], b[2], k), a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k]
export const saisonDe = (d: Date): Saison => { const m = d.getMonth(); return m < 2 || m > 10 ? 3 : m < 5 ? 0 : m < 8 ? 1 : 2 }
const JOUR_MS = 86_400_000
/** Heures du lever et du coucher : longues soirées en juin, nuit à 17 h en décembre. */
export function soleil(d: Date): [lever: number, coucher: number] {
  const n = (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / JOUR_MS, c = Math.cos((2 * Math.PI * (n + 10)) / 365)
  return [7.2 + 1.35 * c, 19.35 - 2.4 * c]
}
/** Lumière du moment. `null` : toujours une belle fin d'après-midi d'été. La nuit reste claire : on doit tout lire. */
export function ambiance(d: Date | null): Ambiance {
  if (!d) { const [ciel, bas, s, fc, fs] = meler(JOUR, DORE, 0.35); return { nuit: 0, neige: 0, saison: 1, ciel, bas, soleil: s, forceCiel: fc, forceSoleil: fs } }
  const h = d.getHours() + d.getMinutes() / 60, [l, c] = soleil(d), saison = saisonDe(d)
  // Matin : nuit, aube, jour ; soir : jour, doré, nuit.
  const matin = h < 12, t = matin ? (h < l ? meler(NUIT_, AUBE, doux(l - 1, l, h)) : meler(AUBE, JOUR, doux(l, l + 1.5, h))) : h < c - 0.3 ? meler(JOUR, DORE, doux(c - 3, c - 0.5, h)) : meler(DORE, NUIT_, doux(c - 0.3, c + 1, h))
  const nuit = matin ? 1 - doux(l - 0.9, l + 0.2, h) : doux(c - 0.5, c + 0.7, h)
  const m = d.getMonth(), j = d.getDate(), neige = m === 11 ? doux(8, 18, j) : m === 0 ? 1 : m === 1 ? 1 - doux(12, 24, j) : 0
  // Sur la neige, une lumière trop dorée tourne au sable : on la blanchit.
  const [ciel, bas, s, fc, fs] = meler(t, ['#dfe8ff', '#8a93b8', '#fff1e2', t[3], t[4]], neige * 0.62 * (1 - nuit * 0.7))
  return { nuit, neige: neige * 0.92, saison, ciel, bas, soleil: s, forceCiel: fc, forceSoleil: fs }
}
/** Pose la lumière du moment sur la scène, le sol et les personnages. */
export function allumer(a: Ambiance, ciel: HemisphereLight, soleil_: DirectionalLight) {
  ciel.color.set(a.ciel); ciel.groundColor.set(a.bas); ciel.intensity = a.forceCiel
  soleil_.color.set(a.soleil); soleil_.intensity = a.forceSoleil
  NUIT.value = a.nuit; NEIGE.value = a.neige
  TEINTE.value.set('#ffffff').lerp(A.set('#6f86d8'), a.nuit * 0.72)
}
