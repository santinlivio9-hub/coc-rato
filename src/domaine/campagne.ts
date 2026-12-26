import { butinDe, LETTRES, TOUTES, type BaseCampagne } from '../catalogue/campagne.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import type { BaseCombat, BatimentPose } from './combat/types.ts'

/** Lit le dessin d'une base de campagne. */
export function lireDessin(b: BaseCampagne): BaseCombat {
  const l: BatimentPose[] = [], murs = new Set<string>()
  for (const mot of b.dessin.split(' ')) {
    if (mot.startsWith('#')) {
      const pts = mot.slice(1).split('>').map((q) => q.split(',').map(Number) as [number, number])
      pts.forEach(([x, y], i) => {
        const [u, v] = pts[i + 1] ?? [x, y]
        if (u !== x && v !== y) throw new Error(`${b.id} : mur en biais ${mot}`)
        const n = Math.max(Math.abs(u - x), Math.abs(v - y))
        for (let k = 0; k <= n; k++) murs.add(`${x + Math.sign(u - x) * k},${y + Math.sign(v - y) * k}`)
      })
      continue
    }
    const m = /^([A-Za-z])(\d+),(\d+)(?:\^(\d))?$/.exec(mot), type = m && LETTRES[m[1]!]
    if (!m || !type) throw new Error(`${b.id} : ${mot} ne se lit pas`)
    l.push({ type, x: Number(m[2]), y: Number(m[3]), niveau: Math.min(BATIMENTS[type].cout.length, Number(m[4] ?? b.niveau)) })
  }
  for (const c of murs) { const [x, y] = c.split(',').map(Number) as [number, number]; l.push({ type: 'mur', x, y, niveau: b.niveau }) }
  return { batiments: l, butin: { fonte: butinDe(b), proteines: butinDe(b) } }
}
/** Une base s'ouvre quand la précédente a donné au moins un disque. */
export const ouverte = (campagne: Record<string, number>, id: string): boolean => { const i = TOUTES.findIndex((b) => b.id === id); return i === 0 || (campagne[TOUTES[i - 1]!.id] ?? 0) > 0 }
export const prochaine = (campagne: Record<string, number>): (typeof TOUTES)[number] | undefined => TOUTES.find((b) => !campagne[b.id])
export const totalDisques = (campagne: Record<string, number>): number => TOUTES.reduce((s, b) => s + (campagne[b.id] ?? 0), 0)
