import { expect, test } from '@playwright/test'
import { bouton, ou, ouvrir } from './outils.ts'

test('rien ne dépasse, et on pose un équipier', async ({ page }) => {
  await ouvrir(page, { equipe: { debutant: 12 } })
  const dedans = async () => { const l = page.viewportSize()!.width; for (const b of await page.getByRole('button').all()) { const r = await b.boundingBox(); if (r) expect(r.x + r.width, await b.innerText()).toBeLessThanOrEqual(l + 1) } }
  await dedans()
  await bouton(page, 'Piller').click()
  await bouton(page, 'Y aller').click()
  await page.waitForFunction(() => window.fort.combat)
  await page.waitForTimeout(500)
  await dedans()
  await page.mouse.click(...(await ou(page, 7, 24)))
  await expect(bouton(page, 'Arrêter')).toBeVisible()
  await expect(bouton(page, 'Débutant, 11')).toBeVisible()
})
