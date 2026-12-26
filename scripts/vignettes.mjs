// Images des menus : chaque bâtiment avec tous ses niveaux sur une ligne (public/vignettes/), et tous les biens dans une grille (public/biens.webp).
// À relancer si src/rendu/batiments.ts, village.ts ou biens.ts change. `-- biens` : seulement les biens ; `-- salle,maison` : seulement ceux-là.
import { mkdirSync, writeFileSync } from 'node:fs'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
import { BATIMENTS } from '../src/catalogue/batiments.ts'

const a = await ouvrirAtelier('batiments'), dossier = new URL('../public/vignettes/', import.meta.url)
mkdirSync(dossier, { recursive: true })
writeFileSync(new URL('../public/biens.webp', import.meta.url), await a.rendre({}, 'biens'))
if (process.argv[2] === 'biens') { await a.fermer(); process.exit() }
const choix = process.argv[2]?.split(',')
// Trois ateliers à la fois : trois fois moins d'attente.
let total = 0
const reste = [...Object.entries(BATIMENTS).map(([t, f]) => [t, f.cout.length]), ['canape-geant', 10], ...['canape', 'couette', 'reveil', 'arbre', 'sapin', 'souche', 'rocher', 'cartons', 'avendre'].map((n) => [n, 1])].filter(([n]) => !choix || choix.includes(n))
const equipe = [a, ...(await Promise.all([1, 2].map(() => ouvrirAtelier('batiments'))))]
await Promise.all(equipe.map(async (e) => {
  for (let q = reste.shift(); q; q = reste.shift()) {
    const i = await e.rendre({ nom: q[0], n: Math.max(1, q[1]) }, 'vignette')
    total += i.length
    writeFileSync(new URL(`${q[0]}.webp`, dossier), i)
  }
  await e.fermer()
}))
console.log(`${Math.round(total / 1024)} ko`)
