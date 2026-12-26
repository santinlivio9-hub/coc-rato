import { expect, test } from '@playwright/test'
import { bouton, ouvrir } from './outils.ts'

test('téléphone debout : on demande de le tourner, puis le jeu prend tout l’écran', async ({ page }) => {
  const erreurs = await ouvrir(page)
  const tourne = page.getByRole('alert').filter({ hasText: 'Tourne ton téléphone' })
  await expect(tourne).toBeVisible()
  await expect(tourne).toContainText('La rotation est verrouillée')
  // Rien du jeu ne répond dessous, et aucune fenêtre ne passe par-dessus.
  await page.goto('/#/construire')
  await expect(page.locator('dialog[open]')).toBeHidden()
  expect(await tourne.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 })
  // Couché : l'écran s'efface, et le jeu occupe tout, sans être tourné.
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(tourne).toBeHidden()
  await bouton(page, 'Fermer').click()
  await expect(bouton(page, 'Construire')).toBeVisible()
  expect(await page.evaluate(() => { const r = document.getElementById('racine')!, c = r.getBoundingClientRect(); return [c.width, c.height, getComputedStyle(r).rotate, getComputedStyle(r).transform] })).toEqual([844, 390, 'none', 'none'])
  const p = (await bouton(page, 'Piller').boundingBox())!, c = (await bouton(page, 'Construire').boundingBox())!
  expect(p.x).toBeLessThan(120); expect(c.x + c.width).toBeGreaterThan(724); expect(p.y).toBeGreaterThan(300)
  expect(erreurs).toEqual([])
})
