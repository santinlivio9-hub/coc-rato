import { expect, test } from 'vitest'
import { TAILLE } from '../catalogue/economie.ts'
import { aller, sols } from './marche.ts'

const vide = () => new Int32Array(TAILLE * TAILLE), c = (x: number, y: number) => y * TAILLE + x
test('on suit le chemin quand il ne rallonge pas trop', () => {
  const chemins: Record<number, 1> = {}
  for (let x = 2; x <= 10; x++) chemins[c(x, 6)] = 1
  const p = aller(sols(vide(), chemins), 2.5, 5.5, (k) => k === c(10, 5))!
  expect(p.filter(([, y]) => y === 6.5).length).toBeGreaterThan(6)
  expect(aller(sols(vide(), {}), 2.5, 5.5, (k) => k === c(10, 5))).toHaveLength(8)
})
test('on contourne les bâtiments, et on le dit quand c’est fermé', () => {
  const o = vide(); for (let y = 0; y < TAILLE; y++) if (y !== 20) o[c(5, y)] = 9
  const p = aller(sols(o, {}), 2.5, 2.5, (k) => k === c(8, 2))!
  expect(p.some(([x, y]) => x === 5.5 && y === 20.5)).toBe(true)
  o[c(5, 20)] = 9
  expect(aller(sols(o, {}), 2.5, 2.5, (k) => k === c(8, 2))).toBeNull()
  expect(aller(sols(o, {}), 2.5, 2.5, (k) => k === c(2, 2))).toEqual([])
})
