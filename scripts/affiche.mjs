// L'image de l'écran de chargement : le vrai village, avec Livio et Rato devant. Usage : npm run affiche (build d'abord)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { jeu, ouvrir } from './navigateur.mjs'
import { villageApres } from './lourde.mjs'

const { nav, fermer } = await ouvrir(), d = mkdtempSync(join(tmpdir(), 'affiche-')), png = (n) => join(d, `${n}.png`)
try {
  const partie = villageApres(Number(process.argv[2] ?? 30))
  const v = await jeu(nav, partie, { l: 1000, h: 462, echelle: 1.7, quand: '2026-06-20T18:45:00+02:00' })
  await v.p.waitForTimeout(2500)
  await v.p.evaluate(() => { const T = window.fort.terrain; T.bullesDe([]); T.barresDe([]); T.bullesDe = T.barresDe = () => {}; T.viser(20, 21, 25); document.querySelectorAll('.dessus,.fleche,#chargement').forEach((e) => { e.style.display = 'none' }) })
  await v.p.waitForTimeout(2500); await v.p.screenshot({ path: png('fond') }); await v.c.close()
  for (const qui of ['livio', 'rato']) {
    const h = await jeu(nav, partie, { l: 1100, h: 900, echelle: 1 })
    await h.p.goto(`${h.p.url().split('#')[0]}#/heros/${qui}`)
    await h.p.waitForFunction(() => document.querySelector('.heros-3d canvas') && !document.querySelector('.heros-3d > span'), null, { timeout: 60_000 })
    await h.p.waitForTimeout(1500)
    if (qui === 'rato') { await h.p.locator('.heros-3d canvas').click(); await h.p.waitForTimeout(900) }
    await h.p.addStyleTag({ content: '*{background:none!important;box-shadow:none!important} html::before,body::before{display:none!important} body *{visibility:hidden!important} .heros-3d canvas{visibility:visible!important}' })
    await h.p.locator('.heros-3d canvas').screenshot({ path: png(qui), omitBackground: true }); await h.c.close()
  }
  writeFileSync(join(d, 'pose.py'), `
import sys
from PIL import Image, ImageFilter, ImageEnhance
d, sortie = sys.argv[1:]
f = Image.open(d + '/fond.png').convert('RGB'); L, H = f.size
f = ImageEnhance.Color(f).enhance(1.12).convert('RGBA')
for nom, x, haut in (('livio', 0.175, 0.93), ('rato', 0.86, 0.9)):
    p = Image.open(d + '/' + nom + '.png').convert('RGBA'); p = p.crop(p.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
    h = int(H * haut * 1.45); p = p.resize((int(p.width * h / p.height), h), Image.LANCZOS)
    c = (int(L * x - p.width / 2), H - int(H * haut))
    o = Image.new('RGBA', f.size, (0, 0, 0, 0)); o.paste((255, 176, 72, 200), c, p.getchannel('A')); f.alpha_composite(o.filter(ImageFilter.GaussianBlur(22)))
    f.alpha_composite(p, (max(0, c[0]), c[1]), (max(0, -c[0]), 0))
f.convert('RGB').save(sortie, quality=80, method=6)
`)
  execFileSync('python3', [join(d, 'pose.py'), d, 'public/images/chargement.webp'], { stdio: 'inherit' })
} finally { await fermer(); rmSync(d, { recursive: true, force: true }) }
