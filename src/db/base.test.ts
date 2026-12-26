import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { nouvellePartie } from '../domaine/partie.ts'
import { BaseFort, charger, enregistrer, exporter, importer } from './base.ts'

test('enregistre, garde la veille, et la reprend si la partie du jour est abîmée', async () => {
  const b = new BaseFort('essai-1'), jour = 86_400_000
  expect(await charger(b)).toEqual({ partie: null, abimee: false })
  await enregistrer(nouvellePartie(20 * jour), b)
  await enregistrer({ ...nouvellePartie(21 * jour), fonte: 5 }, b)
  expect((await charger(b)).partie!.fonte).toBe(5)
  await b.parties.update('actuelle', { partie: { casse: true } as never })
  expect(await charger(b)).toMatchObject({ abimee: true, partie: { fonte: 750 } })
})
test('export puis import, et refus d’un fichier étranger', () => {
  const p = nouvellePartie(5)
  expect(importer(exporter(p))).toEqual(p)
  for (const t of ['', '{}', 'null', '{"format":"fonte"}', '{"format":"rato-fort","partie":{}}']) expect(importer(t)).toBeNull()
})
