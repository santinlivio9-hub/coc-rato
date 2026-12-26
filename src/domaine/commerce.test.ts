import { expect, test } from 'vitest'
import { BIENS, TOUS_BIENS } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import * as C from './commerce.ts'
import { septJours, totalJour } from './comptes.ts'
import { avec, depart, H, ok, raison, riche } from './essais/outils.ts'
import { mettreAJour, nouvellePartie } from './partie.ts'
import * as T from './terrain.ts'
import { capacite, enStock, village } from './village.ts'

test('le quai se remplit de commandes faisables, livrer paie et une autre arrive', () => {
  for (let s = 1; s <= 6; s++) {
    let p = avec(riche(s, 0), 'quai', s)
    for (const t of ['cuisine', 'champ', 'serre'] as const) p = avec(p, t, s)
    p = mettreAJour(p, p.horloge)
    const l = C.commandes(p)
    expect(l).toHaveLength(E.PLACES_QUAI[s - 1]!)
    expect(new Set(l.map((c) => c.qui)).size).toBe(l.length)
    for (const c of l) for (const e of c.lots) { expect(C.biensPossibles(p)).toContain(e.bien); expect(e.n).toBeGreaterThan(0); expect(e.n).toBeLessThanOrEqual(capacite(p, e.bien)) }
    const c = l[0]!, valeur = c.lots.reduce((n, e) => n + e.n * BIENS[e.bien].valeur, 0)
    expect(c.pieces).toBe(Math.round(valeur * E.PRIME))
    expect(raison(C.livrer(p, c.id))).toMatch(/Il manque/)
    const q = ok(C.livrer({ ...p, stock: Object.fromEntries(c.lots.map((e) => [e.bien, e.n])) }, c.id))
    expect(q.pieces - p.pieces).toBe(C.paieCommande(p, c)); expect(q.stock).toEqual({})
    expect(C.commandes(q)).toHaveLength(l.length - 1)
    expect(C.commandes(mettreAJour(q, q.horloge + E.RETOUR.livree * 1000))).toHaveLength(l.length)
  }
})
test('refuser une commande la fait attendre un peu plus longtemps', () => {
  let p = mettreAJour(avec(riche(1), 'quai'), depart().horloge)
  const n = C.commandes(p).length
  p = ok(C.refuser(p, C.commandes(p)[0]!.id))
  expect(C.commandes(mettreAJour(p, p.horloge + E.RETOUR.livree * 1000))).toHaveLength(n - 1)
  expect(C.commandes(mettreAJour(p, p.horloge + E.RETOUR.refusee * 1000))).toHaveLength(n)
})
test('au marché, vendre rapporte moins que la boutique, acheter coûte plus, et on n’y gagne jamais en faisant l’aller-retour', () => {
  let p = avec(riche(6), 'marche', 6)
  expect(raison(C.vendre(riche(1), 'lait', 5))).toMatch(/marché/)
  for (let j = 0; j < 30; j++) {
    const q = { ...p, t: j * 86_400 + 5 }
    for (const b of TOUS_BIENS) { const c = C.cours(q, b); expect(c).toBeGreaterThanOrEqual(E.COURS.bas); expect(c).toBeLessThanOrEqual(1) }
  }
  p = ok(C.acheter(p, 'lait', 100))
  const q = ok(C.vendre(p, 'lait', 100))
  expect(q.pieces).toBeLessThan(p.pieces + C.prixAchat('lait', 100))
  expect(raison(C.acheter(p, 'shaker', 1))).toMatch(/matières/)
})
test('les comptes tiennent sept jours et tombent juste', () => {
  let p = avec(riche(2), 'marche'), total = 0
  for (let j = 0; j < 10; j++) { const avant = p.pieces; p = ok(C.vendre({ ...p, stock: { shaker: 50 } }, 'shaker', 50)); total = p.pieces - avant; p = mettreAJour(p, p.horloge + 24 * H) }
  expect(p.comptes).toHaveLength(7)
  expect(septJours(p)).toHaveLength(7)
  expect(totalJour(septJours(p)[5]!)).toBeGreaterThan(0)
  expect(total).toBeGreaterThan(0)
  expect(p.compteurs.gagne).toBe(p.compteurs.marche)
})
test('l’événement du jour ne change pas en cours de journée et n’enlève jamais rien', () => {
  const p = riche(3), vus = new Set<string>()
  for (let j = 0; j < 40; j++) {
    const e = C.evenement({ ...p, t: j * 86_400 }); vus.add(e.id)
    expect(C.evenement({ ...p, t: j * 86_400 + 86_399 })).toBe(e)
    for (const k of ['marche', 'commande', 'butin', 'reveil'] as const) expect(e[k] ?? 1).toBeGreaterThanOrEqual(1)
    for (const k of ['chantier', 'terrain'] as const) expect(e[k] ?? 1).toBeLessThanOrEqual(1)
  }
  expect(C.evenement(p).id).toBe('calme')
  expect(vus.size).toBeGreaterThan(4)
})
test('terrain : une parcelle voisine à la fois, dans la limite de la Grande Salle', () => {
  let p = { ...depart(), pieces: 1e6 }
  expect(raison(T.acheterParcelle(p, 0))).toMatch(/voisine/)
  p = ok(T.acheterParcelle(p, 8)); p = ok(T.acheterParcelle(p, 7))
  expect(p.parcelles).toHaveLength(6)
  expect(raison(T.acheterParcelle(p, 9))).toMatch(/Grande Salle 2/)
  expect(raison(T.acheterParcelle(p, 14))).toMatch(/déjà/)
})
test('la route du nord reste libre, et vient avec sa parcelle', () => {
  for (const g of [1, 7, 99, 2026]) expect(nouvellePartie(0, g).nature.some((n) => T.surRoute(n.x, n.y))).toBe(false)
  const p = { ...depart(), pieces: 1e6 }, q = ok(T.acheterParcelle(p, 8))
  for (let y = 7; y < 14; y++) { expect(p.chemins[y * E.TAILLE + E.ROUTE]).toBeUndefined(); expect(q.chemins[y * E.TAILLE + E.ROUTE]).toBe(1) }
  // Elle arrive jusqu'à la Grande Salle.
  for (let y = 14; y < 18; y++) expect(p.chemins[y * E.TAILLE + E.ROUTE]).toBe(1)
})
test('dégager rapporte du bois ou des pièces ; un chemin se trace, se paie et s’efface', () => {
  const p = { ...depart(), stock: {} }, a = p.nature.find((n) => n.g === 'arbre' && T.occupation(p)[n.y * E.TAILLE + n.x] === T.NATURE_ICI)!
  const q = ok(T.degager(p, a.x, a.y))
  expect(enStock(q, 'bois')).toBe(E.NATURE.arbre.gain.bois); expect(q.nature).toHaveLength(p.nature.length - 1)
  const loin = p.nature.find((n) => n.x < 7 && n.y < 7)!
  expect(raison(T.degager(p, loin.x, loin.y))).toMatch(/parcelle/)
  const r = ok(T.tracer({ ...p, nature: [] }, [[14, 27], [15, 27], [20, 20], [0, 0]], 2))
  expect(Object.values(r.chemins).filter((c) => c === 2)).toHaveLength(2); expect(p.pieces - r.pieces).toBe(2 * E.REVETEMENTS[2].cout)
  expect(ok(T.effacer(r, [[14, 27]])).chemins[27 * E.TAILLE + 14]).toBeUndefined()
  expect(raison(T.tracer({ ...p, nature: [], pieces: 0 }, [[14, 27]], 2))).toMatch(/Il manque/)
})
test('relier d’un geste : tout touche la Grande Salle, sans refaire ce qui existe', () => {
  let p = riche(3)
  for (const t of ['scierie', 'fonderie', 'champ', 'maison', 'cuisine'] as const) p = avec(p, t)
  expect(village(p).relies.size).toBeLessThan(p.batiments.length)
  const q = ok(T.relierTout(p, 1))
  expect(village(q).relies.size).toBe(q.batiments.length)
  for (const c of Object.keys(p.chemins)) expect(q.chemins).toHaveProperty(c)
  expect(raison(T.relierTout(q, 1))).toMatch(/déjà relié/)
})
