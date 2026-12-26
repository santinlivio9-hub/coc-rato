// Copie dans public/mascottes/ les seules pièces 3D que portent les deux héros. Usage : npm run pieces
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { jeu, ouvrir } from './navigateur.mjs'
const vues = new Set(), { nav, fermer } = await ouvrir(), { p } = await jeu(nav, null)
await p.route('**/mascottes/*.bin', (r) => { const n = r.request().url().split('/').at(-1); vues.add(n); return r.fulfill({ path: `atelier/mascottes/${n}` }) })
for (const h of ['livio', 'rato']) { await p.evaluate((x) => { location.hash = `/heros/${x}` }, h); await p.waitForSelector('.heros-3d canvas'); await p.waitForFunction(() => !document.querySelector('.heros-3d > span'), null, { timeout: 40_000 }) }
await fermer()
mkdirSync('public/mascottes', { recursive: true })
for (const f of readdirSync('public/mascottes')) if (f.endsWith('.bin') && !vues.has(f)) rmSync(`public/mascottes/${f}`)
for (const f of vues) copyFileSync(`atelier/mascottes/${f}`, `public/mascottes/${f}`)
console.log(`${vues.size} pièces`)
