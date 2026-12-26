import { expect, test } from 'vitest'
import { jouerAuto } from './automatique.ts'
import { attaquantType } from './equipes.ts'
import { generer } from './generateur.ts'
import { Combat, PAS, rejouer, VERSION_COMBAT } from './moteur.ts'
import type { BatimentPose, Config, Troupe } from './types.ts'

const config = (batiments: BatimentPose[], troupes: Troupe[], x: Partial<Config['attaquant']> = {}): Config => ({ version: VERSION_COMBAT, graine: 5, base: { batiments, butin: { fonte: 1000, proteines: 1000 } }, attaquant: { troupes, heros: [], aides: {}, ...x } })
const b = (type: BatimentPose['type'], x: number, y: number, niveau = 1): BatimentPose => ({ type, x, y, niveau })
const finir = (c: Combat) => { while (!c.fini) c.pas(); return c.bilan() }

test('mêmes entrées, même résultat ; et l’enregistrement se rejoue à l’identique', () => {
  for (let s = 1; s <= 6; s++) {
    const k: Config = { version: VERSION_COMBAT, graine: s, base: generer(s, s), attaquant: attaquantType(s) }
    const a = jouerAuto(k), z = jouerAuto(k)
    expect(z.bilan()).toEqual(a.bilan())
    expect(z.unites.map((u) => [u.x, u.y, u.pv])).toEqual(a.unites.map((u) => [u.x, u.y, u.pv]))
    // Passage par le stockage : du texte, puis relecture.
    const copie = JSON.parse(JSON.stringify({ k, actions: a.actions })) as { k: Config; actions: typeof a.actions }
    expect(rejouer(copie.k, copie.actions)).toEqual(a.bilan())
  }
})
test('les disques s’obtiennent dans n’importe quel ordre', () => {
  // Grande Salle isolée d'un côté, le reste loin : un disque pour elle seule.
  const c = new Combat(config([b('salle', 2, 2), b('bar', 22, 22), b('fonderie', 22, 17), b('depot', 17, 22)], [{ type: 'boxeur', niveau: 6, nombre: 6 }]))
  for (let i = 0; i < 6; i++) expect(c.jouer({ a: 'pose', type: 'boxeur', x: 0.5, y: 0.5 + i * 0.2 })).toBe(true)
  while (c.disques === 0) c.pas()
  expect(c.bilan()).toMatchObject({ disques: 1, salle: true, pourcent: 25 })
  expect(finir(c)).toMatchObject({ disques: 3, pourcent: 100, butin: { fonte: 1000, proteines: 1000 } })
})
test('un petit détour contourne le mur, une enceinte fermée se casse', () => {
  const muret = Array.from({ length: 5 }, (_, i) => b('mur', 12 + i, 10))
  const c = new Combat(config([b('bar', 13, 14), ...muret], [{ type: 'debutant', niveau: 1, nombre: 1 }]))
  c.jouer({ a: 'pose', type: 'debutant', x: 14.5, y: 5 })
  while (c.edifices[0]!.pv === c.edifices[0]!.max && !c.fini) c.pas()
  expect(c.edifices.slice(1).every((e) => e.pv === e.max)).toBe(true)
  const tour = [...Array(7)].flatMap((_, i) => [b('mur', 11 + i, 11), b('mur', 11 + i, 17), ...(i > 0 && i < 6 ? [b('mur', 11, 11 + i), b('mur', 17, 11 + i)] : [])])
  const d = new Combat(config([b('bar', 13, 13), ...tour], [{ type: 'debutant', niveau: 1, nombre: 8 }]))
  for (let i = 0; i < 8; i++) d.jouer({ a: 'pose', type: 'debutant', x: 12 + i * 0.5, y: 5 })
  expect(finir(d).pourcent).toBe(100)
  expect(d.edifices.filter((e) => e.type === 'mur' && !e.debout).length).toBeGreaterThan(0)
  expect(d.edifices.filter((e) => e.type === 'mur' && !e.debout).length).toBeLessThan(5)
})
test('au sol, en l’air, aveugle de près', () => {
  const vole = (type: BatimentPose['type']) => { const c = new Combat(config([b(type, 13, 13), b('bar', 2, 24)], [{ type: 'ange', niveau: 1, nombre: 1 }, { type: 'debutant', niveau: 1, nombre: 1 }])); c.jouer({ a: 'pose', type: 'ange', x: 14, y: 9.5 }); for (let i = 0; i < 6 * PAS; i++) c.pas(); return c.unites[0]!.pv < c.unites[0]!.max }
  expect(vole('elastiques')).toBe(true)
  expect(vole('disques')).toBe(false)
  const c = new Combat(config([b('catapulte', 13, 13)], [{ type: 'haltero', niveau: 6, nombre: 1 }]))
  c.jouer({ a: 'pose', type: 'haltero', x: 14.5, y: 11.9 })
  c.pas()
  const pv = c.unites[0]!.pv
  finir(c)
  expect(c.unites[0]!.pv).toBe(pv)
})
test('pose interdite contre un bâtiment, réserve respectée', () => {
  const c = new Combat(config([b('bar', 10, 10)], [{ type: 'debutant', niveau: 1, nombre: 1 }]))
  expect(c.jouer({ a: 'pose', type: 'debutant', x: 9.5, y: 10 })).toBe(false)
  expect(c.jouer({ a: 'pose', type: 'debutant', x: -10, y: 10 })).toBe(false)
  expect(c.jouer({ a: 'pose', type: 'debutant', x: 8.5, y: 10 })).toBe(true)
  expect(c.jouer({ a: 'pose', type: 'debutant', x: 8.5, y: 10 })).toBe(false)
})
test('pièges, aides et pouvoirs agissent', () => {
  const c = new Combat(config([b('salle', 13, 13, 3), b('tapis', 14, 8)], [{ type: 'debutant', niveau: 1, nombre: 3 }], { heros: [{ type: 'livio', niveau: 1 }], aides: { shaker: 1, musique: 1 } }))
  for (let i = 0; i < 3; i++) c.jouer({ a: 'pose', type: 'debutant', x: 14.5, y: 4 })
  const vus: string[] = []
  for (let i = 0; i < 6 * PAS; i++) { c.pas(); vus.push(...c.evenements.splice(0).map((e) => e.e)) }
  expect(vus).toContain('piege')
  expect(c.jouer({ a: 'pouvoir', type: 'livio' })).toBe(false)
  c.jouer({ a: 'pose', type: 'livio', x: 14.5, y: 9 })
  expect(c.jouer({ a: 'pouvoir', type: 'livio' })).toBe(true)
  expect(c.jouer({ a: 'pouvoir', type: 'livio' })).toBe(false)
  expect(c.unites.at(-1)!.elan).toBeGreaterThan(c.t)
  expect(c.jouer({ a: 'aide', type: 'shaker', x: 14, y: 9 })).toBe(true)
  expect(c.jouer({ a: 'aide', type: 'shaker', x: 14, y: 9 })).toBe(false)
})
test('le combat s’arrête à 3 min au plus tard', () => {
  const c = new Combat(config([b('salle', 2, 2, 6)], [{ type: 'debutant', niveau: 1, nombre: 1 }]))
  expect(finir(c).duree).toBe(180 * PAS)
})
