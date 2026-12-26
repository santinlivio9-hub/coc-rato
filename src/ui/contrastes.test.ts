import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const css = readFileSync('src/styles.css', 'utf8')
const bloc = (selecteur: string) => Object.fromEntries([...css.slice(css.indexOf(`${selecteur} {`)).split('}')[0]!.matchAll(/--([\w-]+): (#[\da-f]{6})/g)].map((m) => [m[1]!, m[2]!]))
const sombre = bloc(':root')
const clair = { ...sombre, ...bloc(":root[data-theme='clair']") }
const feuille = { ...sombre, ...bloc(":root:not([data-theme='clair']) dialog") }

const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05) }

// La page est éclairée par le haut : le texte se lit aussi au plus fort de la lueur.
const lignes = css.split('\n').filter((l) => l.includes('--lueur-1:'))
test.each(lignes.map((l) => [l.split(' {')[0]!, l] as const))('univers %s', (nom, l) => {
  const u = Object.fromEntries([...l.matchAll(/--([\w-]+): (#[\da-f]{6})/g)].map((m) => [m[1]!, m[2]!]))
  const c = nom.includes('clair') ? clair : sombre
  for (const f of ['lueur-1', 'lueur-2']) expect(contraste(c.encre!, u[f]!), f).toBeGreaterThanOrEqual(4.5)
  // Le grand titre et le texte d'appoint démarrent à gauche, où la lueur est au plus à moitié.
  expect(contraste(c['encre-2']!, u['lueur-2']!)).toBeGreaterThanOrEqual(4.5)
  if (u.accent) for (const f of ['accent-clair', 'accent', 'accent-fonce']) expect(contraste(u['sur-accent']!, u[f]!), f).toBeGreaterThanOrEqual(4.5)
})

// Verre : ce qui défile dessous le teinte. On prend le pire cas, un grand aplat de couleur, avec les parts de `styles.css`.
const melange = (a: string, b: string, part: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * part + parseInt(b.slice(i, i + 2), 16) * (1 - part)).toString(16).padStart(2, '0')).join('')}`
test.each([['sombre', sombre], ['clair', clair]])('verre posé sur le terrain, %s', (_, c) => {
  expect(css).toContain('var(--fond-verre) 80%, transparent)')
  for (const dessous of ['#a56f5c', '#6b7a3a', '#ff7a14', '#38d68d', '#ffffff', '#1a1017']) {
    const v = melange(c['fond-verre']!, dessous, 0.8)
    for (const t of ['encre', 'encre-2']) expect(contraste(c[t]!, v), `${t} sur ${dessous}`).toBeGreaterThanOrEqual(t === 'encre' ? 4.5 : 3)
  }
})

test.each([['sombre', sombre], ['clair', clair], ['feuille sombre', feuille]])('contrastes AA, %s', (_, c) => {
  const t = (texte: string, ...fonds: string[]) => { for (const f of fonds) expect(contraste(c[texte]!, c[f]!), `${texte} sur ${f}`).toBeGreaterThanOrEqual(4.5) }
  t('encre', 'fond', 'surface', 'surface-2', 'surface-3', 'feuille')
  t('encre-2', 'fond', 'surface', 'surface-2', 'feuille')
  for (const n of ['alerte', 'orange', 'vert', 'bleu', 'or', 'violet', 'gris']) t(n, 'fond', 'surface', 'surface-2', 'feuille')
})
