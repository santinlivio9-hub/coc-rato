import { CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import type { TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'
import { DROITE, HAUT } from './camera.ts'
import { COLONNES, PLANCHE } from './images.ts'

/** Un rectangle face caméra par instance. `a` : lieu et taille ; `b` : quatre nombres libres pour le dessin. */
export class Panneaux {
  readonly objet: Mesh<InstancedBufferGeometry, ShaderMaterial>
  private readonly a: InstancedBufferAttribute
  private readonly b: InstancedBufferAttribute
  private readonly c: InstancedBufferAttribute
  private n = 0
  readonly max: number
  constructor(max: number, materiau: ShaderMaterial, l = 1, h = 1, ancre = 0) {
    this.max = max
    const p = new PlaneGeometry(l, h).translate(0, ancre, 0), g = new InstancedBufferGeometry()
    g.index = p.index
    for (const n of ['position', 'uv']) g.setAttribute(n, p.getAttribute(n))
    const attribut = () => { const t = new InstancedBufferAttribute(new Float32Array(max * 4), 4); t.setUsage(DynamicDrawUsage); return t }
    this.a = attribut(); this.b = attribut(); this.c = attribut()
    g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.setAttribute('c', this.c)
    g.instanceCount = 0
    this.objet = new Mesh(g, materiau)
    this.objet.frustumCulled = false
  }
  vider() { this.n = 0 }
  ajouter(x: number, y: number, z: number, taille: number, b0: number, b1 = 0, b2 = 0, b3 = 0, c0 = 1, c1 = 1, c2 = 1, c3 = 1) {
    if (this.n >= this.max) return
    const k = this.n++ * 4, a = this.a.array, b = this.b.array, c = this.c.array
    a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = taille; b[k] = b0; b[k + 1] = b1; b[k + 2] = b2; b[k + 3] = b3; c[k] = c0; c[k + 1] = c1; c[k + 2] = c2; c[k + 3] = c3
  }
  poser() {
    this.objet.geometry.instanceCount = this.n
    this.objet.visible = this.n > 0
    for (const t of [this.a, this.b, this.c]) { t.clearUpdateRanges(); t.addUpdateRange(0, this.n * 4); t.needsUpdate = true }
  }
  liberer() { this.objet.geometry.dispose(); this.objet.material.dispose() }
}
const SOMMET = `attribute vec4 a, b, c; varying vec2 vUv; varying vec4 vB, vC; uniform vec3 uDroite, uHaut;
  void main(){ vUv = uv; vB = b; vC = c; vec3 p = a.xyz + (uDroite * position.x + uHaut * position.y) * a.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    // Un peu vers l'avant : les pieds ne rentrent pas dans le sol.
    gl_Position.z -= .0058; }`
const axes = () => ({ uDroite: { value: DROITE }, uHaut: { value: HAUT } })

const planches = new Map<string, Promise<Texture>>()
/** Planche d'un personnage, chargée une fois et gardée. */
export function planche(t: TypeEquipier | TypeHeros): Promise<Texture> {
  let p = planches.get(t)
  if (!p) {
    p = new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}planches/${t}.webp`).then((x) => { x.colorSpace = SRGBColorSpace; x.anisotropy = 1; x.generateMipmaps = true; return x })
    p.catch(() => planches.delete(t))
    planches.set(t, p)
  }
  return p
}
export const HAUT_PERSO = 1.62
/** Tous les équipiers d'un même type, en un dessin. b : colonne, ligne, éclat blanc, transparence ; c : teinte. */
export function fairePersonnages(image: Texture, max: number): Panneaux {
  const l = (HAUT_PERSO * PLANCHE.l) / PLANCHE.h
  return new Panneaux(max, new ShaderMaterial({
    uniforms: { ...axes(), uImage: { value: image } }, transparent: true, vertexShader: SOMMET,
    fragmentShader: `varying vec2 vUv; varying vec4 vB, vC; uniform sampler2D uImage;
      void main(){ vec2 q = vec2((vB.x + clamp(vUv.x, .01, .99)) / ${COLONNES}., 1. - (vB.y + 1. - clamp(vUv.y, .01, .99)) / ${PLANCHE.directions}.);
        vec4 t = texture2D(uImage, q); if (t.a < .35) discard;
        gl_FragColor = vec4(mix(t.rgb * vC.rgb, vec3(1.), vB.z), t.a * vB.w);
        #include <colorspace_fragment>
      }`,
  }), l, HAUT_PERSO, HAUT_PERSO / 2 - (PLANCHE.pied / PLANCHE.metres) * HAUT_PERSO)
}

export type Pastille = 'fonte' | 'proteines' | 'plein' | 'plein-proteines' | 'chantier' | 'dodo'
const PASTILLES: Pastille[] = ['fonte', 'proteines', 'plein', 'plein-proteines', 'chantier', 'dodo']
function dessinerPastilles(): CanvasTexture {
  const k = document.createElement('canvas'), S = 128
  k.width = S * PASTILLES.length; k.height = S
  const x = k.getContext('2d')!
  PASTILLES.forEach((p, i) => {
    x.save(); x.translate(i * S + S / 2, S / 2 - 6)
    x.fillStyle = '#00000055'; x.beginPath(); x.ellipse(0, 6, 50, 50, 0, 0, 7); x.fill()
    x.fillStyle = p.startsWith('plein') ? '#ffcb45' : p === 'chantier' ? '#ff9b3d' : '#fff6ee'
    x.beginPath(); x.arc(0, 0, 48, 0, 7); x.moveTo(-14, 42); x.lineTo(0, 64); x.lineTo(14, 42); x.fill()
    if (p === 'fonte' || p === 'plein') { x.fillStyle = p === 'plein' ? '#4a2c00' : '#35323b'; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); x.strokeStyle = p === 'plein' ? '#ffcb45' : '#f07a3a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 19, 0, 7); x.stroke(); x.fillStyle = '#fff6ee'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill() }
    if (p.endsWith('proteines')) { x.fillStyle = '#17a869'; x.beginPath(); x.roundRect(-19, -32, 38, 14, 5); x.fill(); x.fillStyle = '#7de0b4'; x.beginPath(); x.moveTo(-16, -16); x.lineTo(16, -16); x.lineTo(12, 32); x.lineTo(-12, 32); x.closePath(); x.fill(); x.fillStyle = '#c98f55'; x.beginPath(); x.moveTo(-15, 0); x.lineTo(15, 0); x.lineTo(12, 32); x.lineTo(-12, 32); x.closePath(); x.fill() }
    if (p === 'chantier') { x.fillStyle = '#3a1c06'; x.rotate(0.7); x.beginPath(); x.roundRect(-5, -14, 10, 44, 4); x.fill(); x.beginPath(); x.roundRect(-22, -30, 44, 19, 5); x.fill() }
    if (p === 'dodo') { x.fillStyle = '#3f5f9a'; x.font = '900 42px Figtree, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Zz', 0, 2) }
    x.restore()
  })
  const t = new CanvasTexture(k)
  t.colorSpace = SRGBColorSpace
  return t
}
export const rangPastille = (p: Pastille): number => PASTILLES.indexOf(p)
/** Bulles et barres de vie. b.x ≥ 0 : bulle de ce rang ; b.x < 0 : barre, b.y la part remplie, b.z sa teinte (0 allié, 1 ennemi, 2 chantier). */
export function faireBulles(max: number): Panneaux {
  const p = new Panneaux(max, new ShaderMaterial({
    uniforms: { ...axes(), uImage: { value: dessinerPastilles() } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: SOMMET,
    fragmentShader: `varying vec2 vUv; varying vec4 vB, vC; uniform sampler2D uImage;
      void main(){
        if (vB.x < 0.) { vec2 q = vec2(vUv.x, (vUv.y - .5) * 5.5 + .5); if (q.y < 0. || q.y > 1.) discard;
          vec2 e = abs(q - .5) * vec2(5.5, 1.); float r = length(max(e - vec2(2.75 - .5, 0.), 0.)); if (r > .5) discard;
          bool dedans = q.x < .03 + vB.y * .94 && r < .34 && q.x > .03;
          vec3 t = vB.z < .5 ? vec3(.24, .86, .5) : vB.z < 1.5 ? vec3(1., .38, .2) : vec3(1., .74, .2);
          gl_FragColor = dedans ? vec4(t * (q.y > .5 ? 1.12 : .9), vC.a) : vec4(.09, .05, .06, .82 * vC.a); }
        else { vec4 t = texture2D(uImage, vec2((vB.x + vUv.x) / ${PASTILLES.length}., vUv.y)); if (t.a < .02) discard; gl_FragColor = vec4(t.rgb, t.a * vC.a);
        #include <colorspace_fragment>
        }
      }`,
  }))
  p.objet.renderOrder = 20
  return p
}
/** Éclats, fumée, étincelles, anneaux et ombres rondes. b : forme (0 rond doux, 1 éclat, 2 anneau, 3 ombre), angle, transparence, dureté. */
export function faireGrains(max: number, sol = false): Panneaux {
  const p = new Panneaux(max, new ShaderMaterial({
    uniforms: axes(), transparent: true, depthWrite: false, depthTest: true,
    vertexShader: sol ? 'attribute vec4 a, b, c; varying vec2 vUv; varying vec4 vB, vC; void main(){ vUv = uv; vB = b; vC = c; gl_Position = projectionMatrix * viewMatrix * vec4(a.x + position.x * a.w, a.y, a.z - position.y * a.w, 1.); }' : SOMMET,
    fragmentShader: `varying vec2 vUv; varying vec4 vB, vC;
      void main(){ vec2 q = vUv * 2. - 1.; float d = length(q), f;
        if (vB.x < .5) f = smoothstep(1., vB.w, d);
        else if (vB.x < 1.5) { float s = sin(vB.y), c = cos(vB.y); q = mat2(c, -s, s, c) * q; f = step(max(abs(q.x) * 1.3, abs(q.y) * 1.9), .9); }
        else if (vB.x < 2.5) f = smoothstep(1., .93, d) * smoothstep(.62, .9, d);
        else f = smoothstep(1., .25, d);
        f *= vB.z; if (f < .01) discard; gl_FragColor = vec4(vC.rgb, f); }`,
  }))
  p.objet.renderOrder = sol ? 2 : 15
  return p
}
