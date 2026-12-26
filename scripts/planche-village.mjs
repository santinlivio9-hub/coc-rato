// Le village entier, sans l'interface. Usage : node scripts/planche-village.mjs dossier '[{"nom":"midi","jour":3,"heure":13}]'
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { createServer } from 'vite'
const [, , dossier, liste] = process.argv, chemin = '/opt/pw-browsers/chromium'
const serveur = await createServer({ server: { port: 4198, strictPort: false }, logLevel: 'error' })
await serveur.listen()
const nav = await chromium.launch({ ...(existsSync(chemin) && { executablePath: chemin }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await nav.newPage({ viewport: { width: 1400, height: 1200 } })
page.on('pageerror', (e) => { console.error('ERREUR', e.message); process.exitCode = 1 })
page.on('console', (m) => { if (m.type() === 'error' || m.text().includes('THREE')) console.log('CONSOLE', m.text().slice(0, 900)) })
await page.goto(`${serveur.resolvedUrls.local[0]}scripts/atelier/village.html`)
await page.waitForFunction(() => window.pret, null, { timeout: 30_000 })
for (const q of JSON.parse(liste)) {
  await page.evaluate((x) => window.rendre(x), q)
  await page.locator('#v').screenshot({ path: `${dossier}/${q.nom}.png` })
  console.log(q.nom, await page.title())
}
await nav.close(); await serveur.close()
