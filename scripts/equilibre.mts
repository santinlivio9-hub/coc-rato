// Chiffres détaillés des raids libres, par niveau de Grande Salle. Usage : npm run equilibre [-- basesParNiveau]
import { jouerAuto } from '../src/domaine/combat/automatique.ts'
import { attaquantType } from '../src/domaine/combat/equipes.ts'
import { generer } from '../src/domaine/combat/generateur.ts'
import { VERSION_COMBAT } from '../src/domaine/combat/moteur.ts'
const N = Number(process.argv[2] ?? 60)
let tout = 0, un = 0, trois = 0
for (let s = 1; s <= 10; s++) {
  const d = [0, 0, 0, 0], t0 = performance.now(); let p = 0, t = 0
  for (let i = 0; i < N; i++) { const b = jouerAuto({ version: VERSION_COMBAT, graine: i + 1, base: generer(s * 1000 + i, s), attaquant: attaquantType(s) }).bilan(); d[b.disques]!++; p += b.pourcent; t += b.duree / 20 }
  tout += N; un += N - d[0]!; trois += d[3]!
  console.log(`GS ${s} : au moins 1 disque ${Math.round(((N - d[0]!) * 100) / N)} %, 3 disques ${Math.round((d[3]! * 100) / N)} %, détruit ${Math.round(p / N)} %, durée ${Math.round(t / N)} s, calcul ${((performance.now() - t0) / N).toFixed(0)} ms`, d.join('/'))
}
console.log(`Ensemble : ${Math.round((un * 100) / tout)} % et ${Math.round((trois * 100) / tout)} %`)
