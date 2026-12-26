import { DataTexture, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, RedFormat, ShaderMaterial, UnsignedByteType, Vector4 } from 'three'
import { TAILLE } from '../catalogue/economie.ts'
import { COTE, MARGE } from '../domaine/combat/chemins.ts'

export type Quartier = 'maison' | 'salon' | 'chambre' | 'bureau' | 'canapeville'
/** Teintes du sol : la dalle de la salle, puis l'herbe autour. */
const TEINTES: Record<Quartier, [string, string]> = {
  maison: ['vec3(.355,.30,.262)', 'vec3(.235,.27,.095)'], salon: ['vec3(.33,.235,.21)', 'vec3(.26,.23,.10)'], chambre: ['vec3(.245,.255,.36)', 'vec3(.13,.20,.17)'],
  bureau: ['vec3(.29,.30,.31)', 'vec3(.19,.22,.14)'], canapeville: ['vec3(.28,.205,.33)', 'vec3(.17,.14,.20)'],
}
const BRUIT = `float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`

/** Le terrain : dalles de salle au centre, herbe et chemin autour. Plus calme que les bâtiments. */
export function faireSol(q: Quartier): Mesh<PlaneGeometry, MeshLambertMaterial> & { grille: { value: number } } {
  const g = new PlaneGeometry(150, 150), m = new MeshLambertMaterial({ color: '#ffffff' }), grille = { value: 0 }
  g.rotateX(-Math.PI / 2)
  g.translate(TAILLE / 2, 0, TAILLE / 2)
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrille = grille
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSol; uniform float uGrille; ${BRUIT}`)
      .replace('#include <color_fragment>', `
        vec2 p = vSol; float T = ${TAILLE}.;
        vec2 d2 = max(max(-p, p - T), 0.); float bord = length(d2) + min(max(max(-p.x, p.x - T), max(-p.y, p.y - T)), 0.);
        float n = bruit(p * .55) * .6 + bruit(p * 2.3) * .4;
        vec3 herbe = ${TEINTES[q][1]} * (.78 + .5 * n) * (1. - .16 * step(.5, bruit(p * 6.)));
        herbe = mix(herbe, herbe * vec3(1.5, 1.15, .8), smoothstep(.55, .8, bruit(p * .17 + 7.)) * .5);
        vec2 c4 = fract(p / 2.) , e4 = min(c4, 1. - c4); float joint = smoothstep(.0, .022, min(e4.x, e4.y));
        vec2 i4 = floor(p / 2.);
        vec3 dalle = ${TEINTES[q][0]} * (.93 + .1 * h2(i4) + .07 * (n - .5)) * (.84 + .16 * joint) * (1. + .05 * mod(i4.x + i4.y, 2.));
        dalle *= 1. - .1 * step(.93, h2(floor(p * 9.)));
        // Bordure peinte, puis l'herbe mange un peu la dalle.
        float ligne = smoothstep(.09, .05, abs(bord + .55));
        dalle = mix(dalle, vec3(.95, .42, .1) * .8, ligne * .55);
        vec3 col = mix(dalle, herbe, smoothstep(.05, .3, bord + (n - .5) * .35));
        col *= 1. - .35 * smoothstep(.55, .0, abs(bord - .1)) * .5;
        vec2 g1 = abs(fract(p - .5) - .5); float fil = 1. - smoothstep(.0, .035, min(g1.x, g1.y));
        col = mix(col, col * 1.65 + .035, fil * uGrille * step(bord, 0.) * .55);
        col *= mix(1., .22, smoothstep(9., 30., bord));
        diffuseColor.rgb = col;`)
  }
  m.customProgramCacheKey = () => `sol-${q}`
  const o = new Mesh(g, m) as unknown as Mesh<PlaneGeometry, MeshLambertMaterial> & { grille: { value: number } }
  o.receiveShadow = true
  o.grille = grille
  return o
}

export const RIEN = 0, OUI = 1, NON = 2, INTERDIT = 3, CHOISI = 4
/** Repères posés au sol en un seul dessin : cases permises, refusées (hachurées), zone interdite, et quelques cercles. */
export class Reperes {
  readonly objet: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly cases = new Uint8Array(COTE * COTE)
  private readonly image: DataTexture
  private readonly u: Record<string, { value: unknown }>
  constructor() {
    this.image = new DataTexture(this.cases, COTE, COTE, RedFormat, UnsignedByteType)
    this.image.magFilter = this.image.minFilter = NearestFilter
    this.image.unpackAlignment = 1
    this.u = { uCases: { value: this.image }, uCercles: { value: Array.from({ length: 6 }, () => new Vector4()) }, uTemps: { value: 0 }, uForce: { value: 1 } }
    const g = new PlaneGeometry(COTE, COTE)
    g.rotateX(-Math.PI / 2); g.translate(TAILLE / 2, 0.03, TAILLE / 2)
    this.objet = new Mesh(g, new ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vP; uniform sampler2D uCases; uniform vec4 uCercles[6]; uniform float uTemps, uForce;
        void main(){
          vec2 q = vP + ${MARGE}.; float v = floor(texture2D(uCases, (floor(q) + .5) / ${COTE}.).r * 255. + .5);
          vec2 f = fract(vP), e = min(f, 1. - f); float bord = 1. - smoothstep(.03, .07, min(e.x, e.y)), hach = step(.5, fract((vP.x + vP.y) * 1.5));
          vec4 c = vec4(0.);
          if (v == 1.) c = vec4(.30, .92, .55, .34 + .35 * bord);
          else if (v == 2.) c = vec4(1., .27, .2, .28 + .34 * hach + .2 * bord);
          else if (v == 3.) c = vec4(1., .36, .24, (.12 + .13 * step(.5, fract((vP.x + vP.y) * .75))) * uForce);
          else if (v == 4.) c = vec4(1., .72, .32, .22 + .5 * bord);
          for (int i = 0; i < 6; i++) { vec4 k = uCercles[i]; if (k.z <= 0.) continue; float d = distance(vP, k.xy), a = smoothstep(k.z, k.z - .06, d);
            vec3 t = k.w < .5 ? vec3(1.) : k.w < 1.5 ? vec3(.3, .95, .6) : k.w < 2.5 ? vec3(.75, .5, 1.) : vec3(1., .35, .25);
            float r = a * (smoothstep(k.z - .22, k.z - .08, d) * .75 + (k.w > .5 ? .2 + .06 * sin(uTemps * 5. - d * 4.) : .07)); c = vec4(mix(c.rgb, t, r / max(.001, r + c.a * (1. - r))), r + c.a * (1. - r)); }
          if (c.a < .01) discard; gl_FragColor = vec4(c.rgb, c.a);
        }`,
    }))
    this.objet.renderOrder = 1
    this.objet.visible = false
  }
  /** Efface les cases puis pose celles-ci, en coordonnées du terrain. */
  montrer(l: readonly [number, number, number][], fond?: Uint8Array) {
    this.cases.fill(RIEN)
    if (fond) for (let i = 0; i < fond.length; i++) if (fond[i]) this.cases[i] = INTERDIT
    for (const [x, y, v] of l) { const i = (y + MARGE) * COTE + x + MARGE; if (x >= -MARGE && y >= -MARGE && x < TAILLE + MARGE && y < TAILLE + MARGE) this.cases[i] = v }
    this.image.needsUpdate = true
    this.pleines = l.length > 0 || !!fond
    this.voir()
  }
  private pleines = false
  private rondes = false
  /** Cercles : milieu, rayon, teinte (0 portée, 1 soin, 2 musique, 3 danger). */
  cercles(l: readonly [number, number, number, number][]) {
    const u = this.u.uCercles!.value as Vector4[]
    u.forEach((c, i) => { const v = l[i]; if (v) c.set(...v); else c.set(0, 0, 0, 0) })
    this.rondes = l.length > 0
    this.voir()
  }
  /** Pendant une pose, les cases se voient à travers les bâtiments. */
  devant(oui: boolean) { this.objet.material.depthTest = !oui }
  force(f: number) { this.u.uForce!.value = f }
  temps(t: number) { this.u.uTemps!.value = t }
  private voir() { this.objet.visible = this.pleines || this.rondes }
}
