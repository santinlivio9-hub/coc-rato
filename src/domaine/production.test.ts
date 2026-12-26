import { describe, expect, test } from 'vitest'
import { DEBIT, HEURES_PLEIN, PLACES_ATELIER, RESERVE_SALLE } from '../catalogue/economie.ts'
import { avec, de, depart, H, ok, raison, riche } from './essais/outils.ts'
import { offrirRepas } from './habitants.ts'
import { ameliorer, construire, mettreAJour } from './partie.ts'
import * as Q from './production.ts'
import type { Partie } from './types.ts'
import { cadence, contenance, contenu, enStock, village } from './village.ts'

describe('fermes', () => {
  test('la production avance appli fermée, s’arrête quand c’est plein, et l’horloge qui recule n’y change rien', () => {
    const p = depart(), champ = de(p, 'champ')
    const une = mettreAJour(p, p.horloge + H)
    expect(contenu(une, de(une, 'champ'))).toBeCloseTo(40 + cadence(p, champ), 5)
    const deux = mettreAJour(p, p.horloge + 40 * H)
    expect(contenu(deux, de(deux, 'champ'))).toBe(contenance(champ))
    expect(contenance(champ)).toBe(60 * HEURES_PLEIN)
    const recule = mettreAJour(une, une.horloge - 5 * H)
    expect(contenu(recule, de(recule, 'champ'))).toBe(contenu(une, de(une, 'champ')))
  })
  test('récolter range ce qui tient, laisse le reste sur place', () => {
    const p = mettreAJour(depart(), depart().horloge + 8 * H), r = Q.ramasser(p, de(p, 'champ').id)
    expect(r.lots.avoine).toBe(RESERVE_SALLE[0])
    expect(r.bloque).toEqual(['avoine'])
    expect(contenu(r.partie, de(r.partie, 'champ'))).toBeCloseTo(contenu(p, de(p, 'champ')) - RESERVE_SALLE[0]!, 5)
  })
})
test('une longue absence donne la même chose que mille petits passages', () => {
  let p = riche(2)
  for (const t of ['etable', 'cuisine', 'maison', 'maison', 'fleurs'] as const) p = avec(p, t)
  p = ok(construire(p, 'scierie', 1, 1))
  p = ok(ameliorer(p, de(p, 'champ').id))
  p = ok(Q.garnir(p, de(p, 'boutique').id, 0, 'shaker', 150))
  p = ok(Q.garnir(p, de(p, 'boutique').id, 1, 'lait', 40))
  p = ok(offrirRepas({ ...p, stock: { ...p.stock, porridge: 100 } }, 'porridge'))
  const d = 11 * H, loin = mettreAJour(p, p.horloge + d)
  let pas = p
  for (let k = 1; k <= 1000; k++) pas = mettreAJour(pas, p.horloge + (d * k) / 1000)
  expect(pas.batiments.map((b) => b.niveau)).toEqual(loin.batiments.map((b) => b.niveau))
  for (const b of loin.batiments) expect(contenu(pas, pas.batiments.find((e) => e.id === b.id)!)).toBeCloseTo(contenu(loin, b), 4)
  const caisse = (q: Partie) => Q.ramasser(q, de(q, 'boutique').id).pieces
  expect(caisse(pas)).toBe(caisse(loin))
  expect(pas.repas).toBeNull()
  expect(pas.dormeurs).toEqual(loin.dormeurs)
})
describe('ateliers', () => {
  test('les ingrédients partent au lancement, les fournées se suivent, le compte y est', () => {
    let p = riche(1, 100)
    const bar = de(p, 'bar').id
    p = ok(Q.fabriquer(p, bar, 'shaker', 20)); p = ok(Q.fabriquer(p, bar, 'shaker', 99))
    expect(enStock(p, 'lait')).toBe(100 - 80)
    expect(de(p, 'bar').file).toHaveLength(PLACES_ATELIER[0]!)
    expect(de(p, 'bar').file![1]!.fin).toBeCloseTo(de(p, 'bar').file![0]!.fin * 2, 5)
    expect(raison(Q.fabriquer(p, bar, 'shaker', 1))).toMatch(/places/)
    expect(raison(Q.fabriquer(p, bar, 'smoothie', 1))).toMatch(/niveau 3/)
    expect(raison(Q.fabriquer(p, bar, 'porridge', 1))).toMatch(/ne fait pas/)
    p = mettreAJour(p, p.horloge + H)
    const r = Q.ramasser(p, bar)
    expect(r.lots.shaker).toBe(40)
    expect(r.partie.compteurs.fabriques).toBe(40)
    expect(de(r.partie, 'bar').file).toEqual([])
  })
  test('annuler rend tout et avance la suite ; presser finit la première', () => {
    let p = riche(1, 100)
    const bar = de(p, 'bar').id
    p = ok(Q.fabriquer(p, bar, 'shaker', 10)); p = ok(Q.fabriquer(p, bar, 'shaker', 20))
    const q = ok(Q.annuler(p, bar, 0))
    expect(enStock(q, 'lait')).toBe(60)
    expect(de(q, 'bar').file![0]!.fin).toBeCloseTo(de(p, 'bar').file![1]!.duree, 5)
    const r = ok(Q.presser(p, bar))
    expect(Q.pretes(r, de(r, 'bar'))).toHaveLength(1)
    expect(r.medailles).toBe(p.medailles - 1)
  })
})
describe('boutique', () => {
  test('vend en absence, au débit prévu, et le prix change la vitesse', () => {
    const vente = (prix: 0 | 1 | 2) => {
      let p = riche(1, 300)
      const id = de(p, 'boutique').id
      p = ok(Q.garnir(p, id, 0, 'shaker')); p = ok(Q.etiqueter(p, id, 0, prix))
      const q = mettreAJour(p, p.horloge + H)
      return Q.ramasser(q, id).pieces
    }
    expect(vente(1)).toBeCloseTo(DEBIT[0]! * village(riche(1, 300)).affluence, -1)
    expect(vente(0)).toBeGreaterThan(vente(1)); expect(vente(2)).toBeLessThan(vente(1))
  })
  test('changer de bien ou vider rend le reste au stock ; tout regarnir respecte les commandes', () => {
    let p = riche(1, 100)
    const id = de(p, 'boutique').id
    p = ok(Q.garnir(p, id, 0, 'shaker', 30)); p = ok(Q.garnir(p, id, 0, 'lait', 10))
    expect(enStock(p, 'shaker')).toBe(100)
    p = ok(Q.vider(p, id, 0))
    expect(enStock(p, 'lait')).toBe(100)
    p = { ...p, quai: [{ id: 1, qui: 0, mot: 0, lots: [{ bien: 'shaker', n: 90 }], pieces: 1, medailles: 0 }] }
    p = ok(Q.toutGarnir(p, id))
    expect(enStock(p, 'shaker')).toBe(90)
    expect(de(p, 'boutique').vente!.rayons.map((r) => r?.bien)).toEqual(expect.arrayContaining(['shaker']))
    expect(enStock(p, 'bois')).toBe(100)
  })
})
test('à l’arrêt, un bâtiment ne produit plus et libère ses bras, sans rien perdre', () => {
  let p = mettreAJour(riche(), riche().horloge + H)
  const avant = contenu(p, de(p, 'etable')), e = village(p).emplois
  p = ok(Q.arreter(p, de(p, 'etable').id))
  expect(village(p).emplois).toBe(e - 1)
  p = mettreAJour(p, p.horloge + 3 * H)
  expect(contenu(p, de(p, 'etable'))).toBeCloseTo(avant, 5)
  p = ok(Q.arreter(p, de(p, 'etable').id))
  expect(contenu(mettreAJour(p, p.horloge + H), de(p, 'etable'))).toBeGreaterThan(avant)
})
