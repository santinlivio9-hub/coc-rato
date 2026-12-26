import { expect, test } from '@playwright/test'
import { bouton, ouvrir, partie } from './outils.ts'

test('la garde-robe : essayer, teindre, écrire, photographier, et le retrouver au village', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.goto('/#/garde-robe/livio')
  await page.waitForSelector('[data-pret=true]')
  await page.getByRole('radio', { name: 'Hauts' }).click()
  // Trop cher : il s'essaie, mais rien ne change dans la partie.
  await bouton(page, /^Smoking/).click()
  await expect(page.getByText('Essayage')).toBeVisible()
  expect((await partie(page)).garde.portees.livio).toBeUndefined()
  await bouton(page, 'Annuler le dernier changement').click()
  await expect(page.getByText('Essayage')).toBeHidden()
  // À tout le monde : il se porte aussitôt.
  await bouton(page, 'T-shirt noir').click()
  await bouton(page, 'Couleurs et texte').click()
  await bouton(page, 'Bleu').click()
  await page.getByLabel('Texte').fill('lourd')
  await page.getByLabel('Numéro').fill('10')
  await expect.poll(async () => (await partie(page)).garde.portees.livio?.retouches.hauts).toEqual({ c: { '#1f1e22': '#1f56b8' }, texte: 'LOURD', numero: '10' })
  await bouton(page, 'Revenir au rayon').click()
  await bouton(page, 'Prendre une photo').click()
  await expect(page.getByAltText('Livio dans sa tenue')).toBeVisible()
  await bouton(page, 'Fermer').click()
  await bouton(page, 'Terminé').click()
  await expect(bouton(page, 'Construire')).toBeVisible({ timeout: 40_000 })
  // Son portrait est refait, et reste après une fermeture.
  await page.goto('/#/heros/livio')
  await page.reload()
  await page.goto('/#/equipe')
  await page.getByRole('radio', { name: 'Héros' }).click()
  await expect(page.locator('dialog img[src^="blob:"]')).toHaveCount(1)
  expect(erreurs).toEqual([])
})
