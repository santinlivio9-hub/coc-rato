import { expect, test } from 'vitest'
import { TOUTES } from '../catalogue/campagne.ts'
import { TYPES_HEROS } from '../catalogue/equipiers.ts'
import { lireDessin } from './campagne.ts'
import { jouerAuto } from './combat/automatique.ts'
import { attaquantType } from './combat/equipes.ts'
import { toutAccessible } from './combat/generateur.ts'
import { VERSION_COMBAT } from './combat/moteur.ts'
import { libre, occuper } from './grille.ts'

test('24 bases, chacune avec son nom et son idée', () => {
  expect(TOUTES).toHaveLength(24)
  for (const c of ['id', 'nom', 'idee', 'dessin'] as const) expect(new Set(TOUTES.map((b) => b[c])).size).toBe(24)
})
test.each(TOUTES.map((b) => [b.id, b] as const))('%s : rien ne se chevauche, tout s’atteint, une seule Grande Salle', (_, b) => {
  const l = lireDessin(b).batiments.map((q, i) => ({ ...q, id: i + 1 }))
  l.forEach((q) => expect(libre(occuper(l.filter((e) => e !== q)), q.type, q.x, q.y), `${q.type} ${q.x},${q.y}`).toBe(true))
  expect(l.filter((q) => q.type === 'salle')).toHaveLength(1)
  expect(toutAccessible(l)).toBe(true)
})
test('le joueur automatique, à la force conseillée, gagne partout au moins un disque', () => {
  const r = TOUTES.map((b) => {
    const a = attaquantType(b.salle), f = (n: number) => Math.min(6, Math.max(n, b.salle))
    const plein = { ...a, troupes: a.troupes.map((t) => ({ ...t, niveau: f(t.niveau) })), heros: a.heros.filter((h) => TYPES_HEROS.includes(h.type)).map((h) => ({ ...h, niveau: f(h.niveau) })) }
    const s = [1, 2, 3].map((graine) => jouerAuto({ version: VERSION_COMBAT, graine, base: lireDessin(b), attaquant: plein }).bilan())
    return { id: b.id, disques: Math.max(...s.map((q) => q.disques)), pourcent: s.map((q) => q.pourcent) }
  })
  if (process.env.DETAIL) console.log(r.map((q) => `${q.id} ${q.disques} ${q.pourcent}`).join('\n'))
  expect(r.filter((q) => q.disques < 1)).toEqual([])
})
