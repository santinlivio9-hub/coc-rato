import { expect, test } from 'vitest'
import { SUCCES } from '../catalogue/succes.ts'
import { construire, nouvellePartie, recolter } from './partie.ts'
import { etapeGuide, prendreSucces, succesAPrendre } from './succes.ts'

const p = nouvellePartie(0, 1)
test('un succès se prend une fois, et seulement s’il est atteint', () => {
  expect(succesAPrendre(p)).toBe(0)
  expect(prendreSucces(p, 'debout').ok).toBe(false)
  const q = { ...p, compteurs: { ...p.compteurs, victoires: 1 } }, r = prendreSucces(q, 'debout')
  expect(r.ok && r.partie.medailles).toBe(p.medailles + 5)
  expect(r.ok && prendreSucces(r.partie, 'debout').ok).toBe(false)
  expect(new Set(SUCCES.map((s) => s.id)).size).toBe(SUCCES.length)
})
test('le guidage : récolter, poser une défense, gagner un raid, puis plus rien', () => {
  expect(etapeGuide(p)).toBe('recolter')
  const q = recolter(p).partie
  expect(etapeGuide(q)).toBe('defense')
  const r = construire(q, 'disques', 2, 2)
  if (!r.ok) throw new Error(r.raison)
  expect(etapeGuide(r.partie)).toBe('attaquer')
  expect(etapeGuide({ ...r.partie, compteurs: { ...q.compteurs, victoires: 1 } })).toBe('suite')
  expect(etapeGuide({ ...p, guide: 99 })).toBe(null)
})
