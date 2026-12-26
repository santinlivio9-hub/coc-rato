// Ce que coûte une image avec le village le plus lourd. La carte graphique est simulée ici : seuls les appels, les triangles et le temps
// du processeur valent quelque chose. Les images par seconde se jugent sur un vrai iPhone.
import { ouvrir, jeu } from './navigateur.mjs'
import { villageApres } from './lourde.mjs'
const { nav, fermer } = await ouvrir(), P = villageApres(160)
console.log(`Village : ${P.batiments.length} constructions, ${P.nature.length} arbres et rochers`)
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
await mesurer('Village au repos', 80)
// 90 équipiers sur le plus grand village de la campagne.
await p.evaluate(() => { const q = window.fort.partie(); window.fort.poser({ ...q, equipe: { debutant: 50, basketteur: 40 }, modele: {}, campagne: Object.fromEntries('s1 s2 s3 s4 s5 s6 c1 c2 c3 c4 c5 c6 b1 b2 b3 b4 b5 b6 v1 v2 v3 v4 v5'.split(' ').map((k) => [k, 1])) }, 0); location.hash = '/piller' })
await p.getByRole('radio', { name: /^Canapéville/ }).click()
await p.getByRole('button', { name: 'Libérer' }).last().click(); await p.waitForFunction(() => window.fort.combat)
await p.evaluate(() => { const c = window.fort.combat; let i = 0; for (const t of c.config.attaquant.troupes) for (let k = 0; k < t.nombre; k++, i++) for (let e = 0; e < 40; e++) if (c.jouer({ a: 'pose', type: t.type, x: 1 + ((i * 1.7 + e) % 26), y: (i + e) % 2 ? 27 : 0.5 })) break; window.fort.lancer() })
console.log(`Raid : ${await p.evaluate(() => window.fort.combat.unites.length)} équipiers et héros`)
await mesurer('Raid', 80)
if (erreurs.length) { console.log(erreurs); process.exitCode = 1 }
await fermer()
