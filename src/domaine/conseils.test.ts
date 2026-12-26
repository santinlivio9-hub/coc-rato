import { expect, test } from 'vitest'
import { conseilDe, conseils } from './conseils.ts'
import { avec, depart, riche } from './essais/outils.ts'

test('un conseil parle de ce qui bloque, et ne montre qu’un bâtiment qui existe', () => {
  const p = depart(), l = conseils(p)
  expect(l.map((e) => e.dit).join(' ')).toMatch(/shakers/)
  expect(l.map((e) => e.dit).join(' ')).toMatch(/rayons sont vides/)
  for (const q of [p, riche(3, 500), avec(riche(6, 5000), 'quai', 6)]) for (const c of conseils(q)) if (c.vise) expect(q.batiments.some((b) => b.id === c.vise)).toBe(true)
  for (let t = 0; t < 9; t++) expect(conseilDe(p, t % 2 ? 'livio' : 'rato', t).dit.length).toBeGreaterThan(10)
})
