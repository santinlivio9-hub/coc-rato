import { expect, test } from 'vitest'
import { BIENS } from '../catalogue/biens.ts'
import { MISSIONS, MISSIONS_GUIDE } from '../catalogue/missions.ts'
import { SUCCES } from '../catalogue/succes.ts'
import { depart, ok, raison } from './essais/outils.ts'
import { finie, missionsEnCours, passerGuide, prendreMission } from './missions.ts'
import { simuler } from './simulation.ts'
import { prendreSucces, succesAPrendre } from './succes.ts'

test('des missions toutes différentes, une à la fois au début, trois ensuite', () => {
  expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length)
  expect(new Set(MISSIONS.map((m) => m.dit)).size).toBe(MISSIONS.length)
  const p = depart()
  expect(missionsEnCours(p).map((m) => m.id)).toEqual(['recolte'])
  expect(MISSIONS[MISSIONS_GUIDE - 1]!.id).toBe('salle2')
  // Guide passé avant la Grande Salle 2 : plus rien d'imposé, la suite attend.
  expect(missionsEnCours(passerGuide(p))).toEqual([])
  expect(missionsEnCours(passerGuide({ ...p, batiments: p.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 2 } : b)) }))).toHaveLength(3)
  for (const m of MISSIONS) for (const b of Object.keys(m.biens ?? {})) expect(BIENS).toHaveProperty(b)
})
test('une mission se paie une fois finie, et une seule fois', () => {
  const p = depart()
  expect(raison(prendreMission(p, 'recolte'))).toMatch(/Pas encore/)
  const q = ok(prendreMission({ ...p, compteurs: { ...p.compteurs, recoltes: 40 } }, 'recolte'))
  expect(q.pieces).toBe(p.pieces + 30); expect(raison(prendreMission(q, 'recolte'))).toMatch(/déjà/)
})
test('en jouant normalement, toutes les missions hors campagne et Tournée se terminent', () => {
  const p = simuler().partie, reste = MISSIONS.filter((m) => !p.missions.includes(m.id) && !finie(p, m)).map((m) => m.id)
  expect(reste.filter((id) => !/^(disques|etage)/.test(id))).toEqual([])
})
test('succès : identifiants uniques, payés une fois', () => {
  expect(new Set(SUCCES.map((s) => s.id)).size).toBe(SUCCES.length)
  const p = { ...depart(), compteurs: { ...depart().compteurs, troisDisques: 1 } }
  expect(succesAPrendre(p)).toBe(1)
  const q = ok(prendreSucces(p, 'net'))
  expect(q.medailles - p.medailles).toBe(5); expect(raison(prendreSucces(q, 'net'))).toMatch(/Déjà/); expect(raison(prendreSucces(q, 'net10'))).toMatch(/Pas encore/)
})
