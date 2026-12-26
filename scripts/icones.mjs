// Icônes de l'appli : la tête de Rato sur la braise. Usage : npm run icones
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const exe = '/opt/pw-browsers/chromium', image = `data:image/webp;base64,${readFileSync('public/images/rato-tete.webp').toString('base64')}`
// Une barre chargée derrière la tête : ça ne se confond pas avec Rato Track.
const dessin = (l, y) => `<svg viewBox="0 0 100 100"><defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb238"/><stop offset=".5" stop-color="#ff7a14"/><stop offset="1" stop-color="#f0461c"/></linearGradient></defs><rect width="100" height="100" fill="url(#o)"/><g fill="#5c1a05"><rect x="0" y="45" width="100" height="7" rx="2"/><rect x="3" y="22" width="11" height="53" rx="4"/><rect x="16" y="30" width="8" height="37" rx="3"/><rect x="86" y="22" width="11" height="53" rx="4"/><rect x="76" y="30" width="8" height="37" rx="3"/></g><image href="${image}" x="${50 - l / 2}" y="${y}" width="${l}" height="${l}"/></svg>`
mkdirSync('public/icones', { recursive: true })
const b = await chromium.launch({ ...(existsSync(exe) && { executablePath: exe }) })
for (const [nom, taille, svg, rond] of [['apple-touch-icon', 180, dessin(97, 5)], ['icone-192', 192, dessin(97, 5)], ['icone-512', 512, dessin(97, 5)], ['favicon', 64, dessin(98, 3), 1], ['icone-masque-512', 512, dessin(72, 15)]]) {
  const p = await b.newPage({ viewport: { width: taille, height: taille } })
  await p.setContent(`<style>html,body{margin:0;background:none}svg{display:block;width:100vw;height:100vh;${rond ? 'border-radius:22%' : ''}}</style>${svg}`)
  await p.waitForTimeout(200)
  await p.screenshot({ path: `public/icones/${nom}.png`, omitBackground: !!rond })
  await p.close()
}
await b.close()
