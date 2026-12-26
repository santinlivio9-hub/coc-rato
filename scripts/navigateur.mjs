// Sert dist/ et ouvre Chromium. Commun aux captures et à la mesure de fluidité.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'
const exe = '/opt/pw-browsers/chromium', PORT = 4175
export const ADRESSE = `http://localhost:${PORT}/`
export async function ouvrir() {
  if (!existsSync('dist/index.html')) { console.error('Lance d’abord : npm run build'); process.exit(1) }
  const s = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true })
  // Même si le script plante, le serveur s'arrête avec lui.
  process.on('exit', () => { try { process.kill(-s.pid) } catch { /* déjà fermé */ } })
  for (let i = 0; i < 200; i++) { try { await fetch(ADRESSE); break } catch { await new Promise((r) => setTimeout(r, 150)) } }
  const nav = await chromium.launch({ ...(existsSync(exe) && { executablePath: exe }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  return { nav, async fermer() { await nav.close(); try { process.kill(-s.pid) } catch { /* déjà fermé */ } } }
}
/** Ouvre le jeu avec cette partie déjà enregistrée. */
export async function jeu(nav, partie, { l = 844, h = 390, theme = 'sombre', echelle = 1, quand, tuto = 99, marges = false } = {}) {
  const c = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: echelle, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' }), p = await c.newPage(), erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  if (quand) await p.clock.install({ time: new Date(quand) })
  await p.addInitScript((t) => localStorage.setItem('rato-fort-theme', t), theme)
  // Chromium ne connaît pas l'encoche : on pose les marges d'un iPhone couché.
  if (marges) await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html:root { --sg: 62px; --sd: 62px; --sb: 21px }'; document.head.append(s) }))
  await p.goto(ADRESSE)
  await p.waitForFunction(() => window.fort)
  await p.evaluate(([q, tuto]) => window.fort.poser({ ...(q ?? window.fort.partie()), tuto, horloge: Date.now() }, 0), [partie, tuto])
  await p.waitForFunction(() => !document.getElementById('chargement'), null, { timeout: 30_000 })
  await p.waitForTimeout(400)
  return { p, c, erreurs }
}
