import { expect, test } from '@playwright/test'
import { bouton, ouvrir, partie } from './outils.ts'

test('sans réseau, le jeu s’ouvre quand même', async ({ page, context }) => {
  test.setTimeout(180_000)
  await ouvrir(page, { pieces: 1234 })
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return r?.active?.state === 'activated' })
  // Les vêtements en 3D se mettent de côté vingt secondes après l'ouverture : avant, sans réseau, on ne voit qu'un portrait.
  const manque = () => page.evaluate(async () => { const l = await (await fetch('/garde.json')).json() as string[], k = (await caches.keys()).find((e) => e.startsWith('rato-fort-garde-')); return k ? l.length - (await (await caches.open(k)).keys()).length : l.length })
  await expect.poll(manque, { timeout: 90_000, intervals: [2000] }).toBeLessThanOrEqual(0)
  await context.setOffline(true)
  await page.reload()
  await page.waitForFunction(() => window.fort)
  expect((await partie(page)).pieces).toBeGreaterThanOrEqual(1234)
  await page.goto('/#/heros/rato')
  await expect(page.locator('.heros-3d [data-pret=true]')).toBeVisible({ timeout: 40_000 })
})
test('réglages : thème, export, import, effacer', async ({ page }) => {
  await ouvrir(page, { medailles: 77 })
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }) })
  await page.goto('/#/reglages')
  await page.getByRole('radio', { name: 'Clair' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'clair')
  await page.getByRole('switch', { name: 'Sons', exact: true }).click()
  const d = page.waitForEvent('download')
  await bouton(page, 'Exporter').click()
  const fichier = await (await d).path()
  await bouton(page, 'Recommencer').click(); await bouton(page, 'Tout effacer').click()
  await expect.poll(async () => (await partie(page)).medailles).toBe(20)
  // Une nouvelle partie repasse par le tutoriel, au village.
  await expect(page.getByText('Bienvenue !')).toBeVisible()
  await page.evaluate(() => window.fort.poser({ ...window.fort.partie(), tuto: 99 }, 0))
  await page.goto('/#/reglages')
  await page.locator('input[type=file]').setInputFiles({ name: 'faux.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('n’est pas une sauvegarde')).toBeVisible()
  await page.locator('input[type=file]').setInputFiles(fichier)
  await bouton(page, 'Remplacer').click()
  await expect.poll(async () => (await partie(page)).medailles).toBe(77)
  await page.reload(); await page.waitForFunction(() => window.fort)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'clair')
  await expect(page.getByRole('switch', { name: 'Sons', exact: true })).toHaveAttribute('aria-checked', 'false')
  expect((await partie(page)).medailles).toBe(77)
})
test('chaque adresse s’ouvre, sans erreur, et se ferme', async ({ page }) => {
  const erreurs = await ouvrir(page)
  for (const h of ['construire', 'batiment/1', 'batiment/5', 'batiment/6', 'reserve', 'marche', 'commandes', 'habitants', 'comptes', 'missions', 'chantiers', 'succes', 'batiments', 'piller', 'equipe', 'coach', 'journal', 'reglages']) {
    await page.goto(`/#/${h}`)
    await expect(page.getByRole('dialog'), h).toBeVisible()
    await bouton(page, 'Fermer').click()
    await expect(page.getByRole('dialog'), h).toHaveCount(0)
  }
  expect(erreurs).toEqual([])
})
