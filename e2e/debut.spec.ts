import { expect, test } from '@playwright/test'
import { bouton, ou, ouvrir, partie } from './outils.ts'

test('les premières minutes : récolter, poser une défense, gagner un raid, et tout retrouver après', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await expect(page.getByText('touche une bulle')).toBeVisible()
  await bouton(page, 'Tout récolter').click()
  await expect(page.getByText('Pose un lance-disques')).toBeVisible()
  await bouton(page, 'Construire').click()
  await page.getByRole('radio', { name: 'Défense' }).click()
  await bouton(page, /Lance-disques/).click()
  await bouton(page, /^Poser ici/).click()
  await expect(page.getByText('première base')).toBeVisible()
  expect((await partie(page)).batiments.some((b) => b.type === 'disques')).toBe(true)

  await bouton(page, 'Attaquer').click()
  await bouton(page, /^Attaquer « La sieste/).click()
  await page.waitForFunction(() => window.fort.combat)
  await page.waitForTimeout(500)
  // Doigt tenu au sud de la base : ils sortent à la suite.
  for (const nom of [/^Débutant/, /^Basketteur/]) {
    await bouton(page, nom).click()
    const [x, y] = await ou(page, 7, 21)
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(3200); await page.mouse.up()
  }
  await page.evaluate(() => { window.fort.scene.vitesse = 12 })
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 60_000 })
  await bouton(page, 'Rentrer').click()
  await expect(page.getByText('Premier quartier secoué')).toBeVisible()
  await bouton(page, 'Compris').click()
  const p = await partie(page)
  expect(p.campagne.s1).toBeGreaterThan(0)
  expect(p.equipe.debutant ?? 0).toBeLessThan(12)

  await page.waitForTimeout(1200)
  await page.reload(); await page.waitForFunction(() => window.fort)
  const q = await partie(page)
  expect(q.campagne).toEqual(p.campagne)
  expect(q.batiments.length).toBe(p.batiments.length)
  await expect(page.getByText('Compris')).toHaveCount(0)
  await page.goto('/#/journal')
  await bouton(page, /^Revoir/).click()
  await page.getByRole('radio', { name: '× 4' }).click()
  await page.evaluate(() => { window.fort.scene.vitesse = 14 })
  await expect(page.getByRole('dialog')).toContainText(`${await page.evaluate(() => (window.fort.combat as unknown as { bilan: () => { pourcent: number } }).bilan().pourcent)}`, { timeout: 60_000 })
  expect(erreurs).toEqual([])
})

test('toucher la bulle récolte', async ({ page }) => {
  await ouvrir(page, { guide: 99 })
  const p = await partie(page), f = p.batiments.find((b) => b.type === 'fonderie')!
  const [x, y] = await page.evaluate((id) => window.fort.terrain.hautDe(id)!, f.id)
  await page.mouse.click(x, y)
  expect((await partie(page)).fonte).toBeGreaterThan(p.fonte)
})
test('partir pendant le repérage ne coûte rien', async ({ page }) => {
  await ouvrir(page, { guide: 99 })
  const p = await partie(page)
  await bouton(page, 'Attaquer').click()
  await bouton(page, 'Raid libre').click()
  await bouton(page, 'Autre').click()
  await bouton(page, 'Partir').click()
  await expect(bouton(page, 'Construire')).toBeVisible()
  expect((await partie(page)).equipe).toEqual(p.equipe)
})
