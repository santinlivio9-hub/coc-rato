// Fabrique public/portraits/*.webp : le buste de chaque personnage. Usage : npm run portraits
import { mkdirSync, writeFileSync } from 'node:fs'
import { ouvrirAtelier } from './atelier/ouvrir.mjs'
mkdirSync('public/portraits', { recursive: true })
const a = await ouvrirAtelier('gens')
for (const n of await a.modeles()) writeFileSync(`public/portraits/${n}.webp`, await a.rendre({ nom: n }, 'portrait'))
await a.fermer()
