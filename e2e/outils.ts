import { expect, type Page } from '@playwright/test'
import type { Partie } from '../src/domaine/types.ts'

interface Fort { partie: () => Partie; poser: (p: Partie, attente?: number) => void; mode: (m: unknown) => void; lancer: () => void; terrain: { hautDe: (id: number) => [number, number] | null; vue: { ecran: (x: number, y: number, z: number) => number[] | { x: number; y: number } } }; combat: { fini: boolean; t: number; edifices: { x: number; y: number }[] }; scene: { vitesse: number } }
declare global { interface Window { fort: Fort } }

export async function ouvrir(page: Page, change: Partial<Partie> = {}): Promise<string[]> {
  const erreurs: string[] = [], noter = (t: string) => { erreurs.push(t); if (process.env.CI) console.log(`page : ${t}`) }
  page.on('pageerror', (e) => noter(e.message))
  page.on('console', (m) => { if (m.type() === 'error') noter(m.text()) })
  await page.goto('/')
  await page.waitForFunction(() => window.fort)
  // Le tutoriel a son propre essai (tuto.spec.ts) : ailleurs il est déjà fait.
  await page.evaluate((c) => window.fort.poser({ ...window.fort.partie(), ...(c as object) } as Partie, 0), { tuto: 99, ...change } as unknown as Record<string, unknown>)
  await expect(page.locator('#chargement')).toHaveCount(0, { timeout: 30_000 })
  await page.waitForTimeout(500)
  return erreurs
}
export const partie = (page: Page): Promise<Partie> => page.evaluate(() => window.fort.partie())
/** Où est ce point du terrain à l'écran. */
export const ou = (page: Page, x: number, y: number): Promise<[number, number]> => page.evaluate(([a, b]) => { const e = window.fort.terrain.vue.ecran(a!, 0, b!); const [u, v] = Array.isArray(e) ? [e[0]!, e[1]!] : [e.x, e.y]; return [u, v] as [number, number] }, [x, y])
/** Le terrain ne reçoit le doigt qu'une fois le panneau refermé, ce qui prend du temps sur une machine lente. */
const degage = (page: Page) => expect(page.getByRole('dialog')).toHaveCount(0)
export async function toucher(page: Page, x: number, y: number): Promise<void> { await degage(page); const [a, b] = await ou(page, x, y); await page.mouse.click(a, b); await page.waitForTimeout(200) }
/** Glisse le doigt d'une case à une autre. `tenir` : attend l'appui long avant de bouger. */
export async function glisser(page: Page, de: [number, number], vers: [number, number], tenir = false): Promise<void> {
  await degage(page)
  const a = await ou(page, ...de), b = await ou(page, ...vers)
  await page.mouse.move(...a); await page.mouse.down()
  if (tenir) await page.waitForTimeout(650)
  await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 6 }); await page.mouse.move(...b, { steps: 6 })
  await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(200)
}
export const bouton = (page: Page, nom: string | RegExp) => page.getByRole('button', { name: nom }).first()
