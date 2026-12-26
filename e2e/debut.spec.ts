import { expect, test } from '@playwright/test'
import { bouton, ou, ouvrir, partie } from './outils.ts'

test('les premières minutes : récolter, fabriquer, vendre, bâtir', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await expect(page.getByText('Première récolte')).toBeVisible()
  const p = await partie(page), id = (t: string) => p.batiments.find((b) => b.type === t)!.id
  const [x, y] = await page.evaluate((i) => window.fort.terrain.hautDe(i)!, id('champ'))
  await page.mouse.click(x, y)
  await expect.poll(async () => (await partie(page)).stock.avoine ?? 0).toBeGreaterThan(p.stock.avoine ?? 0)
  await page.getByRole('button', { name: 'Prendre', exact: true }).click()
  await expect(page.getByText('Secoue-moi ça')).toBeVisible()

  await page.goto(`/#/batiment/${id('bar')}`)
  await bouton(page, /^Faire/).click()
  expect((await partie(page)).batiments.find((b) => b.type === 'bar')!.file).toHaveLength(1)
  await bouton(page, /^Finir/).click()
  await bouton(page, /^Ramasser/).click()
  expect((await partie(page)).stock.shaker ?? 0).toBeGreaterThan(p.stock.shaker ?? 0)
  await bouton(page, 'Fermer').click()

  await page.goto(`/#/batiment/${id('boutique')}`)
  await bouton(page, 'Garnir tout seul').click()
  expect((await partie(page)).batiments.find((b) => b.type === 'boutique')!.vente!.rayons.filter(Boolean).length).toBeGreaterThan(0)
  await bouton(page, 'Fermer').click()

  await bouton(page, 'Construire').click()
  await bouton(page, /^Scierie|Scierie/).click()
  await bouton(page, /^Poser ici/).click()
  await expect.poll(async () => (await partie(page)).batiments.some((b) => b.type === 'scierie')).toBe(true)
  const q = await partie(page)
  await page.waitForTimeout(1200)
  await page.reload(); await page.waitForFunction(() => window.fort)
  expect((await partie(page)).batiments.length).toBe(q.batiments.length)
  expect(erreurs).toEqual([])
})

test('piller un voisin, rentrer, et le revoir dans le journal', async ({ page }) => {
  const erreurs = await ouvrir(page, { equipe: { debutant: 20 } })
  const p = await partie(page)
  await bouton(page, 'Piller').click()
  await bouton(page, 'Y aller').click()
  await page.waitForFunction(() => window.fort.combat)
  await page.waitForTimeout(500)
  // Doigt tenu au bord du village : ils sortent à la suite.
  const [x, y] = await ou(page, 7, 24)
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(3600); await page.mouse.up()
  expect(await page.evaluate(() => window.fort.combat.t)).toBeGreaterThan(0)
  // Le reste de l'équipe, tout autour, sans dépendre de la vitesse de la machine d'essai.
  await page.evaluate(() => { const c = window.fort.combat as unknown as { jouer: (a: object) => boolean }; for (let i = 0; i < 60; i++) c.jouer({ a: 'pose', type: 'debutant', x: i % 2 ? 2 : 26, y: 4 + ((i * 3) % 20) }); window.fort.scene.vitesse = 12 })
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 60_000 })
  const score = /\d+ %/.exec((await page.getByRole('dialog').textContent())!)![0]
  await bouton(page, 'Rentrer').click()
  const q = await partie(page)
  expect(q.pieces).toBeGreaterThan(p.pieces)
  expect(q.equipe.debutant ?? 0).toBeLessThan(20)
  expect(q.compteurs.raids).toBe(1)
  await page.goto('/#/journal')
  await bouton(page, /^Revoir/).click()
  await page.getByRole('radio', { name: '× 4' }).click()
  await page.evaluate(() => { window.fort.scene.vitesse = 14 })
  await expect(page.getByRole('dialog')).toContainText(score, { timeout: 60_000 })
  expect(erreurs).toEqual([])
})
test('partir pendant le repérage ne coûte rien', async ({ page }) => {
  await ouvrir(page, { equipe: { debutant: 6 } })
  await bouton(page, 'Piller').click()
  await page.getByRole('radio', { name: /^Le Salon/ }).click()
  await bouton(page, 'Libérer').click()
  await bouton(page, 'Partir').click()
  await expect(bouton(page, 'Construire')).toBeVisible()
  expect((await partie(page)).equipe).toEqual({ debutant: 6 })
})
