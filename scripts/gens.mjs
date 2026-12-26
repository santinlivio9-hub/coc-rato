// Fabrique public/gens/*.bin : les habitants du village, refondus à partir des mascottes. Usage : npm run gens [-- nom,nom]
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
mkdirSync('public/gens', { recursive: true })
const a = await Promise.all([0, 1, 2].map(() => ouvrirAtelier('gens')))
const reste = (await a[0].modeles()).filter((n) => !process.argv[2] || process.argv[2].split(',').includes(n))
await Promise.all(a.map(async (e) => {
  for (let n = reste.shift(); n; n = reste.shift()) {
    // Livio et Rato sont vus de plus près que les autres.
    const heros = n === 'livio' || n === 'rato', b = gzipSync(await e.rendre({ nom: n, but: heros ? 5000 : 3000 }, 'fabriquer'), { level: 9 })
    writeFileSync(`public/gens/${n}.bin`, b)
    console.log(`${n} : ${Math.round(b.length / 1024)} ko`)
  }
  await e.fermer()
}))
