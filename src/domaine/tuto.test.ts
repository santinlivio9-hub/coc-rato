import { expect, test } from 'vitest'
import { ETAPES, TUTO_FINI } from '../catalogue/tuto.ts'
import { depart } from './essais/outils.ts'
import { etapeFaite, etapeTuto, revoirTuto, suivreTuto } from './tuto.ts'
import type { Partie } from './types.ts'

const a = (p: Partie, id: string) => ({ ...p, tuto: ETAPES.findIndex((e) => e.id === id) })
test('une partie neuve commence par le tutoriel, et rien n’y est déjà fait', () => {
  const p = depart()
  expect(etapeTuto(p)?.id).toBe('bienvenue')
  for (const id of ['recolte', 'fabriquer', 'vendre', 'construire', 'cadeau']) expect(etapeFaite(p, ETAPES.find((e) => e.id === id)!), id).toBe(false)
})
test('ce qui est déjà fait se saute, et la dernière étape le termine', () => {
  const p = depart(), fait = { ...p, compteurs: { ...p.compteurs, recoltes: 1 } }
  expect(etapeTuto(suivreTuto(p))?.id).toBe('recolte')
  expect(etapeTuto(suivreTuto(a(fait, 'bienvenue')))?.id).not.toBe('recolte')
  expect(suivreTuto(a(p, 'fin')).tuto).toBe(TUTO_FINI)
  expect(etapeTuto({ ...p, tuto: TUTO_FINI })).toBeNull()
  expect(etapeTuto(revoirTuto({ ...p, tuto: TUTO_FINI }))?.id).toBe('bienvenue')
})
test('chaque phrase tient en deux lignes de bulle ou presque', () => {
  for (const e of ETAPES) for (const d of Object.values(e.dit)) expect(d.length, d).toBeLessThan(130)
})
