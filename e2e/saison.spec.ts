import { expect, test } from '@playwright/test'
import { bouton, ouvrir, partie } from './outils.ts'

test('l’écran de chargement montre une astuce, puis s’efface', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' })
  const c = page.locator('#chargement')
  await expect(c).toBeVisible()
  await expect(c.locator('p')).not.toBeEmpty()
  await expect(c).toHaveCount(0, { timeout: 30_000 })
  await expect(bouton(page, 'Construire')).toBeVisible()
})
test('saison : prendre un palier, puis un café avance les chantiers', async ({ page }) => {
  const erreurs = await ouvrir(page, { missions: ['recolte', 'vente', 'champ'] })
  // De quoi atteindre deux paliers, et un chantier en cours.
  await page.evaluate(() => { const p = window.fort.partie(); window.fort.poser({ ...p, compteurs: { ...p.compteurs, seances: p.compteurs.seances + 6 }, batiments: p.batiments.map((b) => (b.type === 'maison' ? { ...b, chantier: { fin: p.t + 9000, duree: 9000 } } : b)) }, 0) })
  await bouton(page, /^Cadeaux, \d+ à prendre/).click()
  await page.getByRole('radio', { name: 'Saison 2 à prendre' }).click()
  const palier = page.getByRole('list', { name: 'Paliers de la saison' }).getByRole('listitem').nth(1).getByRole('button')
  await palier.click(); await expect(palier).toBeDisabled()
  expect((await partie(page)).cafes).toBe(1); expect((await partie(page)).saison.prises).toEqual([2])
  await bouton(page, 'Fermer').click()
  await page.goto('/#/chantiers')
  await bouton(page, /^Café/).click()
  const q = await partie(page), m = q.batiments.find((b) => b.type === 'maison')!
  expect(q.cafes).toBe(0); expect(m.chantier!.fin - q.t).toBeLessThan(5400)
  // Un appui sur un travail conseillé ramène au village.
  await page.getByRole('dialog').getByRole('listitem').getByRole('button', { name: /Nouveau|Niveau/ }).last().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(erreurs).toEqual([])
})
