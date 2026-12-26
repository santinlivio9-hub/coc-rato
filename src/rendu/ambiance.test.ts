import { expect, test } from 'vitest'
import { Color } from 'three'
import { ambiance, saisonDe, soleil } from './ambiance.ts'

test('la nuit suit l’heure et la saison, sans jamais devenir illisible', () => {
  expect(ambiance(new Date(2026, 5, 21, 21, 0)).nuit).toBeLessThan(0.5)
  expect(ambiance(new Date(2026, 11, 21, 18, 30)).nuit).toBe(1)
  expect(ambiance(new Date(2026, 11, 21, 12, 0)).nuit).toBe(0)
  const [l, c] = soleil(new Date(2026, 5, 21)); expect(c - l).toBeGreaterThan(14)
  const clarte = (d: Date | null) => { const a = ambiance(d), k = new Color(a.ciel), s = new Color(a.soleil); return ((k.r + k.g + k.b) / 3) * a.forceCiel + ((s.r + s.g + s.b) / 3) * a.forceSoleil }
  for (let h = 0; h < 48; h++) for (const m of [0, 3, 6, 9]) expect(clarte(new Date(2026, m, 15, h / 2, h % 2 ? 30 : 0))).toBeGreaterThan(clarte(null) * 0.24)
})
test('pas de saut de lumière d’une minute à l’autre', () => {
  for (let k = 1; k < 1440; k++) { const a = ambiance(new Date(2026, 9, 3, 0, k)), b = ambiance(new Date(2026, 9, 3, 0, k - 1)); expect(Math.abs(a.nuit - b.nuit)).toBeLessThan(0.03); expect(Math.abs(a.forceSoleil - b.forceSoleil)).toBeLessThan(0.05) }
})
test('neige à Noël, pas en juillet', () => {
  expect(ambiance(new Date(2026, 11, 25, 12)).neige).toBeGreaterThan(0.8)
  expect(ambiance(new Date(2026, 6, 14, 12)).neige).toBe(0)
  expect([0, 3, 6, 9].map((m) => saisonDe(new Date(2026, m, 15)))).toEqual([3, 0, 1, 2])
})
