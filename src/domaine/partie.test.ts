import { describe, expect, test } from 'vitest'
import { BATIMENTS, estPlein, MIENS, TYPES } from '../catalogue/batiments.ts'
import { BIENS, PRODUITS, RECETTES, TOUS_BIENS, type Bien } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { avec, de, depart, H, ok, raison, riche } from './essais/outils.ts'
import { ligne } from './grille.ts'
import * as P from './partie.ts'
import { biensPossibles } from './commerce.ts'
import { capacite, enStock, village } from './village.ts'

describe('catalogue', () => {
  test('tarifs complets, croissants, et toujours payables avec la place de la Grande Salle seule', () => {
    for (const t of MIENS) {
      const f = BATIMENTS[t]
      for (const l of [f.bois, f.fonte, f.duree]) expect(l.length, t).toBe(f.cout.length)
      if (f.medailles || f.famille === 'trophee') continue
      f.cout.forEach((n, i) => { if (i && t !== 'salle') expect(n, `${t} ${i + 1}`).toBeGreaterThan(f.cout[i - 1]!) })
      // Le niveau n s'achète au plus tôt à la Grande Salle n (n − 1 pour elle-même).
      f.cout.forEach((_, i) => { const s = Math.max(0, t === 'salle' ? i - 1 : f.famille === 'service' ? f.nombre.findIndex((n) => n > 0) + i : i); expect(Math.max(f.bois[i]!, f.fonte[i]!), `${t} ${i + 1}`).toBeLessThanOrEqual(E.RESERVE_SALLE[Math.min(E.NIVEAU_MAX - 1, s)]!) })
      expect(f.nombre).toEqual([...f.nombre].sort((a, b) => a - b))
    }
    for (const t of TYPES) expect(BATIMENTS[t].pv.length, t).toBeGreaterThan(0)
  })
  test('fabriquer rapporte toujours plus que vendre brut, et chaque bien se produit', () => {
    for (const r of PRODUITS) expect(BIENS[r].valeur, r).toBeGreaterThan(1.25 * (Object.entries(RECETTES[r].pour) as [Bien, number][]).reduce((s, [b, n]) => s + BIENS[b].valeur * n, 0))
    let p = riche(10)
    for (const t of MIENS) if (estPlein(t) && t !== 'salle' && t !== 'maison') p = avec(p, t, BATIMENTS[t].cout.length)
    expect(biensPossibles(p).sort()).toEqual([...TOUS_BIENS].sort())
  })
  test('la Grande Salle demande ce que le niveau d’avant permet', () => {
    for (let n = 1; n < E.NIVEAU_MAX; n++) expect(E.BESOIN_HABITANTS[n]!, `niveau ${n + 1}`).toBeLessThanOrEqual(E.HABITANTS_SALLE + BATIMENTS.maison.nombre[n - 1]! * E.HABITANTS[n - 1]!)
  })
})
describe('chantiers', () => {
  test('bâtir paie, occupe un ouvrier, efface le chemin dessous et finit à l’heure', () => {
    const p = riche(1), x = 25, y = 23
    const q = ok(P.construire({ ...p, chemins: { ...p.chemins, [y * E.TAILLE + x]: 2 } }, 'scierie', x, y)), f = BATIMENTS.scierie
    expect(p.pieces - q.pieces).toBe(f.cout[0]); expect(enStock(p, 'bois') - enStock(q, 'bois')).toBe(f.bois[0])
    expect(P.ouvriersLibres(q)).toBe(P.ouvriers(q) - 1)
    expect(q.chemins[y * E.TAILLE + x]).toBeUndefined()
    const r = P.mettreAJour(q, q.horloge + f.duree[0]! * 1000)
    expect(de(r, 'scierie')).toMatchObject({ niveau: 1, plein: { reste: 0 } })
    expect(de(r, 'scierie').chantier).toBeUndefined()
  })
  test('refus clairs : place, terrain, nombre, ouvriers, moyens', () => {
    const p = depart()
    expect(raison(P.construire(p, 'scierie', 20, 20))).toMatch(/place/)
    expect(raison(P.construire(p, 'scierie', 0, 0))).toMatch(/parcelle/)
    expect(raison(P.construire(p, 'forge', 25, 23))).toMatch(/Grande Salle 3/)
    expect(raison(P.construire({ ...p, nature: [{ x: 25, y: 24, g: 'arbre' }] }, 'scierie', 25, 23))).toMatch(/dégager/)
    expect(raison(P.construire({ ...p, pieces: 5, stock: {}, nature: [] }, 'scierie', 25, 23))).toMatch(/Il manque \d+ pièces et \d+ bois/)
    expect(raison(P.construire(p, 'canapedor', 25, 23))).toMatch(/gagne/)
    let q = riche(1); for (const [x, y] of [[1, 1], [5, 1]] as const) q = ok(P.construire(q, 'champ', x, y).ok ? P.construire(q, 'champ', x, y) : P.construire(q, 'maison', x, y))
    expect(raison(P.construire(q, 'scierie', 30, 30))).toMatch(/ouvriers/)
  })
  test('améliorer attend la Grande Salle, qui attend des habitants et des commandes ; finir coûte des médailles', () => {
    let p = riche(1)
    expect(raison(P.ameliorer(p, de(p, 'champ').id))).toMatch(/Grande Salle 2/)
    expect(raison(P.ameliorer(p, de(p, 'salle').id))).toMatch(/Habitants/)
    p = { ...avec(p, 'maison'), compteurs: { ...p.compteurs, commandes: 9 } }
    p = ok(P.ameliorer(p, de(p, 'salle').id))
    const m = p.medailles; p = ok(P.terminer(p, de(p, 'salle').id))
    expect(de(p, 'salle').niveau).toBe(2); expect(p.medailles).toBe(m - P.medaillesPour(E.DUREE_SALLE[1]!))
  })
  test('les services s’ouvrent niveau par niveau et peuvent tous finir', () => {
    for (const t of ['fontaine', 'sauna', 'kiosque', 'parc', 'piscine', 'stade'] as const) {
      const max = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => P.niveauMax(riche(s), { id: 0, type: t, x: 0, y: 0, niveau: 1 }))
      expect(max.at(-1), t).toBe(3)
    }
  })
  test('un décor se retire et rend la moitié', () => {
    let p = riche(1); p = ok(P.construire(p, 'fleurs', 1, 1))
    const q = ok(P.enlever(p, de(p, 'fleurs').id))
    expect(q.pieces - p.pieces).toBe(15); expect(raison(P.enlever(p, de(p, 'bar').id))).toMatch(/décors/)
  })
})
test('déplacer : jamais l’un sur l’autre, ni hors de chez soi ; deux bâtiments peuvent échanger leur place', () => {
  const p = riche(1), a = de(p, 'etable'), b = de(p, 'boutique')
  expect(P.deplacer(p, [{ id: a.id, x: b.x, y: b.y }]).ok).toBe(false)
  expect(P.deplacer(depart(), [{ id: a.id, x: 0, y: 0 }]).ok).toBe(false)
  const q = ok(P.deplacer(p, [{ id: a.id, x: b.x, y: b.y }, { id: b.id, x: a.x, y: a.y }]))
  expect(de(q, 'etable')).toMatchObject({ x: b.x, y: b.y })
})
test('flemmards : trois au plus, une récompense pour chacun, jamais sur un bâtiment', () => {
  const p = P.mettreAJour(depart(), depart().horloge + 60 * H)
  expect(p.dormeurs.liste).toHaveLength(E.DORMEURS.max)
  const o = new Set(p.batiments.flatMap((b) => Array.from({ length: BATIMENTS[b.type].taille ** 2 }, (_, i) => `${b.x + (i % BATIMENTS[b.type].taille)},${b.y + Math.floor(i / BATIMENTS[b.type].taille)}`)))
  for (const d of p.dormeurs.liste) expect(o.has(`${d.x},${d.y}`)).toBe(false)
  const q = ok(P.reveiller(p, p.dormeurs.liste[0]!.id))
  expect(q.pieces - p.pieces).toBe(P.gainReveil(p)); expect(q.dormeurs.liste).toHaveLength(2)
})
test('habitants et bonheur : tout se lit dans ce qui est posé', () => {
  const p = depart(), v = village(p)
  expect(v.habitants).toBe(E.HABITANTS_SALLE + E.HABITANTS[0]!)
  expect(v.relies.size).toBe(p.batiments.length)
  expect(village({ ...p, chemins: {} }).relies.size).toBe(1)
  expect(village(avec(p, 'maison')).habitants).toBe(v.habitants + 4)
  expect(village(avec(riche(2), 'fontaine')).bonheur).toBeGreaterThan(village(riche(2)).bonheur)
  let q = riche(1); for (let i = 0; i < 3; i++) q = avec(q, 'cuisine')
  expect(village(q).main).toBeLessThan(1)
  expect(capacite(avec(p, 'frigo'), 'lait') - capacite(p, 'lait')).toBe(E.RESERVE_DEPOT[0]); expect(capacite(avec(p, 'frigo'), 'bois')).toBe(capacite(p, 'bois'))
})
test('un tracé suit le doigt en équerre', () => {
  expect(ligne(2, 2, 5, 3)).toEqual([[2, 2], [3, 2], [4, 2], [5, 2], [5, 3]])
  expect(ligne(4, 4, 4, 4)).toEqual([[4, 4]])
})
