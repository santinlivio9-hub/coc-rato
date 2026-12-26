import { expect, test } from 'vitest'
import { A_GAGNER } from '../catalogue/garde.ts'
import { BUTIN } from '../catalogue/economie.ts'
import * as J from '../catalogue/jour.ts'
import { avec, depart, H, ok, raison, riche } from './essais/outils.ts'
import * as R from './jour.ts'
import { mettreAJour } from './partie.ts'
import { finirRaid, raidEtage, salleEtage } from './raid.ts'
import { lundi } from './temps.ts'
import type { Partie } from './types.ts'

const JOUR = 24 * H, demain = (p: Partie, n = 1): Partie => mettreAJour(p, p.horloge + n * JOUR), ouvert = (p: Partie = depart()): Partie => mettreAJour(p, Date.UTC(2026, 5, 1, 12))
const finir = (p: Partie): Partie => ({ ...p, compteurs: Object.fromEntries(Object.entries(p.compteurs).map(([k, n]) => [k, n + 1e5])) as unknown as Partie['compteurs'] })

test('carnet de présence : un cadeau par jour, un jour manqué ne perd rien, il recommence après 28', () => {
  let p = ouvert()
  expect(R.cadeauPret(p)).toBe(true)
  const q = ok(R.pointer(p)); expect(q.pieces - p.pieces).toBe(Math.round(BUTIN[0]! * 0.8 / 10) * 10)
  expect(raison(R.pointer(q))).toMatch(/demain/)
  p = demain(q, 9); expect(p.jour.presence).toBe(1); expect(R.cadeauDuJour(p)).toEqual(J.PRESENCE[1])
  for (let i = 0; i < 27; i++) p = demain(ok(R.pointer(p)))
  expect(p.jour.presence).toBe(28); expect(R.cadeauDuJour(p)).toEqual(J.PRESENCE[0]); expect(p.sacs.or).toBe(1)
})
test('une partie neuve a tout de suite ses séances', () => { expect(depart().jour.seances).toHaveLength(3); expect(R.cadeauPret(depart())).toBe(true) })
test('l’horloge reculée puis remise ne redonne pas le cadeau', () => {
  const p = ok(R.pointer(ouvert())), q = mettreAJour(p, p.horloge - 3 * JOUR)
  expect(R.cadeauPret(q)).toBe(false); expect(R.cadeauPret(mettreAJour(q, p.horloge))).toBe(false)
})
test('séances : trois par jour, faisables avec ce qu’on a, une seule de pillage', () => {
  let p = ouvert()
  for (let k = 0; k < 40; k++) {
    p = demain(p)
    expect(p.jour.seances).toHaveLength(3)
    for (const s of p.jour.seances) expect(R.seance(s.id).possible?.(p) ?? true, s.id).toBe(true)
    expect(p.jour.seances.filter((s) => R.seance(s.id).raid).length).toBeLessThan(2)
    expect(p.jour.seances.every((s) => !R.seanceFaite(p, s))).toBe(true)
  }
})
test('les trois séances donnent un sac ; oubliées, elles se paient toutes seules le lendemain', () => {
  let p = finir(ouvert())
  const oubli = demain(p)
  for (const s of p.jour.seances) p = ok(R.prendreSeance(p, s.id))
  expect(p.sacs.toile).toBe(1); expect(raison(R.prendreSeance(p, p.jour.seances[0]!.id))).toMatch(/Déjà/)
  expect(oubli.sacs.toile).toBe(1); expect(oubli.compteurs.seances).toBe(p.compteurs.seances); expect(oubli.jour.semaine.faites).toBe(3)
})
test('semaine : du lundi au dimanche, les paliers atteints ne se perdent pas', () => {
  expect([lundi('2026-06-01'), lundi('2026-06-07'), lundi('2026-06-08')]).toEqual(['2026-06-01', '2026-06-01', '2026-06-08'])
  let p = ouvert()
  p = { ...p, jour: { ...p.jour, semaine: { ...p.jour.semaine, faites: 15 } } }
  const q = demain(p, 7)
  expect(q.jour.semaine).toMatchObject({ faites: 0, prises: 0 }); expect(q.sacs.cuir).toBe(1); expect(q.medailles - p.medailles).toBe(8)
})
test('sacs : jamais un vêtement déjà possédé, et des bobines quand il ne reste rien', () => {
  let p: Partie = { ...ouvert(), sacs: { toile: 200, cuir: 200, or: 200 } }
  for (const s of J.TYPES_SACS) for (let k = 0; k < 200; k++) {
    const r = R.ouvrirSac(p, s)!
    if (r.contenu.article) expect(p.garde.articles).not.toContain(r.contenu.article)
    expect(r.partie.garde.bobines).toBe(p.garde.bobines + r.contenu.bobines)
    p = r.partie
  }
  expect(p.garde.articles).toHaveLength(A_GAGNER.size); expect(R.ouvrirSac(p, 'or')).toBeNull()
  for (const f of Object.values(J.SACS)) expect(Object.values(f.parts).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
})
test('boutique du jour : change chaque jour, se paie moins cher', () => {
  const p = ouvert({ ...depart(), garde: { ...depart().garde, bobines: 500 } }), id = p.jour.vitrine[0]!
  expect(p.jour.vitrine).toHaveLength(J.VITRINE.nombre); expect(demain(p).jour.vitrine).not.toEqual(p.jour.vitrine)
  const q = ok(R.acheterPromo(p, id)); expect(q.garde.bobines).toBe(500 - R.prixPromo(id)); expect(raison(R.acheterPromo(q, id))).toMatch(/déjà/)
})
test('carrière : elle monte avec le village et paie chaque niveau une fois', () => {
  const p = ouvert(), n = R.niveauFort(p); let q = finir(avec(avec(p, 'champ', 5), 'etable', 5))
  expect(n).toBeGreaterThanOrEqual(1); expect(R.niveauFort(q)).toBeGreaterThan(10)
  const but = R.niveauFort(q); while (q.rang < but) q = ok(R.prendreNiveau(q))
  expect(raison(R.prendreNiveau(q))).toMatch(/Pas encore/)
})
test('Tournée : chaque étage gagné ouvre le suivant, de plus en plus dur', () => {
  let p = riche(4)
  const bilan = { pourcent: 60, disques: 1, salle: false, butin: { pieces: 100, caisses: 0 }, poses: {}, aides: {}, battus: [], detruits: 5, pouvoirs: 0, duree: 60 } as unknown as Parameters<typeof finirRaid>[1]
  for (let n = 1; n <= 10; n++) { expect(raidEtage(p).base.batiments.length).toBeGreaterThan(8); p = finirRaid(p, bilan, '2026-06-01', { genre: 'tournee', id: String(n) }, 'bois').partie; expect(p.etage).toBe(n) }
  expect(p.sacs).toMatchObject({ toile: 1, cuir: 1 }); expect([salleEtage(1), salleEtage(7), salleEtage(60), salleEtage(500)]).toEqual([1, 2, 10, 10])
})
test('étoiles : réservées au village complet, de plus en plus chères', () => {
  expect(raison(R.etoiler(riche(9)))).toMatch(/Grande Salle 10/)
  const p = riche(10, 20_000), q = ok(R.etoiler(p))
  expect(q.etoiles).toBe(1); expect(q.sacs.or).toBe(1); expect(R.prixEtoile(q).pieces).toBeGreaterThan(R.prixEtoile(p).pieces)
})
test('une partie abîmée garde des rendez-vous lisibles', () => { expect(R.relireJour({ seances: [{ id: 'nage' }], presence: -4, pointe: 'hier' })).toEqual(R.nouveauJour()) })
