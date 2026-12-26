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
const clic = (nom) => (p) => p.getByRole('button', { name: nom }).first().click()
/** Lance un raid, lâche tout autour de la base, et laisse passer `s` secondes de combat. */
const raid = (s, fin) => async (p) => {
  await p.evaluate(() => { location.hash = '/attaquer' }); await clic(/^Attaquer «/)(p); await p.waitForFunction(() => window.fort.combat)
  if (!s) return
  await p.evaluate(([s, fin]) => {
    const { combat: c } = window.fort, poser = (type, i) => { for (let e = 0; e < 60; e++) if (c.jouer({ a: 'pose', type, x: 2 + ((i * 1.7 + e) % 24), y: e % 2 ? 26 : 1.5 })) return }
    let i = 0
    for (const t of c.config.attaquant.troupes) for (let k = 0; k < t.nombre; k++) poser(t.type, i++)
    for (const h of c.config.attaquant.heros) poser(h.type, i++)
    window.fort.lancer(); for (let k = 0; k < s * 20 && !c.fini; k++) { c.pas(); c.evenements = [] }
    if (fin) c.jouer({ a: 'arret' })
  }, [s, fin])
}
const gagnees = { s1: 3, s2: 3, s3: 2, s4: 3, s5: 1, s6: 2, c1: 3 }, avancee = { ...milieu, campagne: gagnees, repos: { livio: milieu.t + 400 } }
ECRANS.push(
  ['attaquer', avancee, aller('/attaquer')], ['equipe', avancee, aller('/equipe')], ['coach', avancee, aller('/coach')], ['heros-livio', avancee, aller('/heros/livio'), 3500], ['heros-rato', avancee, aller('/heros/rato'), 3500],
  ['guide', { ...neuve, compteurs: { ...neuve.compteurs, recoltes: 5 } }], ['succes', { ...milieu, compteurs: { ...milieu.compteurs, troisDisques: 4 } }, aller('/succes')], ['reglages', milieu, aller('/reglages')], ['retour', { ...milieu, fonte: 26000, proteines: 26000 }, async (p) => { await p.evaluate(() => { const q = window.fort.partie(); window.fort.poser({ ...q, horloge: Date.now() - 12 * 3600e3 }, 0) }); await p.waitForSelector('dialog[open]') }],
  ['reperage', debut, raid(0)], ['raid', { ...milieu, campagne: gagnees }, raid(7)], ['raid-6', { ...partieLourde(6), campagne: Object.fromEntries('s1 s2 s3 s4 s5 s6 c1 c2 c3 c4 c5 c6 b1 b2 b3 b4 b5 b6 v1 v2 v3 v4 v5'.split(' ').map((k) => [k, 3])) }, raid(12)], ['bilan', debut, raid(60, true), 2600], ['journal', debut, async (p) => { await raid(60, true)(p); await p.getByRole('button', { name: 'Rentrer' }).click(); await p.waitForTimeout(300); await aller('/journal')(p) }],
)
const vues = [['paysage', 844, 390], ['portrait', 390, 844]], travail = []
for (const [sens, l, h] of vues) for (const theme of ['sombre', 'clair']) for (const [nom, partie, faire, attente = 1000] of ECRANS) if (!filtre || filtre.split(',').some((f) => `${sens}-${theme}-${nom}`.includes(f))) travail.push({ sens, l, h, theme, nom, partie, faire, attente })
let total = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t; (t = travail.shift()); total++) {
    const { p, c, erreurs } = await jeu(nav, t.partie, { l: t.l, h: t.h, theme: t.theme, echelle: 2 })
    await p.waitForTimeout(500)
    if (t.faire) await t.faire(p)
    await p.waitForTimeout(t.attente)
    // Rien ne doit dépasser en largeur, sauf ce qui défile. Les panneaux ont le temps d'arriver : l'image est lente ici.
    const mesurer = () => p.evaluate(() => [...document.querySelectorAll('button, h2, dialog')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.defile') && (r.left < -1 || r.right > innerWidth + 1) }).map((e) => e.textContent.slice(0, 40)))
    let deborde = await mesurer()
    for (let i = 0; deborde.length && i < 12; i++) { await p.waitForTimeout(500); deborde = await mesurer() }
    if (deborde.length) { console.log(`${t.sens}-${t.theme}-${t.nom} DÉBORDE`, deborde); process.exitCode = 1 }
    if (erreurs.length) { console.log(`${t.sens}-${t.theme}-${t.nom} ERREUR`, erreurs[0]); process.exitCode = 1 }
    await p.screenshot({ path: `captures/${t.sens}-${t.theme}-${t.nom}.png` })
    await c.close()
  }
}))
console.log(`${total} captures`)
await fermer()
