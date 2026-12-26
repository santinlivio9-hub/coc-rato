// Fabrique public/planches/*.webp : 8 directions × 14 images par personnage. Usage : npm run planches [-- nom]
import { mkdirSync, writeFileSync } from 'node:fs'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
mkdirSync('public/planches', { recursive: true })
const a = await Promise.all([0, 1, 2].map(() => ouvrirAtelier('planches')))
const reste = (await a[0].modeles()).filter((n) => !process.argv[2] || process.argv[2].split(',').includes(n))
await Promise.all(a.map(async (e) => {
  for (let n = reste.shift(); n; n = reste.shift()) {
    const image = await e.rendre({ nom: n })
    writeFileSync(`public/planches/${n}.webp`, image)
    console.log(`${n} : ${Math.round(image.length / 1024)} ko`)
  }
  await e.fermer()
}))
