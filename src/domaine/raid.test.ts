import { expect, test } from 'vitest'
import { TOUTES } from '../catalogue/campagne.ts'
import * as E from '../catalogue/economie.ts'
import { VOISINS } from '../catalogue/ennemis.ts'
import { TYPES_EQUIPIERS } from '../catalogue/equipiers.ts'
import { lireDessin } from './campagne.ts'
import type { Bilan } from './combat/types.ts'
import * as Q from './equipe.ts'
import { avec, H, ok, raison, riche } from './essais/outils.ts'
import { mettreAJour } from './partie.ts'
import * as R from './raid.ts'
import { enStock } from './village.ts'

const bilan = (x: Partial<Bilan> = {}): Bilan => ({ pourcent: 60, disques: 2, salle: true, butin: { pieces: 500, caisses: 4 }, poses: { debutant: 5 }, aides: {}, battus: [], detruits: 9, pouvoirs: 0, duree: 900, ...x })
const pret = (n = 3) => { let p = riche(n, 300); for (const t of ['vestiaire', 'entrainement', 'coach', 'podium'] as const) p = avec(p, t, n); return p }

test('équipe : payée en shakers, dans la limite des places, rendue si on la renvoie', () => {
  const p = pret(), q = ok(Q.entrainer(p, 'debutant', 999))
  expect(Q.placesPrises(q.equipe)).toBe(Q.places(p)); expect(enStock(p, 'shaker') - enStock(q, 'shaker')).toBe(Q.places(p))
  expect(raison(Q.entrainer(q, 'debutant'))).toMatch(/complète/)
  expect(enStock(ok(Q.renvoyer(q, 'debutant', 10)), 'shaker')).toBe(enStock(q, 'shaker') + 10)
  expect(raison(Q.entrainer(riche(1), 'debutant'))).toMatch(/vestiaire/)
  expect(raison(Q.entrainer({ ...p, stock: {} }, 'haltero'))).toMatch(/shakers/)
  const vide = { ...q, equipe: {} }
  expect(ok(Q.reformer(vide)).equipe).toEqual(q.equipe)
  expect(raison(Q.entrainer(pret(1), 'ange'))).toMatch(/entraînement 5/)
})
test('le coach donne un niveau à la fin du cours', () => {
  let p = ok(Q.prendreCours(pret(), 'debutant'))
  expect(raison(Q.prendreCours(p, 'boxeur'))).toMatch(/occupé/)
  p = mettreAJour(p, p.horloge + 24 * H)
  expect(Q.niveauEquipier(p, 'debutant')).toBe(2); expect(p.cours).toBeNull()
  expect(Q.niveauEquipier(ok(Q.finirCours(ok(Q.prendreCours(p, 'debutant')))), 'debutant')).toBe(3)
})
test('un pillage rapporte ses pièces et ses caisses, et coûte les équipiers sortis', () => {
  const p = ok(Q.entrainer(pret(), 'debutant', 20)), r = R.finirRaid(p, bilan(), '2026-01-02', { genre: 'campagne', id: 's1' }, 'lait')
  expect(r.partie.pieces - p.pieces).toBe(500); expect(r.gains.medailles).toBe(E.MEDAILLES_VICTOIRE_DU_JOUR)
  expect(r.gains.lots.map((l) => l.bien)).toEqual(['lait', 'fonte'])
  expect(r.partie.equipe.debutant).toBe(15); expect(r.partie.campagne.s1).toBe(2)
  // Une seule récompense par jour, un seul record par disque.
  const z = R.finirRaid(r.partie, bilan({ disques: 1 }), '2026-01-02', { genre: 'campagne', id: 's1' }, 'lait')
  expect(z.gains).toMatchObject({ medailles: 0, record: false }); expect(z.partie.campagne.s1).toBe(2)
  const plein = R.finirRaid({ ...p, stock: { lait: 1e5, fonte: 1e5 } }, bilan(), 'x', { genre: 'campagne', id: 's1' }, 'lait')
  expect(plein.gains.lots).toEqual([]); expect(R.phrasePerdu(plein.gains.perdu)).toMatch(/lait, fonte/)
  expect(R.finirRaid(p, bilan({ poses: {}, disques: 0 }), 'x', { genre: 'voisin', id: 'ronfle' }, 'lait').partie).toBe(p)
})
test('le sixième village libéré d’un quartier donne son trophée, une seule fois', () => {
  const p = { ...pret(), campagne: Object.fromEntries(TOUTES.slice(0, 5).map((b) => [b.id, 1])) }
  const r = R.finirRaid(p, bilan(), 'x', { genre: 'campagne', id: 's6' }, 'bois')
  expect(r.gains.trophee).toBe('canapedor'); expect(r.partie.trophees).toEqual(['canapedor'])
  expect(R.finirRaid(r.partie, bilan({ disques: 3 }), 'x', { genre: 'campagne', id: 's6' }, 'bois').gains.trophee).toBeNull()
})
test('un voisin pillé est presque vide, puis refait ses réserves en dix heures', () => {
  const p = pret(), v = VOISINS[0]!, avant = R.raidVoisin(p, v).base.butin
  expect(R.partVoisin(p, v.id)).toBe(1)
  const q = R.finirRaid(p, bilan({ pourcent: 100, disques: 3 }), 'x', { genre: 'voisin', id: v.id }, v.bien).partie
  expect(R.partVoisin(q, v.id)).toBe(0)
  expect(R.partVoisin(mettreAJour(q, q.horloge + 5 * H), v.id)).toBeCloseTo(0.5, 5)
  expect(R.raidVoisin(mettreAJour(q, q.horloge + 10 * H), v).base.butin.pieces).toBeGreaterThan(avant.pieces * 0.6)
  // Même village tant qu'on ne l'a pas pillé : on peut l'observer, partir et revenir.
  expect(R.villageVoisin(p, v)).toEqual(R.villageVoisin(p, v)); expect(R.villageVoisin(q, v)).not.toEqual(R.villageVoisin(p, v))
})
test('chaque village connu se génère à tous les niveaux ; la campagne garde ses pièces', () => {
  for (let s = 1; s <= 6; s++) for (const v of R.connus(riche(s))) expect(R.raidVoisin(riche(s), v).base.batiments.length).toBeGreaterThan(8)
  const p = riche(2), b = lireDessin(TOUTES[0]!)
  expect(R.raidCampagne({ ...p, campagne: { s1: 3 } }, 's1', b).base.butin.pieces).toBe(Math.floor(b.butin.pieces * 0.25))
  expect(TYPES_EQUIPIERS.length).toBe(8)
})
