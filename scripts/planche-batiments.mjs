// Planche de contrôle des bâtiments. Usage : node scripts/planche-batiments.mjs sortie.webp '{"niveaux":[1,3,6],"liste":["salle"]}'
import { writeFileSync } from 'node:fs'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
const a = await ouvrirAtelier('batiments')
writeFileSync(process.argv[2], await a.rendre(JSON.parse(process.argv[3])))
await a.fermer()
