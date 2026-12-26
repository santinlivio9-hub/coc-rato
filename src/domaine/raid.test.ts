import { expect, test } from 'vitest'
import { FLEMME } from '../catalogue/economie.ts'
import { jouerAuto } from './combat/automatique.ts'
import { rejouer } from './combat/moteur.ts'
import { nouvellePartie } from './partie.ts'
import { attaquantDe, attaquesSubies, finirRaid, raidLibre } from './raid.ts'

const p0 = { ...nouvellePartie(0, 42), proteines: 100, fonte: 100 }
test('un raid prend les équipiers posés, paie le butin et la victoire du jour une seule fois', () => {
  const c = jouerAuto(raidLibre(p0)), b = c.bilan()
  expect(b.disques).toBeGreaterThan(0)
  const { partie: q, gains } = finirRaid(p0, b, '2027-01-02', 'a1')
  expect(q.fonte).toBe(100 + gains.fonte)
  expect(q.equipe.debutant ?? 0).toBe(12 - (b.poses.debutant ?? 0))
  expect(gains.medailles).toBe(3)
  expect(q.campagne.a1).toBe(b.disques)
  expect(finirRaid({ ...q, equipe: p0.equipe }, b, '2027-01-02', 'a1').gains).toMatchObject({ medailles: 0, record: false })
  expect(q.graine).not.toBe(p0.graine)
})
test('le butin ne dépasse jamais la réserve', () => {
  const b = { ...jouerAuto(raidLibre(p0)).bilan(), butin: { fonte: 5000, proteines: 5000 } }, { partie: q, gains } = finirRaid(p0, b, 'j')
  expect([q.fonte, q.proteines]).toEqual([2000, 2000])
  expect(gains.perdu).toBe(10_000 - 3800)
})
test('repérer une base puis partir ne coûte rien', () => {
  const b = { ...jouerAuto(raidLibre(p0)).bilan(), poses: {}, disques: 0 }
  expect(finirRaid(p0, b, 'j').partie).toBe(p0)
})
test('un héros au repos ne vient pas', () => {
  const q = { ...p0, batiments: [...p0.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 2 } : b)), { id: 90, type: 'podium' as const, x: 1, y: 1, niveau: 2 }] }
  expect(attaquantDe(q).heros).toEqual([{ type: 'livio', niveau: 2 }])
  expect(attaquantDe({ ...q, repos: { livio: 5 } }).heros).toEqual([])
})
test('La Flemme : rien les trois premiers jours, deux attaques par jour, 10 % au plus, et on peut revoir', () => {
  const q = { ...p0, fonte: 1800, proteines: 1800 }
  expect(attaquesSubies({ ...q, t: 86_400 * 2.9 }, 40_000, 0).attaques).toHaveLength(0)
  const a = attaquesSubies({ ...q, t: 86_400 * 5 }, 40_000, 1e9)
  expect(a.attaques).toHaveLength(2)
  expect(a.partie.fonte).toBeGreaterThanOrEqual(1800 * (1 - FLEMME.perteMax))
  expect(attaquesSubies(a.partie, 40_000, 0).attaques).toHaveLength(0)
  expect(attaquesSubies({ ...q, t: 86_400 * 5 }, 3600, 0).attaques).toHaveLength(0)
  for (const x of a.attaques) expect(rejouer(x.config, x.actions)).toEqual(x.bilan)
})
