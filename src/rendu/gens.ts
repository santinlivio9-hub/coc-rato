import { BufferAttribute, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, NearestFilter, RGBAFormat, SRGBColorSpace, Texture, type Scene } from 'three'
import { ranger, type Fonte } from '../mascotte/fondre.ts'
import { CARTE_LAMPES, LIRE_LAMPES, NEIGE, NUIT } from './formes.ts'
import { NB_OS, type Corps, type Tenue } from './mouvements.ts'

/** L'image d'un personnage, en fichier. */
async function enFichier({ cote, px }: Fonte['image']): Promise<Uint8Array> {
  const k = document.createElement('canvas')
  k.width = k.height = cote
  k.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), cote, cote), 0, 0)
  const b = await new Promise<Blob | null>((f) => k.toBlob(f, 'image/webp', 0.88))
  return new Uint8Array(await b!.arrayBuffer())
}
interface Tete { n: number; nt: number; lo: number[]; hi: number[]; tenue: Tenue; cote: number; type: string }
/** Range une allure dans un petit fichier : positions sur 16 bits, normales sur 8, deux os par sommet, puis l'image. */
export async function emballer(f: Fonte, tenue: Tenue = 'main'): Promise<Uint8Array<ArrayBuffer>> {
  const n = f.pos.length / 3, nt = f.cases.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], image = await enFichier(f.image)
  f.pos.forEach((v, i) => { const c = i % 3; lo[c] = Math.min(lo[c]!, v); hi[c] = Math.max(hi[c]!, v) })
  const t: Tete = { n, nt, lo, hi, tenue, cote: f.image.cote, type: image[0] === 0x89 ? 'image/png' : 'image/webp' }, tete = new TextEncoder().encode(JSON.stringify(t)), L = 4 + tete.length, r = new Uint8Array(L + n * 12 + nt * 8 + image.length), v = new DataView(r.buffer)
  v.setUint32(0, tete.length, true); r.set(tete, 4)
  let q = L
  f.pos.forEach((x, i) => { const c = i % 3; v.setUint16(q + i * 2, Math.round(((x - lo[c]!) / (hi[c]! - lo[c]! || 1)) * 65_535), true) }); q += n * 6
  f.nor.forEach((x, i) => v.setInt8(q + i, Math.round(Math.min(1, Math.max(-1, x)) * 127))); q += n * 3
  r.set(f.os, q); q += n * 2
  r.set(f.poids, q); q += n
  r.set(f.cases, q); q += nt
  r.set(f.eclats, q); q += nt
  f.idx.forEach((x, i) => v.setUint16(q + i * 2, x, true)); q += nt * 6
  r.set(image, q)
  return r
}
interface Allure { g: InstancedBufferGeometry; tenue: Tenue; image: Texture }
async function deballer(b: ArrayBuffer): Promise<Allure> {
  const v = new DataView(b), o = new Uint8Array(b), L = v.getUint32(0, true), { n, nt, lo, hi, tenue, cote, type } = JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + L))) as Tete
  const P = 4 + L, N = P + n * 6, O = N + n * 3, W = O + n * 2, C = W + n, E = C + nt, I = E + nt, places = ranger(o.slice(C, C + nt), cote)!
  // Chaque triangle a son morceau d'image : ses trois sommets lui sont propres.
  const m = nt * 3, pos = new Float32Array(m * 3), nor = new Int8Array(m * 4), os = new Uint8Array(m * 4), uv = new Uint16Array(m * 2)
  for (let k = 0; k < m; k++) {
    const s = v.getUint16(I + k * 2, true)
    for (let c = 0; c < 3; c++) { pos[k * 3 + c] = lo[c]! + (v.getUint16(P + (s * 3 + c) * 2, true) / 65_535) * (hi[c]! - lo[c]!); nor[k * 4 + c] = v.getInt8(N + s * 3 + c) }
    os[k * 4] = o[O + s * 2]!; os[k * 4 + 1] = o[O + s * 2 + 1]!; os[k * 4 + 2] = o[W + s]!; os[k * 4 + 3] = o[E + Math.floor(k / 3)]!
    uv[k * 2] = Math.round((places[k * 2]! / cote) * 65_535); uv[k * 2 + 1] = Math.round((places[k * 2 + 1]! / cote) * 65_535)
  }
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setAttribute('aOs', new BufferAttribute(os, 4)); g.setAttribute('place', new BufferAttribute(uv, 2, true))
  const im = new Image(), u = URL.createObjectURL(new Blob([o.slice(I + nt * 6)], { type }))
  im.src = u
  await im.decode()
  URL.revokeObjectURL(u)
  const image = new Texture(im)
  image.flipY = false; image.colorSpace = SRGBColorSpace; image.minFilter = LinearMipmapLinearFilter; image.needsUpdate = true
  return { g, tenue, image }
}

/** Peau, tissus et cheveux des habitants : leur image, et un squelette lu dans une petite texture. */
function matiereGens(os: DataTexture, image: Texture): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ color: '#ffffff' })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uOs: { value: os }, uImage: { value: image }, uNuit: NUIT, uNeige: NEIGE, uLampes: CARTE_LAMPES })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D uOs; attribute vec4 aOs; attribute vec2 place; attribute vec3 teinte; varying vec2 vPlace; varying vec3 vTeinte, vMonde; varying float vEclat;
      mat4 osDe(float o) { ivec2 p = ivec2(int(o + .5) * 3, gl_InstanceID); vec4 a = texelFetch(uOs, p, 0), b = texelFetch(uOs, p + ivec2(1, 0), 0), c = texelFetch(uOs, p + ivec2(2, 0), 0); return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }`)
      .replace('#include <beginnormal_vertex>', 'float part = aOs.z / 255.; mat4 lien = osDe(aOs.x) * part + osDe(aOs.y) * (1. - part);\nvec3 objectNormal = normalize(mat3(lien) * normal.xyz);')
      .replace('#include <begin_vertex>', 'vec3 transformed = (lien * vec4(position, 1.)).xyz;\nvMonde = transformed; vPlace = place; vTeinte = teinte; vEclat = aOs.w / 255.;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uImage; varying vec2 vPlace; varying vec3 vTeinte, vMonde; varying float vEclat; ${LIRE_LAMPES}`)
      .replace('#include <color_fragment>', 'vec4 peint = texture2D(uImage, vPlace, -.8); if (peint.a < .5) discard; diffuseColor.rgb = mix(peint.rgb, vec3(.42, .42, .46), .04) * vTeinte;')
      // Liseré clair à contre-jour : ils se détachent du décor, même petits.
      .replace('#include <opaque_fragment>', `float bord = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6);
        outgoingLight += diffuseColor.rgb * (lampe(vMonde.xz) * 1.5 + .16 + bord * (.75 - .45 * uNuit)) + peint.rgb * vEclat * (1. + .8 * uNuit);\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'gens'
  return m
}

/** Toutes les personnes qui se ressemblent : un seul appel de dessin. */
class Groupe {
  readonly tenue: Tenue
  n = 0
  private max = 0
  private T = new Float32Array(0)
  private os!: DataTexture
  private readonly image: Texture
  private teintes!: InstancedBufferAttribute
  private objet: Mesh<InstancedBufferGeometry, MeshLambertMaterial> | null = null
  private readonly g: InstancedBufferGeometry
  private readonly scene: Scene
  constructor(scene: Scene, a: Allure) { this.scene = scene; this.g = a.g; this.tenue = a.tenue; this.image = a.image; this.agrandir(8) }
  private agrandir(max: number) {
    const T = new Float32Array(max * NB_OS * 12), c = new InstancedBufferAttribute(new Float32Array(max * 3), 3)
    T.set(this.T)
    if (this.objet) { (c.array as Float32Array).set(this.teintes.array); this.os.dispose(); this.objet.material.dispose(); this.objet.removeFromParent() }
    this.T = T; this.max = max; this.teintes = c
    this.os = new DataTexture(T, NB_OS * 3, max, RGBAFormat, FloatType)
    this.os.magFilter = this.os.minFilter = NearestFilter
    this.g.setAttribute('teinte', c)
    this.objet = new Mesh(this.g, matiereGens(this.os, this.image))
    this.objet.frustumCulled = false; this.objet.receiveShadow = true
    this.scene.add(this.objet)
  }
  ajouter(c: Corps, x: number, h: number, z: number, taille: number, r: number, v: number, b: number) {
    if (this.n >= this.max) this.agrandir(this.max * 2)
    c.ecrire(this.T, this.n * NB_OS * 12, x, h, z, taille, this.tenue)
    this.teintes.setXYZ(this.n++, r, v, b)
  }
  poser() { const o = this.objet!; this.g.instanceCount = this.n; o.visible = this.n > 0; if (this.n) { this.os.needsUpdate = true; this.teintes.needsUpdate = true } }
  liberer() { this.objet?.removeFromParent(); this.objet?.material.dispose(); this.os.dispose(); this.image.dispose(); this.g.dispose() }
}

const memoire = new Map<string, Promise<ArrayBuffer>>()
/** Fichier d'une allure de `public/gens`, gardé en mémoire. */
export function lireAllure(nom: string): Promise<ArrayBuffer> {
  let p = memoire.get(nom)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}gens/${nom}.bin`).then((r) => { if (!r.ok || !r.body) throw new Error(`Allure introuvable : ${nom}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() })
    p.catch(() => memoire.delete(nom))
    memoire.set(nom, p)
  }
  return p
}
/** Allure faite sur place : un héros habillé par le joueur. */
export function poserAllure(nom: string, b: ArrayBuffer): void { memoire.set(nom, Promise.resolve(b)) }
/** Retour à la tenue de départ. */
export function retirerAllure(nom: string): void { memoire.delete(nom) }

/** Les personnages à l'écran. */
export class Foule {
  private readonly l = new Map<string, Groupe | null>()
  private readonly scene: Scene
  private fini = false
  constructor(scene: Scene) { this.scene = scene }
  preparer(noms: Iterable<string>, pret: () => void) {
    for (const nom of new Set(noms)) {
      if (this.l.has(nom)) continue
      this.l.set(nom, null)
      lireAllure(nom).then(deballer).then((a) => { if (this.fini || this.l.get(nom)) { a.g.dispose(); a.image.dispose(); return } this.l.set(nom, new Groupe(this.scene, a)); pret() }, () => { this.l.delete(nom) })
    }
  }
  /** Des allures se chargent encore. */
  get attend(): boolean { return [...this.l.values()].includes(null) }
  /** Le joueur a changé d'habits : on refait son personnage. */
  oublier(nom: string) { this.l.get(nom)?.liberer(); this.l.delete(nom) }
  vider() { for (const g of this.l.values()) if (g) g.n = 0 }
  ajouter(nom: string, c: Corps, x: number, h: number, z: number, taille = 1, r = 1, v = 1, b = 1) { this.l.get(nom)?.ajouter(c, x, h, z, taille, r, v, b) }
  poser() { for (const g of this.l.values()) g?.poser() }
  liberer() { this.fini = true; for (const g of this.l.values()) g?.liberer(); this.l.clear() }
}
