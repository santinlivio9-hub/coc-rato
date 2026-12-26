import { BUTIN_CAMPAGNE } from '../catalogue/ennemis.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { butinDe, LETTRES, TOUTES, type BaseCampagne } from '../catalogue/campagne.ts'
import { CAISSES, CHAMP } from '../catalogue/economie.ts'
import type { BaseCombat, BatimentPose } from './combat/types.ts'
import { libre, occuper, placeLibre, rues } from './grille.ts'
import { hasard } from './hasard.ts'
import type { Nature } from './types.ts'

const memoire = new Map<string, BaseCombat>()
/** Lit le dessin d'un village de La Flemme, puis l'habille : quelques maisons, des rues, des arbres. Toujours pareil pour un même village. */
export function lireDessin(b: BaseCampagne): BaseCombat {
  const deja = memoire.get(b.id)
  if (deja) return deja
  const l: BatimentPose[] = []
  for (const mot of b.dessin.split(' ')) {
    const m = /^([A-Za-z])(\d+),(\d+)(?:\^(\d))?$/.exec(mot), type = m && LETTRES[m[1]!]
    if (!m || !type) throw new Error(`${b.id} : ${mot} ne se lit pas`)
    l.push({ type, x: Number(m[2]), y: Number(m[3]), niveau: Math.min(BATIMENTS[type].cout.length, Number(m[4] ?? b.niveau)) })
  }
  const h = hasard(TOUTES.findIndex((e) => e.id === b.id) * 7753 + 5), pris = () => occuper(l.map((q, i) => ({ ...q, id: i + 1 })), undefined, CHAMP)
  for (let k = 0; k < b.salle; k++) { const p = placeLibre(aere(pris()), 'maison', h.entier(3, 23), h.entier(3, 23), CHAMP); if (p) l.push({ type: 'maison', niveau: b.niveau, x: p[0], y: p[1] }) }
  const o = pris(), chemins = rues(l, o, {}, CHAMP), nature: Nature[] = []
  for (const c of chemins) o[c] = 1
  for (let k = 0; k < 60; k++) { const x = h.entier(0, CHAMP - 1), y = h.entier(0, CHAMP - 1), r = h(); if (libre(o, 'plante', x, y, CHAMP)) { o[y * CHAMP + x] = 1; nature.push({ x, y, g: r < 0.45 ? 'arbre' : r < 0.75 ? 'sapin' : r < 0.88 ? 'rocher' : 'souche' }) } }
  const r: BaseCombat = { batiments: l, butin: { pieces: butinDe(b), caisses: CAISSES[b.salle - 1]! + 1 }, bien: BUTIN_CAMPAGNE[TOUTES.findIndex((e) => e.id === b.id) % BUTIN_CAMPAGNE.length]!, chemins, nature }
  memoire.set(b.id, r)
  return r
}
/** Le même terrain, avec une case de vide autour de ce qui est posé : les maisons ajoutées ne bouchent aucun passage. */
function aere(o: Int32Array): Int32Array {
  const r = new Int32Array(o)
  o.forEach((v, c) => { if (v) { const x = c % CHAMP; for (const d of [-CHAMP - 1, -CHAMP, -CHAMP + 1, -1, 1, CHAMP - 1, CHAMP, CHAMP + 1]) { const e = c + d; if (e >= 0 && e < r.length && Math.abs((e % CHAMP) - x) < 2) r[e] = 1 } } })
  return r
}
/** Un village s'ouvre quand le précédent a donné au moins un disque. */
export const ouverte = (campagne: Record<string, number>, id: string): boolean => { const i = TOUTES.findIndex((b) => b.id === id); return i === 0 || (campagne[TOUTES[i - 1]!.id] ?? 0) > 0 }
export const prochaine = (campagne: Record<string, number>): (typeof TOUTES)[number] | undefined => TOUTES.find((b) => !campagne[b.id])
export const totalDisques = (campagne: Record<string, number>): number => TOUTES.reduce((s, b) => s + (campagne[b.id] ?? 0), 0)
