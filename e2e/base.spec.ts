import { expect, test } from '@playwright/test'
import { nouvellePartie } from '../src/domaine/partie.ts'
import { bouton, glisser, ouvrir, partie, toucher } from './outils.ts'

const p0 = nouvellePartie(0, 1), salle2 = p0.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 2 } : b)), vestiaire = p0.batiments.find((b) => b.type === 'vestiaire')!
const place = async (page: Parameters<typeof partie>[0], id: number) => { const b = (await partie(page)).batiments.find((e) => e.id === id)!; return [b.x, b.y] }

test('appui long : il se soulève, une place prise se refuse, annuler le remet', async ({ page }) => {
  await ouvrir(page, { guide: 99 })
  const c: [number, number] = [vestiaire.x + 1.5, vestiaire.y + 1.5], salle = p0.batiments.find((b) => b.type === 'salle')!
  await glisser(page, c, [salle.x + 2, salle.y + 2], true)
  await expect(page.getByText('Place prise')).toBeVisible()
  await expect(bouton(page, /^Poser ici/)).toBeDisabled()
  await bouton(page, 'Annuler').click()
  expect(await place(page, vestiaire.id)).toEqual([vestiaire.x, vestiaire.y])
  await glisser(page, c, [c[0] + 1, c[1] + 5], true)
  expect(await place(page, vestiaire.id)).toEqual([vestiaire.x, vestiaire.y])
  await bouton(page, /^Poser ici/).click()
  expect(await place(page, vestiaire.id)).toEqual([vestiaire.x + 1, vestiaire.y + 5])
})
test('un trait du doigt trace un mur', async ({ page }) => {
  await ouvrir(page, { guide: 99, batiments: salle2 })
  await bouton(page, 'Construire').click()
  await page.getByRole('radio', { name: 'Défense' }).click()
  await bouton(page, /^Mur/).click()
  await glisser(page, [11.5, 9.5], [11.5, 16.5])
  await expect(page.getByText('8 murs')).toBeVisible()
  await bouton(page, 'Poser').click()
  expect((await partie(page)).batiments.filter((b) => b.type === 'mur')).toHaveLength(8)
})
test('aménager : annuler, refaire, garder, et un plan', async ({ page }) => {
  await ouvrir(page, { guide: 99 })
  await bouton(page, 'Menu').click()
  await bouton(page, /^Aménager/).click()
  const c: [number, number] = [vestiaire.x + 1.5, vestiaire.y + 1.5]
  await glisser(page, c, [c[0], c[1] + 5])
  await bouton(page, 'Plans').click()
  await bouton(page, 'Garder ici').click()
  await bouton(page, 'Fermer').click()
  await bouton(page, 'Annuler le dernier').click()
  await expect(bouton(page, 'Annuler le dernier')).toBeDisabled()
  await bouton(page, 'Refaire').click()
  expect(await place(page, vestiaire.id)).toEqual([vestiaire.x, vestiaire.y])
  await page.getByRole('button', { name: 'Garder', exact: true }).click()
  expect(await place(page, vestiaire.id)).toEqual([vestiaire.x, vestiaire.y + 5])
  expect((await partie(page)).plans[0]?.places.find((q) => q.id === vestiaire.id)).toMatchObject({ y: vestiaire.y + 5 })
})
test('améliorer, puis finir avec des médailles', async ({ page }) => {
  await ouvrir(page, { guide: 99, fonte: 2000 })
  const salle = p0.batiments.find((b) => b.type === 'salle')!
  await toucher(page, salle.x + 2, salle.y + 2)
  await bouton(page, /^Améliorer/).click()
  await bouton(page, /^Niveau 2/).click()
  expect((await partie(page)).fonte).toBeLessThan(1100)
  await toucher(page, salle.x + 2, salle.y + 2)
  await bouton(page, /^Finir/).click()
  await expect.poll(async () => (await partie(page)).batiments.find((b) => b.id === salle.id)!.niveau).toBe(2)
})
test('retour après douze heures : La Flemme est passée, et ça se revoit', async ({ page }) => {
  await ouvrir(page, { guide: 99, t: 86_400 * 6 })
  await page.evaluate(() => window.fort.poser({ ...window.fort.partie(), horloge: Date.now() - 12 * 3_600_000 }, 0))
  await expect(page.getByRole('dialog')).toContainText('Parti 12 h')
  await bouton(page, 'Revoir').click()
  await expect(page.getByRole('radio', { name: '× 2' })).toBeVisible()
  await bouton(page, 'Quitter').click()
  await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible()
})
