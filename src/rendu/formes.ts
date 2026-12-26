import { BufferAttribute, BufferGeometry, Color, MeshLambertMaterial } from 'three'

type V = [number, number, number]
/** Petits mouvements calculés par la carte graphique. 1 : tourne sur Z ; 2 : monte et descend ; 3 : bat comme une basse ; 4 : tourne sur Y. */
export interface Vie { mode: 1 | 2 | 3 | 4; pivot: V }
export interface Matiere { lueur?: number; vie?: Vie }
interface Bloc extends Matiere { /** Arrondi des bords. */ r?: number; /** Rotation autour de Y. */ ry?: number; rx?: number; rz?: number; /** Rétrécissement du haut, 1 = droit. */ haut?: number }

/**
 * Forge : pose des pièces simples et rondes, puis rend une seule géométrie colorée au sommet.
 * Repère : 1 = une case, Y en haut, la pièce est décrite par le milieu de sa base.
 */
export class Forge {
  private readonly p: number[] = []
  private readonly n: number[] = []
  private readonly c: number[] = []
  private readonly v: number[] = []
  private readonly i: number[] = []
  private readonly teinte = new Color()

  private poser(points: V[], normales: V[], faces: number[], couleur: string, o: V, q: Bloc) {
    const base = this.p.length / 3, { r: cr, g, b } = this.teinte.set(couleur), lueur = q.lueur ?? 0
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(q.ry ?? 0), Math.sin(q.ry ?? 0), Math.cos(q.rx ?? 0), Math.sin(q.rx ?? 0), Math.cos(q.rz ?? 0), Math.sin(q.rz ?? 0)]
    const tourner = ([x, y, z]: V): V => { [x, y] = [x * cz - y * sz, x * sz + y * cz]; [y, z] = [y * cx - z * sx, y * sx + z * cx]; return [x * cy + z * sy, y, -x * sy + z * cy] }
    points.forEach((a, k) => {
      const [x, y, z] = tourner(a), Y = y + o[1]
      this.p.push(x + o[0], Y, z + o[2]); this.n.push(...tourner(normales[k]!))
      // Le bas des pièces s'assombrit : elles tiennent au sol au lieu de flotter.
      const f = lueur ? 1 : 0.7 + 0.3 * Math.min(1, Math.max(0, Y) / 0.7)
      this.c.push(cr * f, g * f, b * f, lueur)
      this.v.push(q.vie?.mode ?? 0, ...(q.vie?.pivot ?? [0, 0, 0]))
    })
    for (const f of faces) this.i.push(base + f)
  }

  /** Volume de révolution ou prisme : des anneaux empilés de même nombre de points. */
  private anneaux(l: { y: number; pts: [number, number][]; n: (k: number) => V }[], couleur: string, o: V, q: Bloc, fond = false) {
    const m = l[0]!.pts.length, pts: V[] = [], nor: V[] = [], f: number[] = []
    for (const a of l) a.pts.forEach(([x, z], k) => { pts.push([x, a.y, z]); nor.push(a.n(k)) })
    for (let j = 0; j < l.length - 1; j++) for (let k = 0; k < m; k++) { const a = j * m + k, b = j * m + ((k + 1) % m); f.push(a, a + m, b, b, a + m, b + m) }
    const bouchon = (j: number, sens: number) => { const d = pts.length; l[j]!.pts.forEach(([x, z]) => { pts.push([x, l[j]!.y, z]); nor.push([0, sens, 0]) }); for (let k = 1; k < m - 1; k++) f.push(d, ...(sens > 0 ? [d + k + 1, d + k] : [d + k, d + k + 1])) }
    bouchon(l.length - 1, 1)
    if (fond) bouchon(0, -1)
    this.poser(pts, nor, f, couleur, o, q)
  }

  /** Pavé aux coins et au bord supérieur arrondis. */
  bloc(o: V, l: number, h: number, p: number, couleur: string, q: Bloc = {}): this {
    const r = Math.min(q.r ?? 0.07, l / 2.01, p / 2.01, h / 1.01), k = q.haut ?? 1, SEG = r > 0.12 ? 3 : 2
    if (r <= 0.04) return this.caisse(o, l, h, p, couleur, q)
    const contour = (rentre: number, e: number): { pts: [number, number][]; ang: number[] } => {
      const pts: [number, number][] = [], ang: number[] = [], a = (l / 2) * e, b = (p / 2) * e, R = Math.max(0.001, r - rentre)
      for (const [sx, sz, d] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let s = 0; s < SEG; s++) { const t = ((d + s / (SEG - 1)) * Math.PI) / 2; pts.push([sx * (a - r) + Math.cos(t) * R, sz * (b - r) + Math.sin(t) * R]); ang.push(t) }
      return { pts, ang }
    }
    const bas = contour(0, 1), cote = contour(0, k), dessus = contour(r * 0.8, k)
    const plat = (a: number[]) => (i: number): V => [Math.cos(a[i]!), 0, Math.sin(a[i]!)]
    this.anneaux([{ y: 0, pts: bas.pts, n: plat(bas.ang) }, { y: h - r, pts: cote.pts, n: plat(cote.ang) }, { y: h, pts: dessus.pts, n: (i) => [Math.cos(dessus.ang[i]!) * 0.5, 0.86, Math.sin(dessus.ang[i]!) * 0.5] }], couleur, o, q, !!(q.rx || q.rz))
    return this
  }
  /** Petite pièce : une boîte simple, l'arrondi ne se verrait pas. */
  private caisse(o: V, l: number, h: number, p: number, couleur: string, q: Bloc): this {
    const a = l / 2, b = p / 2, pts: V[] = [], nor: V[] = [], f: number[] = []
    const face = (n: V, ...c: V[]) => { const d = pts.length; c.forEach((v) => { pts.push(v); nor.push(n) }); f.push(d, d + 1, d + 2, d, d + 2, d + 3) }
    face([0, 0, 1], [-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]); face([1, 0, 0], [a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b]); face([0, 1, 0], [-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b])
    face([0, 0, -1], [a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]); face([-1, 0, 0], [-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b])
    if (q.rx || q.rz) face([0, -1, 0], [-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b])
    this.poser(pts, nor, f, couleur, o, q)
    return this
  }
  /** Tronc de cône vertical (à coucher avec rx ou rz), bord arrondi. */
  cyl(o: V, r1: number, r2: number, h: number, couleur: string, q: Bloc & { seg?: number } = {}): this {
    const m = q.seg ?? 12, b = Math.min(q.r ?? 0.04, r2 * 0.6, h / 2), pente = (r1 - r2) / h
    const rond = (r: number): [number, number][] => Array.from({ length: m }, (_, k) => { const t = (k / m) * Math.PI * 2; return [Math.cos(t) * r, Math.sin(t) * r] })
    const cote = (i: number): V => { const t = (i / m) * Math.PI * 2, d = Math.hypot(1, pente); return [Math.cos(t) / d, pente / d, Math.sin(t) / d] }
    this.anneaux([{ y: 0, pts: rond(r1), n: cote }, { y: h - b, pts: rond(r2), n: cote }, { y: h, pts: rond(Math.max(0.002, r2 - b)), n: (i) => { const t = (i / m) * Math.PI * 2; return [Math.cos(t) * 0.6, 0.8, Math.sin(t) * 0.6] } }], couleur, o, q, !!(q.rx || q.rz))
    return this
  }
  boule(o: V, r: number, couleur: string, q: Bloc & { sy?: number; seg?: number; moitie?: boolean } = {}): this {
    const m = q.seg ?? 10, k = Math.max(3, Math.round(m / 2)), sy = q.sy ?? 1, pts: V[] = [], nor: V[] = [], f: number[] = []
    const debut = q.moitie ? 0 : -Math.PI / 2
    for (let j = 0; j <= k; j++) { const a = debut + (j / k) * (Math.PI / 2 - debut); for (let i = 0; i <= m; i++) { const t = (i / m) * Math.PI * 2, n: V = [Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t)]; pts.push([n[0] * r, n[1] * r * sy, n[2] * r]); nor.push(n) } }
    for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; f.push(a, b, a + 1, a + 1, b, b + 1) }
    this.poser(pts, nor, f, couleur, o, q)
    return this
  }
  tore(o: V, R: number, r: number, couleur: string, q: Bloc & { seg?: number; arc?: number } = {}): this {
    const m = q.seg ?? 14, k = 6, arc = q.arc ?? Math.PI * 2, pts: V[] = [], nor: V[] = [], f: number[] = []
    for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) { const a = (i / m) * arc, b = (j / k) * Math.PI * 2, n: V = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; pts.push([Math.cos(a) * R + n[0] * r, Math.sin(a) * R + n[1] * r, n[2] * r]); nor.push(n) }
    for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; f.push(a, b, a + 1, a + 1, b, b + 1) }
    this.poser(pts, nor, f, couleur, o, q)
    return this
  }

  /** Disque de fonte debout, face à X (`rz`) ou à Z (`rx`). `o` : son centre. */
  disque(o: V, r: number, e: number, couleur: string, axe: 'x' | 'z' | 'y' = 'x', moyeu = '#c9ced6', q: Matiere = {}): this {
    const t = axe === 'x' ? { rz: -Math.PI / 2 } : axe === 'z' ? { rx: Math.PI / 2 } : {}
    const d = (k: number): V => (axe === 'x' ? [o[0] + k, o[1], o[2]] : axe === 'z' ? [o[0], o[1], o[2] + k] : [o[0], o[1] + k, o[2]])
    return this.cyl(d(-e / 2), r, r, e, couleur, { ...t, ...q, seg: 11, r: e * 0.35 }).cyl(d(-e * 0.62), r * 0.3, r * 0.3, e * 1.24, moyeu, { ...t, ...q, seg: 6, r: 0.01 })
  }
  /** Barre chargée, dans l'axe X. `o` : son milieu. */
  barre(o: V, l: number, r: number, couleur: string, disques = 2, q: Matiere = {}, acier = '#c9ced6'): this {
    this.cyl([o[0] - l / 2, o[1], o[2]], 0.035 + r * 0.06, 0.035 + r * 0.06, l, acier, { rz: -Math.PI / 2, seg: 7, r: 0.01, ...q })
    for (const s of [-1, 1]) for (let k = 0; k < disques; k++) this.disque([o[0] + s * (l / 2 - 0.1 - k * r * 0.36), o[1], o[2]], r * (k ? 1 : 0.78), r * 0.3, couleur, 'x', acier, q)
    return this
  }

  get triangles(): number { return this.i.length / 3 }
  finir(): BufferGeometry {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c.filter((_, k) => k % 4 !== 3)), 3))
    g.setAttribute('lueur', new BufferAttribute(new Float32Array(this.c.filter((_, k) => k % 4 === 3)), 1))
    g.setAttribute('vie', new BufferAttribute(new Float32Array(this.v), 4))
    g.setIndex(this.i)
    return g
  }
}

/** Horloge commune des petits mouvements. */
export const TEMPS = { value: 0 }
/** Matière unique de tous les volumes : couleur au sommet, lueur propre, mouvements. */
export function matiereVolumes(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = TEMPS
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float lueur; attribute vec4 vie; uniform float uTemps; varying float vLueur; varying vec3 vNor;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float phase = 0.;
        #ifdef USE_INSTANCING
          phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
        #endif
        float ang = uTemps * 7. + phase; mat2 tour = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
        if (vie.x == 1.) objectNormal.xy = tour * objectNormal.xy;
        if (vie.x == 4.) { ang = uTemps * 1.1 + phase; tour = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)); objectNormal.xz = tour * objectNormal.xz; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLueur = lueur; vNor = normal;
        if (vie.x == 1.) transformed.xy = tour * (transformed.xy - vie.yz) + vie.yz;
        else if (vie.x == 4.) transformed.xz = tour * (transformed.xz - vie.yw) + vie.yw;
        else if (vie.x == 2.) transformed.y += .16 * (sin(uTemps * 2.6 + phase) * .5 + .5);
        else if (vie.x == 3.) transformed = vie.yzw + (transformed - vie.yzw) * (1. + .14 * pow(.5 + .5 * sin(uTemps * 8.5 + phase), 3.));`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLueur; varying vec3 vNor; uniform float uTemps;')
      .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1.35 + .16 * sin(uTemps * 3.1)), vLueur);\n#include <opaque_fragment>`)
  }
  return m
}
