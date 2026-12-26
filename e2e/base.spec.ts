import { expect, test } from '@playwright/test'
import { nouvellePartie } from '../src/domaine/partie.ts'
import { bouton, glisser, ouvrir, partie, toucher } from './outils.ts'

const p0 = nouvellePartie(0, 1), etable = p0.batiments.find((b) => b.type === 'etable')!, salle = p0.batiments.find((b) => b.type === 'salle')!, seul = { nature: [], dormeurs: { liste: [], prochain: 1e9 } }
const place = async (page: Parameters<typeof partie>[0], id: number) => { const b = (await partie(page)).batiments.find((e) => e.id === id)!; return [b.x, b.y] }
const c: [number, number] = [etable.x + 1.5, etable.y + 1.5]

test('appui long : il se soulève, une place prise se refuse, annuler le remet', async ({ page }) => {
  await ouvrir(page, seul)
  await glisser(page, c, [salle.x + 2, salle.y + 2], true)
  await expect(page.getByText('La place est prise')).toBeVisible()
  await expect(bouton(page, /^Poser ici/)).toBeDisabled()
  await bouton(page, 'Annuler').click()
  expect(await place(page, etable.id)).toEqual([etable.x, etable.y])
  await glisser(page, c, [c[0], c[1] + 4], true)
  expect(await place(page, etable.id)).toEqual([etable.x, etable.y])
  await bouton(page, /^Poser ici/).click()
  expect(await place(page, etable.id)).toEqual([etable.x, etable.y + 4])
})
test('aménager : annuler, refaire, garder', async ({ page }) => {
  await ouvrir(page, seul)
  await bouton(page, 'Construire').click()
  await page.getByRole('radio', { name: 'Aménager' }).or(bouton(page, 'Aménager')).first().click()
  await glisser(page, c, [c[0], c[1] + 4])
  await bouton(page, 'Annuler le dernier').click()
  await expect(bouton(page, 'Annuler le dernier')).toBeDisabled()
  await bouton(page, 'Refaire').click()
  expect(await place(page, etable.id)).toEqual([etable.x, etable.y])
  await page.getByRole('button', { name: 'Garder', exact: true }).click()
  expect(await place(page, etable.id)).toEqual([etable.x, etable.y + 4])
})
test('améliorer, puis finir avec des médailles', async ({ page }) => {
  await ouvrir(page, { ...seul, pieces: 90_000, medailles: 5000, stock: { ...p0.stock, bois: 200, fonte: 200 }, batiments: p0.batiments.map((b) => (b.type === 'champ' || b.type === 'etable' ? { ...b, plein: undefined } : b)) as typeof p0.batiments })
  await toucher(page, salle.x + 2, salle.y + 2)
  await bouton(page, /^Fiche/).click()
  await expect(page.getByRole('heading', { name: 'Grande Salle' })).toBeVisible()
  await bouton(page, 'Fermer').click()
  await page.goto(`/#/batiment/${etable.id}`)
  await expect(bouton(page, 'Il faut la Grande Salle 2.')).toBeDisabled()
  await page.evaluate((i) => { const p = window.fort.partie(); window.fort.poser({ ...p, batiments: p.batiments.map((b) => (b.id === i ? { ...b, niveau: 2 } : b)) }, 0) }, salle.id)
  await bouton(page, 'Passer au niveau 2').click()
  expect((await partie(page)).batiments.find((b) => b.id === etable.id)!.chantier).toBeTruthy()
  await page.goto(`/#/batiment/${etable.id}`)
  await bouton(page, /^Finir/).click()
  await expect.poll(async () => (await partie(page)).batiments.find((b) => b.id === etable.id)!.niveau).toBe(2)
})
test('retour après douze heures : le village a travaillé, tout se ramasse', async ({ page }) => {
  await ouvrir(page, seul)
  await page.evaluate(() => window.fort.poser({ ...window.fort.partie(), horloge: Date.now() - 12 * 3_600_000 }, 0))
  await expect(page.getByRole('dialog')).toContainText('12 h d’absence')
  const p = await partie(page)
  await page.getByRole('dialog').getByRole('button', { name: 'Tout ramasser' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await partie(page)).stock.lait ?? 0).toBeGreaterThan(p.stock.lait ?? 0)
})
