// Ce que coûte une image avec la base la plus lourde. La carte graphique est simulée ici : seuls les appels, les triangles et le temps
// du processeur valent quelque chose. Les images par seconde se jugent sur un vrai iPhone.
import { ouvrir, jeu } from './navigateur.mjs'
import { partieLourde } from './lourde.mjs'
const { nav, fermer } = await ouvrir(), P = partieLourde()
console.log(`Base : ${P.batiments.filter((b) => b.type !== 'mur').length} bâtiments, ${P.batiments.filter((b) => b.type === 'mur').length} murs`)
const { p, erreurs } = await jeu(nav, P)
const mesurer = async (nom, max) => {
  await p.evaluate(() => Object.assign(window.fort.terrain.mesures, { images: 0, temps: 0, appels: 0, ecart: 0 }))
  await p.waitForTimeout(4000)
  const m = await p.evaluate(() => ({ ...window.fort.terrain.mesures }))
  const bon = m.appels <= max
  console.log(`${nom} : ${m.appels} appels de dessin${bon ? '' : ` (TROP, ${max} au plus)`}, ${m.triangles} triangles, ${(m.temps / m.images).toFixed(1)} ms de processeur par image`)
  if (!bon) process.exitCode = 1
}
await p.waitForTimeout(1500)
await mesurer('Base au repos', 80)
if (erreurs.length) { console.log(erreurs); process.exitCode = 1 }
await fermer()
