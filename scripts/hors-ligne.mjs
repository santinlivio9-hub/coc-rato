// Coupe le réseau et vérifie que tout s'ouvre encore, garde-robe comprise. Usage : npm run hors-ligne (build d'abord)
import { ADRESSE, ouvrir } from './navigateur.mjs'
const { nav, fermer } = await ouvrir(), c = await nav.newContext({ viewport: { width: 844, height: 390 }, locale: 'fr-FR' }), p = await c.newPage(), erreurs = []
p.on('pageerror', (e) => erreurs.push(e.message))
await p.goto(ADRESSE); await p.waitForFunction(() => window.fort)
await p.evaluate(() => navigator.serviceWorker.ready)
// Les vêtements se mettent de côté 20 s après l'ouverture : on attend que leur cache ne grossisse plus.
let n = -1
for (let i = 0; i < 40; i++) { await p.waitForTimeout(2000); const m = await p.evaluate(async () => { let t = 0; for (const k of await caches.keys()) t += (await (await caches.open(k)).keys()).length; return t }); if (i > 11 && m === n) break; n = m }
console.log(`${n} fichiers gardés`)
await c.setOffline(true); await p.reload(); await p.waitForFunction(() => window.fort)
for (const [h, attendu] of [['/jour', 'Cadeau du jour'], ['/jour?vue=promos', 'Six articles'], ['/piller', 'Ronfleville'], ['/garde-robe/rato', 'Terminé']]) { await p.goto(`${ADRESSE}#${h}`); await p.getByText(attendu).first().waitFor({ timeout: 20_000 }); console.log(`hors ligne : ${h} s'ouvre`) }
await p.waitForSelector('[data-pret=true]', { timeout: 40_000 })
await p.getByRole('radio', { name: 'Hauts' }).click(); await p.waitForTimeout(1000)
// Une image qui manque se voit : on les relit toutes.
const manque = await p.evaluate(async () => { const l = new Set([...document.querySelectorAll('*')].flatMap((e) => [...getComputedStyle(e).backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]))), r = []; for (const u of l) { if (u.startsWith('data:') || u.startsWith('blob:')) continue; const q = await fetch(u).catch(() => null); if (!q?.ok) r.push(u) } return r })
await p.screenshot({ path: 'captures/hors-ligne.png' })
if (manque.length || erreurs.length) { console.log('MANQUE', manque, erreurs); process.exitCode = 1 } else console.log('hors ligne : rien ne manque')
await fermer()
