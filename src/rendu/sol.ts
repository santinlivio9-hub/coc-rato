import { DataTexture, LinearFilter, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, RedFormat, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector4 } from 'three'
import { PARCELLE, PARCELLES, ROUTE, TAILLE } from '../catalogue/economie.ts'
import { MARGE } from '../domaine/combat/chemins.ts'
import { surRoute } from '../domaine/terrain.ts'
import { CARTE_LAMPES, LIRE_LAMPES, NEIGE, NUIT, TEMPS } from './formes.ts'

export type Quartier = 'maison' | 'salon' | 'chambre' | 'bureau' | 'canapeville'
/** Chez La Flemme : un tapis par quartier, et l'herbe autour. */
const TAPIS: Record<Exclude<Quartier, 'maison'>, { herbe: string; tapis: string }> = {
  // Parquet, moquette à pois, dalles de bureau, velours à losanges
  salon: { herbe: '.27,.25,.10', tapis: 'vec2 b = p * vec2(.42, 2.2); b.x += .37 * mod(floor(b.y), 3.); vec2 f = fract(b), i = floor(b); tapis = vec3(.40, .235, .125) * (.78 + .34 * h2(i)) * (.72 + .28 * smoothstep(0., .05, min(f.y, 1. - f.y))) * (.8 + .2 * smoothstep(0., .012, min(f.x, 1. - f.x)));' },
  chambre: { herbe: '.13,.22,.19', tapis: 'vec2 b = p * .8; b.x += .5 * mod(floor(b.y), 2.); float r = length(fract(b) - .5); tapis = mix(vec3(.20, .25, .48), vec3(.42, .48, .74), smoothstep(.17, .13, r)) * (.93 + .12 * n);' },
  bureau: { herbe: '.20,.25,.15', tapis: 'vec2 i = floor(p / 2.), f = fract(p / 2.); vec2 e = min(f, 1. - f); tapis = mix(vec3(.30, .325, .34), vec3(.36, .385, .395), mod(i.x + i.y, 2.)) * (.94 + .1 * h2(i)) * (.82 + .18 * smoothstep(0., .02, min(e.x, e.y)));' },
  canapeville: { herbe: '.18,.15,.22', tapis: 'vec2 b = vec2(p.x + p.y, p.x - p.y) * .35; vec2 f = abs(fract(b) - .5); float d = max(f.x, f.y); tapis = mix(vec3(.29, .16, .38), vec3(.34, .20, .44), step(.5, fract((floor(b.x) + floor(b.y)) * .5))) * (.92 + .14 * n); tapis = mix(tapis, vec3(.72, .48, .20), smoothstep(.475, .49, d) * .55);' },
}
const BRUIT = `float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`

/** La rivière passe au nord du village ; la route la franchit sur un pont. */
export const RIVIERE = { z: -6.6, demi: 1.55, route: ROUTE + 0.5 }
export const milieuRiviere = (x: number): number => RIVIERE.z + 0.9 * Math.sin((x - RIVIERE.route) * 0.17) + 0.45 * Math.sin((x - RIVIERE.route) * 0.41)

export interface Sol { objet: Mesh<PlaneGeometry, MeshLambertMaterial>; grille: { value: number }; /** Chemins et parcelles à dessiner. */ carte(chemins: Readonly<Record<string, number>>, parcelles: readonly number[]): void; liberer(): void }

/** Le terrain. Village : herbe tondue chez soi, herbe folle ailleurs, chemins aux bords ronds, rivière et route. */
export function faireSol(q: Quartier, cote = TAILLE): Sol {
  const g = new PlaneGeometry(190, 190), m = new MeshLambertMaterial({ color: '#ffffff' }), grille = { value: 0 }, points = new Uint8Array(cote * cote * 4), t = new DataTexture(points, cote, cote, RGBAFormat)
  t.magFilter = t.minFilter = LinearFilter
  const maison = q === 'maison', f = maison ? null : TAPIS[q]
  g.rotateX(-Math.PI / 2)
  g.translate(cote / 2, 0, cote / 2)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrille: grille, uCarte: { value: t }, uTemps: TEMPS, uNuit: NUIT, uNeige: NEIGE, uLampes: CARTE_LAMPES })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSol; uniform float uGrille, uTemps; uniform sampler2D uCarte; ${LIRE_LAMPES} ${BRUIT}`)
      .replace('#include <color_fragment>', `
        vec2 p = vSol; float T = ${cote}., cases = fwidth(p.x) + fwidth(p.y), fin = smoothstep(.09, .035, cases);
        vec2 d2 = max(max(-p, p - T), 0.); float bord = length(d2) + min(max(max(-p.x, p.x - T), max(-p.y, p.y - T)), 0.);
        float n1 = bruit(p * .55), n2 = bruit(p * 2.3), n = n1 * .6 + n2 * .4, dans = step(bord, 0.), neige = 1., eau = 0.;
        vec4 k = texture2D(uCarte, p / T);
        vec3 col;
        ${maison ? `
        // Herbe folle, puis herbe tondue en bandes chez soi
        vec3 folle = vec3(.155, .245, .06) * (.74 + .55 * n); folle = mix(folle, vec3(.30, .31, .09), smoothstep(.55, .85, bruit(p * .16 + 7.)) * .5);
        folle *= 1. - .2 * step(.62, bruit(p * 5.)) * fin;
        vec3 tondue = mix(vec3(.225, .355, .085), vec3(.265, .405, .10), smoothstep(-.12, .12, sin(p.x * 3.14159))) * (.93 + .14 * n);
        float moi = smoothstep(.42, .58, k.a + (n2 - .5) * .12) * smoothstep(.12, -.02, bord);
        col = mix(folle, tondue, moi);
        // Fleurs des champs, seulement de près
        vec2 fi = floor(p * 3.), ff = fract(p * 3.) - .5 - (vec2(h2(fi + 3.), h2(fi + 9.)) - .5) * .6; float fh = h2(fi);
        col = mix(col, fh > .985 ? vec3(.95, .9, .8) : fh > .97 ? vec3(1., .72, .12) : vec3(.82, .3, .42), step(.958, fh) * smoothstep(.17, .11, length(ff)) * fin * (1. - moi * .55));
        // Route qui arrive par le pont
        float route = clamp(1.02 - abs(p.x - ${RIVIERE.route} - .12 * sin(p.y * .7) * smoothstep(0., -3., p.y)), 0., 1.) * step(p.y, 0.);
        vec3 v = k.rgb * dans; v.r += route;
        float t = min(1., v.r + v.g + v.b), terre = step(max(v.g, v.b), v.r), e = t + (n2 - .5) * .26 * terre, dessus = smoothstep(.43, .5, e);
        col *= 1. - .3 * smoothstep(.2, .46, e) * (1. - dessus);
        vec3 c1 = vec3(.45, .30, .165) * (.8 + .36 * n) * (1. + .3 * step(.93, h2(floor(p * 6.))) * fin);
        vec2 b = p * vec2(2., 3.); b.x += .5 * mod(floor(b.y), 2.); vec2 bf = fract(b), bi = floor(b), be = min(bf, 1. - bf);
        vec3 c2 = mix(vec3(.24, .21, .185), vec3(.47, .43, .38) * (.8 + .36 * h2(bi)), mix(.8, smoothstep(.02, .12, min(be.x, be.y)), fin));
        vec3 c3 = mix(vec3(.60, .17, .085) * (.9 + .16 * n), vec3(.95, .9, .82), smoothstep(.05, .02, abs(t - .7)));
        vec3 chemin = terre > .5 ? c1 : v.g > v.b ? c2 : c3;
        col = mix(col, chemin, dessus); neige = 1. - .62 * dessus;
        // Rivière en méandres
        float rx = p.x - ${RIVIERE.route}, rive = abs(p.y - (${RIVIERE.z} + .9 * sin(rx * .17) + .45 * sin(rx * .41))) - ${RIVIERE.demi} - .22 * sin(rx * .9) + (n2 - .5) * .22;
        col = mix(col, vec3(.62, .50, .30) * (.88 + .24 * n), smoothstep(.62, .42, rive));
        eau = smoothstep(.05, -.03, rive);
        float onde = bruit(vec2(p.x * .9 - uTemps * .55, p.y * 3.4)) * .6 + bruit(vec2(p.x * 2.1 - uTemps * .9, p.y * 5.)) * .4;
        vec3 flot = mix(vec3(.13, .43, .58), vec3(.06, .29, .47), smoothstep(-.1, -1.2, rive)) * (.93 + .14 * onde); flot = mix(flot, vec3(.72, .92, .96), smoothstep(.66, .74, onde) * .55 + smoothstep(-.2, -.03, rive) * .6);
        col = mix(col, flot, eau);` : `
        vec3 herbe = vec3(${f!.herbe}) * (.78 + .5 * n) * (1. - .16 * step(.5, bruit(p * 6.)));
        herbe = mix(herbe, herbe * vec3(1.5, 1.15, .8), smoothstep(.55, .8, bruit(p * .17 + 7.)) * .5);
        vec3 tapis; ${f!.tapis}
        // Un galon au bord du tapis, et l'herbe qui mange un peu dessus
        tapis = mix(tapis, tapis * 1.5 + .05, smoothstep(.07, .04, abs(bord + .55)));
        col = mix(tapis, herbe, smoothstep(.05, .3, bord + (n - .5) * .35));
        col *= 1. - .18 * smoothstep(.55, .0, abs(bord - .1));`}
        vec2 g1 = abs(fract(p - .5) - .5); float fil = 1. - smoothstep(.0, .035, min(g1.x, g1.y));
        col = mix(col, col * 1.5 + .05, fil * uGrille * dans * .5);
        col = mix(col, vec3(.70, .81, .97) * (.94 + .1 * n), uNeige * neige * (1. - eau * .9) * smoothstep(.12, .42, n + .16));
        col *= mix(1., .38, smoothstep(9., 34., bord));
        diffuseColor.rgb = col;`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * lampe(vSol) * 1.9;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => `sol-${q}-${cote}`
  const o = new Mesh(g, m)
  o.receiveShadow = true
  const r: Sol = {
    objet: o, grille,
    carte(chemins, parcelles) {
      points.fill(0)
      const moi = new Set(parcelles)
      for (let y = 0; y < cote; y++) for (let x = 0; x < cote; x++) {
        const i = y * cote + x, a = moi.has(Math.floor(y / PARCELLE) * PARCELLES + Math.floor(x / PARCELLE)), c = chemins[i] ?? (!a && surRoute(x, y) ? 1 : 0)
        if (c) points[i * 4 + c - 1] = 255
        if (a) points[i * 4 + 3] = 255
      }
      t.needsUpdate = true
    },
    liberer() { g.dispose(); m.dispose(); t.dispose() },
  }
  return r
}

export const RIEN = 0, OUI = 1, NON = 2, INTERDIT = 3, CHOISI = 4
/** Repères posés au sol en un seul dessin : cases permises, refusées (hachurées), zone interdite, et quelques cercles. */
export class Reperes {
  readonly objet: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly cases: Uint8Array<ArrayBuffer>
  private readonly cote: number
  private readonly image: DataTexture
  private readonly u: Record<string, { value: unknown }>
  constructor(cote = TAILLE) {
    const COTE = cote + 2 * MARGE
    this.cote = cote; this.cases = new Uint8Array(COTE * COTE)
    this.image = new DataTexture(this.cases, COTE, COTE, RedFormat, UnsignedByteType)
    this.image.magFilter = this.image.minFilter = NearestFilter
    this.image.unpackAlignment = 1
    this.u = { uCases: { value: this.image }, uCercles: { value: Array.from({ length: 6 }, () => new Vector4()) }, uTemps: { value: 0 }, uForce: { value: 1 } }
    const g = new PlaneGeometry(COTE, COTE)
    g.rotateX(-Math.PI / 2); g.translate(cote / 2, 0.03, cote / 2)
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
    const N = this.cote, COTE = N + 2 * MARGE
    this.cases.fill(RIEN)
    if (fond) for (let i = 0; i < fond.length; i++) if (fond[i]) this.cases[i] = INTERDIT
    for (const [x, y, v] of l) { const i = (y + MARGE) * COTE + x + MARGE; if (x >= -MARGE && y >= -MARGE && x < N + MARGE && y < N + MARGE) this.cases[i] = v }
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
