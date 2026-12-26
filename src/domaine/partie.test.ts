import { describe, expect, test } from 'vitest'
import { BATIMENTS, TYPES } from '../catalogue/batiments.ts'
import { DUREE_BASE, PRODUCTION, RESERVE_SALLE } from '../catalogue/economie.ts'
import { ligne, raccords, rangee } from './grille.ts'
import { relire } from './migrations.ts'
import * as P from './partie.ts'
import type { Partie, Resultat } from './types.ts'

const ok = (r: Resultat): Partie => { if (!r.ok) throw new Error(r.raison); return r.partie }
const H = 3_600_000
const depart = () => P.nouvellePartie(1_000_000)
const monter = (p: Partie, niveau: number): Partie => ({ ...p, batiments: p.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau } : b)), fonte: 1e6, proteines: 1e6 })
const fonderie = (p: Partie) => p.batiments.find((b) => b.type === 'fonderie')!

describe('temps', () => {
  test('la production avance appli fermée et s’arrête au bout de 10 h', () => {
    const p = depart(), q = P.mettreAJour(p, p.horloge + 2 * H)
    expect(P.contenu(fonderie(q), q.t)).toBeCloseTo(120 + 2 * PRODUCTION[0]!, 3)
    const r = P.mettreAJour(p, p.horloge + 500 * H)
    expect(P.contenu(fonderie(r), r.t)).toBe(PRODUCTION[0]! * 10)
  })
  test('une horloge qui recule ne donne rien et ne prend rien, puis tout repart', () => {
    const p = P.mettreAJour(depart(), 1_000_000 + 3 * H), q = P.mettreAJour(p, p.horloge - 50 * H)
    expect(q.t).toBe(p.t)
    expect({ ...q, horloge: 0 }).toEqual({ ...p, horloge: 0 })
    const r = P.mettreAJour(q, q.horloge + H)
    expect(r.t - p.t).toBeCloseTo(3600, 6)
  })
  test('avancer d’un coup ou par étapes donne la même partie', () => {
    let a = ok(P.ameliorer({ ...depart(), batiments: depart().batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 2 } : b)) }, 2)), b = a
    a = P.mettreAJour(a, a.horloge + 5 * H)
    for (let i = 1; i <= 50; i++) b = P.mettreAJour(b, 1_000_000 + (i * 5 * H) / 50)
    expect(fonderie(a).niveau).toBe(2)
    expect(P.contenu(fonderie(b), b.t)).toBeCloseTo(P.contenu(fonderie(a), a.t), 3)
  })
})

describe('chantiers', () => {
  test('construire paie, occupe un ouvrier et finit à l’heure', () => {
    let p = ok(P.construire(depart(), 'disques', 5, 5))
    expect(p.fonte).toBe(750 - 150)
    expect(P.ouvriersLibres(p)).toBe(1)
    expect(p.batiments.at(-1)!.niveau).toBe(0)
    p = P.mettreAJour(p, p.horloge + DUREE_BASE[0]! * 800)
    expect(p.batiments.at(-1)).toMatchObject({ niveau: 1 })
    expect(P.ouvriersLibres(p)).toBe(2)
  })
  test('refus : place prise, trop de bâtiments, ouvriers, prix, Grande Salle', () => {
    const p = depart()
    expect(P.construire(p, 'disques', 12, 12)).toMatchObject({ ok: false, raison: 'La place est prise.' })
    expect(P.construire(p, 'disques', 27, 5).ok).toBe(false)
    expect(P.construire(p, 'elastiques', 5, 5)).toMatchObject({ raison: 'Il faut la Grande Salle 2.' })
    expect(P.construire(p, 'bar', 5, 5)).toMatchObject({ raison: 'Il faut la Grande Salle 2.' })
    expect(P.construire({ ...p, fonte: 10 }, 'disques', 5, 5).ok).toBe(false)
    expect(P.ameliorer(p, 2)).toMatchObject({ raison: 'Il faut la Grande Salle 2.' })
    const q = ok(P.construire(ok(P.construire(p, 'disques', 5, 5)), 'depot', 20, 20))
    expect(P.construire(q, 'frigo', 1, 1)).toMatchObject({ raison: 'Tous les ouvriers sont occupés.' })
  })
  test('finir avec des médailles', () => {
    const p = ok(P.construire(depart(), 'disques', 5, 5)), q = ok(P.terminer(p, p.batiments.at(-1)!.id))
    expect(q.medailles).toBe(19)
    expect(q.batiments.at(-1)!.niveau).toBe(1)
  })
})

test('la réserve contient toujours le prix du prochain achat, même sans dépôt', () => {
  for (let s = 1; s <= 6; s++) for (const t of TYPES) {
    const f = BATIMENTS[t]
    if (f.paie === 'medailles') continue
    const max = t === 'salle' ? Math.min(6, s + 1) : Math.min(s, f.cout.length)
    expect(f.cout[max - 1], `${t} à la Grande Salle ${s}`).toBeLessThanOrEqual(RESERVE_SALLE[s - 1]!)
  }
})
test('récolter ne dépasse pas la réserve et laisse le reste', () => {
  const p = { ...depart(), fonte: RESERVE_SALLE[0]! - 50 }, r = P.recolter(p)
  expect(r.fonte).toBe(50)
  expect(P.contenu(fonderie(r.partie), r.partie.t)).toBe(70)
  expect(r.proteines).toBe(120)
})
test('places de l’équipe : le barème de la Grande Salle', () => {
  const total = [20, 25, 40, 50, 75, 90]
  for (let s = 1; s <= 6; s++) {
    const v = Array.from({ length: BATIMENTS.vestiaire.nombre[s - 1]! }, (_, i) => ({ id: 90 + i, type: 'vestiaire' as const, x: 0, y: 0, niveau: s }))
    expect(P.places({ ...depart(), batiments: [...depart().batiments.filter((b) => b.type !== 'vestiaire'), ...v] })).toBe(total[s - 1])
  }
})
test('équipe : entraîner, renvoyer, reformer', () => {
  let p: Partie = { ...depart(), equipe: {}, modele: {} }
  p = ok(P.entrainer(p, 'debutant', 99))
  expect(p.equipe.debutant).toBe(20)
  expect(p.proteines).toBe(750 - 200)
  expect(P.entrainer(p, 'basketteur').ok).toBe(false)
  expect(ok(P.renvoyer(p, 'debutant', 5)).proteines).toBe(600)
  expect(ok(P.reformer({ ...p, equipe: {} })).equipe.debutant).toBe(20)
  expect(P.entrainer(p, 'ange').ok).toBe(false)
})

describe('murs et aménagement', () => {
  test('tracé en équerre, sans trou', () => {
    const l = ligne(2, 3, 6, 5)
    expect(l).toHaveLength(7)
    for (let i = 1; i < l.length; i++) expect(Math.abs(l[i]![0] - l[i - 1]![0]) + Math.abs(l[i]![1] - l[i - 1]![1])).toBe(1)
    expect(l.at(-1)).toEqual([6, 5])
  })
  test('une rangée se pose et s’améliore d’un coup, dans la limite permise', () => {
    let p = ok(P.construireMurs(monter(depart(), 2), ligne(1, 1, 25, 1)))
    expect(P.compte(p, 'mur')).toBe(20)
    const m = p.batiments.filter((b) => b.type === 'mur')
    expect(rangee(p.batiments, m[4]!.id)).toHaveLength(20)
    p = ok(P.ameliorerMurs(p, m.map((b) => b.id)))
    expect(1e6 - p.fonte).toBe(20 * 30)
    expect(raccords([{ type: 'mur', x: 1, y: 1 }, { type: 'mur', x: 2, y: 1 }, { type: 'mur', x: 1, y: 2 }])).toEqual([3, 0, 0])
  })
  test('déplacer refuse un chevauchement, un plan se garde et se reprend', () => {
    const p = depart()
    expect(P.deplacer(p, [{ id: 2, x: 12, y: 12 }]).ok).toBe(false)
    const g = P.garderPlan(p, 0, 'Plan 1'), q = ok(P.deplacer(g, [{ id: 2, x: 1, y: 1 }, { id: 3, x: 8, y: 11 }]))
    expect(ok(P.deplacer(q, P.placesDuPlan(q, 0)!)).batiments).toEqual(p.batiments)
    const plus = ok(P.construire(q, 'disques', 9, 12 + 4))
    expect(P.placementValable(plus, P.placesDuPlan(plus, 0)!)).toBe(true)
  })
})

describe('sauvegarde', () => {
  test('relit une partie, migre l’ancienne version, refuse le reste', () => {
    const p = depart()
    expect(relire(JSON.parse(JSON.stringify(p)))).toEqual(p)
    const { medailles: _m, plans: _p, ...vieille } = p
    expect(relire({ ...vieille, version: 0 })).toMatchObject({ version: P.VERSION_PARTIE, medailles: 20, plans: [null, null, null] })
    for (const faux of [null, 3, {}, { ...p, version: 99 }, { ...p, fonte: -1 }, { ...p, fonte: 'x' }, { ...p, batiments: [] }, { ...p, batiments: [...p.batiments, { ...p.batiments[1]!, id: 77 }] }, { ...p, equipe: { debutant: 'a' } }]) expect(relire(faux)).toBeNull()
  })
})
