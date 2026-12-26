/** Hasard à graine (mulberry32) : mêmes entrées, même suite, sur tous les appareils. */
export interface Hasard { (): number; entier(a: number, b: number): number; choix<T>(l: readonly T[]): T; etat(): number }
export function hasard(graine: number): Hasard {
  let a = graine >>> 0
  const f = (() => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }) as Hasard
  f.entier = (x, y) => x + Math.floor(f() * (y - x + 1))
  f.choix = (l) => l[Math.floor(f() * l.length)]!
  f.etat = () => a
  return f
}
export const melanger = <T,>(l: readonly T[], h: Hasard): T[] => {
  const r = [...l]
  for (let i = r.length - 1; i > 0; i--) { const j = h.entier(0, i); [r[i], r[j]] = [r[j]!, r[i]!] }
  return r
}
