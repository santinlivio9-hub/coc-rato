// Tous les écrans, en paysage et sur un téléphone tenu debout (le jeu s'y couche), clair et sombre, dans captures/. Usage : npm run captures [-- filtre,filtre]
import { mkdirSync } from 'node:fs'
import { ouvrir, jeu } from './navigateur.mjs'
import { villageApres } from './lourde.mjs'
import { nouvellePartie } from '../src/domaine/partie.ts'

mkdirSync('captures', { recursive: true })
const { nav, fermer } = await ouvrir(), filtre = process.argv[2]
const gagnees = { s1: 3, s2: 3, s3: 2, s4: 3, s5: 1, s6: 2, c1: 3 }, neuve = nouvellePartie(Date.now(), 3), milieu = { ...villageApres(8), equipe: { debutant: 8, basketteur: 6, coureur: 3, boxeur: 2 }, aides: { shaker: 1 }, campagne: gagnees }, grand = villageApres(60)
const rendez = { ...milieu, etage: 7, sacs: { toile: 2, cuir: 1, or: 0 }, compteurs: { ...milieu.compteurs, recoltes: milieu.compteurs.recoltes + 1e6 }, jour: { ...milieu.jour, presence: 9 } }
const aller = (h) => (p) => p.evaluate((x) => { location.hash = x }, h), id = (t, P = milieu) => P.batiments.find((b) => b.type === t && b.niveau)?.id
const clic = (nom, role = 'button') => (p) => p.getByRole(role, { name: nom }).first().click(), suite = (...l) => async (p) => { for (const f of l) await f(p) }
/** Lance un pillage, lâche tout autour du village, et laisse passer `s` secondes de combat. */
const raid = (s, fin) => async (p) => {
  await aller('/piller')(p); await clic(/^Y aller/)(p); await p.waitForFunction(() => window.fort.combat)
  if (!s) return
  await p.evaluate(([s, fin]) => {
    const { combat: c } = window.fort, poser = (type, i) => { for (let e = 0; e < 60; e++) if (c.jouer({ a: 'pose', type, x: 2 + ((i * 1.7 + e) % 24), y: e % 2 ? 26 : 1.5 })) return }
    let i = 0
    for (const t of c.config.attaquant.troupes) for (let k = 0; k < t.nombre; k++) poser(t.type, i++)
    for (const h of c.config.attaquant.heros) poser(h.type, i++)
    window.fort.lancer(); for (let k = 0; k < s * 20 && !c.fini; k++) { c.pas(); c.evenements = [] }
    if (fin) c.jouer({ a: 'arret' })
  }, [s, fin])
  // Le bilan arrive après la dernière image du combat, lente à dessiner ici.
  if (fin) { const t = Date.now(); await p.locator('dialog.fin').waitFor(); if (process.env.MESURE) console.log(`bilan en ${Date.now() - t} ms`) }
}
const habille = (p) => p.waitForSelector('[data-pret=true]')
/** nom, partie, ce qu'on fait avant la photo, attente. */
export const ECRANS = [
  ['accueil', neuve], ['village', milieu], ['village-60', grand], ['construire', neuve, aller('/construire')], ['decor', milieu, suite(aller('/construire'), clic(/^Décor/, 'radio'))], ['chemins', milieu, suite(aller('/construire'), clic('Chemins', 'radio'))],
  ['salle', milieu, aller(`/batiment/${id('salle')}`)], ['champ', milieu, aller(`/batiment/${id('champ')}`)], ['atelier', milieu, aller(`/batiment/${id('cuisine')}`)], ['boutique', milieu, aller(`/batiment/${id('boutique')}`)],
  ['reserve', milieu, aller('/reserve')], ['repas', milieu, suite(aller('/reserve'), clic(/repas/, 'radio'))], ['marche', milieu, aller('/marche')], ['vendre', milieu, suite(aller('/marche'), clic(/^Avoine/))], ['commandes', milieu, aller('/commandes')],
  ['habitants', milieu, aller('/habitants')], ['gens', milieu, suite(aller('/habitants'), clic(/Qui fait/, 'radio'))], ['comptes', milieu, aller('/comptes')], ['missions', milieu, aller('/missions')], ['chantiers', { ...milieu, cafes: 2 }, aller('/chantiers')], ['menu', milieu, aller('/menu')], ['liste', milieu, aller('/batiments')],
  ['pose', neuve, (p) => p.evaluate(() => window.fort.mode({ m: 'pose', type: 'scierie', x: 23, y: 23 }))],
  ['piller', milieu, aller('/piller')], ['quartier', milieu, suite(aller('/piller'), clic(/^Le Salon/, 'radio'))], ['equipe', milieu, aller('/equipe')], ['coach', milieu, aller('/coach')], ['heros', milieu, aller('/heros/livio'), 3500], ['reglages', milieu, aller('/reglages')],
  ['garde', milieu, suite(aller('/garde-robe'), habille), 1500], ['garde-hauts', milieu, suite(aller('/garde-robe/rato'), habille, clic('Hauts', 'radio')), 2500], ['garde-retouche', milieu, suite(aller('/garde-robe'), habille, clic('Hauts', 'radio'), clic(/^Couleurs et texte/), clic('Bleu')), 2500],
  ['garde-essai', milieu, suite(aller('/garde-robe/rato'), habille, clic('Tenues', 'radio'), clic(/^Dragon/)), 3500], ['garde-decor', milieu, suite(aller('/garde-robe'), habille, clic('Décors', 'radio')), 1500], ['garde-gens', milieu, suite(aller('/garde-robe'), habille, clic(/^Changer de personnage/)), 1500],
  ['stade', { ...villageApres(130), nom: 'Ratoville' }], ['retour', milieu, async (p) => { await p.evaluate(() => { const q = window.fort.partie(); window.fort.poser({ ...q, horloge: Date.now() - 12 * 3600e3 }, 0) }); await p.getByText('Te revoilà').waitFor() }],
  ...['jour', 'saison', 'carnet', 'promos', 'sacs', 'carriere'].map((n) => [n, rendez, aller(`/jour?vue=${n}`)]), ['ouverture', rendez, suite(aller('/jour?vue=sacs'), (p) => p.getByRole('button', { name: 'Ouvrir' }).nth(1).click())], ['tournee', rendez, suite(aller('/piller'), clic('Tournée', 'radio'))], ['etoiles', { ...villageApres(130), pieces: 9e6 }, aller('/jour?vue=carriere')],
  ['reperage', milieu, raid(0)], ['raid', milieu, raid(7)], ['bilan', milieu, raid(60, true), 2600], ['journal', milieu, async (p) => { await raid(60, true)(p); await clic('Rentrer')(p); await aller('/journal')(p) }],
]
const vues = [['paysage', 844, 390], ['portrait', 390, 844]], travail = []
for (const [sens, l, h] of vues) for (const theme of ['sombre', 'clair']) for (const [nom, partie, faire, attente = 1000] of ECRANS) if (!filtre || filtre.split(',').some((f) => `${sens}-${theme}-${nom}-`.includes(f))) travail.push({ sens, l, h, theme, nom, partie, faire, attente })
let total = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t; (t = travail.shift()); total++) {
    const { p, c, erreurs } = await jeu(nav, t.partie, { l: t.l, h: t.h, theme: t.theme, echelle: 1 })
    p.setDefaultTimeout(20_000)
    await p.waitForTimeout(500)
    try {
      if (t.faire) await t.faire(p)
      await p.waitForTimeout(t.attente)
      await p.waitForFunction(() => !document.getAnimations().some((a) => a.effect?.target?.tagName === 'DIALOG' && a.playState === 'running'))
      if (t.faire && !await p.locator('dialog[open]').count() && !/^(pose|heros|reperage|raid|garde.*)$/.test(t.nom)) throw new Error('panneau absent')
      // Rien ne doit dépasser en largeur, sauf ce qui défile. Les panneaux ont le temps d'arriver : l'image est lente ici.
      const mesurer = () => p.evaluate(() => [...document.querySelectorAll('button, h2, dialog')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.defile, .etagere, .onglets, .piste') && (matchMedia('(orientation: portrait)').matches ? r.top < -1 || r.bottom > innerHeight + 1 : r.left < -1 || r.right > innerWidth + 1) }).map((e) => e.textContent.slice(0, 40)))
      let deborde = await mesurer()
      for (let i = 0; deborde.length && i < 12; i++) { await p.waitForTimeout(500); deborde = await mesurer() }
      if (deborde.length) { console.log(`${t.sens}-${t.theme}-${t.nom} DÉBORDE`, deborde); process.exitCode = 1 }
    } catch (e) { console.log(`${t.sens}-${t.theme}-${t.nom} BLOQUÉ`, String(e).slice(0, 220)); process.exitCode = 1 }
    if (erreurs.length) { console.log(`${t.sens}-${t.theme}-${t.nom} ERREUR`, erreurs[0]); process.exitCode = 1 }
    await p.screenshot({ path: `captures/${t.sens}-${t.theme}-${t.nom}.png` })
    await c.close()
  }
}))
console.log(`${total} captures`)
await fermer()
