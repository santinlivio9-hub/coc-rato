import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, test } from 'vitest'
import { nouvellePartie } from '../domaine/partie.ts'
import { BaseFort, charger, enregistrer, exporter, importer } from './base.ts'

test('enregistre, garde la veille, et la reprend si la partie du jour est abîmée', async () => {
  const b = new BaseFort('essai-1'), jour = 86_400_000
  expect(await charger(b)).toEqual({ partie: null, abimee: false })
  await enregistrer(nouvellePartie(20 * jour), b)
  await enregistrer({ ...nouvellePartie(21 * jour), pieces: 5 }, b)
  expect((await charger(b)).partie!.pieces).toBe(5)
  await b.parties.update('actuelle', { partie: { casse: true } as never })
  expect(await charger(b)).toMatchObject({ abimee: true, partie: { pieces: 400 } })
})
test('export puis import, et refus d’un fichier étranger', () => {
  const p = nouvellePartie(5)
  expect(importer(exporter(p))).toEqual(p)
  for (const t of ['', '{}', 'null', '{"format":"fonte"}', '{"format":"rato-fort","partie":{}}']) expect(importer(t)).toBeNull()
})
test('la base de la version 1 s’ouvre : partie gardée, combats d’avant effacés', async () => {
  const v = new Dexie('essai-v1')
  v.version(1).stores({ parties: 'id', combats: '++id, quand' })
  await v.table('parties').put({ id: 'actuelle', quand: 1, partie: nouvellePartie(5) })
  await v.table('combats').bulkAdd([{ quand: 1, bilan: { butin: { fonte: 3, proteines: 3 } } }, { quand: 2, bilan: { butin: { pieces: 3, caisses: 1 } } }])
  v.close()
  const b = new BaseFort('essai-v1')
  expect((await charger(b)).partie).toEqual(nouvellePartie(5))
  expect(await b.combats.count()).toBe(1)
})
