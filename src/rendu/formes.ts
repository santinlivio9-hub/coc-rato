import { BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, MeshLambertMaterial, RedFormat } from 'three'

type V = [number, number, number]
/**
 * Petits mouvements calculés par la carte graphique. 1 : tourne sur Z, vite ; 2 : monte et descend ; 3 : bat comme une basse ;
 * 4 : tourne sur Y ; 5 : picore, tête qui plonge ; 6 : plie au vent, de plus en plus au-dessus du pivot ; 7 : tourne sur Z, lentement.
 */
export interface Vie { mode: 1 | 2 | 3 | 4 | 5 | 6 | 7; pivot: V }
/** `lueur` : 0 à 1, brille toujours ; 2 : vitre, ne s'allume que la nuit. */
export interface Matiere { lueur?: number; vie?: Vie; /** Portée de la lumière au sol, la nuit. */ portee?: number }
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
  /** Couleurs à remplacer : le même bâtiment change d'âge sans être resculpté. */
  teintes: Record<string, string> | undefined
  /** Sorties de fumée : bouts de cheminée. */
  readonly fumees: V[] = []
  /** Ce qui éclaire autour la nuit : x, z, portée, force. */
  readonly lampes: [x: number, z: number, portee: number, force: number][] = []

  private poser(points: V[], normales: V[], faces: number[], couleur: string, o: V, q: Bloc) {
    const base = this.p.length / 3, { r: cr, g, b } = this.teinte.set(this.teintes?.[couleur] ?? couleur), lueur = q.lueur ?? 0
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(q.ry ?? 0), Math.sin(q.ry ?? 0), Math.cos(q.rx ?? 0), Math.sin(q.rx ?? 0), Math.cos(q.rz ?? 0), Math.sin(q.rz ?? 0)]
    const tourner = ([x, y, z]: V): V => { [x, y] = [x * cz - y * sz, x * sz + y * cz]; [y, z] = [y * cx - z * sx, y * sx + z * cx]; return [x * cy + z * sy, y, -x * sy + z * cy] }
    points.forEach((a, k) => {
      const [x, y, z] = tourner(a), Y = y + o[1]
      this.p.push(x + o[0], Y, z + o[2]); this.n.push(...tourner(normales[k]!))
      // Le bas des pièces s'assombrit : elles tiennent au sol au lieu de flotter.
      const f = lueur && lueur < 1.5 ? 1 : 0.7 + 0.3 * Math.min(1, Math.max(0, Y) / 0.7)
      this.c.push(cr * f, g * f, b * f, lueur)
      this.v.push(q.vie?.mode ?? 0, ...(q.vie?.pivot ?? [0, 0, 0]))
    })
    for (const f of faces) this.i.push(base + f)
    if (lueur >= 1 && o[1] < 3 && !this.lampes.some((l) => Math.abs(l[0] - o[0]) + Math.abs(l[1] - o[2]) < 0.6)) this.lampes.push([o[0], o[2], q.portee ?? 1.7, q.portee ? 1 : 0.5])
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
    // Aux pôles, un triangle sur deux est plat : on le saute.
    for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; if (j || q.moitie) f.push(a, b, a + 1); if (j < k - 1) f.push(a + 1, b, b + 1) }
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

  /** Profil convexe (x, y) allongé selon Z, faces nettes : toits, frontons, rampes. Points dans le sens inverse des aiguilles. */
  prisme(o: V, profil: readonly (readonly [number, number])[], l: number, couleur: string, q: Bloc = {}): this {
    const m = profil.length, pts: V[] = [], nor: V[] = [], f: number[] = []
    for (let k = 0; k < m; k++) {
      const [ax, ay] = profil[k]!, [bx, by] = profil[(k + 1) % m]!, d = Math.hypot(bx - ax, by - ay) || 1, n: V = [(by - ay) / d, (ax - bx) / d, 0], i = pts.length
      pts.push([ax, ay, l / 2], [bx, by, l / 2], [bx, by, -l / 2], [ax, ay, -l / 2]); nor.push(n, n, n, n)
      f.push(i, i + 2, i + 1, i, i + 3, i + 2)
    }
    for (const s of [1, -1]) { const i = pts.length; for (const [x, y] of profil) { pts.push([x, y, (s * l) / 2]); nor.push([0, 0, s]) } for (let k = 1; k < m - 1; k++) f.push(i, ...(s > 0 ? [i + k, i + k + 1] : [i + k + 1, i + k])) }
    this.poser(pts, nor, f, couleur, o, q)
    return this
  }
  /** Cône léger, sans fond : épis, brins d'herbe, sapins. */
  pointe(o: V, r: number, h: number, couleur: string, q: Bloc & { seg?: number } = {}): this {
    const m = q.seg ?? 5, pts: V[] = [], nor: V[] = [], f: number[] = [], d = Math.hypot(h, r)
    for (let k = 0; k < m; k++) {
      const a = (k / m) * Math.PI * 2, b = ((k + 1) / m) * Math.PI * 2, c = (a + b) / 2, i = pts.length
      pts.push([Math.cos(a) * r, 0, Math.sin(a) * r], [0, h, 0], [Math.cos(b) * r, 0, Math.sin(b) * r])
      nor.push([(Math.cos(a) * h) / d, r / d, (Math.sin(a) * h) / d], [(Math.cos(c) * h) / d, r / d, (Math.sin(c) * h) / d], [(Math.cos(b) * h) / d, r / d, (Math.sin(b) * h) / d])
      f.push(i, i + 1, i + 2)
    }
    this.poser(pts, nor, f, couleur, o, q)
    return this
  }

  /** Petit grain rond, 10 triangles : fruits, coton, boules de sapin. */
  grain(o: V, r: number, couleur: string, q: Bloc = {}): this {
    const m = 5, pts: V[] = [[0, r, 0], [0, -r, 0]], nor: V[] = [[0, 1, 0], [0, -1, 0]], f: number[] = []
    for (let k = 0; k < m; k++) { const t = (k / m) * Math.PI * 2 + 0.3, n: V = [Math.cos(t), 0, Math.sin(t)]; pts.push([n[0] * r * 1.08, r * 0.1, n[2] * r * 1.08]); nor.push(n) }
    for (let k = 0; k < m; k++) { const a = 2 + k, b = 2 + ((k + 1) % m); f.push(0, b, a, 1, a, b) }
    this.poser(pts, nor, f, couleur, o, q)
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
/** Nuit (0 à 1) et neige (0 à 1), communes au sol et aux volumes. */
export const NUIT = { value: 0 }, NEIGE = { value: 0 }
/** Couleur de la lumière sur ce qui n'a pas d'ombrage : les planches de personnages. */
export const TEINTE = { value: new Color(1, 1, 1) }
/** Carte de lumière : ce que lampadaires, fenêtres et fours éclairent autour d'eux la nuit. Deux points par case, une bordure de 2 cases. */
export const LAMPES = { cote: 64, marge: 2, pas: 2 }
const points = new Uint8Array(LAMPES.cote * LAMPES.cote)
export const CARTE_LAMPES = { value: new DataTexture(points, LAMPES.cote, LAMPES.cote, RedFormat) }
CARTE_LAMPES.value.magFilter = CARTE_LAMPES.value.minFilter = LinearFilter
CARTE_LAMPES.value.unpackAlignment = 1
CARTE_LAMPES.value.needsUpdate = true
/** Pose les lumières : milieu en cases, portée, force de 0 à 1. */
export function eclairer(l: readonly (readonly [x: number, y: number, portee: number, force: number])[]) {
  const { cote, marge, pas } = LAMPES, somme = new Float32Array(cote * cote)
  for (const [x, y, r, force] of l) {
    const u = (x + marge) * pas - 0.5, v = (y + marge) * pas - 0.5, R = r * pas
    for (let j = Math.max(0, Math.floor(v - R)); j <= Math.min(cote - 1, v + R); j++) for (let i = Math.max(0, Math.floor(u - R)); i <= Math.min(cote - 1, u + R); i++) { const d = Math.max(0, 1 - Math.sqrt((i - u) ** 2 + (j - v) ** 2) / R); somme[j * cote + i]! += d * d * force }
  }
  somme.forEach((s, i) => { points[i] = Math.round(255 * (s / (s + 0.55)) * 1.35 > 255 ? 255 : 255 * (s / (s + 0.55)) * 1.35) })
  CARTE_LAMPES.value.needsUpdate = true
}
/** Lecture de la carte de lumière, à coller dans un programme. */
export const LIRE_LAMPES = `uniform sampler2D uLampes; uniform float uNuit, uNeige;
  vec3 lampe(vec2 p) { vec2 q = (p + ${LAMPES.marge}.) * ${LAMPES.pas}. / ${LAMPES.cote}.; float d = texture2D(uLampes, q).r * step(0., min(min(q.x, q.y), min(1. - q.x, 1. - q.y))); return vec3(1., .62, .28) * d * uNuit; }`

/** Matière unique de tous les volumes : couleur au sommet, lueur propre, mouvements, neige sur le dessus. */
export function matiereVolumes(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = TEMPS; s.uniforms.uNuit = NUIT; s.uniforms.uNeige = NEIGE; s.uniforms.uLampes = CARTE_LAMPES
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float lueur; attribute vec4 vie; uniform float uTemps; varying float vLueur; varying vec3 vNor, vMonde;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float phase = vie.y * 1.7 + vie.w;
        #ifdef USE_INSTANCING
          phase += instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
        #endif
        float ang = uTemps * (vie.x == 7. ? .9 : 7.) + phase; mat2 tour = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
        if (vie.x == 1. || vie.x == 7.) objectNormal.xy = tour * objectNormal.xy;
        if (vie.x == 4.) { ang = uTemps * 1.1 + phase; tour = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)); objectNormal.xz = tour * objectNormal.xz; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLueur = lueur; vNor = normal;
        if (vie.x == 1. || vie.x == 7.) transformed.xy = tour * (transformed.xy - vie.yz) + vie.yz;
        else if (vie.x == 4.) transformed.xz = tour * (transformed.xz - vie.yw) + vie.yw;
        else if (vie.x == 2.) transformed.y += .16 * (sin(uTemps * 2.6 + phase) * .5 + .5);
        else if (vie.x == 3.) transformed = vie.yzw + (transformed - vie.yzw) * (1. + .14 * pow(.5 + .5 * sin(uTemps * 8.5 + phase), 3.));
        else if (vie.x == 5.) { float a = .75 * smoothstep(.2, .9, sin(uTemps * 1.3 + phase * 2.)) * (.82 + .18 * sin(uTemps * 9.)); transformed.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * (transformed.yz - vie.zw) + vie.zw; }
        else if (vie.x == 6.) { float k = max(0., transformed.y - vie.z); transformed.x += k * .055 * sin(uTemps * 1.7 + phase + transformed.z * .6); transformed.z += k * .04 * sin(uTemps * 1.3 + phase * 1.3 + transformed.x * .5); }
        #ifdef USE_INSTANCING
          vMonde = (instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vMonde = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vLueur; varying vec3 vNor, vMonde; uniform float uTemps; ${LIRE_LAMPES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float blanc = uNeige * smoothstep(.34, .72, vNor.y + .12 * sin(vMonde.x * 5.3 + vMonde.y * 9.) * sin(vMonde.z * 6.1)) * step(.05, vMonde.y) * (1. - min(1., vLueur));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .89, 1.), blanc * .86);`)
      .replace('#include <opaque_fragment>', `
        outgoingLight += diffuseColor.rgb * lampe(vMonde.xz) * 1.7 * smoothstep(4.2, .2, vMonde.y);
        float vitre = step(1.5, vLueur), brille = mix(vLueur, uNuit, vitre);
        outgoingLight = mix(outgoingLight, mix(diffuseColor.rgb, vec3(1., .56, .2), vitre) * (1.35 + .16 * sin(uTemps * 3.1 + vMonde.x)), brille);\n#include <opaque_fragment>`)
  }
  return m
}
