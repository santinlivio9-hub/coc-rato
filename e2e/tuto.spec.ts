import { expect, test, type Page } from '@playwright/test'
import { ETAPES } from '../src/catalogue/tuto.ts'
import { bouton, ouvrir, partie } from './outils.ts'

const bulle = (page: Page) => page.locator('.tuto-bulle'), etape = async (page: Page) => ETAPES[(await partie(page)).tuto]?.id
/** Laisse passer de vraies images, aussi lente que soit la machine, et finir l'arrivée des fenêtres. */
const images = (page: Page) => page.evaluate(async () => { for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r)); await Promise.all(document.getAnimations().filter((a) => { const e = (a.effect as KeyframeEffect | null)?.target; return e?.tagName === 'DIALOG' || e?.classList.contains('tuto-bulle') }).map((a) => a.finished.catch(() => 0))) })
/** Touche ce que le tutoriel montre, une fois que le cadre ne bouge plus. */
async function suivre(page: Page): Promise<void> {
  const trou = page.locator('.tuto-trou:not(.tuto-vide)')
  await expect(trou).toBeVisible()
  let avant = ''
  for (let i = 0; i < 40; i++) { const r = await trou.boundingBox(), k = JSON.stringify(r); if (r && k === avant) { await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return } avant = k; await images(page) }
  throw new Error('le cadre bouge toujours')
}
test('le tutoriel : obligatoire, tout se fait en touchant ce qu’il montre, et il ne revient pas', async ({ page }) => {
  test.setTimeout(270_000)
  const erreurs = await ouvrir(page, { tuto: 0 })
  await expect(bulle(page)).toContainText('Bienvenue')
  // Ailleurs, rien ne répond.
  const { x, y, width, height } = (await page.locator('[data-guide=piller]').boundingBox())!
  await page.mouse.click(x + width / 2, y + height / 2)
  await expect(page.getByRole('dialog')).toHaveCount(1); await expect(page).not.toHaveURL(/piller/)
  await bulle(page).getByRole('button', { name: 'On y va' }).click()
  await expect(bulle(page)).toContainText('champ est mûr')
  await page.mouse.click(x + width / 2, y + height / 2)
  await expect(page).not.toHaveURL(/piller/)
  // Fermé en route, il reprend où il en était.
  await page.waitForTimeout(1200); await page.reload(); await page.waitForFunction(() => window.fort)
  await expect(page.locator('#chargement')).toHaveCount(0, { timeout: 30_000 })
  await expect(bulle(page)).toContainText('champ est mûr')
  for (const fin = Date.now() + 200_000; Date.now() < fin && (await etape(page));) {
    const id = await etape(page), dit = await bulle(page).locator('p').textContent({ timeout: 2500 }).catch(() => null)
    if (dit === null) { await page.waitForTimeout(200); continue }
    const change = async () => (await etape(page)) !== id || (await bulle(page).locator('p').textContent({ timeout: 300 }).catch(() => null)) !== dit
    // Une étape faite laisse la place à la suivante, ou la phrase change. Machine lente : un appui parti trop tôt se refait, comme au doigt, trois fois au plus.
    for (let essai = 1; !(await change()); essai++) {
      expect(essai, `${id} : ${dit}`).toBeLessThanOrEqual(3)
      const suite = bulle(page).getByRole('button', { name: /Compris|C’est parti/ })
      await images(page)
      if (await suite.count()) await suite.click()
      else if (/Poser ici/.test(dit)) await bouton(page, /^Poser ici/).click()
      else await suivre(page)
      await expect.poll(change, { timeout: 6000 }).toBe(true).catch(() => {})
    }
  }
  const p = await partie(page)
  expect(p.tuto).toBe(99); expect(p.missions).toHaveLength(3); expect(p.jour.presence).toBe(1); expect(p.batiments.some((b) => b.type === 'scierie')).toBe(true)
  await expect(bulle(page)).toHaveCount(0)
  await page.waitForTimeout(1200); await page.reload(); await page.waitForFunction(() => window.fort)
  await expect(page.locator('#chargement')).toHaveCount(0, { timeout: 30_000 })
  await expect(bulle(page)).toHaveCount(0)
  await bouton(page, 'Piller').click()
  await expect(page).toHaveURL(/piller/)
  expect(erreurs).toEqual([])
})
test('nouveau téléphone : le tutoriel laisse reprendre une sauvegarde', async ({ page }) => {
  await ouvrir(page, { medailles: 77 })
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }) })
  await page.goto('/#/reglages')
  const d = page.waitForEvent('download'); await bouton(page, 'Exporter').click(); const fichier = await (await d).path()
  await bouton(page, 'Recommencer').click(); await bouton(page, 'Tout effacer').click()
  await expect(bulle(page).getByRole('button', { name: 'J’ai une sauvegarde' })).toBeVisible()
  await bulle(page).locator('input[type=file]').setInputFiles(fichier)
  await expect.poll(async () => (await partie(page)).medailles).toBe(77)
  await expect(bulle(page)).toHaveCount(0)
})
