import { expect, test } from 'vitest'
import { ALLURES } from '../catalogue/allures.ts'
import { A_GAGNER, DECORS_RARES, habitsDe, prixArticle } from '../catalogue/garde.ts'
import { FONDS } from '../mascotte/Fond.tsx'
import { article, retoucher, teintesDe } from '../mascotte/garderobe.ts'
import { depart, H } from './essais/outils.ts'
import * as G from './garde.ts'
import { relire } from './migrations.ts'
import { mettreAJour } from './partie.ts'
import type { Partie, Resultat } from './types.ts'

const bon = (r: Resultat): Partie => { if (!r.ok) throw new Error(r.raison); return r.partie }
const copie = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const porter = (p: Partie, qui: string, h: Partial<G.Portee['habits']>, retouches: G.Portee['retouches'] = {}) => G.habiller(p, qui, { habits: { ...G.porteeDe(p, qui).habits, ...h }, retouches })

test('chacun porte au départ des vêtements qui sont à tout le monde', () => {
  const p = depart()
  for (const q of Object.keys(ALLURES)) expect(G.manquants(p, G.articlesDe(habitsDe(q))), q).toEqual([])
  expect(DECORS_RARES.every((d) => FONDS.some((f) => f.id === d))).toBe(true)
  expect(A_GAGNER.size).toBeGreaterThan(150)
})
test('un vêtement se gagne avant de se porter, et coûte une seule fois', () => {
  const p = G.filer(depart(), 500), id = 'hauts/kimono-blanc', n = prixArticle(id)
  expect(porter(p, 'livio', { hauts: 'kimono-blanc' }).ok).toBe(false)
  expect(G.acheter(depart(), [id]).ok).toBe(false)
  const q = bon(G.acheter(p, [id, id, 'hauts/tshirt-blanc']))
  expect(q.garde.bobines).toBe(p.garde.bobines - n)
  expect(G.acheter(q, [id]).ok).toBe(false)
  expect(G.lookDe(bon(porter(q, 'livio', { hauts: 'kimono-blanc' })), 'livio').habits.hauts).toBe('kimono-blanc')
  expect(G.prixDe([id, 'chapeaux/couronne'])).toBeLessThan(n + prixArticle('chapeaux/couronne'))
})
test('retouches : couleurs, texte et numéro, et rien d’autre', () => {
  const p = depart(), q = bon(porter(p, 'livio', { hauts: 'tshirt-blanc' }, { hauts: { c: { '#f1efea': '#1f56b8', '#123456': '#ffffff' }, texte: 'BEAUCOUP TROP LONG\nBIS\nTER', numero: '1a00' }, bas: { c: { '#zz': 'rouge' } } }))
  expect(q.garde.portees.livio!.retouches).toEqual({ hauts: { c: { '#f1efea': '#1f56b8' }, texte: 'BEAUCOUP TRO\nBIS', numero: '10' } })
  const a = retoucher(article('hauts', 'tshirt-blanc'), q.garde.portees.livio!.retouches.hauts)
  expect(a.l[0]!.t).toMatchObject({ imprime: 'BEAUCOUP TRO\nBIS', numero: '10' }); expect(teintesDe(a)[0]).toBe('#1f56b8')
  // L'article du catalogue n'a pas bougé.
  expect(teintesDe(article('hauts', 'tshirt-blanc'))).toEqual(['#f1efea'])
  // Un vêtement à fermeture n'a pas la place d'un texte.
  const c = bon(G.acheter(G.filer(p, 500), ['hauts/costume-bleu']))
  expect(bon(porter(c, 'livio', { hauts: 'costume-bleu' }, { hauts: { texte: 'NON' } })).garde.portees.livio!.retouches).toEqual({})
})
test('revenir à la tenue de départ efface la trace, garder et jeter une tenue', () => {
  const p = bon(porter(depart(), 'fermier', { chapeaux: 'casquette-noire' }))
  expect(Object.keys(p.garde.portees)).toEqual(['fermier'])
  expect(bon(porter(p, 'fermier', { chapeaux: habitsDe('fermier').chapeaux })).garde.portees).toEqual({})
  const q = bon(G.garderTenue(p, '  Jour de jambes ', G.porteeDe(p, 'fermier')))
  expect(q.garde.gardees[0]).toMatchObject({ nom: 'Jour de jambes' })
  expect(bon(G.jeterTenue(q, q.garde.gardees[0]!.id)).garde.gardees).toEqual([])
})
test('la garde-robe se relit telle quelle, et une tenue abîmée ne fait pas perdre la partie', () => {
  const p = bon(G.garderTenue(bon(porter(depart(), 'rato', { hauts: 'tshirt-noir' }, { hauts: { texte: 'LOURD' } })), 'A', G.porteeDe(depart(), 'livio')))
  expect(relire(copie(p))).toEqual(p)
  const c = copie(p) as unknown as { garde: Record<string, unknown> }
  c.garde.articles = ['hauts/kimono-blanc', 'hauts/inconnu', 4]; c.garde.portees = { rato: { habits: { hauts: 'inconnu' } }, intrus: {} }; c.garde.bobines = -3
  const q = relire(c)!
  expect(q.garde.articles).toEqual(['hauts/kimono-blanc']); expect(Object.keys(q.garde.portees)).toEqual(['rato']); expect(q.garde.bobines).toBeGreaterThanOrEqual(0)
  expect(q.garde.portees.rato!.habits.hauts).toBe(habitsDe('rato').hauts)
})
test('une partie de la version 2 reçoit ses bobines pour ce qui a déjà été joué', () => {
  const { garde: _g, ...p } = copie(mettreAJour(depart(), depart().horloge + H)), v2 = { ...p, version: 2, compteurs: { ...p.compteurs, ameliorations: 10, commandes: 5 }, campagne: { s1: 3 } }
  expect(relire(v2)!.garde).toEqual({ ...G.nouvelleGarde(), bobines: 40 + 20 + 5 + 12 })
})
