import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Matrix4, Euler, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { ranger, type Fonte } from '../mascotte/fondre.ts'
import { CHARGE, OUTIL, type Tenue } from './mouvements.ts'

/** Ce qu'un habitant tient quand il travaille. Quelques dizaines de triangles chacun. */
export const OUTILS = ['marteau', 'fourche', 'hache', 'poele', 'ballon', 'baton', 'barre', 'balai'] as const
export type NomOutil = (typeof OUTILS)[number]
export const TENUE_OUTIL: Record<NomOutil, Tenue> = { marteau: 'main', fourche: 'main', hache: 'main', poele: 'main', ballon: 'main', baton: 'baton', barre: 'barre', balai: 'baton' }

interface Bout { g: BufferGeometry; c: string; m: Matrix4; lueur?: number }
const bout = (g: BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, rz = 0, lueur = 0): Bout => ({ g, c, m: new Matrix4().makeRotationFromEuler(new Euler(rx, 0, rz)).setPosition(x, y, z), lueur })
const BOIS = '#a86f3e', ACIER = '#9aa3ae', Q = Math.PI / 2
const manche = (l: number, z: number, r = 0.022, c = BOIS): Bout => bout(new CylinderGeometry(r, r * 1.15, l, 7), c, 0, 0, z, Q)
const FORMES: Record<NomOutil, () => Bout[]> = {
  marteau: () => [manche(0.62, 0.18), bout(new BoxGeometry(0.26, 0.15, 0.15), '#5a616b', 0, 0, 0.5), bout(new BoxGeometry(0.04, 0.17, 0.17), '#d8492f', 0.12, 0, 0.5)],
  fourche: () => [manche(1.25, 0.1, 0.02), bout(new BoxGeometry(0.22, 0.035, 0.035), ACIER, 0, 0, 0.72), ...[-0.09, 0, 0.09].map((x) => bout(new CylinderGeometry(0.008, 0.015, 0.26, 5), ACIER, x, 0, 0.85, Q))],
  hache: () => [manche(0.78, 0.2), bout(new BoxGeometry(0.24, 0.05, 0.18), '#c9ced6', 0.08, 0, 0.53), bout(new BoxGeometry(0.11, 0.08, 0.14), '#c23a2a', -0.03, 0, 0.53)],
  poele: () => [manche(0.32, 0.16, 0.018, '#3a3740'), bout(new CylinderGeometry(0.17, 0.14, 0.05, 14), '#3a3740', 0, 0, 0.46), bout(new CylinderGeometry(0.12, 0.12, 0.03, 12), '#e6a64f', 0, 0.03, 0.46)],
  ballon: () => [bout(new SphereGeometry(0.125, 12, 8), '#e8792e', 0, -0.06, 0.12), ...[0, Q].map((a) => bout(new TorusGeometry(0.126, 0.007, 3, 14), '#3a1c0c', 0, -0.06, 0.12, a))],
  baton: () => [bout(new CylinderGeometry(0.02, 0.026, 1.15, 7), '#7a4f2e', 0, 0.12, 0), bout(new SphereGeometry(0.085, 12, 9), '#ffb35c', 0, 0.74, 0, 0, 0, 1)],
  barre: () => [bout(new CylinderGeometry(0.018, 0.018, 1.36, 7), '#cfd5dc', 0, 0, 0, 0, Q), ...[-1, 1].flatMap((s) => [[0.6, 0.2, '#3b3a42'], [0.52, 0.25, '#d8492f']].map(([k, R, c]) => bout(new CylinderGeometry(R as number, R as number, 0.06, 16), c as string, s * (k as number), 0, 0, 0, Q)))],
  balai: () => [bout(new CylinderGeometry(0.018, 0.02, 1.2, 6), BOIS, 0, 0.05, 0), bout(new BoxGeometry(0.3, 0.14, 0.09), '#e8c25a', 0, -0.6, 0)],
}
/** Caisse de livraison, tenue devant soi. */
const caisse = (): Bout[] => [bout(new BoxGeometry(0.4, 0.27, 0.3), '#b98450'), ...[-0.09, 0.09].map((y) => bout(new BoxGeometry(0.42, 0.05, 0.32), '#d9a86a', 0, y)), ...[-0.18, 0.18].map((x) => bout(new BoxGeometry(0.045, 0.28, 0.325), '#8a5a30', x)), bout(new BoxGeometry(0.34, 0.06, 0.24), '#7fb04a', 0, 0.14)]

/** Ajoute au personnage son outil et sa caisse, accrochés aux deux os qui leur sont réservés. Une couleur unie par morceau. */
export function equiper(f: Fonte, outil?: NomOutil): Fonte {
  const l = [...(outil ? FORMES[outil]().map((b) => ({ b, os: OUTIL })) : []), ...caisse().map((b) => ({ b, os: CHARGE }))]
  const pos = [...f.pos], nor = [...f.nor], os = [...f.os], poids = [...f.poids], idx = [...f.idx], v = new Vector3(), c = new Color(), couleurs: number[][] = [], lueurs: number[] = [], n0 = f.cases.length, { cote, px } = f.image
  for (const { b, os: o } of l) {
    const p = b.g.getAttribute('position'), n = b.g.getAttribute('normal'), i = b.g.getIndex()!, d = pos.length / 3
    c.set(b.c).convertLinearToSRGB()
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(b.m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, k).transformDirection(b.m); nor.push(v.x, v.y, v.z); os.push(o, 0); poids.push(255) }
    for (let k = 0; k < i.count; k++) idx.push(i.getX(k) + d)
    for (let k = 0; k < i.count; k += 3) { couleurs.push([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255]); lueurs.push(b.lueur ? 255 : 0) }
    b.g.dispose()
  }
  const cases = new Uint8Array(n0 + couleurs.length).fill(4), image = px.slice()
  cases.set(f.cases)
  const places = ranger(cases, cote)
  if (!places) throw new Error('Outil trop lourd pour cette image')
  couleurs.forEach((q, k) => { const x = Math.floor(places[(n0 + k) * 6]! / 4) * 4, y = Math.floor(places[(n0 + k) * 6 + 1]! / 4) * 4, premier = places[(n0 + k) * 6]! < x + 2; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (i + j < 3 === premier) image.set(q, ((y + j) * cote + x + i) * 4) })
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), os: new Uint8Array(os), poids: new Uint8Array(poids), idx: new Uint32Array(idx), cases, eclats: new Uint8Array([...f.eclats, ...lueurs]), image: { cote, px: image } }
}
