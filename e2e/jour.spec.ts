import { expect, test } from '@playwright/test'
import { bouton, ouvrir, partie } from './outils.ts'

test('le rendez-vous du jour : cadeau, séance, sac, et rien de repris après une fermeture', async ({ page }) => {
  const erreurs = await ouvrir(page, { sacs: { toile: 1, cuir: 1, or: 0 }, missions: ['recolte', 'vente', 'champ'] })
  // Une séance déjà faite, pour pouvoir la prendre.
  await page.evaluate(() => { const p = window.fort.partie(), [s, ...reste] = p.jour.seances; window.fort.poser({ ...p, jour: { ...p.jour, seances: [{ ...s!, but: 0 }, ...reste] } }, 0) })
  await bouton(page, /^Cadeaux/).click()
  const avant = await partie(page), prendre = page.getByRole('dialog').getByRole('button', { name: 'Prendre', exact: true }).first()
  await prendre.click()
  await expect(page.getByText('Pris aujourd’hui')).toBeVisible()
  expect((await partie(page)).jour.presence).toBe(1)
  await prendre.click()
  await expect(page.getByText('Faite')).toBeVisible()
  expect((await partie(page)).jour.semaine.faites).toBe(1)
  await page.getByRole('radio', { name: /^Sacs/ }).click()
  await page.getByRole('button', { name: 'Ouvrir' }).nth(1).click()
  await expect(bouton(page, 'Le porter')).toBeVisible()
  await bouton(page, 'Ranger').click()
  const p = await partie(page)
  expect(p.garde.articles).toHaveLength(avant.garde.articles.length + 1)
  await page.waitForTimeout(1500)
  await page.reload()
  await page.waitForFunction(() => window.fort)
  const q = await partie(page)
  expect(q.jour.presence).toBe(1); expect(q.sacs).toEqual({ toile: 1, cuir: 0, or: 0 }); expect(q.garde.articles).toEqual(p.garde.articles)
  expect(erreurs).toEqual([])
})
// Graine fixe : le même village à chaque fois, sinon le hasard décide du résultat.
test('la Tournée : gagner un étage ouvre le suivant', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.evaluate(() => { const p = window.fort.partie(); window.fort.poser({ ...p, graine: 3, equipe: { debutant: 12, basketteur: 8 }, batiments: p.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 3 } : b)) }, 0) })
  await page.goto('/#/piller')
  await page.getByRole('radio', { name: 'Tournée' }).click()
  await bouton(page, 'Y aller').click()
  await page.waitForFunction(() => window.fort.combat)
  await page.evaluate(() => {
    const c = window.fort.combat as unknown as { config: { attaquant: { troupes: { type: string; nombre: number }[] } }; jouer: (a: object) => boolean; pas: () => void; fini: boolean; evenements: unknown[] }
    let i = 0
    for (const t of c.config.attaquant.troupes) for (let k = 0; k < t.nombre; k++, i++) for (let e = 0; e < 60; e++) if (c.jouer({ a: 'pose', type: t.type, x: 2 + ((i * 1.7 + e) % 24), y: e % 2 ? 26 : 1.5 })) break
    window.fort.lancer(); while (!c.fini) { c.pas(); c.evenements = [] }
  })
  await expect(bouton(page, 'Rentrer')).toBeVisible({ timeout: 20_000 })
  expect((await partie(page)).etage).toBe(1)
  expect(erreurs).toEqual([])
})
