import { CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import type { Bien } from '../catalogue/biens.ts'
import type { TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'
import { DROITE, HAUT } from './camera.ts'
import { CARTE_LAMPES, LIRE_LAMPES, NEIGE, NUIT, TEINTE } from './formes.ts'
import { COLONNES_BIENS, IMAGES, PLANCHE, rangImage, type Villageois } from './images.ts'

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
export function planche(t: TypeEquipier | TypeHeros | Villageois): Promise<Texture> {
  let p = planches.get(t)
  if (!p) {
    p = new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}planches/${t}.webp`).then((x) => { x.colorSpace = SRGBColorSpace; x.anisotropy = 1; x.generateMipmaps = true; return x })
    p.catch(() => planches.delete(t))
    planches.set(t, p)
  }
  return p
}
export const HAUT_PERSO = 1.62
/** Tous les gens d'une même planche, en un dessin. b : colonne, ligne, éclat blanc, transparence ; c : teinte. La nuit les bleuit, les lampes les réchauffent. */
export function fairePersonnages(image: Texture, max: number, colonnes: number): Panneaux {
  const l = (HAUT_PERSO * PLANCHE.l) / PLANCHE.h
  return new Panneaux(max, new ShaderMaterial({
    uniforms: { ...axes(), uImage: { value: image }, uTeinte: TEINTE, uLampes: CARTE_LAMPES, uNuit: NUIT, uNeige: NEIGE }, transparent: true,
    vertexShader: SOMMET.replace('uniform vec3', `varying vec3 vLampe; ${LIRE_LAMPES} uniform vec3`).replace('vC = c;', 'vC = c; vLampe = lampe(a.xz);'),
    fragmentShader: `varying vec2 vUv; varying vec4 vB, vC; varying vec3 vLampe; uniform sampler2D uImage; uniform vec3 uTeinte;
      void main(){ vec2 q = vec2((vB.x + clamp(vUv.x, .01, .99)) / ${colonnes}., 1. - (vB.y + 1. - clamp(vUv.y, .01, .99)) / ${PLANCHE.directions}.);
        vec4 t = texture2D(uImage, q); if (t.a < .35) discard;
        gl_FragColor = vec4(mix(t.rgb * vC.rgb * (uTeinte + vLampe * 1.1), vec3(1.), vB.z), t.a * vB.w);
        #include <colorspace_fragment>
      }`,
  }), l, HAUT_PERSO, HAUT_PERSO / 2 - (PLANCHE.pied / PLANCHE.metres) * HAUT_PERSO)
}

/** Une bulle montre un bien, ou un petit signe. */
export type Pastille = Bien | 'pieces' | 'chantier' | 'dodo' | 'vide' | 'monte' | 'coeur' | 'commande'
const SIGNES = ['chantier', 'dodo', 'vide', 'monte', 'coeur', 'commande'] as const, C = COLONNES_BIENS, L = Math.ceil(IMAGES.length / C), CASE = 112
const rang = (p: Pastille): number => { const k = (SIGNES as readonly string[]).indexOf(p); return k >= 0 ? L * C + k : rangImage(p as Bien) }
/** Les biens de `public/biens.webp`, puis une ligne de signes dessinés. */
function dessinerPastilles(): CanvasTexture {
  const k = document.createElement('canvas')
  k.width = CASE * C; k.height = CASE * (L + 1)
  const x = k.getContext('2d')!, t = new CanvasTexture(k)
  t.colorSpace = SRGBColorSpace
  SIGNES.forEach((p, i) => {
    x.save(); x.translate((i + 0.5) * CASE, (L + 0.5) * CASE); x.scale(1.3, 1.3)
    x.fillStyle = '#3a1c06'; x.strokeStyle = '#3a1c06'; x.lineCap = x.lineJoin = 'round'
    if (p === 'chantier') { x.rotate(0.7); x.fillStyle = '#b5703a'; x.beginPath(); x.roundRect(-5, -12, 10, 46, 4); x.fill(); x.fillStyle = '#5b6673'; x.beginPath(); x.roundRect(-24, -32, 48, 21, 5); x.fill() }
    if (p === 'dodo') { x.fillStyle = '#3f5f9a'; x.font = '900 44px Figtree, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Zz', 0, 2) }
    if (p === 'vide') { x.fillStyle = '#c4351f'; x.beginPath(); x.roundRect(-6, -30, 12, 38, 6); x.fill(); x.beginPath(); x.arc(0, 22, 7.5, 0, 7); x.fill() }
    if (p === 'monte') { x.strokeStyle = '#17803f'; x.lineWidth = 12; x.beginPath(); x.moveTo(-20, 2); x.lineTo(0, -20); x.lineTo(20, 2); x.moveTo(0, -18); x.lineTo(0, 26); x.stroke() }
    if (p === 'coeur') { x.fillStyle = '#d63a5c'; x.beginPath(); x.moveTo(0, 28); x.bezierCurveTo(-46, -4, -24, -36, 0, -14); x.bezierCurveTo(24, -36, 46, -4, 0, 28); x.fill() }
    if (p === 'commande') { x.fillStyle = '#f2dcb4'; x.beginPath(); x.roundRect(-23, -30, 46, 60, 6); x.fill(); x.lineWidth = 3.5; x.stroke(); x.fillStyle = '#5b6673'; x.beginPath(); x.roundRect(-12, -36, 24, 12, 4); x.fill(); x.strokeStyle = '#17803f'; x.lineWidth = 7; x.beginPath(); x.moveTo(-11, 4); x.lineTo(-3, 13); x.lineTo(13, -8); x.stroke() }
    x.restore()
  })
  const i = new Image()
  i.onload = () => { x.drawImage(i, 0, 0); t.needsUpdate = true }
  i.src = `${import.meta.env.BASE_URL}biens.webp`
  return t
}
export const rangPastille = rang
/** Bulles et jauges. b.x ≥ 0 : bulle de ce rang, b.y : fond jaune si c'est plein ; b.x < 0 : jauge, b.y la part remplie, b.z sa teinte (0 allié, 1 ennemi, 2 chantier). */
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
        else {
          vec2 q = vUv * 2. - 1., m = q - vec2(0., .14); float d = min(length(m) - .80, max(abs(q.x) - (q.y + .98) * .6, q.y + .45)), bord = fwidth(d);
          float a = smoothstep(bord, -bord, d); vec4 ombre = vec4(0., 0., 0., .28 * smoothstep(.12, -.05, d));
          vec3 fond = mix(vec3(1., .93, .84), vec3(1., .62, .10), vB.y); fond = mix(fond, fond * vec3(.62, .5, .42), smoothstep(-.1, -.06, d)); fond *= .94 + .1 * smoothstep(-.6, .7, q.y);
          vec2 c = vec2(mod(vB.x, ${C}.), floor(vB.x / ${C}.)), i = m / 1.2 + .5;
          if (i.x > 0. && i.y > 0. && i.x < 1. && i.y < 1.) { vec4 t = texture2D(uImage, vec2((c.x + i.x) / ${C}., 1. - (c.y + 1. - i.y) / ${L + 1}.)); fond = mix(fond, t.rgb, t.a); }
          gl_FragColor = vec4(mix(ombre.rgb, fond, a), max(ombre.a, a) * vC.a);
          if (gl_FragColor.a < .02) discard;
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
