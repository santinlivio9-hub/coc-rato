import { expect, test } from 'vitest'
import { PALIER, PALIERS, REPOUSSE } from '../catalogue/saison.ts'
import { avec, depart, H, ok, raison } from './essais/outils.ts'
import { ouvrirJour, prendrePalierSaison } from './jour.ts'
import { relire } from './migrations.ts'
import { boireCafe, mettreAJour, tempsChantier } from './partie.ts'
import * as S from './saison.ts'
import type { Partie } from './types.ts'
import { parcelleDe } from './village.ts'

const le = (p: Partie, mois: number, jour: number): Partie => mettreAJour(p, new Date(2026, mois - 1, jour, 12).getTime())
const debut = (): Partie => le(depart(), 6, 2)
const gagner = (p: Partie, paliers: number): Partie => ({ ...p, compteurs: { ...p.compteurs, seances: p.compteurs.seances + (paliers * PALIER) / 50 } })

test('la saison part de zéro, et un palier ne se prend qu’une fois, dans n’importe quel ordre', () => {
  let p = debut()
  expect(p.saison.cle).toBe('2026-06'); expect(S.jetons(p)).toBe(0); expect(raison(prendrePalierSaison(p, 1))).toMatch(/Pas encore/)
  p = gagner(p, 5); expect(S.paliersAPrendre(p)).toEqual([1, 2, 3, 4, 5])
  const q = ok(prendrePalierSaison(p, 5)); expect(q.sacs.toile).toBe(p.sacs.toile + 1)
  expect(raison(prendrePalierSaison(q, 5))).toMatch(/Déjà/); expect(S.paliersAPrendre(q)).toEqual([1, 2, 3, 4]); expect(raison(prendrePalierSaison(q, 6))).toMatch(/Pas encore/); expect(raison(prendrePalierSaison(q, 0))).toMatch(/Pas encore/)
})
test('au changement de mois, ce qui était gagné se range tout seul et la piste recommence', () => {
  const p = ok(prendrePalierSaison(gagner(debut(), 5), 5)), q = le(p, 7, 1)
  expect(q.cafes).toBe(p.cafes + PALIERS[1]!.cafes!); expect(q.medailles).toBeGreaterThanOrEqual(p.medailles + PALIERS[3]!.medailles!)
  expect(q.sacs.toile).toBe(p.sacs.toile)
  expect(q.saison).toMatchObject({ cle: '2026-07', prises: [] }); expect(S.jetons(q)).toBe(0)
  // L'horloge reculée ne rouvre pas la saison d'avant.
  const r = le(q, 6, 20); expect(r.saison).toEqual(q.saison); expect(r.cafes).toBe(q.cafes)
})
test('les avantages s’allument avec le palier, le plus fort compte, et s’éteignent avec la saison', () => {
  const p = debut(), t = (q: Partie) => tempsChantier(q, 'maison', 5), k = t(p)
  expect(t(gagner(p, 3))).toBeCloseTo(k * 0.95, -1); expect(t(gagner(p, 19))).toBeCloseTo(k * 0.9, -1)
  expect(S.bonus(gagner(p, 30), 'commande')).toBe(1.1); expect(S.avantages(le(gagner(p, 30), 7, 1))).toEqual([])
})
test('un café avance tous les chantiers d’une heure, et ne se gâche pas', () => {
  const p = { ...debut(), cafes: 1 }
  expect(raison(boireCafe(p))).toMatch(/Personne/)
  const b = p.batiments[2]!, c = p.batiments[3]!, q = { ...p, batiments: p.batiments.map((e) => (e === b ? { ...e, chantier: { fin: p.t + 7200, duree: 7200 } } : e === c ? { ...e, chantier: { fin: p.t + 600, duree: 600 } } : e)) }
  const r = ok(boireCafe(q)), s = mettreAJour(r, r.horloge)
  expect(r.cafes).toBe(0); expect(r.batiments[2]!.chantier!.fin).toBe(p.t + 3600); expect(s.batiments[3]!.niveau).toBe(c.niveau + 1); expect(raison(boireCafe(r))).toMatch(/Plus de café/)
})
test('la verdure repousse chez soi, sans envahir ni bloquer un bâtiment', () => {
  let p = { ...debut(), nature: [] } as Partie
  for (let j = 3; j < 25; j++) p = le(p, 6, j)
  expect(p.nature.length).toBe(REPOUSSE.max)
  expect(p.nature.every((n) => p.parcelles.includes(parcelleDe(n.x, n.y)) && !p.chemins[n.y * 42 + n.x])).toBe(true)
  expect(relire(JSON.parse(JSON.stringify(p)))).toEqual(p)
})
test('une partie d’avant la saison en ouvre une, sans compter le passé', () => {
  const { saison: _s, cafes: _c, ...vieille } = gagner(avec(debut(), 'quai', 1), 12), p = relire(JSON.parse(JSON.stringify({ ...vieille, version: 4 })))!
  expect(p.cafes).toBe(0)
  const q = mettreAJour(p, p.horloge + H / 60); expect(q.saison.cle).toBe('2026-06'); expect(S.jetons(q)).toBe(0); expect(ouvrirJour(q)).toBe(q)
})
