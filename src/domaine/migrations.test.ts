import { expect, test } from 'vitest'
import v1 from './essais/partie-v1.json' with { type: 'json' }
import { TUTO_FINI } from '../catalogue/tuto.ts'
import { avec, depart, H, riche } from './essais/outils.ts'
import { cadeauPret } from './jour.ts'
import { relire } from './migrations.ts'
import { mettreAJour, placementValable, VERSION_PARTIE } from './partie.ts'
import { niveauSalle } from './village.ts'

const copie = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
test('relit une partie telle quelle, au début comme après des heures de jeu', () => {
  for (const p of [depart(), mettreAJour(avec(avec(riche(3), 'quai', 3), 'cuisine', 2), depart().horloge + 30 * H)]) expect(relire(copie(p))).toEqual(p)
})
test('une base fortifiée de la version 1 devient un village, sans perdre ses niveaux', () => {
  const p = relire(copie(v1))!
  expect(p).toMatchObject({ version: VERSION_PARTIE, medailles: v1.medailles, campagne: v1.campagne })
  expect(niveauSalle(p)).toBe(5)
  expect(placementValable(p, [])).toBe(true)
  // Les murs et les défenses sont remboursés.
  expect(p.pieces).toBeGreaterThan((v1.fonte + v1.proteines) / 2)
  for (const t of ['champ', 'etable', 'scierie', 'boutique', 'quai', 'maison', 'coach', 'podium']) expect(p.batiments.map((b) => b.type), t).toContain(t)
  expect(p.batiments.filter((b) => b.type === 'bar')).toHaveLength(1)
  const q = mettreAJour(p, p.horloge + 20 * H)
  expect(q.batiments.every((b) => b.niveau > 0)).toBe(true); expect(q.quai.length).toBeGreaterThan(0)
  expect(relire(copie(q))).toEqual(q)
})
test('le prototype sans version passe aussi', () => {
  const { medailles: _m, plans: _p, version: _v, ...vieille } = copie(v1)
  expect(relire(vieille)).toMatchObject({ version: VERSION_PARTIE, medailles: 20 })
})
test('la version 3 reçoit les rendez-vous, et sa carrière passée se paie', () => {
  const { jour: _j, sacs: _s, tires: _t, rang: _r, etage: _e, etoiles: _o, ...reste } = mettreAJour(riche(5), depart().horloge + 30 * H), { seances: _c, ...compteurs } = reste.compteurs
  const p = relire(copie({ ...reste, compteurs, version: 3 }))!
  expect(p).toMatchObject({ version: VERSION_PARTIE, pieces: reste.pieces, garde: reste.garde, rang: 1, etage: 0, etoiles: 0 })
  expect(p.compteurs.seances).toBe(0)
  const q = mettreAJour(p, p.horloge + 1000)
  expect(q.jour.seances).toHaveLength(3); expect(cadeauPret(q)).toBe(true); expect(relire(copie(q))).toEqual(q)
})
test('la version 5 reçoit le tutoriel, sauf ceux qui jouent déjà pour de bon', () => {
  const avant = (missions: string[]) => { const { tuto: _t, ...reste } = depart(); return relire(copie({ ...reste, missions, version: 5 }))! }
  expect(avant(['recolte'])).toMatchObject({ version: VERSION_PARTIE, tuto: 0 })
  expect(avant(['recolte', 'vente', 'champ'])).toMatchObject({ version: VERSION_PARTIE, tuto: TUTO_FINI })
  expect(relire(copie({ ...depart(), tuto: 'x' }))).toBeNull()
})
test('refuse ce qui n’est pas une partie', () => {
  const p = depart(), c = { ...p.batiments[1]! }
  const faux: unknown[] = [null, 3, [], {}, { ...p, version: 99 }, { ...p, pieces: -1 }, { ...p, pieces: 'x' }, { ...p, t: undefined }, { ...p, batiments: [] }, { ...p, batiments: [...p.batiments, { ...c, id: 77 }] }, { ...p, batiments: [...p.batiments, { ...c, id: 78, type: 'mur' }] },
    { ...p, equipe: { debutant: 'a' } }, { ...p, stock: { or: 5 } }, { ...p, chemins: { 9999: 1 } }, { ...p, chemins: { 5: 8 } }, { ...p, parcelles: [44] }, { ...p, nature: [{ x: 1, y: 1, g: 'baobab' }] }, { ...p, nom: 5 }, { ...p, quai: [{ id: 1 }] }, { ...v1, batiments: [] }]
  for (const f of faux) expect(relire(copie(f ?? null)), JSON.stringify(f)?.slice(0, 80)).toBeNull()
})
