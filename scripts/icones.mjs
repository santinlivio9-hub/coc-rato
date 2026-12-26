// Icônes de l'appli : Rato en armure devant son rempart, la nuit. Rien à voir avec l'orange de Rato Track. Usage : npm run icones
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'

const exe = '/opt/pw-browsers/chromium', a = await ouvrirAtelier('gens')
const image = `data:image/png;base64,${(await a.rendre({ pose: 'hanches', visage: 'severe', azimut: 0.3 }, 'armure')).toString('base64')}`
await a.fermer()
// Le rempart : une rangée de créneaux, et des pierres décalées d'un rang sur l'autre.
const creneaux = [-6, 14, 34, 54, 74, 94].map((x) => `<rect x="${x}" y="45" width="12" height="13" rx="1.2"/>`).join('')
const pierres = [57, 66, 75, 84, 93].flatMap((y, r) => Array.from({ length: 8 }, (_, i) => `<rect x="${i * 15 - (r % 2) * 7.5 - 4}" y="${y + 0.6}" width="13.8" height="7.8" rx="1.2" fill="${['#54479a', '#4a3e8c', '#5d50a6'][(i * 2 + r) % 3]}"/>`)).join('')
const etoiles = [[9, 12, 0.9], [24, 7, 0.6], [15, 30, 0.6], [90, 10, 0.8], [80, 5, 0.6], [93, 31, 0.7], [6, 40, 0.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('')
/** `l` : largeur du personnage, `y` : son haut. */
const dessin = (l, y) => `<svg viewBox="0 0 100 100"><defs>
<radialGradient id="ciel" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#7c5cf0"/><stop offset=".45" stop-color="#4630b0"/><stop offset="1" stop-color="#1a1250"/></radialGradient>
<linearGradient id="ombre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140c3c" stop-opacity="0"/><stop offset="1" stop-color="#140c3c" stop-opacity=".75"/></linearGradient>
<filter id="lueur" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="g"/><feFlood flood-color="#1a1048"/><feComposite in2="g" operator="in" result="b"/><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="f"/><feFlood flood-color="#ffc24a" flood-opacity=".75"/><feComposite in2="f" operator="in" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<rect width="100" height="100" fill="url(#ciel)"/>${etoiles}<g fill="#5d50a6">${creneaux}</g><rect x="0" y="56" width="100" height="44" fill="#2f2568"/>${pierres}<rect y="45" width="100" height="55" fill="url(#ombre)"/>
<image href="${image}" x="${48 - l / 2}" y="${y}" width="${l}" height="${l}" filter="url(#lueur)"/></svg>`
mkdirSync('public/icones', { recursive: true })
const b = await chromium.launch({ ...(existsSync(exe) && { executablePath: exe }) })
for (const [nom, taille, svg, rond] of [['apple-touch-icon', 180, dessin(162, -12)], ['icone-192', 192, dessin(162, -12)], ['icone-512', 512, dessin(162, -12)], ['favicon', 64, dessin(172, -15), 1], ['icone-masque-512', 512, dessin(118, 6)]]) {
  const p = await b.newPage({ viewport: { width: taille, height: taille } })
  await p.setContent(`<style>html,body{margin:0;background:none}svg{display:block;width:100vw;height:100vh;${rond ? 'border-radius:22%' : ''}}</style>${svg}`)
  await p.waitForTimeout(400)
  await p.screenshot({ path: `public/icones/${nom}.png`, omitBackground: !!rond })
  await p.close()
}
await b.close()
