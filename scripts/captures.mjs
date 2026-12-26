// Tous les écrans, en paysage et en portrait, clair et sombre, dans captures/. Usage : npm run captures [-- filtre]
import { mkdirSync } from 'node:fs'
import { ouvrir, jeu } from './navigateur.mjs'
import { partieLourde } from './lourde.mjs'
import { nouvellePartie } from '../src/domaine/partie.ts'

mkdirSync('captures', { recursive: true })
const { nav, fermer } = await ouvrir(), filtre = process.argv[2]
const milieu = { ...partieLourde(3), guide: 99 }, debut = { ...nouvellePartie(Date.now(), 3), guide: 99 }, neuve = nouvellePartie(Date.now(), 3)
const aller = (h) => (p) => p.evaluate((x) => { location.hash = x }, h)
const id = (t, P = milieu) => P.batiments.find((b) => b.type === t).id
/** nom, partie, ce qu'on fait avant la photo. */
export const ECRANS = [
  ['accueil', neuve], ['base', milieu], ['base-6', partieLourde()], ['construire', debut, aller('/construire')], ['batiment', milieu, aller(`/batiment/${id('elastiques')}`)], ['salle', milieu, aller(`/batiment/${id('salle')}`)],
  ['murs', milieu, aller(`/murs/${id('mur')}`)], ['chantiers', milieu, aller('/chantiers')], ['menu', milieu, aller('/menu')], ['liste', milieu, aller('/batiments')], ['plans', milieu, aller('/plans')],
  ['choisi', milieu, (p) => p.evaluate((i) => window.fort.mode({ m: 'libre', choisi: i }), id('disques'))], ['pose', debut, (p) => p.evaluate(() => window.fort.mode({ m: 'pose', type: 'disques', x: 14, y: 9 }))], ['refus', debut, (p) => p.evaluate(() => window.fort.mode({ m: 'pose', type: 'disques', x: 14, y: 11 }))],
  ['tracer', { ...debut, batiments: debut.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau: 2 } : b)) }, (p) => p.evaluate(() => window.fort.mode({ m: 'murs', cases: Array.from({ length: 9 }, (_, i) => [9 + i, 9]) }))],
  ['amenager', milieu, (p) => p.evaluate(() => { const q = window.fort.partie(); window.fort.mode({ m: 'amenager', places: q.batiments.map(({ id, x, y }) => ({ id, x, y })), passe: [], futur: [], tenu: [], rangee: true }) })],
]
const vues = [['paysage', 844, 390], ['portrait', 390, 844]], travail = []
for (const [sens, l, h] of vues) for (const theme of ['sombre', 'clair']) for (const [nom, partie, faire, attente = 1000] of ECRANS) if (!filtre || `${sens}-${theme}-${nom}`.includes(filtre)) travail.push({ sens, l, h, theme, nom, partie, faire, attente })
let total = 0
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let t; (t = travail.shift()); total++) {
    const { p, c, erreurs } = await jeu(nav, t.partie, { l: t.l, h: t.h, theme: t.theme, echelle: 2 })
    await p.waitForTimeout(500)
    if (t.faire) await t.faire(p)
    await p.waitForTimeout(t.attente)
    // Rien ne doit dépasser en largeur.
    const deborde = await p.evaluate(() => [...document.querySelectorAll('button, h2, dialog')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1) }).map((e) => e.textContent.slice(0, 40)))
    if (deborde.length) { console.log(`${t.sens}-${t.theme}-${t.nom} DÉBORDE`, deborde); process.exitCode = 1 }
    if (erreurs.length) { console.log(`${t.sens}-${t.theme}-${t.nom} ERREUR`, erreurs[0]); process.exitCode = 1 }
    await p.screenshot({ path: `captures/${t.sens}-${t.theme}-${t.nom}.png` })
    await c.close()
  }
}))
console.log(`${total} captures`)
await fermer()
