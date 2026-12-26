// Images des menus (public/vignettes/) : chaque bâtiment, tous ses niveaux sur une ligne. À relancer si src/rendu/batiments.ts change.
import { mkdirSync, writeFileSync } from 'node:fs'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
import { BATIMENTS } from '../src/catalogue/batiments.ts'

const a = await ouvrirAtelier('batiments'), dossier = new URL('../public/vignettes/', import.meta.url)
mkdirSync(dossier, { recursive: true })
let total = 0
for (const [nom, n] of [...Object.entries(BATIMENTS).map(([t, f]) => [t, f.cout.length]), ['canape-geant', 6], ['canape', 1], ['couette', 1], ['reveil', 1]]) {
  const i = await a.rendre({ nom, n }, 'vignette')
  total += i.length
  writeFileSync(new URL(`${nom}.webp`, dossier), i)
}
console.log(`${Math.round(total / 1024)} ko`)
await a.fermer()
