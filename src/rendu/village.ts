import { Forge, type Matiere, type Vie } from './formes.ts'

/* Les bâtiments du village. Repère : 1 = une case, la caméra voit les faces +X et +Z. `n` : niveau de 1 à 10 ; `plein` : de 0 à 4. */
type V = [number, number, number]
const feu: Matiere = { lueur: 1 }, vitre: Matiere = { lueur: 2 }
const BLANC = '#f6f1ea', NOIR = '#302d37', FEU = '#ffb347', BRAISE = '#ff7a1c', BOIS = '#a9713f', BOIS2 = '#c98f55', BRUN = '#6f4a2d', PIERRE = '#b3a99c', ACIER = '#c3ced9', VERRE = '#8fc3da', HERBE = '#6f9a45', TERRE = '#7a5636', OR = '#ffcb45'
const vent = (x: number, y: number, z: number): { vie: Vie } => ({ vie: { mode: 6, pivot: [x, y, z] } })

/** Petite clôture de bois autour de `l` × `p`, ouverte devant si `porte`. */
export function cloture(f: Forge, l: number, p: number, c = BOIS2, h = 0.36, porte = 0) {
  const a = l / 2, b = p / 2, poteaux = (n: number) => Math.max(2, Math.round(n / 0.72))
  for (let k = 0; k <= poteaux(l); k++) for (const s of [-1, 1]) { const x = -a + (k * l) / poteaux(l); if (s > 0 && Math.abs(x) < porte / 2) continue; f.bloc([x, 0, s * b], 0.09, h, 0.09, c, { r: 0.02 }) }
  for (let k = 1; k < poteaux(p); k++) for (const s of [-1, 1]) f.bloc([s * a, 0, -b + (k * p) / poteaux(p)], 0.09, h, 0.09, c, { r: 0.02 })
  for (const y of [h * 0.35, h * 0.72]) {
    f.bloc([0, y, -b], l, 0.06, 0.04, c, { r: 0.01 }).bloc([-a, y, 0], 0.04, 0.06, p, c, { r: 0.01 }).bloc([a, y, 0], 0.04, 0.06, p, c, { r: 0.01 })
    if (porte) { const m = (l - porte) / 2; for (const s of [-1, 1]) f.bloc([s * (porte + m) / 2, y, b], m, 0.06, 0.04, c, { r: 0.01 }) } else f.bloc([0, y, b], l, 0.06, 0.04, c, { r: 0.01 })
  }
}
/** Toit à deux pentes. Faîtage selon X, ou selon Z avec `z`. Trois rangs de tuiles et un faîte clair. */
export function toit(f: Forge, o: V, l: number, h: number, p: number, c: string, clair: string, z = false, rangs = 3) {
  const q = z ? {} : { ry: Math.PI / 2 }, a = (z ? l : p) / 2, L = z ? p : l, pente = Math.atan2(h, a), D = Math.hypot(h, a)
  f.prisme(o, [[-a, 0], [a, 0], [0, h]], L, c, q)
  for (const s of [-1, 1]) for (let k = 0; k < rangs; k++) {
    const t = (k + 0.62) / rangs, u = s * a * (1 - t), v = h * t
    if (z) f.bloc([o[0] + u, o[1] + v, o[2]], (D / rangs) * 0.8, 0.045, L + 0.06, k % 2 ? clair : c, { r: 0.01, rz: -s * pente })
    else f.bloc([o[0], o[1] + v, o[2] + u], L + 0.06, 0.045, (D / rangs) * 0.8, k % 2 ? clair : c, { r: 0.01, rx: s * pente })
  }
  if (z) f.bloc([o[0], o[1] + h - 0.03, o[2]], 0.13, 0.08, L + 0.1, clair, { r: 0.03 }); else f.bloc([o[0], o[1] + h - 0.03, o[2]], L + 0.1, 0.08, 0.13, clair, { r: 0.03 })
}
/** Fenêtre à croisillons sur une face : vitre bleue le jour, chaude la nuit. */
export function fenetre(f: Forge, x: number, y: number, z: number, l: number, h: number, face: 'x' | 'z', cadre = BLANC) {
  if (face === 'z') f.bloc([x, y, z], l + 0.1, h + 0.1, 0.06, cadre, { r: 0.02 }).bloc([x, y + 0.05, z + 0.02], l, h, 0.06, VERRE, { r: 0.01, ...vitre }).bloc([x, y + 0.05, z + 0.035], 0.035, h, 0.06, cadre, { r: 0.01 }).bloc([x, y - 0.03, z + 0.05], l + 0.16, 0.06, 0.12, cadre, { r: 0.02 })
  else f.bloc([x, y, z], 0.06, h + 0.1, l + 0.1, cadre, { r: 0.02 }).bloc([x + 0.02, y + 0.05, z], 0.06, h, l, VERRE, { r: 0.01, ...vitre }).bloc([x + 0.035, y + 0.05, z], 0.06, h, 0.035, cadre, { r: 0.01 }).bloc([x + 0.05, y - 0.03, z], 0.12, 0.06, l + 0.16, cadre, { r: 0.02 })
}
function porte(f: Forge, x: number, z: number, l: number, h: number, c: string, cadre = BLANC, y = 0.12) {
  f.bloc([x, y, z], l + 0.12, h + 0.07, 0.07, cadre, { r: 0.02 }).bloc([x, y, z + 0.03], l, h, 0.07, c, { r: 0.02 }).boule([x + l * 0.32, y + h * 0.48, z + 0.09], 0.035, OR, { seg: 5 }).bloc([x, y - 0.06, z + 0.14], l + 0.24, 0.07, 0.24, PIERRE, { r: 0.02 })
}
function cheminee(f: Forge, x: number, y: number, z: number, h: number, c = '#a5593f') { f.bloc([x, y, z], 0.24, h, 0.24, c, { r: 0.03 }).bloc([x, y + h - 0.05, z], 0.32, 0.09, 0.32, PIERRE, { r: 0.02 }); f.fumees.push([x, y + h + 0.1, z]) }
const fleur = (f: Forge, x: number, y: number, z: number, c: string, h = 0.2) => f.bloc([x, y, z], 0.025, h, 0.025, '#4f7d38', { r: 0.01, ...vent(x, y, z) }).boule([x, y + h, z], 0.065, c, { seg: 5, sy: 0.7, ...vent(x, y, z) })
const buissonnet = (f: Forge, x: number, y: number, z: number, r: number, c = '#5c8a45') => f.boule([x, y + r * 0.5, z], r, c, { seg: 7, sy: 0.8 })
const caisse = (f: Forge, x: number, y: number, z: number, s: number, c = BOIS2, ry = 0) => f.bloc([x, y, z], s, s * 0.8, s, c, { r: 0.03, ry }).bloc([x, y + s * 0.3, z], s * 1.03, s * 0.12, s * 1.03, BOIS, { r: 0.01, ry })
const caisseDe = (f: Forge, x: number, y: number, z: number, s: number, c: string, r = 0.07) => { f.bloc([x, y, z], s, s * 0.42, s * 0.8, BOIS2, { r: 0.02 }); for (const [a, b] of [[-0.25, -0.18], [0.05, -0.2], [0.28, -0.1], [-0.2, 0.15], [0.1, 0.16]] as const) f.boule([x + a * s, y + s * 0.44, z + b * s], r, c, { seg: 5 }) }
const bidon = (f: Forge, x: number, y: number, z: number, k = 1, c = '#dfe6ec') => f.cyl([x, y, z], 0.12 * k, 0.12 * k, 0.24 * k, c, { seg: 7, r: 0.02 }).cyl([x, y + 0.23 * k, z], 0.09 * k, 0.07 * k, 0.12 * k, '#aab4be', { seg: 7, r: 0.01 })
const botte = (f: Forge, x: number, y: number, z: number, k = 1, ry = 0) => f.cyl([x - 0.2 * k, y + 0.17 * k, z], 0.17 * k, 0.17 * k, 0.4 * k, '#e6bd55', { rz: -Math.PI / 2, seg: 9, r: 0.02, ry }).cyl([x - 0.06 * k, y + 0.17 * k, z], 0.178 * k, 0.178 * k, 0.05 * k, '#b98a30', { rz: -Math.PI / 2, seg: 9, r: 0.005, ry })
/** Sol d'un bâtiment du village : terre battue, planches ou pavés, posé sur l'herbe. */
function cour(f: Forge, n: number, genre: 'terre' | 'paves' | 'planches', c?: string) {
  const l = n - 0.16
  f.bloc([0, 0, 0], l, 0.09, l, c ?? { terre: '#9a7449', paves: '#a89f93', planches: '#a87b4e' }[genre], { r: 0.12 })
  if (genre === 'paves') for (let k = 0; k < n * 3; k++) f.bloc([((k * 7) % 11) / 11 * (l - 0.5) - l / 2 + 0.25, 0.075, ((k * 5) % 9) / 9 * (l - 0.5) - l / 2 + 0.25], 0.34, 0.03, 0.22, k % 2 ? '#bdb4a8' : '#978d81', { r: 0.01, ry: (k % 4) * 0.4 })
  if (genre === 'planches') for (let k = 0; k < n * 2; k++) f.bloc([-l / 2 + 0.25 + (k * (l - 0.5)) / (n * 2 - 1), 0.08, 0], 0.03, 0.02, l - 0.2, '#7d5835', { r: 0.005 })
}
/** Un numéro de niveau se lit de loin : fanion aux niveaux pairs, comme dans la salle. */
const mat = (f: Forge, x: number, y: number, z: number, c: string, n: number) => { if (n % 2 === 0) f.cyl([x, y, z], 0.03, 0.025, 0.8, '#8a8792', { seg: 6, r: 0.01 }).bloc([x + (x > 0.9 ? -0.2 : 0.2), y + 0.5, z], 0.38, 0.24, 0.03, c, { r: 0.01, ...vent(x, y, z) }).boule([x, y + 0.82, z], 0.05, OR, { seg: 6 }) }

/* Animaux */
function vache(f: Forge, x: number, y: number, z: number, taches: string) {
  f.bloc([x, y + 0.2, z], 0.34, 0.32, 0.62, BLANC, { r: 0.1 }).bloc([x + 0.1, y + 0.36, z - 0.1], 0.2, 0.17, 0.26, taches, { r: 0.05 }).bloc([x - 0.06, y + 0.42, z + 0.16], 0.26, 0.11, 0.18, taches, { r: 0.04 })
  for (const [a, b] of [[-0.11, -0.2], [0.11, -0.2], [-0.11, 0.2], [0.11, 0.2]] as const) f.bloc([x + a, y, z + b], 0.09, 0.24, 0.09, '#d9cfc4', { r: 0.02 })
  const v: Vie = { mode: 5, pivot: [x, y + 0.44, z + 0.28] }
  f.bloc([x, y + 0.38, z + 0.42], 0.22, 0.24, 0.26, BLANC, { r: 0.07, vie: v }).bloc([x, y + 0.37, z + 0.55], 0.2, 0.13, 0.1, '#f0a9a0', { r: 0.04, vie: v }).bloc([x, y + 0.56, z + 0.38], 0.36, 0.06, 0.08, taches, { r: 0.02, vie: v })
  for (const s of [-1, 1]) f.boule([x + s * 0.07, y + 0.53, z + 0.54], 0.028, NOIR, { seg: 5, vie: v })
}
export function poule(f: Forge, x: number, y: number, z: number, c = BLANC, ry = 0) {
  const s = Math.sin(ry), k = Math.cos(ry), o = (a: number, b: number, d: number): V => [x + a * k + d * s, y + b, z - a * s + d * k], v: Vie = { mode: 5, pivot: [x, y + 0.14, z] }
  f.boule(o(0, 0.14, 0), 0.12, c, { seg: 6, sy: 0.85 }).pointe(o(0, 0.14, -0.1), 0.06, 0.16, c, { seg: 4 }).boule(o(0, 0.27, 0.1), 0.065, c, { seg: 5, vie: v }).bloc(o(0, 0.31, 0.1), 0.03, 0.06, 0.07, '#e2483a', { r: 0.01, ry, vie: v }).bloc(o(0, 0.25, 0.18), 0.03, 0.03, 0.05, '#f0a030', { r: 0.01, ry, vie: v })
  for (const a of [-0.04, 0.04]) f.bloc(o(a, 0, 0), 0.02, 0.07, 0.02, '#f0a030', { r: 0.005 })
}

/* Fermes */
export function champ(f: Forge, n: number, plein: number) {
  f.bloc([0, 0, 0], 2.8, 0.07, 2.8, '#6b4a2e', { r: 0.1 })
  cloture(f, 2.72, 2.72, n > 4 ? '#b9c2cb' : n > 2 ? BLANC : BOIS2, 0.36, 0.7)
  // Les épis poussent pendant que la récolte mûrit : c'est la jauge du champ.
  const h = [0.1, 0.22, 0.36, 0.46, 0.52][plein]!, c = ['#7fae4a', '#79ab48', '#9db24a', '#d3b14c', '#eec04a'][plein]!, tete = plein > 2
  for (let r = 0; r < 5; r++) {
    const x = -1.04 + r * 0.52
    f.bloc([x, 0.05, 0], 0.3, 0.07, 2.36, TERRE, { r: 0.03 })
    for (let k = 0; k < 7; k++) {
      const z = -1.02 + k * 0.34 + (r % 2) * 0.05
      if (n > 1 && r === 4 && k < 2) continue
      f.pointe([x - 0.05, 0.1, z], 0.13, h, c, { seg: 4, ...vent(x, 0.1, z) }).pointe([x + 0.09, 0.1, z + 0.1], 0.11, h * 0.85, c, { seg: 4, ...vent(x, 0.1, z) })
      if (tete) f.pointe([x - 0.05, h * 0.72, z], 0.1, 0.27, '#f7d46a', { seg: 4, ry: 0.6, ...vent(x, 0.1, z) }).pointe([x + 0.09, h * 0.62, z + 0.1], 0.09, 0.24, '#eec04a', { seg: 4, ry: 0.2, ...vent(x, 0.1, z) })
    }
  }
  // Épouvantail en débardeur, puis silo, puis arroseur
  if (n > 1) f.bloc([1.05, 0, -0.98], 0.07, 1.1, 0.07, BRUN, { r: 0.02 }).bloc([1.05, 0.72, -0.98], 0.8, 0.07, 0.07, BRUN, { r: 0.02 }).bloc([1.05, 0.46, -0.98], 0.36, 0.42, 0.2, '#d8492f', { r: 0.07 }).boule([1.05, 1.08, -0.98], 0.16, '#efd9a0', { seg: 7 }).cyl([1.05, 1.16, -0.98], 0.28, 0.26, 0.04, '#e6bd55', { seg: 9, r: 0.01 }).cyl([1.05, 1.18, -0.98], 0.15, 0.12, 0.13, '#e6bd55', { seg: 8, r: 0.02 }).boule([0.68, 0.76, -0.98], 0.09, '#8a8792', { seg: 6 }).boule([1.42, 0.76, -0.98], 0.09, '#8a8792', { seg: 6 })
  if (n > 2) { const H = 1.1 + n * 0.1; f.cyl([-1.04, 0.06, -1.04], 0.3, 0.3, H, ACIER, { seg: 11 }).cyl([-1.04, H * 0.55, -1.04], 0.315, 0.315, 0.07, '#d8492f', { seg: 11, r: 0.01 }).boule([-1.04, H + 0.03, -1.04], 0.31, n > 4 ? BRAISE : '#dfe6ec', { seg: 10, sy: 0.7, moitie: true }) }
  if (n > 3) f.cyl([0, 0.1, 0], 0.05, 0.04, 0.62, '#8a8792', { seg: 6 }).bloc([0, 0.7, 0], 0.75, 0.05, 0.05, '#5aa6d8', { r: 0.02, vie: { mode: 4, pivot: [0, 0, 0] } })
  if (n > 5) f.bloc([1.02, 0.07, 1.02], 0.42, 0.3, 0.4, '#e6bd55', { r: 0.03 })
}
export function coton(f: Forge, n: number, plein: number) {
  f.bloc([0, 0, 0], 2.8, 0.07, 2.8, '#7b5a3c', { r: 0.1 })
  cloture(f, 2.72, 2.72, n > 4 ? '#b9c2cb' : BLANC, 0.32, 0.7)
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const x = -0.98 + r * 0.6, z = -0.95 + k * 0.64
    if (r === 3 && k === 0) continue
    f.boule([x, 0.2, z], 0.2, r % 2 ? '#6b9a4a' : '#5c8a45', { seg: 5, sy: 0.9 })
    for (let i = 0; i < plein; i++) { const t = i * 1.7 + r + k; f.grain([x + Math.cos(t) * 0.15, 0.31 + (i % 2) * 0.07, z + Math.sin(t) * 0.15], 0.095, '#fffdf8') }
  }
  // Presse à balles
  const h = 0.7 + n * 0.05
  f.bloc([0.98, 0.06, -0.98], 0.62, h, 0.6, n > 3 ? '#5a8fd0' : BOIS, { r: 0.05 }).bloc([0.98, h, -0.98], 0.72, 0.1, 0.7, n > 3 ? ACIER : BRUN, { r: 0.03 }).cyl([0.98, h + 0.08, -0.98], 0.06, 0.06, 0.34, '#8a8792', { seg: 6 }).cyl([0.98, h + 0.4, -0.98], 0.18, 0.18, 0.05, '#d8492f', { seg: 9, r: 0.01 })
  for (let k = 0; k < Math.min(3, 1 + Math.floor(n / 2)); k++) f.bloc([1.0 - k * 0.02, 0.07 + (k > 1 ? 0.3 : 0), 0.98 - (k % 2) * 0.46], 0.42, 0.3, 0.4, '#fbf7ee', { r: 0.08 }).bloc([1.0 - k * 0.02, 0.07 + (k > 1 ? 0.3 : 0), 0.98 - (k % 2) * 0.46], 0.06, 0.31, 0.41, '#c9a36a', { r: 0.01 })
}
export function etable(f: Forge, n: number, plein: number) {
  const rouge = n > 4 ? '#8f2f24' : '#c2452f', h = 0.95 + n * 0.05
  cour(f, 3, 'terre', '#8f9a4c')
  f.bloc([-0.42, 0.08, -0.45], 1.75, h, 1.7, rouge, { r: 0.05 })
  for (const x of [-1.28, 0.44]) f.bloc([x, 0.08, 0.41], 0.1, h, 0.06, BLANC, { r: 0.02 })
  // Toit de grange, faîtage vers nous
  const y = h + 0.06, p: [number, number][] = [[-1, 0], [1, 0], [0.72, 0.42], [0, 0.72], [-0.72, 0.42]]
  f.prisme([-0.42, y, -0.45], p.map(([a, b]) => [a * 0.9, b * 0.98] as const), 1.7, rouge).prisme([-0.42, y + 0.05, -0.5], [[-1.02, -0.06], [-0.94, -0.12], [-0.68, 0.34], [-0.76, 0.46]], 1.95, '#5f4a44').prisme([-0.42, y + 0.05, -0.5], [[1.02, -0.06], [0.76, 0.46], [0.68, 0.34], [0.94, -0.12]], 1.95, '#5f4a44')
  f.prisme([-0.42, y + 0.05, -0.5], [[-0.76, 0.46], [-0.7, 0.34], [0, 0.66], [0, 0.8]], 1.95, '#75605a').prisme([-0.42, y + 0.05, -0.5], [[0.76, 0.46], [0, 0.8], [0, 0.66], [0.7, 0.34]], 1.95, '#75605a')
  f.bloc([-0.42, 0.09, 0.42], 0.82, 0.78, 0.07, '#7d2a1c', { r: 0.02 }).bloc([-0.42, 0.84, 0.44], 0.94, 0.07, 0.07, BLANC, { r: 0.01 })
  for (const s of [-1, 1]) f.bloc([-0.42 + s * 0.2, 0.42, 0.47], 0.06, 0.62, 0.03, BLANC, { r: 0.01, rz: s * 0.5 }).bloc([-0.42 + s * 0.44, 0.09, 0.45], 0.07, 0.78, 0.06, BLANC, { r: 0.01 })
  f.bloc([-0.42, y + 0.18, 0.4], 0.36, 0.34, 0.06, BLANC, { r: 0.02 }).bloc([-0.42, y + 0.22, 0.42], 0.27, 0.26, 0.06, '#e6bd55', { r: 0.01 })
  fenetre(f, 0.46, 0.42, -0.45, 0.42, 0.34, 'x')
  // Enclos et vaches : une de plus tous les deux niveaux
  for (const [x, z] of [[1.3, -1.25], [1.3, -0.4], [1.3, 0.45], [1.3, 1.28], [0.55, 1.28], [-0.2, 1.28]] as const) f.bloc([x, 0.05, z], 0.08, 0.36, 0.08, BLANC, { r: 0.02 })
  for (const yy of [0.18, 0.32]) f.bloc([1.3, yy, 0.02], 0.04, 0.05, 2.55, BLANC, { r: 0.01 }).bloc([0.55, yy, 1.28], 1.52, 0.05, 0.04, BLANC, { r: 0.01 })
  vache(f, 0.88, 0.08, -0.35, '#4a3a34'); if (n > 2) vache(f, 0.3, 0.08, 0.88, '#a8623a')
  for (let k = 0; k < plein; k++) bidon(f, -1.22 + (k % 2) * 0.28, 0.08, 0.72 + Math.floor(k / 2) * 0.3, 1, n > 4 ? OR : '#dfe6ec')
  botte(f, -0.62, 0.08, 0.98, 0.8)
  if (n > 3) f.cyl([-1.2, 0.08, -1.05], 0.26, 0.26, h + 0.75, ACIER, { seg: 10 }).boule([-1.2, h + 0.8, -1.05], 0.27, n > 5 ? BRAISE : '#e8eef2', { seg: 9, sy: 0.7, moitie: true })
  mat(f, 0.5, y, -1.1, '#c2452f', n)
}
export function scierie(f: Forge, n: number, plein: number) {
  const h = 1.2 + n * 0.05, c = n > 4 ? '#456392' : BOIS
  cour(f, 3, 'terre', '#a68457')
  // Remise au fond, avec ses planches qui sèchent
  for (const x of [-1.25, 0.62]) f.bloc([x, 0.08, -0.35], 0.15, h * 0.86, 0.15, c, { r: 0.03 })
  f.bloc([-0.32, 0.08, -1.22], 2.05, h, 0.12, BOIS2, { r: 0.02 }).bloc([-1.28, 0.08, -0.8], 0.1, h * 0.7, 0.8, BOIS2, { r: 0.02 })
  f.bloc([-0.32, h * 0.86 + 0.14, -0.78], 2.4, 0.09, 1.3, n > 2 ? '#4f7a5a' : '#6f8a4a', { r: 0.02, rx: 0.2 })
  for (let k = 0; k < 5; k++) f.bloc([-1.3 + k * 0.49, h * 0.86 + 0.2, -0.78], 0.1, 0.06, 1.32, n > 2 ? '#6a9a75' : '#8aa35e', { r: 0.01, rx: 0.2 })
  for (let k = 0; k < 4; k++) f.bloc([-0.98 + k * 0.42, 0.1, -1.05], 0.3, h * 0.72, 0.06, k % 2 ? '#e0b27a' : '#d2a067', { r: 0.01, rx: -0.12 })
  // Table et lame qui tourne, bien en vue
  f.bloc([-0.35, 0.08, 0.12], 1.5, 0.42, 0.62, n > 2 ? '#7d8894' : BRUN, { r: 0.04 }).bloc([-0.35, 0.49, 0.12], 1.62, 0.07, 0.72, ACIER, { r: 0.02 })
  const v: Vie = { mode: 1, pivot: [-0.02, 0.58, 0.2] }
  f.cyl([-0.02, 0.58, 0.18], 0.38, 0.38, 0.035, '#e8edf2', { rx: Math.PI / 2, seg: 14, r: 0.005, vie: v }).cyl([-0.02, 0.58, 0.21], 0.1, 0.1, 0.03, '#d8492f', { rx: Math.PI / 2, seg: 8, r: 0.005, vie: v })
  for (let k = 0; k < 7; k++) { const t = (k / 7) * Math.PI * 2; f.bloc([-0.02 + Math.cos(t) * 0.37, 0.58 + Math.sin(t) * 0.37, 0.2], 0.08, 0.08, 0.03, '#8a94a3', { r: 0.005, rz: t, vie: v }) }
  f.cyl([-1.05, 0.68, 0.05], 0.13, 0.13, 0.82, BRUN, { rz: -Math.PI / 2, seg: 8, r: 0.01 }).cyl([-0.24, 0.68, 0.05], 0.115, 0.115, 0.02, '#e2b77d', { rz: -Math.PI / 2, seg: 8, r: 0.005 })
  // Rondins empilés, planches prêtes
  for (const [x, y] of [[0, 0], [0.29, 0], [0.58, 0], [0.145, 0.25], [0.435, 0.25], [0.29, 0.5]].slice(0, 3 + Math.min(3, n - 1)) as [number, number][]) f.cyl([0.68 + x, 0.22 + y, -1.28], 0.14, 0.14, 1.15, BRUN, { rx: Math.PI / 2, seg: 8, r: 0.01 }).cyl([0.68 + x, 0.22 + y, -0.14], 0.12, 0.12, 0.03, '#e2b77d', { rx: Math.PI / 2, seg: 8, r: 0.005 })
  for (let k = 0; k < plein * 2; k++) f.bloc([-0.68 + (k % 2) * 0.05, 0.09 + k * 0.07, 1.05], 1.15, 0.055, 0.46, k % 2 ? '#e0b27a' : '#d2a067', { r: 0.01, ry: k % 2 ? 0.03 : 0 })
  f.boule([0.62, 0.08, 0.95], 0.36, '#e6c48c', { seg: 8, sy: 0.55, moitie: true })
  mat(f, 1.22, 0.08, 1.2, '#4f9a58', n)
}
export function poulailler(f: Forge, n: number, plein: number) {
  const c = ['#e6b24a', '#e6b24a', '#5fa3c9', '#5fa3c9', '#b0553f', '#b0553f'][Math.min(6, n) - 1]!
  cour(f, 3, 'terre', '#8f9a4c')
  cloture(f, 2.7, 2.7, BLANC, 0.4, 0.7)
  // Cabane sur pilotis et sa rampe
  for (const [x, z] of [[-1.05, -1.05], [0.25, -1.05], [-1.05, -0.15], [0.25, -0.15]] as const) f.bloc([x, 0.08, z], 0.1, 0.4, 0.1, BRUN, { r: 0.02 })
  const h = 0.68 + n * 0.04
  f.bloc([-0.4, 0.44, -0.6], 1.55, h, 1.15, c, { r: 0.05 })
  toit(f, [-0.4, 0.42 + h, -0.6], 1.85, 0.52, 1.5, '#8a4a34', '#a5634a')
  f.cyl([-0.55, 0.72, -0.05], 0.2, 0.2, 0.05, '#3a2a20', { rx: Math.PI / 2, seg: 10, r: 0.01 }).bloc([-0.55, 0.28, 0.32], 0.34, 0.05, 0.86, BOIS2, { r: 0.01, rx: 0.52 })
  for (let k = 0; k < 4; k++) f.bloc([-0.55, 0.16 + k * 0.1, 0.55 - k * 0.17], 0.34, 0.04, 0.04, BRUN, { r: 0.01, rx: 0.52 })
  fenetre(f, 0.02, 0.62, -0.03, 0.3, 0.26, 'z')
  // Nid : les œufs s'y comptent
  f.cyl([0.85, 0.08, -0.75], 0.42, 0.46, 0.16, '#d8a94a', { seg: 10, r: 0.05 })
  for (let k = 0; k < plein * 2; k++) { const t = k * 2.4, d = k ? 0.12 + (k % 3) * 0.07 : 0; f.boule([0.85 + Math.cos(t) * d, 0.27 + (k > 5 ? 0.08 : 0), -0.75 + Math.sin(t) * d], 0.075, k % 3 ? '#fff6e6' : '#f0d3ae', { seg: 6, sy: 1.25 }) }
  poule(f, 0.45, 0.08, 0.75, BLANC, 0.9); if (n > 1) poule(f, -0.95, 0.08, 0.72, '#c97a45', 2.1); if (n > 3) poule(f, 1, 0.08, 0.2, '#5a4a44', -0.6)
  f.bloc([0.05, 0.08, 1.02], 0.5, 0.08, 0.18, '#8a8792', { r: 0.02 })
  if (n > 4) f.boule([-0.4, 1.12 + h, -0.6], 0.11, OR, { seg: 7 })
  mat(f, 1.2, 0.08, -1.2, '#e6b24a', n)
}
export function serre(f: Forge, n: number, plein: number) {
  const h = 0.62 + n * 0.02, R = 1.12, cadre = n > 4 ? '#456392' : '#eaf3ee'
  cour(f, 3, 'paves')
  f.bloc([0, 0.07, 0], 2.5, 0.16, 2.4, '#9a6b48', { r: 0.05 }).bloc([0, 0.2, 0], 2.3, 0.05, 2.2, '#5a4030', { r: 0.03 })
  // Fond vitré, arceaux ouverts : on voit les bananiers
  f.bloc([0, 0.2, -1.12], 2.3, h + 0.1, 0.05, '#bfe3df', { r: 0.02 }).cyl([0, h + 0.2, -1.14], R, R, 0.05, '#bfe3df', { rx: Math.PI / 2, seg: 18, r: 0.01 })
  for (const z of [-1.1, -0.36, 0.38, 1.1]) { f.tore([0, h + 0.2, z], R, 0.04, cadre, { arc: Math.PI, seg: 8 }); for (const s of [-1, 1]) f.bloc([s * R, 0.18, z], 0.08, h + 0.05, 0.08, cadre, { r: 0.02 }) }
  for (const t of [0.35, 0.9, Math.PI / 2, 2.24, 2.79]) f.bloc([Math.cos(t) * R, h + 0.18 + Math.sin(t) * R, 0], 0.045, 0.045, 2.24, cadre, { r: 0.01 })
  for (const s of [-1, 1]) f.bloc([s * R, h * 0.6, 0], 0.03, 0.05, 2.2, cadre, { r: 0.01 })
  for (const [x, z, k] of [[-0.62, -0.5, 1], [0.55, -0.6, 1.12], [-0.45, 0.6, 0.9], [0.62, 0.45, 1]] as const) {
    f.cyl([x, 0.22, z], 0.09, 0.07, 0.62 * k, '#8a9a4a', { seg: 7 })
    for (let i = 0; i < 5; i++) { const t = i * 1.257 + x * 3; f.bloc([x + Math.cos(t) * 0.2, 0.8 * k, z + Math.sin(t) * 0.2], 0.5, 0.03, 0.16, i % 2 ? '#5fa84a' : '#4b9440', { r: 0.01, ry: -t, rz: -0.32 }) }
  }
  const lieu: [number, number, number][] = [[-0.52, 0.62, -0.32], [0.66, 0.7, -0.42], [-0.34, 0.55, 0.76], [0.74, 0.62, 0.62]]
  for (let k = 0; k < plein; k++) { const [x, y, z] = lieu[k]!; for (const a of [-0.07, 0, 0.07]) f.bloc([x + a, y - 0.1, z + Math.abs(a)], 0.055, 0.2, 0.06, '#ffd23f', { r: 0.02, rz: a * 3 }) }
  if (n > 2) f.cyl([1.22, 0.08, 1.18], 0.16, 0.16, 0.5, '#5aa6d8', { seg: 9 }).cyl([1.22, 0.56, 1.18], 0.17, 0.17, 0.05, ACIER, { seg: 9, r: 0.01 })
  if (n > 3) f.bloc([0, h + R + 0.2, 0], 0.42, 0.1, 1.2, n > 5 ? BRAISE : '#f7e08a', { r: 0.03, ...(n > 5 ? feu : {}) })
  mat(f, -1.28, 0.08, 1.24, '#5fa84a', n)
}

/* Ateliers : chacun son toit et son enseigne géante */
export function cuisine(f: Forge, n: number) {
  const h = 1.12 + n * 0.05, mur = n > 4 ? '#456392' : n > 2 ? '#e9ddc8' : '#ecd9b4', toitC = '#d1663a'
  cour(f, 3, 'paves')
  f.bloc([-0.2, 0.08, -0.4], 2.15, h, 1.8, mur, { r: 0.06 }).bloc([-0.2, 0.08, -0.4], 2.21, 0.24, 1.86, '#a5593f', { r: 0.03 })
  toit(f, [-0.2, h + 0.06, -0.4], 2.5, 0.66, 2.2, toitC, '#e6824f')
  porte(f, -0.75, 0.5, 0.42, 0.78, '#8a4a34'); fenetre(f, 0.1, 0.5, 0.5, 0.62, 0.42, 'z'); fenetre(f, 0.88, 0.5, -0.45, 0.5, 0.42, 'x')
  // Four à pain dehors, avec son feu
  f.bloc([1.05, 0.08, 0.85], 0.72, 0.36, 0.72, PIERRE, { r: 0.05 }).boule([1.05, 0.42, 0.85], 0.38, '#c97a55', { seg: 9, sy: 0.85, moitie: true }).bloc([1.05, 0.44, 1.15], 0.28, 0.2, 0.12, '#ffb347', { r: 0.06, ...feu }).cyl([1.05, 0.7, 0.7], 0.08, 0.07, 0.3, NOIR, { seg: 7 })
  // La poêle géante et son œuf : l'enseigne
  const y = h + 0.95
  f.bloc([-0.2, h + 0.55, 0.35], 0.09, 0.5, 0.09, NOIR, { r: 0.02 }).cyl([-0.2, y, 0.3], 0.42, 0.46, 0.1, NOIR, { rx: Math.PI / 2, seg: 14, r: 0.02 }).cyl([-0.2, y, 0.38], 0.3, 0.28, 0.05, '#fffaf0', { rx: Math.PI / 2, seg: 9, r: 0.02 }).boule([-0.2, y, 0.44], 0.13, '#ffb91f', { seg: 8, sy: 1 }).bloc([0.38, y - 0.05, 0.34], 0.5, 0.1, 0.08, BOIS, { r: 0.03 })
  cheminee(f, -0.95, h + 0.2, -0.85, 0.75 + n * 0.02)
  f.bloc([0.25, 0.08, 1.15], 0.72, 0.36, 0.42, BOIS2, { r: 0.03 }).cyl([0.1, 0.44, 1.15], 0.14, 0.17, 0.14, '#8a8792', { seg: 9 }).boule([0.42, 0.48, 1.12], 0.08, '#d8492f', { seg: 6 }).boule([0.5, 0.48, 1.22], 0.07, '#5fa84a', { seg: 6 })
  if (n > 2) f.bloc([-1.18, 0.08, 1.05], 0.44, 0.62, 0.08, '#3f5a48', { r: 0.02, rx: -0.15 }).bloc([-1.18, 0.42, 1.0], 0.3, 0.04, 0.09, BLANC, { r: 0.01, rx: -0.15 }).bloc([-1.18, 0.3, 1.02], 0.24, 0.04, 0.09, BLANC, { r: 0.01, rx: -0.15 })
  mat(f, 1.2, 0.08, -1.2, toitC, n)
}
export function forge(f: Forge, n: number) {
  const h = 1.05 + n * 0.05, mur = n > 4 ? '#456392' : '#a49a8e'
  cour(f, 3, 'terre', '#7d6a58')
  f.bloc([-0.25, 0.08, -0.82], 2.15, h, 1.05, mur, { r: 0.06 })
  for (let k = 0; k < 7; k++) f.bloc([-1.15 + ((k * 5) % 9) * 0.22, 0.2 + ((k * 3) % 5) * 0.19, -0.29], 0.28, 0.13, 0.04, k % 2 ? '#8d8378' : '#bdb3a6', { r: 0.02 })
  toit(f, [-0.25, h + 0.06, -0.81], 2.5, 0.6, 1.46, '#4f5663', '#6b7482'); fenetre(f, 0.84, 0.42, -0.8, 0.44, 0.36, 'x')
  // Foyer sous sa hotte, enclume, marteau qui frappe
  f.bloc([-0.88, 0.08, 0.02], 0.82, 0.48, 0.62, '#6d6259', { r: 0.05 }).bloc([-0.88, 0.5, 0.04], 0.62, 0.14, 0.44, BRAISE, { r: 0.05, ...feu }).bloc([-0.78, 0.6, 0.08], 0.2, 0.16, 0.2, FEU, { r: 0.06, ...feu }).bloc([-1.0, 0.6, 0], 0.16, 0.12, 0.16, FEU, { r: 0.05, ...feu })
  f.bloc([-0.88, 1.06, 0], 0.86, 0.34, 0.62, '#4f5663', { r: 0.04, haut: 0.5 }).bloc([-0.88, 1.36, -0.06], 0.3, 0.9 + n * 0.02, 0.3, '#5f564e', { r: 0.03 }).bloc([-0.88, 2.2 + n * 0.02, -0.06], 0.38, 0.09, 0.38, PIERRE, { r: 0.02 }); f.fumees.push([-0.88, 2.35, -0.06]); for (const x of [-1.24, -0.52]) f.bloc([x, 0.5, 0.26], 0.06, 0.62, 0.06, '#3b3843', { r: 0.01 })
  const v: Vie = { mode: 2, pivot: [0.08, 0, 0.75] }
  f.cyl([0.08, 0.08, 0.75], 0.22, 0.2, 0.3, BRUN, { seg: 9 }).bloc([0.08, 0.38, 0.75], 0.26, 0.12, 0.22, '#4a4752', { r: 0.02 }).bloc([0.08, 0.48, 0.75], 0.68, 0.14, 0.28, '#6b6875', { r: 0.03 }).bloc([0.02, 0.62, 0.75], 0.24, 0.05, 0.1, BRAISE, { r: 0.01, ...feu })
  f.bloc([0.08, 0.82, 0.75], 0.3, 0.18, 0.19, '#9a98a4', { r: 0.03, vie: v }).bloc([0.42, 0.87, 0.75], 0.58, 0.07, 0.07, BOIS2, { r: 0.02, vie: v })
  // Kettlebell géante : l'enseigne
  const c = n > 4 ? '#c9571a' : '#45424d', k = n > 4 ? { lueur: 0.35 } : {}
  f.boule([1.02, 0.5, 0.5], 0.38, c, { seg: 11, ...k }).tore([1.02, 0.88, 0.5], 0.23, 0.075, c, { arc: Math.PI, seg: 9, ry: 0.7, ...k }).cyl([1.02, 0.08, 0.5], 0.26, 0.2, 0.08, c, { seg: 10, ...k }).cyl([1.02, 0.5, 0.86], 0.17, 0.17, 0.03, '#e8ebef', { rx: Math.PI / 2, seg: 10, r: 0.01 })
  for (let i = 0; i < Math.min(4, n); i++) f.disque([-0.5, 0.14 + i * 0.11, 1.12], 0.25, 0.1, ['#4a4752', '#d8492f', '#3b7fd0', OR][i]!, 'y')
  f.cyl([-1.12, 0.08, 1.02], 0.22, 0.24, 0.36, BOIS, { seg: 10 }).cyl([-1.12, 0.36, 1.02], 0.2, 0.2, 0.05, '#5aa6d8', { seg: 10, r: 0.01 })
  mat(f, 1.25, 0.08, -1.2, '#ff7a1c', n)
}
export function menuiserie(f: Forge, n: number) {
  const h = 1.12 + n * 0.05, mur = n > 4 ? '#456392' : '#d9a868'
  cour(f, 3, 'planches')
  f.bloc([-0.25, 0.08, -0.45], 2.05, h, 1.7, mur, { r: 0.05 })
  for (let k = 0; k < 5; k++) f.bloc([-1.05 + k * 0.4, 0.09, 0.41], 0.03, h, 0.02, '#a87b4e', { r: 0.005 })
  toit(f, [-0.25, h + 0.06, -0.45], 2.4, 0.66, 2.1, '#3f8a86', '#58aaa5')
  f.bloc([-0.75, 0.08, 0.42], 0.78, 0.86, 0.05, '#6b4a30', { r: 0.02 }).bloc([-0.75, 0.1, 0.4], 0.64, 0.76, 0.07, '#ffcf8a', { r: 0.02, ...vitre }); fenetre(f, 0.3, 0.5, 0.4, 0.5, 0.4, 'z', BRUN); fenetre(f, 0.79, 0.5, -0.5, 0.5, 0.4, 'x', BRUN)
  // Scie géante sur le toit
  const y = h + 0.66
  f.bloc([-0.35, y, 0.18], 1.35, 0.34, 0.05, '#dfe6ec', { r: 0.01, rz: 0.12 }).bloc([0.55, y + 0.02, 0.18], 0.36, 0.44, 0.1, '#b0553f', { r: 0.07, rz: 0.12 })
  for (let k = 0; k < 7; k++) f.pointe([-0.92 + k * 0.18, y + 0.02 + k * 0.02, 0.18], 0.07, -0.12, '#dfe6ec', { seg: 4 })
  // Établi, box de saut empilées
  f.bloc([0.1, 0.08, 1.02], 1.05, 0.42, 0.46, BRUN, { r: 0.03 }).bloc([0.1, 0.49, 1.02], 1.18, 0.08, 0.56, BOIS2, { r: 0.02 }).bloc([-0.1, 0.57, 1.0], 0.62, 0.05, 0.2, '#e6c48c', { r: 0.01, ry: 0.2 }).bloc([0.46, 0.57, 1.05], 0.24, 0.13, 0.12, '#4f7a9a', { r: 0.02 })
  const box = (x: number, yy: number, z: number, s: number) => f.bloc([x, yy, z], s, s * 0.82, s, '#e0b27a', { r: 0.02 }).bloc([x, yy + s * 0.3, z + s * 0.48], s * 0.4, s * 0.16, 0.04, BRUN, { r: 0.02 })
  box(1.12, 0.08, 0.72, 0.56); box(1.14, 0.08, 0.1, 0.48); if (n > 1) box(1.12, 0.54, 0.7, 0.44); if (n > 3) box(1.13, 0.9, 0.7, 0.34)
  f.boule([-1.15, 0.08, 1.05], 0.26, '#e6c48c', { seg: 7, sy: 0.6, moitie: true })
  if (n > 2) cheminee(f, -0.95, h + 0.25, -0.9, 0.7, '#8a8792')
  mat(f, 1.22, 0.08, -1.2, '#3f8a86', n)
}
export function couture(f: Forge, n: number) {
  const h = 1.1 + n * 0.05, mur = n > 4 ? '#456392' : '#f2dfe6', rose = '#d9739a'
  cour(f, 3, 'paves')
  f.bloc([-0.25, 0.08, -0.45], 2.05, h, 1.7, mur, { r: 0.06 }).bloc([-0.25, 0.08, -0.45], 2.1, 0.2, 1.75, '#b9869c', { r: 0.03 })
  toit(f, [-0.25, h + 0.06, -0.45], 2.4, 0.66, 2.1, '#8d5cb0', '#a97acb')
  porte(f, -0.85, 0.4, 0.4, 0.78, '#8d5cb0'); f.bloc([0.12, 0.36, 0.42], 0.92, 0.6, 0.06, BLANC, { r: 0.02 }).bloc([0.12, 0.41, 0.44], 0.82, 0.5, 0.06, VERRE, { r: 0.01, ...vitre }).bloc([-0.06, 0.42, 0.47], 0.2, 0.3, 0.05, '#d8492f', { r: 0.03 }).bloc([0.32, 0.42, 0.47], 0.2, 0.3, 0.05, '#3b7fd0', { r: 0.03 })
  fenetre(f, 0.79, 0.5, -0.5, 0.5, 0.4, 'x')
  // Bobine et aiguille géantes
  const y = h + 0.6, b = n > 4 ? BRAISE : rose
  f.cyl([-0.35, y, -0.25], 0.36, 0.36, 0.09, BOIS2, { seg: 12, r: 0.02 }).cyl([-0.35, y + 0.09, -0.25], 0.27, 0.27, 0.46, b, { seg: 12, r: 0.02, ...(n > 4 ? { lueur: 0.55 } : {}) }).cyl([-0.35, y + 0.54, -0.25], 0.36, 0.36, 0.09, BOIS2, { seg: 12, r: 0.02 })
  for (let k = 0; k < 3; k++) f.tore([-0.35, y + 0.18 + k * 0.12, -0.25], 0.275, 0.02, '#f0a3c0', { rx: Math.PI / 2, seg: 10 })
  f.bloc([0.28, y - 0.1, 0.02], 0.055, 1.05, 0.055, '#e8edf2', { r: 0.02, rz: -0.5 }).tore([0.8, y + 0.86, 0.02], 0.07, 0.022, '#e8edf2', { seg: 7 })
  // Corde à linge : débardeurs et serviettes au vent
  for (const x of [-1.2, 1.22]) f.bloc([x, 0.08, 1.12], 0.07, 0.86, 0.07, BRUN, { r: 0.02 })
  f.bloc([0.01, 0.88, 1.12], 2.42, 0.02, 0.02, BLANC, { r: 0.005 })
  ;['#d8492f', BLANC, '#3b7fd0', OR, '#3fa56f'].slice(0, 2 + Math.min(3, n)).forEach((c, k) => { const x = -0.92 + k * 0.46; f.bloc([x, 0.52, 1.12], k % 2 ? 0.34 : 0.28, 0.35, 0.03, c, { r: 0.01 }); if (k % 2 === 0) for (const s of [-1, 1]) f.bloc([x + s * 0.08, 0.84, 1.12], 0.05, 0.06, 0.03, c, { r: 0.01 }) })
  f.bloc([1.12, 0.08, 0.5], 0.44, 0.2, 0.36, '#e9d9b8', { r: 0.06 }).boule([1.05, 0.3, 0.48], 0.12, '#5fa3c9', { seg: 7 }).boule([1.22, 0.3, 0.52], 0.11, rose, { seg: 7 })
  mat(f, 1.22, 0.08, -1.2, '#8d5cb0', n)
}

/* Commerce */
export function boutique(f: Forge, n: number) {
  const h = 1.2 + n * 0.06, mur = n > 4 ? '#456392' : n > 2 ? '#f0e4cf' : '#f3d9a6', c = '#2f7fc4'
  cour(f, 3, 'paves')
  f.bloc([-0.05, 0.08, -0.35], 2.4, h, 1.75, mur, { r: 0.06 }).bloc([-0.05, 0.08, -0.35], 2.46, 0.26, 1.81, n > 4 ? '#2c4468' : '#7d5a40', { r: 0.03 })
  f.bloc([-0.05, h + 0.06, -0.35], 2.6, 0.13, 1.95, BLANC, { r: 0.04 }).bloc([-0.05, h + 0.17, -0.35], 2.36, 0.14, 1.7, n > 4 ? '#35507a' : '#8a94a3', { r: 0.04 })
  // Vitrine garnie, porte, auvent rayé
  f.bloc([-0.38, 0.32, 0.53], 1.36, 0.66, 0.06, BLANC, { r: 0.02 }).bloc([-0.38, 0.37, 0.55], 1.26, 0.56, 0.06, VERRE, { r: 0.01, ...vitre })
  for (const [x, col, hh] of [[-0.82, '#3fcf95', 0.24], [-0.55, '#4a4752', 0.17], [-0.28, '#f0a030', 0.2], [0, '#d8492f', 0.26]] as const) f.bloc([x, 0.39, 0.6], 0.17, hh, 0.05, col, { r: 0.03 })
  porte(f, 0.72, 0.52, 0.44, 0.84, c)
  for (let k = 0; k < 7; k++) f.bloc([-1.1 + k * 0.35, h * 0.86, 0.72], 0.35, 0.06, 0.52, k % 2 ? BLANC : c, { r: 0.015, rx: 0.42 })
  // Enseigne : un haltère, éclairé la nuit
  f.bloc([-0.05, h + 0.3, 0.32], 1.7, 0.5, 0.12, n > 4 ? '#2c4468' : c, { r: 0.06 }).barre([-0.05, h + 0.55, 0.42], 1.05, 0.17, n > 4 ? BRAISE : '#ffd97a', 2, { lueur: n > 4 ? 1 : 2 }, n > 4 ? BRAISE : '#ffe9b0')
  fenetre(f, 1.17, 0.5, -0.45, 0.6, 0.42, 'x')
  caisseDe(f, -1.02, 0.08, 1.12, 0.42, '#ffd23f'); caisseDe(f, -0.5, 0.08, 1.14, 0.42, '#f6efe2', 0.065)
  if (n > 1) caisseDe(f, 0.02, 0.08, 1.14, 0.42, '#d8492f')
  if (n > 2) f.bloc([1.18, 0.08, 1.08], 0.3, 0.26, 0.3, '#a5593f', { r: 0.04 }).boule([1.18, 0.5, 1.08], 0.22, '#4f9a58', { seg: 7 })
  if (n < 4) f.bloc([0.55, h + 0.29, -0.55], 0.5, 0.2, 0.42, '#c3ced9', { r: 0.03 }).cyl([0.55, h + 0.48, -0.55], 0.15, 0.15, 0.04, '#6b7482', { seg: 9, r: 0.01 }).bloc([-0.55, h + 0.29, -0.6], 0.62, 0.1, 0.5, BLANC, { r: 0.02 }).bloc([-0.55, h + 0.34, -0.6], 0.5, 0.08, 0.38, VERRE, { r: 0.01, ...vitre })
  if (n > 3) { f.bloc([-0.05, h + 0.3, -0.7], 1.3, 0.62, 0.8, mur, { r: 0.05 }).bloc([-0.05, h + 0.9, -0.7], 1.44, 0.1, 0.94, BLANC, { r: 0.03 }); fenetre(f, -0.35, h + 0.42, -0.29, 0.34, 0.3, 'z'); fenetre(f, 0.25, h + 0.42, -0.29, 0.34, 0.3, 'z') }
  mat(f, -1.05, h + 0.28, -1.02, c, n)
}
export function quai(f: Forge, n: number) {
  const h = 1.25 + n * 0.05, c = '#e08a2e', acier = n > 4 ? '#456392' : n > 2 ? '#7d8894' : BOIS
  cour(f, 3, 'planches')
  f.bloc([-0.45, 0.08, -0.55], 1.9, 0.32, 1.65, '#8a7f73', { r: 0.04 }).bloc([-0.45, 0.38, -0.55], 1.96, 0.05, 1.71, '#a89f93', { r: 0.02 })
  for (let k = 0; k < 6; k++) f.bloc([-1.24 + k * 0.32, 0.22, 0.285], 0.16, 0.13, 0.03, k % 2 ? NOIR : OR, { r: 0.005 })
  // Hangar ouvert
  for (const [x, z] of [[-1.3, -1.28], [0.4, -1.28], [-1.3, 0.12], [0.4, 0.12]] as const) f.bloc([x, 0.4, z], 0.13, h, 0.13, acier, { r: 0.02 })
  f.bloc([-0.45, 0.42, -1.3], 1.8, h * 0.8, 0.08, n > 2 ? '#c3ced9' : BOIS2, { r: 0.02 })
  toit(f, [-0.43, h + 0.38, -0.58], 2.1, 0.4, 1.85, c, '#f2a552', false, 2)
  // Colis prêts à partir : plus le quai est grand, plus il y en a
  const colis: [number, number, number, number, string][] = [[-1, 0.43, -0.85, 0.46, '#c98f55'], [-0.45, 0.43, -0.95, 0.4, '#d9a868'], [-0.95, 0.43, -0.25, 0.4, '#d9a868'], [0.05, 0.43, -0.9, 0.46, '#c98f55'], [-0.98, 0.8, -0.82, 0.34, '#e0b27a'], [0.05, 0.8, -0.9, 0.34, '#e0b27a']]
  for (const [x, y, z, s, k] of colis.slice(0, Math.min(6, n + 1))) f.bloc([x, y, z], s, s * 0.78, s, k, { r: 0.02 }).bloc([x, y, z], s * 0.16, s * 0.79, s * 1.01, '#efe3cc', { r: 0.005 })
  // Triporteur garé, avec sa caisse
  f.bloc([1.02, 0.3, 0.5], 0.62, 0.42, 0.66, c, { r: 0.04 }).bloc([1.02, 0.7, 0.5], 0.68, 0.05, 0.72, BLANC, { r: 0.02 }).bloc([1.02, 0.3, -0.12], 0.06, 0.06, 0.9, NOIR, { r: 0.02 }).bloc([1.02, 0.36, -0.42], 0.05, 0.36, 0.05, NOIR, { r: 0.01 }).bloc([1.02, 0.7, -0.44], 0.2, 0.07, 0.26, BRUN, { r: 0.03 }).bloc([1.02, 0.74, -0.02], 0.5, 0.05, 0.05, NOIR, { r: 0.01 })
  for (const [x, z, r] of [[0.68, 0.55, 0.22], [1.36, 0.55, 0.22], [1.02, -0.62, 0.24]] as const) f.cyl([x - 0.03, r + 0.06, z], r, r, 0.06, NOIR, { rz: -Math.PI / 2, seg: 11, r: 0.01 }).cyl([x - 0.035, r + 0.06, z], r * 0.55, r * 0.55, 0.075, ACIER, { rz: -Math.PI / 2, seg: 8, r: 0.01 })
  // Potence et sa charge, à partir du niveau 3
  if (n > 2) f.bloc([-1.18, 0.08, 1.05], 0.16, 1.75, 0.16, acier, { r: 0.03 }).bloc([-0.72, 1.76, 1.05], 1.15, 0.12, 0.13, acier, { r: 0.02 }).bloc([-0.32, 1.1, 1.05], 0.02, 0.66, 0.02, NOIR, { r: 0.005 }).bloc([-0.32, 0.78, 1.05], 0.38, 0.34, 0.38, '#d9a868', { r: 0.02, vie: { mode: 2, pivot: [-0.32, 0, 1.05] } })
  else caisse(f, -0.9, 0.08, 0.98, 0.42)
  f.bloc([0.15, 0.08, 1.12], 0.42, 0.1, 0.42, BOIS, { r: 0.02 }); if (n > 3) caisse(f, 0.15, 0.18, 1.12, 0.36)
  mat(f, 1.25, 0.08, -1.22, c, n)
}
export function marche(f: Forge, n: number) {
  cour(f, 3, 'paves')
  const etal = (x: number, z: number, c: string, l: readonly string[], ry = false) => {
    const L = ry ? 0.72 : 1.12, P = ry ? 1.12 : 0.72, H = 1.2
    f.bloc([x, 0.08, z], L, 0.4, P, BOIS, { r: 0.03 }).bloc([x, 0.46, z], L + 0.08, 0.07, P + 0.08, BOIS2, { r: 0.02 })
    l.forEach((k, i) => { const t = (i + 0.5) / l.length - 0.5; for (let j = 0; j < 4; j++) f.grain([x + (ry ? (j % 2) * 0.24 - 0.12 : t * L + (j % 2) * 0.12 - 0.06), 0.56, z + (ry ? t * P + (j > 1 ? 0.06 : -0.06) : (j > 1 ? 0.12 : -0.12))], 0.08, k) })
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) f.bloc([x + a * (L / 2 - 0.03), 0.46, z + b * (P / 2 - 0.03)], 0.05, H - 0.4, 0.05, BLANC, { r: 0.01 })
    // Toile rayée
    const m = ry ? 5 : 5
    for (let k = 0; k < m; k++) { const t = ((k + 0.5) / m - 0.5) * ((ry ? P : L) + 0.2); for (const s of [-1, 1]) f.bloc(ry ? [x + s * 0.22, H + 0.09, z + t] : [x + t, H + 0.09, z + s * 0.22], ry ? 0.5 : (L + 0.2) / m, 0.05, ry ? (P + 0.2) / m : 0.5, k % 2 ? BLANC : c, { r: 0.01, ...(ry ? { rz: -s * 0.42 } : { rx: s * 0.42 }) }) }
  }
  etal(-0.72, -0.85, '#d8492f', ['#ffd23f', '#f0a030', '#d8492f'])
  etal(0.92, -0.35, '#3fa56f', ['#fffdf8', '#e6c48c', '#8a9a4a'], true)
  if (n > 1) etal(-0.78, 0.72, '#2f7fc4', ['#4a4752', '#d8492f', '#3b7fd0'])
  else { caisseDe(f, -0.95, 0.08, 0.7, 0.46, '#d8492f'); caisseDe(f, -0.4, 0.08, 0.8, 0.46, '#ffd23f') }
  // Balance du marché : une barre, forcément
  f.bloc([0.62, 0.08, 0.98], 0.34, 0.07, 0.34, NOIR, { r: 0.02 }).bloc([0.62, 0.12, 0.98], 0.06, 0.72, 0.06, OR, { r: 0.02 }).bloc([0.62, 0.82, 0.98], 0.86, 0.05, 0.05, OR, { r: 0.01 })
  for (const s of [-1, 1]) f.bloc([0.62 + s * 0.4, 0.5, 0.98], 0.015, 0.33, 0.015, NOIR, { r: 0.004 }).cyl([0.62 + s * 0.4, 0.47, 0.98], 0.1, 0.17, 0.05, OR, { seg: 9, r: 0.01 })
  if (n > 2) { for (const [x, z] of [[-1.35, 1.32], [1.35, 1.32], [1.35, -1.32]] as const) f.bloc([x, 0.05, z], 0.07, 1.62, 0.07, BRUN, { r: 0.02 }); const coul = ['#d8492f', OR, '#3fa56f', '#2f7fc4', '#d9739a']; for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8; f.pointe([-1.35 + t * 2.7, 1.62 - Math.sin(t * Math.PI) * 0.22, 1.32], 0.09, -0.17, coul[k % 5]!, { seg: 3 }).pointe([1.35, 1.62 - Math.sin(t * Math.PI) * 0.22, 1.32 - t * 2.64], 0.09, -0.17, coul[(k + 2) % 5]!, { seg: 3 }) } }
  if (n > 4) for (const [x, z] of [[-1.35, 1.32], [1.35, 1.32], [1.35, -1.32]] as const) f.boule([x, 1.72, z], 0.1, FEU, { seg: 7, lueur: 2 })
  mat(f, -1.28, 0.08, -1.28, '#d8492f', n)
}

/* La vie du village */
const TOITS = [['#c9543a', '#e0734f'], ['#4f7fae', '#6f9fcb'], ['#5a8f5c', '#7aae7a'], ['#b0823a', '#cfa254'], ['#8a5a8f', '#a878ac']] as const
const MURS = ['#f3e3c6', '#e8eef0', '#f5dcc0', '#dfe8d2', '#f0dbe0'] as const
/** Maison : cabane, chalet, cottage, étage, balcon, puis toit-terrasse avec sa barre de traction. Cinq couleurs, selon la maison. */
export function maison(f: Forge, n: number, _plein: number, variante = 0) {
  const [t1, t2] = TOITS[variante % 5]!, mur = MURS[(variante * 2 + 1) % 5]!
  f.bloc([0, 0, 0], 1.86, 0.07, 1.86, n > 2 ? '#a89f93' : '#8f9a4c', { r: 0.12 })
  if (n === 1) {
    f.bloc([-0.1, 0.06, -0.15], 1.25, 0.72, 1.15, BOIS2, { r: 0.04 })
    for (let k = 0; k < 4; k++) f.bloc([-0.1, 0.14 + k * 0.17, -0.15], 1.29, 0.03, 1.19, BOIS, { r: 0.01 })
    toit(f, [-0.1, 0.76, -0.15], 1.55, 0.5, 1.5, t1, t2); porte(f, -0.32, 0.43, 0.32, 0.56, t1, BLANC, 0.07); fenetre(f, 0.2, 0.3, 0.42, 0.28, 0.26, 'z')
    f.bloc([0.72, 0.06, 0.6], 0.3, 0.16, 0.22, BRUN, { r: 0.03 }); fleur(f, 0.68, 0.2, 0.6, '#ff7a9a', 0.12); fleur(f, 0.78, 0.2, 0.62, OR, 0.14)
    return
  }
  if (n < 4) {
    const h = n === 2 ? 0.82 : 0.92
    f.bloc([-0.08, 0.06, -0.14], 1.42, h, 1.28, mur, { r: 0.05 }).bloc([-0.08, 0.06, -0.14], 1.47, 0.18, 1.33, PIERRE, { r: 0.03 })
    toit(f, [-0.08, h + 0.04, -0.14], 1.72, 0.58, 1.66, t1, t2); cheminee(f, -0.5, h + 0.3, -0.35, 0.5)
    porte(f, -0.36, 0.5, 0.34, 0.6, t1, BLANC, 0.07); fenetre(f, 0.24, 0.34, 0.5, 0.34, 0.3, 'z'); fenetre(f, 0.63, 0.34, -0.15, 0.36, 0.3, 'x')
    for (const x of [0.1, 0.24, 0.38]) fleur(f, x, 0.26, 0.62, x > 0.2 ? '#ff7a9a' : OR, 0.09)
    if (n > 2) f.bloc([-0.36, 0.74, 0.62], 0.62, 0.05, 0.34, t2, { r: 0.02, rx: 0.3 }).bloc([0.72, 0.06, 0.72], 0.1, 0.4, 0.1, BOIS2, { r: 0.02 }).bloc([0.72, 0.42, 0.72], 0.2, 0.16, 0.26, t1, { r: 0.04 })
    buissonnet(f, 0.76, 0.05, 0.3, 0.17); if (n > 2) buissonnet(f, -0.82, 0.05, 0.68, 0.15, '#7f9a4a')
    return
  }
  const h = 1.42 + (n - 4) * 0.08, sombre = n > 5
  f.bloc([-0.05, 0.06, -0.12], 1.5, h, 1.36, sombre ? '#456392' : mur, { r: 0.05 }).bloc([-0.05, 0.06, -0.12], 1.55, 0.2, 1.41, PIERRE, { r: 0.03 }).bloc([-0.05, 0.76, -0.12], 1.56, 0.07, 1.42, t2, { r: 0.02 })
  porte(f, -0.38, 0.58, 0.36, 0.6, t1, BLANC, 0.07); fenetre(f, 0.26, 0.28, 0.58, 0.36, 0.32, 'z'); fenetre(f, 0.7, 0.28, -0.15, 0.4, 0.32, 'x')
  fenetre(f, -0.38, 0.95, 0.57, 0.3, 0.32, 'z'); fenetre(f, 0.28, 0.95, 0.57, 0.3, 0.32, 'z'); fenetre(f, 0.7, 0.95, -0.15, 0.4, 0.32, 'x')
  if (n > 4) { f.bloc([-0.05, 0.84, 0.72], 1.1, 0.06, 0.34, BLANC, { r: 0.02 }); for (let k = 0; k < 6; k++) f.bloc([-0.55 + k * 0.2, 0.88, 0.86], 0.03, 0.2, 0.03, BLANC, { r: 0.005 }); f.bloc([-0.05, 1.06, 0.86], 1.08, 0.04, 0.05, BLANC, { r: 0.01 }) }
  if (!sombre) { toit(f, [-0.05, h + 0.04, -0.12], 1.8, 0.6, 1.72, t1, t2); cheminee(f, -0.5, h + 0.3, -0.35, 0.52); if (n > 4) f.bloc([0.3, h + 0.16, 0.42], 0.4, 0.34, 0.4, mur, { r: 0.03 }).bloc([0.3, h + 0.21, 0.6], 0.26, 0.24, 0.06, VERRE, { r: 0.01, ...vitre }).bloc([0.3, h + 0.48, 0.44], 0.5, 0.06, 0.5, t2, { r: 0.02 }) } else {
    f.bloc([-0.05, h + 0.04, -0.12], 1.66, 0.12, 1.52, t1, { r: 0.04 }).bloc([-0.05, h + 0.14, -0.12], 1.5, 0.05, 1.36, '#8f9a4c', { r: 0.02 })
    for (const x of [-0.6, 0.2]) f.bloc([x, h + 0.16, -0.45], 0.06, 0.66, 0.06, ACIER, { r: 0.01 }); f.bloc([-0.2, h + 0.8, -0.45], 0.88, 0.06, 0.06, BRAISE, { r: 0.02, ...feu })
    f.bloc([0.42, h + 0.18, 0.22], 0.36, 0.12, 0.7, '#d8492f', { r: 0.04 }); buissonnet(f, -0.55, h + 0.18, 0.35, 0.17); buissonnet(f, -0.25, h + 0.18, 0.4, 0.13, '#7f9a4a')
  }
  buissonnet(f, 0.8, 0.05, 0.5, 0.15); buissonnet(f, -0.84, 0.05, 0.74, 0.14, '#7f9a4a')
}
export function fontaine(f: Forge, n: number) {
  const p = n > 2 ? '#d9d2c6' : '#b3a99c'
  f.cyl([0, 0, 0], 0.92, 0.9, 0.12, '#8d8378', { seg: 16, r: 0.03 }).cyl([0, 0.08, 0], 0.8, 0.82, 0.3, p, { seg: 16, r: 0.05 }).cyl([0, 0.34, 0], 0.68, 0.68, 0.06, '#4fb3dd', { seg: 16, r: 0.01, lueur: 0.25 })
  f.cyl([0, 0.3, 0], 0.17, 0.12, 0.62 + n * 0.06, p, { seg: 10 }).cyl([0, 0.82 + n * 0.06, 0], 0.16, 0.42, 0.16, p, { seg: 14, r: 0.03 }).cyl([0, 0.95 + n * 0.06, 0], 0.34, 0.34, 0.05, '#4fb3dd', { seg: 14, r: 0.01, lueur: 0.25 })
  const y = 1.0 + n * 0.06
  if (n === 1) f.boule([0, y + 0.12, 0], 0.13, OR, { seg: 8 })
  if (n > 1) f.cyl([0, y, 0], 0.09, 0.07, 0.24, p, { seg: 8 }).barre([0, y + 0.36, 0], 0.72, 0.17, OR, 2, {}, '#ffe49a')
  if (n > 2) for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 2 + Math.PI / 4; f.boule([Math.cos(t) * 0.74, 0.44, Math.sin(t) * 0.74], 0.08, FEU, { seg: 6, lueur: 2 }) }
}
export function sauna(f: Forge, n: number) {
  cour(f, 3, 'planches')
  // Un tonneau de bois couché, porte vitrée
  const R = 0.78
  f.cyl([-1.15, 0.86, -0.45], R, R, 1.9, '#c08a55', { rz: -Math.PI / 2, seg: 16, r: 0.03 })
  for (const x of [-0.95, -0.2, 0.55]) f.cyl([x - 0.04, 0.86, -0.45], R + 0.03, R + 0.03, 0.08, '#4a4752', { rz: -Math.PI / 2, seg: 16, r: 0.005 })
  f.cyl([0.74, 0.86, -0.45], R - 0.08, R - 0.08, 0.05, '#a9713f', { rz: -Math.PI / 2, seg: 16, r: 0.01 }).bloc([0.8, 0.28, -0.45], 0.05, 0.98, 0.5, BRUN, { r: 0.02 }).bloc([0.82, 0.36, -0.45], 0.05, 0.78, 0.36, '#ffcf8a', { r: 0.02, ...vitre })
  for (const x of [-0.85, 0.4]) f.bloc([x, 0.08, -0.45], 0.2, 0.22, 1.3, BRUN, { r: 0.03 })
  f.cyl([-0.65, 1.55, -0.45], 0.09, 0.09, 0.55, NOIR, { seg: 8 }).cyl([-0.65, 2.05, -0.45], 0.15, 0.06, 0.12, NOIR, { seg: 8 }); f.fumees.push([-0.65, 2.2, -0.45])
  // Bain froid et serviettes
  f.cyl([0.5, 0.08, 0.92], 0.42, 0.44, 0.42, BOIS, { seg: 12, r: 0.03 }).cyl([0.5, 0.46, 0.92], 0.36, 0.36, 0.05, '#8fdcf5', { seg: 12, r: 0.01, lueur: 0.3 })
  f.bloc([-0.65, 0.08, 0.95], 0.95, 0.24, 0.36, BOIS2, { r: 0.03 }).bloc([-0.9, 0.32, 0.95], 0.34, 0.1, 0.26, BLANC, { r: 0.03 }).bloc([-0.9, 0.41, 0.95], 0.32, 0.09, 0.25, '#5fa3c9', { r: 0.03 })
  if (n > 1) f.cyl([1.12, 0.08, -1], 0.24, 0.24, 0.3, PIERRE, { seg: 9 }).boule([1.12, 0.42, -1], 0.17, '#6b6560', { seg: 7 }).boule([1.02, 0.44, -0.92], 0.12, '#8a837c', { seg: 6 })
  if (n > 2) for (const x of [-1.28, 1.28]) f.bloc([x, 0.08, 1.28], 0.08, 0.9, 0.08, BRUN, { r: 0.02 }).bloc([x, 0.92, 1.28], 0.2, 0.26, 0.2, FEU, { r: 0.05, lueur: 2 })
}
export function kiosque(f: Forge, n: number) {
  const c = ['#3f8a86', '#b0452f', '#6a4a9a'][n - 1]!
  f.cyl([0, 0, 0], 1.34, 1.3, 0.12, '#a89f93', { seg: 8, r: 0.03 }).cyl([0, 0.1, 0], 1.12, 1.1, 0.24, '#e9ddc8', { seg: 8, r: 0.03 }).cyl([0, 0.33, 0], 1.04, 1.04, 0.04, BOIS2, { seg: 8, r: 0.01 })
  for (let k = 0; k < 8; k++) { const t = ((k + 0.5) / 8) * Math.PI * 2, x = Math.cos(t), z = Math.sin(t); f.bloc([x * 0.98, 0.34, z * 0.98], 0.08, 1.16, 0.08, BLANC, { r: 0.02, ry: -t }); if (k !== 1) f.bloc([Math.cos(t + 0.39) * 0.92, 0.58, Math.sin(t + 0.39) * 0.92], 0.05, 0.05, 0.74, BLANC, { r: 0.01, ry: -t - 0.39 }) }
  f.cyl([0, 1.46, 0], 1.26, 1.22, 0.1, BLANC, { seg: 8, r: 0.02 }).cyl([0, 1.55, 0], 1.24, 0.3, 0.62, c, { seg: 8, r: 0.02 }).cyl([0, 2.15, 0], 0.26, 0.2, 0.16, BLANC, { seg: 8, r: 0.02 }).pointe([0, 2.3, 0], 0.28, 0.34, c, { seg: 8 }).boule([0, 2.66, 0], 0.07, OR, { seg: 6 })
  // La sono du coin
  f.bloc([-0.35, 0.36, -0.35], 0.42, 0.62, 0.36, NOIR, { r: 0.05 }).cyl([-0.35, 0.56, -0.16], 0.15, 0.1, 0.05, BRAISE, { rx: Math.PI / 2, seg: 10, lueur: 0.6, vie: { mode: 3, pivot: [-0.35, 0.56, -0.14] } }).cyl([-0.35, 0.84, -0.16], 0.08, 0.05, 0.04, ACIER, { rx: Math.PI / 2, seg: 8 })
  if (n > 1) f.cyl([0.3, 0.36, 0.1], 0.18, 0.18, 0.3, '#d8492f', { seg: 10 }).cyl([0.3, 0.64, 0.1], 0.19, 0.19, 0.04, BLANC, { seg: 10, r: 0.01 })
  if (n > 2) for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; f.boule([Math.cos(t) * 1.16, 1.4, Math.sin(t) * 1.16], 0.07, FEU, { seg: 6, lueur: 2 }) }
}
export function parc(f: Forge, n: number) {
  f.bloc([0, 0, 0], 2.86, 0.08, 2.86, HERBE, { r: 0.16 }).bloc([0.35, 0.05, 0.3], 0.62, 0.05, 2.1, '#cdb48a', { r: 0.03, ry: 0.5 })
  // Barres de rue
  for (const [x, z] of [[-1.05, -1.05], [0.15, -1.05]] as const) f.cyl([x, 0.06, z], 0.045, 0.045, 1.35, '#d8492f', { seg: 7 }); f.cyl([-1.12, 1.34, -1.05], 0.04, 0.04, 1.34, ACIER, { rz: -Math.PI / 2, seg: 7 })
  for (const s of [-0.62, -0.3]) f.bloc([s, 0.86, -1.05], 0.025, 0.5, 0.025, BRUN, { r: 0.005 }).tore([s, 0.78, -1.05], 0.1, 0.025, BOIS2, { seg: 9 })
  // Mare et canard
  f.cyl([-0.72, 0.05, 0.62], 0.56, 0.54, 0.06, '#c9bca6', { seg: 13, r: 0.02 }).cyl([-0.72, 0.08, 0.62], 0.46, 0.46, 0.05, '#4fb3dd', { seg: 13, r: 0.01, lueur: 0.2 })
  const v: Vie = { mode: 4, pivot: [-0.72, 0, 0.62] }
  f.boule([-0.5, 0.18, 0.62], 0.1, '#ffd23f', { seg: 7, sy: 0.8, vie: v }).boule([-0.5, 0.29, 0.7], 0.06, '#ffd23f', { seg: 6, vie: v }).bloc([-0.5, 0.27, 0.78], 0.04, 0.025, 0.06, '#f0702a', { r: 0.005, vie: v })
  arbre(f, [0.98, 0.05, -0.85], 0.62, 0); buissonnet(f, 0.4, 0.05, -0.62, 0.2); buissonnet(f, 1.15, 0.05, 0.1, 0.18, '#7f9a4a')
  f.bloc([0.98, 0.18, 0.85], 0.34, 0.06, 0.86, BOIS2, { r: 0.02 }).bloc([1.13, 0.26, 0.85], 0.06, 0.24, 0.86, BOIS2, { r: 0.02 }); for (const z of [0.55, 1.15]) f.bloc([0.98, 0.06, z], 0.28, 0.13, 0.06, NOIR, { r: 0.01 })
  if (n > 1) { arbre(f, [-1.05, 0.05, -0.35], 0.5, 1); for (const [x, z, c] of [[0.1, 1.15, '#ff7a9a'], [0.28, 1.22, OR], [-0.05, 1.24, '#a878ac'], [0.18, 1.0, BLANC]] as const) fleur(f, x, 0.07, z, c, 0.18) }
  if (n > 2) f.bloc([0.5, 0.06, -0.05], 0.08, 0.7, 0.08, OR, { r: 0.02 }).bloc([0.5, 0.74, -0.05], 0.44, 0.3, 0.06, '#3f5a48', { r: 0.03 }).cyl([0.72, 0.07, -1.2], 0.05, 0.04, 1.2, NOIR, { seg: 6 }).boule([0.72, 1.34, -1.2], 0.13, FEU, { seg: 7, lueur: 2 })
}
export function piscine(f: Forge, n: number) {
  cour(f, 3, 'paves', '#d9d2c6')
  // Le bassin, ses lignes d'eau et son échelle
  f.bloc([-0.12, 0.07, 0.12], 2.3, 0.1, 1.9, BLANC, { r: 0.08 }).bloc([-0.12, 0.12, 0.12], 2.06, 0.06, 1.66, '#45b7e6', { r: 0.05, lueur: 0.3 })
  for (const z of [-0.28, 0.12, 0.52]) for (let k = 0; k < 7; k++) f.boule([-1 + k * 0.29, 0.19, z], 0.045, k % 2 ? '#d8492f' : BLANC, { seg: 5 })
  for (const s of [-0.12, 0.12]) f.tore([1.02, 0.18, 0.6 + s], 0.14, 0.025, ACIER, { arc: Math.PI, seg: 7 })
  // Plongeoir
  f.bloc([-1.18, 0.08, -1.02], 0.3, 0.72, 0.34, '#3b7fd0', { r: 0.04 }).bloc([-0.86, 0.8, -1.02], 1, 0.06, 0.26, BLANC, { r: 0.02 }); for (const y of [0.2, 0.38, 0.56]) f.bloc([-1.36, y, -1.02], 0.06, 0.04, 0.3, ACIER, { r: 0.01 })
  // Bouée et nageur au bonnet orange
  const v: Vie = { mode: 4, pivot: [-0.2, 0, 0.32] }
  f.tore([0.4, 0.22, 0.32], 0.17, 0.065, '#ff8a3d', { rx: Math.PI / 2, seg: 10, vie: v }).boule([-0.6, 0.25, 0.32], 0.11, '#f0c39a', { seg: 7, vie: v }).boule([-0.6, 0.3, 0.32], 0.115, BRAISE, { seg: 7, sy: 0.7, vie: v })
  if (n > 1) { f.bloc([0.62, 0.08, -1.08], 0.36, 0.14, 0.7, '#5fa3c9', { r: 0.04, ry: Math.PI / 2 }).bloc([1, 0.12, -1.08], 0.1, 0.34, 0.34, '#5fa3c9', { r: 0.03, rz: -0.5 }); f.cyl([0.2, 0.08, -1.02], 0.035, 0.035, 1.15, BOIS2, { seg: 6 }).cyl([0.2, 1.12, -1.02], 0.44, 0.04, 0.26, '#d8492f', { seg: 9, r: 0.01 }) }
  if (n > 2) { for (const [x, z] of [[1.3, 1.3], [-1.3, 1.3]] as const) f.cyl([x, 0.08, z], 0.05, 0.04, 0.8, OR, { seg: 6 }).boule([x, 0.96, z], 0.12, FEU, { seg: 7, lueur: 2 }); f.bloc([-0.05, 0.08, 1.24], 1.1, 0.14, 0.18, BLANC, { r: 0.04 }).bloc([-0.05, 0.2, 1.24], 0.9, 0.06, 0.12, '#6bbf6a', { r: 0.02 }) }
}
export function stade(f: Forge, n: number) {
  // La piste rouge, ses couloirs, la pelouse au milieu
  f.bloc([0, 0, 0], 3.86, 0.1, 3.86, '#8d8378', { r: 0.2 }).bloc([0, 0.08, 0.3], 3.6, 0.05, 2.9, '#c9502f', { r: 0.5 })
  for (const k of [0.22, 0.44]) f.bloc([0, 0.095 + k * 0.02, 0.3], 3.6 - k * 2, 0.04, 2.9 - k * 2, k > 0.3 ? '#c9502f' : '#f3d9cf', { r: 0.4 }).bloc([0, 0.105 + k * 0.02, 0.3], 3.55 - k * 2, 0.04, 2.85 - k * 2, '#c9502f', { r: 0.4 })
  f.bloc([0, 0.12, 0.3], 2.3, 0.05, 1.6, '#6fae4c', { r: 0.3 }).bloc([0, 0.14, 0.3], 0.05, 0.045, 1.5, BLANC, { r: 0.005 }).tore([0, 0.18, 0.3], 0.3, 0.02, BLANC, { rx: Math.PI / 2, seg: 12 })
  for (const s of [-1, 1]) f.bloc([s * 1.02, 0.17, 0.3], 0.05, 0.36, 0.5, BLANC, { r: 0.01 }).bloc([s * 1.05, 0.17, 0.3], 0.02, 0.32, 0.42, '#6d8f6a', { r: 0.005 })
  // Les gradins et leurs supporters
  for (let k = 0; k < 3; k++) f.bloc([0, 0.08, -1.32 - k * 0.2], 3.3, 0.24 + k * 0.24, 0.22, k % 2 ? '#c3ced9' : '#dfe6ec', { r: 0.02 })
  for (let k = 0; k < 6 + Math.min(3, n) * 3; k++) { const r = k % 3, x = -1.45 + ((k * 0.61) % 2.95), y = 0.32 + r * 0.24, v: Vie = { mode: 5, pivot: [x, y, -1.32 - r * 0.2] }; f.bloc([x, y, -1.32 - r * 0.2], 0.15, 0.17, 0.12, ['#d8492f', '#3b7fd0', OR, '#3fa56f', '#e58fa8'][k % 5]!, { r: 0.03, vie: v }).boule([x, y + 0.24, -1.32 - r * 0.2], 0.075, k % 4 ? '#f0c39a' : '#8d5a3a', { seg: 5, vie: v }) }
  // Tableau d'affichage et mâts
  if (n > 1) f.bloc([0, 0.5, -1.86], 1.5, 1.32, 0.1, NOIR, { r: 0.03 }).bloc([0, 1.18, -1.79], 1.3, 0.5, 0.04, '#ffb347', { r: 0.01, lueur: 1.2 })
  for (const [x, z] of (n > 2 ? [[1.78, 1.78], [-1.78, 1.78], [1.78, -1.78], [-1.78, -1.78]] : [[1.78, -1.78], [-1.78, -1.78]]) as [number, number][]) f.cyl([x, 0.08, z], 0.05, 0.04, 1.75, ACIER, { seg: 6 }).bloc([x, 1.78, z], 0.34, 0.22, 0.12, '#fff3d0', { r: 0.02, ry: x * z > 0 ? 0.78 : -0.78, lueur: 2 })
}
/** Arbre rond, posé où on veut. */
export function arbre(f: Forge, [x, y, z]: V, k: number, variante: number, saison = 1) {
  const v = [['#e39ab0', '#f0b9c8'], ['#5c8a45', '#7ba54f'], ['#c9782e', '#e0a03c'], ['#7d7a5a', '#8f8c6c']][saison]!, a = variante % 2, w = vent(x, y + 0.5 * k, z)
  f.cyl([x, y, z], 0.17 * k, 0.11 * k, 0.85 * k, '#6d4a30', { seg: 7 })
  f.boule([x, y + 1.3 * k, z], 0.74 * k, v[a]!, { seg: 8, sy: 0.92, ...w }).boule([x + 0.42 * k, y + 1.05 * k, z + 0.25 * k], 0.48 * k, v[a]!, { seg: 7, ...w }).boule([x - 0.4 * k, y + 1.1 * k, z - 0.2 * k], 0.5 * k, v[1 - a]!, { seg: 7, ...w }).boule([x + 0.05 * k, y + 1.82 * k, z - 0.05 * k], 0.46 * k, v[1 - a]!, { seg: 7, ...w })
}
export function sapin(f: Forge, [x, y, z]: V, k: number, c = '#3f7a50', c2 = '#4f8f5e') {
  f.cyl([x, y, z], 0.13 * k, 0.1 * k, 0.4 * k, '#6d4a30', { seg: 6 })
  for (let i = 0; i < 4; i++) f.pointe([x, y + (0.28 + i * 0.44) * k, z], (0.68 - i * 0.15) * k, 0.78 * k, i % 2 ? c2 : c, { seg: 8, ry: i * 0.4, ...vent(x, y + 0.4 * k, z) })
}

/* Décors */
export function fleurs(f: Forge) {
  f.bloc([0, 0, 0], 0.84, 0.13, 0.84, PIERRE, { r: 0.05 }).bloc([0, 0.11, 0], 0.7, 0.05, 0.7, '#5a4030', { r: 0.02 })
  const c = ['#ff6f91', OR, BLANC, '#a878ff', '#ff8a3d']
  for (let k = 0; k < 13; k++) { const t = k * 2.4, d = 0.07 * Math.sqrt(k + 0.5) * 1.15; fleur(f, Math.cos(t) * d, 0.14, Math.sin(t) * d, c[k % 5]!, 0.14 + (k % 3) * 0.04) }
}
export function bancpublic(f: Forge) {
  for (const x of [-0.3, 0.3]) f.bloc([x, 0, 0], 0.07, 0.22, 0.34, NOIR, { r: 0.02 }).bloc([x, 0.2, -0.17], 0.07, 0.38, 0.06, NOIR, { r: 0.02, rx: -0.15 })
  for (const z of [-0.09, 0.03, 0.15]) f.bloc([0, 0.22, z], 0.86, 0.05, 0.1, BOIS2, { r: 0.02 })
  for (const y of [0.34, 0.48]) f.bloc([0, y, -0.18 - (y - 0.3) * 0.15], 0.86, 0.1, 0.05, BOIS2, { r: 0.02 })
}
export function lampadaire(f: Forge) {
  f.cyl([0, 0, 0], 0.17, 0.13, 0.12, NOIR, { seg: 9 }).cyl([0, 0.1, 0], 0.055, 0.045, 1.45, '#3b3843', { seg: 7 }).cyl([0, 1.5, 0], 0.1, 0.1, 0.05, NOIR, { seg: 8, r: 0.01 }).boule([0, 1.68, 0], 0.17, '#fff0cc', { seg: 9, lueur: 2, portee: 3.6 }).cyl([0, 1.8, 0], 0.17, 0.06, 0.1, NOIR, { seg: 8, r: 0.02 }).boule([0, 1.92, 0], 0.045, OR, { seg: 5 })
  f.bloc([0, 1.12, 0], 0.4, 0.04, 0.04, NOIR, { r: 0.01, ry: Math.PI / 4 })
}
export function haie(f: Forge) {
  f.bloc([0, 0, 0], 0.94, 0.5, 0.94, '#4f8a48', { r: 0.14 }).bloc([0, 0.42, 0], 0.84, 0.14, 0.84, '#67a558', { r: 0.08 })
  for (let k = 0; k < 7; k++) { const t = k * 2.4; f.boule([Math.cos(t) * 0.36, 0.3 + (k % 3) * 0.12, Math.sin(t) * 0.36], 0.12, k % 2 ? '#5c9a50' : '#478040', { seg: 5 }) }
}
export function sapinfete(f: Forge) {
  sapin(f, [0, 0.06, 0], 0.82, '#2f6e48', '#3c8357')
  f.bloc([0, 0, 0], 0.5, 0.2, 0.5, '#b0452f', { r: 0.04 })
  const c = ['#ff5a48', OR, '#5ad8ff', '#ff8ae0', '#8aff9a']
  for (let k = 0; k < 16; k++) { const y = 0.42 + k * 0.095, r = 0.5 - k * 0.027, t = k * 1.15; f.grain([Math.cos(t) * r, y, Math.sin(t) * r], 0.055, c[k % 5]!, { lueur: 0.85 }) }
  f.boule([0, 2.02, 0], 0.11, '#ffe27a', { seg: 5, lueur: 1 })
  f.bloc([0.32, 0, 0.3], 0.24, 0.2, 0.24, '#3b7fd0', { r: 0.02 }).bloc([0.32, 0, 0.3], 0.05, 0.21, 0.25, OR, { r: 0.005 }).bloc([-0.28, 0, 0.36], 0.2, 0.16, 0.2, '#3fa56f', { r: 0.02 }).bloc([-0.28, 0, 0.36], 0.21, 0.17, 0.05, BLANC, { r: 0.005 })
}
export function arche(f: Forge) {
  for (const x of [-0.72, 0.72]) f.bloc([x, 0, 0], 0.4, 0.2, 0.6, PIERRE, { r: 0.05 }).bloc([x, 0.16, 0], 0.26, 1.5, 0.42, '#e9ddc8', { r: 0.05 })
  f.tore([0, 1.62, 0], 0.72, 0.15, '#e9ddc8', { arc: Math.PI, seg: 12 }).bloc([0, 1.5, 0.14], 1.2, 0.34, 0.1, '#d8492f', { r: 0.05 }).barre([0, 1.67, 0.23], 0.7, 0.1, OR, 1, {}, '#ffe49a')
  for (let k = 0; k < 15; k++) { const t = (k / 14) * Math.PI, r = 0.8; f.boule([Math.cos(t) * r, 1.66 + Math.sin(t) * r, ((k * 7) % 5) * 0.06 - 0.1], 0.13, k % 3 ? '#5c9a50' : ['#ff6f91', OR, BLANC][(k / 3) % 3 | 0]!, { seg: 5 }) }
  for (const x of [-0.72, 0.72]) f.boule([x, 0.32, 0.36], 0.16, '#5c9a50', { seg: 6 }).boule([x + 0.08, 0.42, 0.44], 0.06, '#ff6f91', { seg: 5 })
}

/* Trophées de La Flemme : on ne les achète pas, on les gagne */
function socle(f: Forge, c = '#6a4a9a') { f.bloc([0, 0, 0], 1.7, 0.16, 1.7, PIERRE, { r: 0.08 }).bloc([0, 0.14, 0], 1.44, 0.2, 1.44, c, { r: 0.06 }).bloc([0, 0.18, 0.73], 0.6, 0.12, 0.04, OR, { r: 0.02 }).bloc([0.73, 0.18, 0], 0.04, 0.12, 0.6, OR, { r: 0.02 }) }
export function canapedor(f: Forge) {
  socle(f)
  const c = '#e6ab2e', s = '#ffdc7a', y = 0.34
  f.bloc([0, y + 0.06, 0.04], 1.2, 0.3, 0.72, c, { r: 0.1 }).bloc([0, y + 0.08, -0.32], 1.26, 0.84, 0.26, c, { r: 0.12 })
  for (const x of [-0.58, 0.58]) f.bloc([x, y + 0.06, 0.05], 0.26, 0.56, 0.78, c, { r: 0.12 })
  for (const x of [-0.23, 0.23]) f.bloc([x, y + 0.35, 0.07], 0.44, 0.15, 0.6, s, { r: 0.06 }).bloc([x, y + 0.48, -0.17], 0.42, 0.38, 0.12, s, { r: 0.05, rx: -0.1 })
  f.boule([0.5, y + 1.1, -0.3], 0.05, '#fff6d8', { seg: 5, ...feu }).boule([-0.44, y + 0.72, 0.36], 0.04, '#fff6d8', { seg: 5, ...feu })
}
export function reveilgeant(f: Forge) {
  socle(f, '#3f6f9a')
  const y = 1.12
  f.cyl([0, y, -0.2], 0.62, 0.62, 0.4, '#d8492f', { rx: Math.PI / 2, seg: 18, r: 0.08 }).cyl([0, y, 0.18], 0.52, 0.5, 0.06, '#fff6e6', { rx: Math.PI / 2, seg: 18, r: 0.02, lueur: 0.35 })
  for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; f.bloc([Math.cos(t) * 0.42, y - 0.03 + Math.sin(t) * 0.42, 0.24], 0.05, 0.06, 0.03, NOIR, { r: 0.005 }) }
  f.bloc([0, y, 0.25], 0.06, 0.34, 0.03, NOIR, { r: 0.01 }).bloc([0.11, y - 0.03, 0.25], 0.26, 0.06, 0.03, NOIR, { r: 0.01 })
  for (const s of [-1, 1]) f.boule([s * 0.36, y + 0.6, -0.02], 0.23, OR, { seg: 9, sy: 0.75 }).bloc([s * 0.34, 0.34, 0], 0.12, 0.3, 0.14, NOIR, { r: 0.03, rz: s * 0.35 })
  f.bloc([0, y + 0.6, -0.02], 0.07, 0.24, 0.07, NOIR, { r: 0.02 }).boule([0, y + 0.86, -0.02], 0.09, OR, { seg: 6 })
}
export function cafetiere(f: Forge) {
  socle(f, '#7d5230')
  const y = 0.34
  f.cyl([0, y, 0], 0.46, 0.36, 0.62, '#c3ced9', { seg: 8, r: 0.03 }).cyl([0, y + 0.6, 0], 0.38, 0.38, 0.1, '#8a94a3', { seg: 8, r: 0.02 }).cyl([0, y + 0.7, 0], 0.36, 0.46, 0.6, '#dfe6ec', { seg: 8, r: 0.03 }).pointe([0, y + 1.29, 0], 0.46, 0.2, '#c3ced9', { seg: 8 }).boule([0, y + 1.52, 0], 0.08, NOIR, { seg: 6 })
  f.prisme([0.44, y + 0.98, 0], [[0, 0], [0.3, 0.3], [0, 0.3]], 0.2, '#dfe6ec').bloc([-0.58, y + 0.66, 0], 0.09, 0.56, 0.14, NOIR, { r: 0.03 }).bloc([-0.48, y + 1.14, 0], 0.24, 0.09, 0.13, NOIR, { r: 0.03 })
  f.cyl([0.55, y, 0.5], 0.13, 0.17, 0.2, BLANC, { seg: 9 }).cyl([0.55, y + 0.17, 0.5], 0.14, 0.14, 0.03, '#5a3420', { seg: 9, r: 0.005 })
}
export function couronne(f: Forge) {
  socle(f, '#8a2f3f')
  f.bloc([0, 0.32, 0], 1.1, 0.26, 1.1, '#6a2a7a', { r: 0.12 }); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) f.boule([x, 0.42, z], 0.08, OR, { seg: 5 })
  f.cyl([0, 0.56, 0], 0.46, 0.5, 0.26, '#e6ab2e', { seg: 14, r: 0.02 }).cyl([0, 0.6, 0], 0.49, 0.515, 0.07, '#ffdc7a', { seg: 14, r: 0.01 })
  for (let k = 0; k < 7; k++) { const t = (k / 7) * Math.PI * 2, x = Math.cos(t) * 0.46, z = Math.sin(t) * 0.46; f.pointe([x, 0.8, z], 0.16, 0.42, '#e6ab2e', { seg: 5 }).boule([x, 1.24, z], 0.07, '#ffe49a', { seg: 6 }).boule([Math.cos(t) * 0.52, 0.68, Math.sin(t) * 0.52], 0.06, ['#ff5a48', '#5ad8ff', '#8aff9a'][k % 3]!, { seg: 5, lueur: 0.6 }) }
}

/* Nature */
export const NATURELS = {
  souche: (f: Forge) => f.cyl([0, 0, 0], 0.34, 0.28, 0.3, '#7d5533', { seg: 10, r: 0.02 }).cyl([0, 0.29, 0], 0.25, 0.25, 0.03, '#e2b77d', { seg: 10, r: 0.005 }).cyl([0, 0.31, 0], 0.13, 0.13, 0.02, '#b98a55', { seg: 8, r: 0.004 }).bloc([0.26, 0, 0.2], 0.34, 0.12, 0.13, '#7d5533', { r: 0.03, ry: -0.6 }).boule([-0.24, 0.07, 0.22], 0.08, '#d8492f', { seg: 6, sy: 0.6 }).cyl([-0.24, 0, 0.22], 0.025, 0.025, 0.07, BLANC, { seg: 5 }),
  cartons: (f: Forge) => {
    f.bloc([-0.12, 0, -0.1], 0.56, 0.42, 0.5, '#c99a62', { r: 0.02, ry: 0.2 }).bloc([-0.12, 0.05, -0.1], 0.1, 0.38, 0.51, '#e6d3b0', { r: 0.005, ry: 0.2 }).bloc([0.24, 0, 0.24], 0.4, 0.3, 0.38, '#b98850', { r: 0.02, ry: -0.35 }).bloc([-0.05, 0.42, -0.08], 0.36, 0.26, 0.34, '#d3a870', { r: 0.02, ry: 0.7 })
    return f.bloc([-0.28, 0, 0.32], 0.26, 0.05, 0.26, '#d8492f', { r: 0.02, ry: 0.5 }).boule([0.3, 0.33, 0.22], 0.07, '#efe3cc', { seg: 5 })
  },
  epi: (f: Forge) => { for (let k = 0; k < 6; k++) { const t = k * 1.05; f.pointe([Math.cos(t) * 0.12, 0, Math.sin(t) * 0.12], 0.05, 0.26 + (k % 3) * 0.08, k % 2 ? '#7f9f4a' : '#93ac52', { seg: 3, rz: Math.cos(t) * -0.3, rx: Math.sin(t) * 0.3, ...vent(0, 0, 0) }) } return f },
}
/** Panneau « à vendre » au milieu d'une parcelle libre. */
export function avendre(f: Forge) {
  for (const x of [-0.34, 0.34]) f.bloc([x, 0, 0], 0.09, 0.95, 0.09, BRUN, { r: 0.02 })
  f.bloc([0, 0.5, 0.02], 1.02, 0.56, 0.08, BOIS2, { r: 0.03 }).bloc([0, 0.56, 0.05], 0.88, 0.44, 0.07, '#fff3d8', { r: 0.02 })
  f.bloc([0, 0.65, 0.09], 0.3, 0.08, 0.05, '#3fa56f', { r: 0.01 }).bloc([0, 0.61, 0.09], 0.08, 0.3, 0.05, '#3fa56f', { r: 0.01 })
}
/** Un pas de clôture entre deux poteaux : contour du village. */
export function palissade(f: Forge) {
  f.bloc([-0.5, 0, 0], 0.12, 0.46, 0.12, '#8a6238', { r: 0.03 }).bloc([-0.5, 0.44, 0], 0.15, 0.05, 0.15, BOIS2, { r: 0.02 })
  for (const y of [0.13, 0.3]) f.bloc([0, y, 0], 1, 0.08, 0.05, y > 0.2 ? BOIS2 : '#b98050', { r: 0.02 })
}
/** Chariot du livreur : une caisse sur deux roues, poussée à deux mains. */
export function chariot(f: Forge) {
  f.bloc([0, 0.26, 0], 0.56, 0.4, 0.72, '#e08a2e', { r: 0.04 }).bloc([0, 0.64, 0], 0.62, 0.05, 0.78, BLANC, { r: 0.02 }).bloc([0, 0.68, 0.12], 0.36, 0.26, 0.34, '#c98f55', { r: 0.02 }).bloc([0, 0.68, 0.12], 0.07, 0.27, 0.35, '#efe3cc', { r: 0.005 })
  for (const s of [-1, 1]) f.cyl([s * 0.31 - 0.03, 0.2, 0.12], 0.2, 0.2, 0.06, NOIR, { rz: -Math.PI / 2, seg: 11, r: 0.01 }).cyl([s * 0.31 - 0.035, 0.2, 0.12], 0.1, 0.1, 0.07, ACIER, { rz: -Math.PI / 2, seg: 7, r: 0.01 }).bloc([s * 0.22, 0.52, -0.55], 0.05, 0.05, 0.42, NOIR, { r: 0.01 })
}
/** Pont de bois sur la rivière. */
export function pont(f: Forge) {
  for (let k = 0; k < 12; k++) { const t = k / 11 - 0.5; f.bloc([0, 0.1 + (0.25 - t * t) * 1.1, t * 5.2], 1.7, 0.09, 0.4, k % 2 ? BOIS2 : '#b98050', { r: 0.02, rx: t * 0.42 }) }
  for (const s of [-0.85, 0.85]) for (let k = 0; k < 5; k++) { const t = k / 4 - 0.5; f.bloc([s, 0.05 + (0.25 - t * t) * 1.1, t * 5], 0.12, 0.62, 0.12, '#8a6238', { r: 0.03 }); if (k < 4) { const u = (k + 0.5) / 4 - 0.5; f.bloc([s, 0.5 + (0.25 - u * u) * 1.1, u * 5], 0.07, 0.07, 1.3, BOIS2, { r: 0.02, rx: u * 0.44 }) } }
}
