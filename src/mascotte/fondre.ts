import { BufferAttribute, BufferGeometry, Camera, Color, Matrix4, Mesh, OrthographicCamera, Scene, ShaderMaterial, SkinnedMesh, SphereGeometry, Vector3, WebGLRenderTarget, Matrix3, NoBlending, FrontSide, DoubleSide } from 'three'
import type { IUniform, Material, MeshStandardMaterial, Vector4, WebGLRenderer } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import type { Mascotte } from './mascotte.ts'
import { OS, REPOS } from './os.ts'

/*
 * Le personnage du terrain : la mascotte habillée, refondue en une seule pièce. Soixante mille triangles deviennent trois mille,
 * et chaque triangle garde son morceau d'image, peint avec la vraie matière. Les motifs, les yeux et les inscriptions restent nets.
 */
export interface Fonte {
  pos: Float32Array; nor: Float32Array; /** Deux os par sommet, et la part du premier (0 à 255). */ os: Uint8Array; poids: Uint8Array
  idx: Uint32Array; /** Côté de la case de chaque triangle dans l'image : 4, 8, 16, 32 ou 64 points. */ cases: Uint8Array; /** Lumière propre de chaque triangle. */ eclats: Uint8Array
  image: { cote: number; px: Uint8Array<ArrayBuffer> }
}
interface Morceau { g: BufferGeometry; m: Material; pos: Float32Array; nor: Float32Array; os: Uint8Array; poids: Uint8Array; idx: Uint32Array; /** Finesse des formes, plus petite pour un visage. */ k: number; /** Finesse de l'image, plus grande pour un visage. */ d: number }

/** Triangles que l'on peut encore ajouter à un personnage refondu. */
const RESERVE = 480
/** Place des triangles dans l'image : deux par case carrée, les grandes d'abord. Rend trois points `x, y` par triangle, ou rien si ça ne tient pas. */
export function ranger(cases: Uint8Array, cote: number): Float32Array | null {
  const ordre = Array.from(cases.keys()).sort((a, b) => cases[b]! - cases[a]! || a - b), r = new Float32Array(cases.length * 6), max = (cote / 4) ** 2
  let place = 0, s = 0, second = false, X = 0, Y = 0
  for (const t of ordre) {
    if (cases[t] !== s) { s = cases[t]!; second = false }
    if (!second) {
      if (place + (s / 4) ** 2 > max) return null
      X = 0; Y = 0
      for (let b = 0, p = place; p; b++, p >>= 2) { X |= (p & 1) << b; Y |= ((p >> 1) & 1) << b }
      X *= 4; Y *= 4; place += (s / 4) ** 2
    }
    const a = 0.5, b = s - 2.5
    r.set(second ? [X + s - a, Y + s - a, X + s - b, Y + s - a, X + s - a, Y + s - b] : [X + a, Y + a, X + b, Y + a, X + a, Y + b], t * 6)
    second = !second
  }
  return r
}

/** Réunit ce que porte la mascotte, os droits, et rend les os tels qu'ils étaient. */
function reunir(masc: Mascotte): Morceau[] {
  const l: Morceau[] = [], n3 = new Matrix3(), v = new Vector3(), os = masc.articulations
  masc.groupe.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    const g = o.geometry as BufferGeometry, m = o.material as Material & Partial<MeshStandardMaterial>, p = g.getAttribute('position'), nr = g.getAttribute('normal'), i0 = g.getIndex()
    // Un verre clair ne se voit pas de loin.
    if (!p || !nr || (m.transparent && m.opacity < 0.5)) return
    const n = p.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), so = new Uint8Array(n * 2), sp = new Uint8Array(n), peau = o instanceof SkinnedMesh
    let attache = 0
    if (!peau) for (let e = o.parent; e; e = e.parent) { const k = os.indexOf(e as never); if (k >= 0) { attache = k; break } }
    n3.getNormalMatrix(o.matrixWorld)
    const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight')
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(p, k); if (!peau) v.applyMatrix4(o.matrixWorld)
      v.toArray(pos, k * 3)
      v.fromBufferAttribute(nr, k); if (!peau) v.applyMatrix3(n3)
      v.normalize().toArray(nor, k * 3)
      if (!peau) { so[k * 2] = attache; sp[k] = 255; continue }
      const q = [0, 1, 2, 3].map((j) => [si.getComponent(k, j), sw.getComponent(k, j)] as const).sort((a, b) => b[1] - a[1]), s = q[0]![1] + q[1]![1] || 1
      so[k * 2] = q[0]![0]; so[k * 2 + 1] = q[1]![0]; sp[k] = Math.round((q[0]![1] / s) * 255)
    }
    // Cheveux sous un chapeau : la matière les efface, on ne les garde pas.
    const s = { uniforms: {} as Record<string, IUniform>, vertexShader: '', fragmentShader: '' }
    m.onBeforeCompile(s as never, null as never)
    const coupe = s.uniforms.uCoupe?.value as Vector4 | undefined, hors = (k: number): boolean => !!coupe && coupe.lengthSq() > 0 && p.getX(k) * coupe.x + p.getY(k) * coupe.y + p.getZ(k) * coupe.z > coupe.w
    const idx: number[] = [], c = i0?.count ?? n, a = (k: number): number => (i0 ? i0.getX(k) : k)
    for (let k = 0; k < c; k += 3) if (!hors(a(k)) || !hors(a(k + 1)) || !hors(a(k + 2))) idx.push(a(k), a(k + 1), a(k + 2))
    if (!idx.length) return
    const oeil = g instanceof SphereGeometry, tete = OS[attache] === 'tete' && !peau, cheveux = tete && !oeil && n > 3000 && o.name !== 'visage'
    l.push({ g, m, pos, nor, os: so, poids: sp, idx: new Uint32Array(idx), k: oeil || m.map ? 0.45 : cheveux ? 1.5 : tete ? 0.42 : 1, d: oeil || m.map ? 2.6 : cheveux ? 0.55 : tete ? 1.7 : 1 })
  })
  return l
}

/** Enlève ce qu'on ne voit jamais : la peau et les doublures sous les habits. On regarde de partout, dans plusieurs positions. */
function degarnir(l: Morceau[], masc: Mascotte, r: WebGLRenderer) {
  // Le calque de la bouche est transparent : il ne cache pas la peau.
  l = l.filter((m) => !(m.m as MeshStandardMaterial).map)
  const nt = l.reduce((s, m) => s + m.idx.length / 3, 0), pos = new Float32Array(nt * 9), no = new Uint8Array(nt * 12), os = new Float32Array(nt * 9)
  let t = 0
  for (const m of l) for (let k = 0; k < m.idx.length; k += 3, t++) for (let j = 0; j < 3; j++) {
    const s = m.idx[k + j]!, q = t * 3 + j
    pos.set(m.pos.subarray(s * 3, s * 3 + 3), q * 3); os.set([m.os[s * 2]!, m.os[s * 2 + 1]!, m.poids[s]! / 255], q * 3)
    no.set([(t + 1) & 255, ((t + 1) >> 8) & 255, (t + 1) >> 16, 255], q * 4)
  }
  const g = new BufferGeometry(), uOs = { value: OS.map(() => new Matrix4()) }, N = 400
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('no', new BufferAttribute(no, 4, true)); g.setAttribute('os', new BufferAttribute(os, 3))
  const mat = new ShaderMaterial({ side: DoubleSide, blending: NoBlending, uniforms: { uOs }, vertexShader: `attribute vec4 no; attribute vec3 os; uniform mat4 uOs[${OS.length}]; varying vec4 vNo; void main(){ vNo = no; gl_Position = projectionMatrix * viewMatrix * vec4(((uOs[int(os.x + .5)] * os.z + uOs[int(os.y + .5)] * (1. - os.z)) * vec4(position, 1.)).xyz, 1.); }`, fragmentShader: 'varying vec4 vNo; void main(){ gl_FragColor = vNo; }' })
  const o = new Mesh(g, mat), s = new Scene(), cible = new WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), vu = new Uint8Array(nt), cam = new OrthographicCamera(-1.15, 1.15, 1.15, -1.15, 0.1, 12)
  o.frustumCulled = false; s.add(o)
  const b = masc.articulations, tourne = (n: (typeof OS)[number], a: number) => { b[OS.indexOf(n)]!.rotation.x = a }
  for (const pose of ['droit', 'victoire', 'garde'] as const) {
    if (pose !== 'droit') { masc.prendre(pose, true); masc.maj(0, 0, true) }
    if (pose === 'victoire') { tourne('cuisseG', -0.9); tourne('tibiaG', 1.1); tourne('cuisseD', 0.5); tourne('tibiaD', 0.5) }
    if (pose === 'garde') { tourne('cuisseG', -1.4); tourne('tibiaG', 1.4); tourne('cuisseD', -1.3); tourne('tibiaD', 1.4) }
    masc.groupe.updateWorldMatrix(true, true)
    b.forEach((e, i) => { const p = REPOS[OS[i]!]; uOs.value[i]!.makeTranslation(-p[0], -p[1], -p[2]).premultiply(e.matrixWorld) })
    for (const [h, n] of [[-0.35, 6], [0.15, 10], [0.7, 8], [1.35, 3]] as const) for (let k = 0; k < n; k++) {
      const a = ((k + h) / n) * Math.PI * 2
      cam.position.set(Math.sin(a) * Math.cos(h) * 5, 0.95 + Math.sin(h) * 5, Math.cos(a) * Math.cos(h) * 5); cam.lookAt(0, 0.95, 0); cam.updateMatrixWorld()
      r.setRenderTarget(cible); r.setClearColor(0, 0); r.clear(); r.render(s, cam); r.readRenderTargetPixels(cible, 0, 0, N, N, px)
      for (let q = 0; q < px.length; q += 4) { const i = px[q]! + (px[q + 1]! << 8) + (px[q + 2]! << 16); if (i) vu[i - 1] = 1 }
    }
  }
  t = 0
  for (const m of l) {
    const n = m.idx.length / 3, garde = vu.slice(t, t + n)
    t += n
    // Un peu de marge autour de ce qu'on a vu.
    for (let tour = 0; tour < 2; tour++) { const s = new Uint8Array(m.pos.length / 3); for (let k = 0; k < n; k++) if (garde[k]) for (let j = 0; j < 3; j++) s[m.idx[k * 3 + j]!] = 1; for (let k = 0; k < n; k++) if (s[m.idx[k * 3]!] || s[m.idx[k * 3 + 1]!] || s[m.idx[k * 3 + 2]!]) garde[k] = 1 }
    m.idx = m.idx.filter((_, k) => garde[Math.floor(k / 3)])
  }
  cible.dispose(); g.dispose(); mat.dispose()
}

/** Matière d'origine, étalée à plat dans l'image au lieu d'être posée sur le corps. L'alpha : 0 découpé, 1 normal, entre les deux il éclaire. */
function aPlat(m: Material, cote: number): Material {
  const k = m.clone() as MeshStandardMaterial
  Object.assign(k, { side: FrontSide, transparent: false, blending: NoBlending, depthTest: false, depthWrite: false, polygonOffset: false, toneMapped: false })
  k.onBeforeCompile = (s, w) => {
    m.onBeforeCompile(s, w)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 plat; attribute float bras;').replace('vBras = 0.;', 'vBras = bras;')
      .replace(/\}\s*$/, `gl_Position = vec4(plat / ${cote / 2}. - 1., 0., 1.); }`)
    const lueur = s.fragmentShader.includes('vec3 lueur') || s.fragmentShader.includes('lueur ='), oeil = s.fragmentShader.includes('vOeil')
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `vec3 fin_ = diffuseColor.rgb${lueur ? ' + lueur * .8' : ''}; float eclat_ = ${lueur ? 'clamp(max(lueur.r, max(lueur.g, lueur.b)), 0., 1.)' : '0.'};
      ${oeil ? 'fin_ = mix(fin_, vec3(1.), 1. - smoothstep(.17, .24, acos(clamp(dot(normalize(vOeil), normalize(uRegard + vec3(-.3, .34, .05))), -1., 1.))));' : ''}
      gl_FragColor = vec4(sRGBTransferOETF(vec4(clamp(fin_, 0., 1.), 1.)).rgb, diffuseColor.a < .5 ? 0. : 1. - .5 * eclat_);`)
  }
  k.customProgramCacheKey = () => `plat-${cote}-${m.type}-${m.customProgramCacheKey()}-${m.onBeforeCompile.toString().length}`
  return k
}
function peindre(l: Morceau[], idx: Uint32Array[], cases: Uint8Array, places: Float32Array, cote: number, r: WebGLRenderer): Uint8Array<ArrayBuffer> {
  const cible = new WebGLRenderTarget(cote, cote, { depthBuffer: false }), px = new Uint8Array(cote * cote * 4), s = new Scene(), finir: (() => void)[] = []
  let t = 0
  l.forEach((m, i) => {
    const I = idx[i]!, n = I.length
    if (!n) return
    const g = new BufferGeometry(), plat = new Float32Array(n * 2), W = new Float32Array(n * 3), noms = Object.keys(m.g.attributes).filter((a) => !a.startsWith('skin')), si = m.g.getAttribute('skinIndex'), sw = m.g.getAttribute('skinWeight'), t0 = t
    // Chaque triangle déborde un peu de sa place : les bords ne prennent pas la couleur du voisin.
    for (let k = 0; k < n; k += 3, t++) {
      const c = cases[t]!, L = c - 3, x = places[t * 6]!, y = places[t * 6 + 1]!, e = places[t * 6 + 2]! > x ? 1 : -1, X = x - 0.5 * e, Y = y - 0.5 * e, a = -0.5 / L, b = (c - 0.5) / L
      plat.set([X, Y, X + c * e, Y, X, Y + c * e], k * 2)
      W.set([1 - 2 * a, a, a, 1 - a - b, b, a, 1 - a - b, a, b], k * 3)
    }
    const etaler = (nom: string, taille: number, lire: (s: number, c: number) => number) => {
      const d = new Float32Array(n * taille)
      for (let k = 0; k < n; k += 3) for (let c = 0; c < taille; c++) { const A = lire(I[k]!, c), B = lire(I[k + 1]!, c), C = lire(I[k + 2]!, c); for (let j = 0; j < 3; j++) d[(k + j) * taille + c] = A * W[(k + j) * 3]! + B * W[(k + j) * 3 + 1]! + C * W[(k + j) * 3 + 2]! }
      g.setAttribute(nom, new BufferAttribute(d, taille))
    }
    for (const a of noms) { const b = m.g.getAttribute(a); etaler(a, b.itemSize, (s, c) => b.getComponent(s, c)) }
    etaler('bras', 1, si ? (s) => [0, 1, 2, 3].reduce((q, j) => q + (si.getComponent(s, j) > 3.5 && si.getComponent(s, j) < 9.5 ? sw.getComponent(s, j) : 0), 0) : () => 0)
    g.setAttribute('plat', new BufferAttribute(plat, 2))
    const k = aPlat(m.m, cote), o = new Mesh(g, k)
    o.frustumCulled = false; o.renderOrder = t0
    s.add(o); finir.push(() => { g.dispose(); k.dispose() })
  })
  r.setRenderTarget(cible); r.setClearColor(0, 0); r.clear(); r.render(s, new Camera())
  r.readRenderTargetPixels(cible, 0, 0, cote, cote, px)
  for (const f of finir) f()
  cible.dispose()
  return px
}

/** Refond la mascotte habillée. `but` : nombre de triangles visé ; `cote` : côté de l'image, en points. */
export async function fondre(masc: Mascotte, r: WebGLRenderer, but: number, cote = 512): Promise<Fonte> {
  await MeshoptSimplifier.ready
  const pose = masc.articulations.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone() })), avant = r.getRenderTarget(), fond = r.getClearColor(new Color()), a = r.getClearAlpha(), ombre = r.shadowMap.enabled
  r.shadowMap.enabled = false
  masc.redresser(); masc.groupe.updateWorldMatrix(true, true)
  const l = reunir(masc)
  degarnir(l, masc, r)
  masc.articulations.forEach((o, i) => { o.quaternion.copy(pose[i]!.q); o.position.copy(pose[i]!.p) })
  masc.groupe.updateWorldMatrix(true, true)

  const alleger = (e: number): Uint32Array[] => l.map((m) => (m.idx.length ? MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, m.nor, 3, [0.014, 0.014, 0.014], null, 0, e * m.k, ['ErrorAbsolute', 'Prune'])[0] : m.idx))
  let bas = 0.0002, haut = 0.05, idx = alleger(haut)
  for (let k = 0; k < 10; k++) { const e = Math.sqrt(bas * haut), t = alleger(e), n = t.reduce((s, x) => s + x.length, 0) / 3; if (n > but) bas = e; else { haut = e; idx = t } }

  // Le coin de chaque triangle fait face à son plus grand côté : son image se déforme moins.
  const longs: number[] = []
  l.forEach((m, i) => {
    const I = idx[i]!, D = (p: number, q: number) => Math.hypot(m.pos[p * 3]! - m.pos[q * 3]!, m.pos[p * 3 + 1]! - m.pos[q * 3 + 1]!, m.pos[p * 3 + 2]! - m.pos[q * 3 + 2]!)
    for (let k = 0; k < I.length; k += 3) {
      const [p, q, s] = [I[k]!, I[k + 1]!, I[k + 2]!], c = [D(q, s), D(s, p), D(p, q)], g = c.indexOf(Math.max(...c)), t = [p, q, s, p, q]
      I.set([t[g]!, t[g + 1]!, t[g + 2]!], k)
      longs.push(Math.max(c[(g + 1) % 3]!, c[(g + 2) % 3]!) * m.d)
    }
  })
  // Un coin d'image reste libre pour l'outil et la caisse (`rendu/outils.ts`).
  const tenir = (c: Uint8Array): Float32Array | null => { const plus = new Uint8Array(c.length + RESERVE).fill(4); plus.set(c); return ranger(plus, cote) }
  let cases = new Uint8Array(longs.length).fill(4), places = tenir(cases)
  if (!places) throw new Error('Trop de triangles pour cette image')
  for (let min = 20, max = 6000, k = 0; k < 14; k++) {
    const D = Math.sqrt(min * max), c = Uint8Array.from(longs, (x) => 2 ** Math.min(6, Math.max(2, Math.round(Math.log2(x * D + 3))))), p = tenir(c)
    if (p) { min = D; cases = c; places = p } else max = D
  }
  // Premier passage : la couleur moyenne de chaque triangle. On range ensuite les couleurs voisines côte à côte, l'image se compresse sans baver.
  let px = peindre(l, idx, cases, places, cote, r)
  const moyenne = (P: Float32Array, t: number): number[] => {
    const c = cases[t]!, x = Math.floor(P[t * 6]! / c) * c, y = Math.floor(P[t * 6 + 1]! / c) * c, premier = P[t * 6]! < x + c / 2, m = [0, 0, 0, 0, 0]
    for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) if (i + j < c - 1 === premier) { const q = ((y + j) * cote + x + i) * 4; if (px[q + 3]! > 100) { for (let k = 0; k < 4; k++) m[k]! += px[q + k]!; m[4]!++ } }
    return m.map((v) => v / (m[4] || 1))
  }
  const cle = Array.from(cases, (_, t) => { const [R, V, B] = moyenne(places!, t) as [number, number, number], y = 0.3 * R + 0.59 * V + 0.11 * B; return Math.round((R - y) / 9) * 1e6 + Math.round((B - y) / 9) * 1e3 + y })
  const ordre = Array.from(cases.keys()).sort((p, q) => cases[q]! - cases[p]! || cle[p]! - cle[q]!), ranges = Uint8Array.from(ordre, (t) => cases[t]!), P = tenir(ranges)!
  places = new Float32Array(places.length)
  ordre.forEach((t, k) => places!.set(P.subarray(k * 6, k * 6 + 6), t * 6))
  px = peindre(l, idx, cases, places, cote, r)
  r.setRenderTarget(avant); r.setClearColor(fond, a); r.shadowMap.enabled = ombre
  // La lumière propre passe du point au triangle : l'alpha ne dit plus que ce qui est découpé.
  const eclats = Uint8Array.from(ordre, (t) => { const m = moyenne(places!, t); return m[4] ? Math.min(255, (255 - m[3]!) * 2) : 0 })
  for (let i = 3; i < px.length; i += 4) px[i] = px[i]! > 100 ? 255 : 0

  let nv = 0
  const rangs = l.map((m, i) => { const q = new Int32Array(m.pos.length / 3).fill(-1); for (const s of idx[i]!) if (q[s]! < 0) q[s] = nv++; return q })
  const f: Fonte = { pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), os: new Uint8Array(nv * 2), poids: new Uint8Array(nv), idx: new Uint32Array(cases.length * 3), cases: ranges, eclats, image: { cote, px } }
  const suite: number[] = []
  l.forEach((m, i) => {
    rangs[i]!.forEach((d, s) => { if (d < 0) return; f.pos.set(m.pos.subarray(s * 3, s * 3 + 3), d * 3); f.nor.set(m.nor.subarray(s * 3, s * 3 + 3), d * 3); f.os.set(m.os.subarray(s * 2, s * 2 + 2), d * 2); f.poids[d] = m.poids[s]! })
    for (const s of idx[i]!) suite.push(rangs[i]![s]!)
  })
  ordre.forEach((t, k) => { for (let j = 0; j < 3; j++) f.idx[k * 3 + j] = suite[t * 3 + j]! })
  return f
}
