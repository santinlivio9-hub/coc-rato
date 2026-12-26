import { expect, test } from '@playwright/test'
import { bouton, ou, ouvrir, partie, toucher } from './outils.ts'

test('téléphone debout : le jeu se couche tout seul, et les doigts tombent juste', async ({ page }) => {
  const erreurs = await ouvrir(page, { equipe: { debutant: 12 }, missions: ['recolte', 'vente', 'champ'] })
  const { width: l, height: h } = page.viewportSize()!
  // Couché : le jeu est plus large que haut, dans un écran plus haut que large, et rien ne dépasse.
  expect(await page.evaluate(() => { const r = document.getElementById('racine')!; return r.clientWidth > r.clientHeight })).toBe(true)
  const dedans = async () => { for (const b of await page.getByRole('button').all()) { const r = await b.boundingBox(); if (r) { const nom = await b.innerText(); expect(r.x, nom).toBeGreaterThanOrEqual(-1); expect(r.x + r.width, nom).toBeLessThanOrEqual(l + 1) } } }
  await dedans()
  const piller = (await bouton(page, 'Piller').boundingBox())!, construire = (await bouton(page, 'Construire').boundingBox())!
  expect(piller.y).toBeLessThan(h * 0.2); expect(construire.y).toBeGreaterThan(h * 0.8)
  // Une bulle de récolte, puis un bâtiment.
  const p = await partie(page), champ = p.batiments.find((b) => b.type === 'champ')!, salle = p.batiments.find((b) => b.type === 'salle')!
  const [u, v] = await page.evaluate((i) => window.fort.terrain.hautDe(i)!, champ.id)
  await page.mouse.click(l - v, u)
  await expect.poll(async () => (await partie(page)).stock.avoine ?? 0).toBeGreaterThan(p.stock.avoine ?? 0)
  await toucher(page, salle.x + 2, salle.y + 2)
  await expect(bouton(page, /^Fiche/)).toBeVisible(); await dedans()
  await bouton(page, 'Désélectionner').click()
  // Les panneaux pivotent aussi.
  for (const a of ['chantiers', 'construire', 'jour?vue=saison']) {
    await page.goto(`/#/${a}`)
    // Le panneau finit de glisser avant la mesure.
    await page.waitForFunction(() => !document.getAnimations().some((e) => (e.effect as KeyframeEffect)?.target?.tagName === 'DIALOG' && e.playState === 'running'))
    const r = (await page.getByRole('dialog').boundingBox())!
    expect(r.x, a).toBeGreaterThanOrEqual(-1); expect(r.width, a).toBeCloseTo(l, -1); expect(r.y + r.height, a).toBeCloseTo(h, -1)
    await bouton(page, 'Fermer').click()
  }
  await bouton(page, 'Piller').click()
  await bouton(page, 'Y aller').click()
  await page.waitForFunction(() => window.fort.combat)
  await page.waitForTimeout(500)
  await dedans()
  await page.mouse.click(...(await ou(page, 7, 24)))
  await expect(bouton(page, 'Arrêter')).toBeVisible()
  await expect(bouton(page, 'Débutant, 11')).toBeVisible()
  expect(erreurs).toEqual([])
})
