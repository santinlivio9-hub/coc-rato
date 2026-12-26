// Tous les écrans, clair et sombre, dans captures/, avec les marges d'un iPhone à encoche (`iphone`) puis sans (`petit`). Cherche aussi
// ce qui dépasse et les boutons qui se chevauchent. Usage : npm run captures [-- filtre,filtre]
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
  ['reserve', milieu, aller('/reserve')], ['repas', milieu, aller('/habitants?vue=repas')], ['marche', milieu, aller('/marche')], ['vendre', milieu, suite(aller('/marche'), clic(/^Avoine/))], ['commandes', milieu, aller('/commandes')],
  ['habitants', milieu, aller('/habitants')], ['gens', milieu, aller('/habitants?vue=gens')], ['comptes', milieu, aller('/comptes')], ['missions', milieu, aller('/missions')], ['succes', milieu, aller('/succes')], ['chantiers', { ...milieu, cafes: 2 }, aller('/chantiers')], ['liste', milieu, aller('/batiments')],
  ['tuto-debut', neuve, null, 1500, 0], ['tuto-champ', neuve, null, 2500, 1], ['tuto-bar', neuve, aller(`/batiment/${id('bar', neuve)}`), 1500, 3], ['tuto-scierie', neuve, aller('/construire'), 1500, 7], ['tuto-cadeau', neuve, null, 1500, 9], ['tuto-fin', neuve, null, 1500, 12],
  ['pose', neuve, (p) => p.evaluate(() => window.fort.mode({ m: 'pose', type: 'scierie', x: 23, y: 23 }))],
  ['piller', milieu, aller('/piller')], ['quartier', milieu, suite(aller('/piller'), clic(/^Le Salon/, 'radio'))], ['equipe', milieu, aller('/equipe')], ['heros-choix', milieu, aller('/equipe?vue=heros')], ['aides', milieu, aller('/equipe?vue=aides')], ['coach', milieu, aller('/coach')], ['heros', milieu, aller('/heros/livio'), 3500], ['reglages', milieu, aller('/reglages')],
  ['garde', milieu, suite(aller('/garde-robe'), habille), 1500], ['garde-hauts', milieu, suite(aller('/garde-robe/rato'), habille, clic('Hauts', 'radio')), 2500], ['garde-retouche', milieu, suite(aller('/garde-robe'), habille, clic('Hauts', 'radio'), clic(/^Couleurs et texte/), clic('Bleu')), 2500],
  ['garde-essai', milieu, suite(aller('/garde-robe/rato'), habille, clic('Tenues', 'radio'), clic(/^Dragon/)), 3500], ['garde-decor', milieu, suite(aller('/garde-robe'), habille, clic('Décors', 'radio')), 1500], ['garde-gens', milieu, suite(aller('/garde-robe'), habille, clic(/^Changer de personnage/)), 1500],
  ['stade', { ...villageApres(130), nom: 'Ratoville' }], ['retour', milieu, async (p) => { await p.evaluate(() => { const q = window.fort.partie(); window.fort.poser({ ...q, horloge: Date.now() - 12 * 3600e3 }, 0) }); await p.getByText('Te revoilà').waitFor() }],
  ...['jour', 'saison', 'promos', 'sacs', 'carriere'].map((n) => [n, rendez, aller(`/jour?vue=${n}`)]), ['ouverture', rendez, suite(aller('/jour?vue=sacs'), (p) => p.getByRole('button', { name: 'Ouvrir' }).nth(1).click())], ['tournee', rendez, suite(aller('/piller'), clic('Tournée', 'radio'))], ['etoiles', { ...villageApres(130), pieces: 9e6 }, aller('/jour?vue=carriere')],
  ['reperage', milieu, raid(0)], ['raid', milieu, raid(7)], ['bilan', milieu, raid(60, true), 2600], ['journal', milieu, async (p) => { await raid(60, true)(p); await clic('Rentrer')(p); await aller('/journal')(p) }],
]
const vues = [['iphone', 874, 402], ['petit', 740, 360]], travail = []
for (const [sens, l, h] of vues) for (const theme of ['sombre', 'clair']) for (const [nom, partie, faire, attente = 1000, tuto] of ECRANS) if (!filtre || filtre.split(',').some((f) => `${sens}-${theme}-${nom}-`.includes(f))) travail.push({ sens, l, h, theme, nom, partie, faire, attente, tuto })
let total = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t; (t = travail.shift()); total++) {
    const { p, c, erreurs } = await jeu(nav, t.partie, { l: t.l, h: t.h, theme: t.theme, echelle: 1, tuto: t.tuto, marges: t.sens === 'iphone' })
    p.setDefaultTimeout(20_000)
    await p.waitForTimeout(500)
    try {
      if (t.faire) await t.faire(p)
      await p.waitForTimeout(t.attente)
      await p.waitForFunction(() => !document.getAnimations().some((a) => a.effect?.target?.tagName === 'DIALOG' && a.playState === 'running'))
      if (t.faire && !await p.locator('dialog[open]').count() && !/^(pose|heros|reperage|raid|garde.*)$/.test(t.nom)) throw new Error('panneau absent')
      // Rien ne doit dépasser, se couper ni se chevaucher. Les panneaux ont le temps d'arriver : l'image est lente ici.
      const mesurer = () => p.evaluate(() => {
        const haut = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.getElementById('racine'), dit = (e) => (e.getAttribute('aria-label') ?? e.textContent).slice(0, 34), l = []
        // Ce qu'on voit vraiment d'un bouton : le reste est caché par ce qui défile.
        const vu = (e) => { let { left: g, top: t, right: d, bottom: b } = e.getBoundingClientRect(); for (let q = e.parentElement; q && q !== haut; q = q.parentElement) if (getComputedStyle(q).overflowX !== 'visible') { const r = q.getBoundingClientRect(); g = Math.max(g, r.left); t = Math.max(t, r.top); d = Math.min(d, r.right); b = Math.min(b, r.bottom) } return { g, t, d, b } }
        const boutons = [...haut.querySelectorAll('button, h2:not(.sr-only), .sceau, .dessus .verre-fort')].map((e) => ({ e, r: vu(e) })).filter(({ r }) => r.d - r.g > 4 && r.b - r.t > 4)
        for (const { e, r } of boutons) {
          const c = e.getBoundingClientRect(), s = getComputedStyle(e)
          if (r.g < -1 || r.d > innerWidth + 1 || r.t < -1 || (!e.closest('.panneau-corps, .garde-rayon, .heros-fiche') && r.b > innerHeight + 1)) l.push(`dehors : ${dit(e)}`)
          if (!e.closest('.defile, .onglets, .piste') && (c.left < r.g - 1 || c.right > r.d + 1)) l.push(`coupé sur le côté : ${dit(e)}`)
          if (e.tagName === 'BUTTON' && s.overflow === 'visible' && e.scrollWidth > e.clientWidth + 6 && !e.querySelector('.pastille')) l.push(`texte trop large : ${dit(e)}`)
        }
        for (let i = 0; i < boutons.length; i++) for (let j = i + 1; j < boutons.length; j++) { const A = boutons[i], B = boutons[j]; if (A.e.contains(B.e) || B.e.contains(A.e)) continue; if (Math.min(A.r.d, B.r.d) - Math.max(A.r.g, B.r.g) > 2 && Math.min(A.r.b, B.r.b) - Math.max(A.r.t, B.r.t) > 2) l.push(`se chevauchent : ${dit(A.e)} / ${dit(B.e)}`) }
        const c = haut.querySelector('.panneau-corps'); if (c && c.scrollWidth > c.clientWidth + 1) l.push('le contenu défile de côté')
        return l
      })
      let deborde = await mesurer()
      for (let i = 0; deborde.length && i < 12; i++) { await p.waitForTimeout(500); deborde = await mesurer() }
      if (deborde.length) { console.log(`${t.sens}-${t.theme}-${t.nom} À REVOIR`, [...new Set(deborde)].slice(0, 8)); process.exitCode = 1 }
    } catch (e) { console.log(`${t.sens}-${t.theme}-${t.nom} BLOQUÉ`, String(e).slice(0, 220)); process.exitCode = 1 }
    if (erreurs.length) { console.log(`${t.sens}-${t.theme}-${t.nom} ERREUR`, erreurs[0]); process.exitCode = 1 }
    await p.screenshot({ path: `captures/${t.sens}-${t.theme}-${t.nom}.png` })
    await c.close()
  }
}))
console.log(`${total} captures`)
await fermer()
