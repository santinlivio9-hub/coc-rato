import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { OS, PARENT, REPOS, type Os, type V3 } from '../mascotte/os.ts'
import { POSES, type Bras, type NomPose } from '../mascotte/poses.ts'
import { plier, type Pli } from '../mascotte/squelette.ts'

/** Deux os de plus que le squelette : l'outil tenu à droite, et la caisse portée devant soi. Taille nulle quand on ne les voit pas. */
export const OUTIL = OS.length, CHARGE = OS.length + 1, NB_OS = OS.length + 2
export const GESTES = ['marche', 'porte', 'pousse', 'court', 'pause', 'coucou', 'parle', 'marteau', 'hache', 'fourche', 'poele', 'couture', 'vend', 'squat', 'pompes', 'jack', 'curl', 'danse', 'etire', 'assis', 'dort', 'bagarre', 'lance', 'souleve', 'sort', 'tombe', 'fete'] as const
export type Geste = (typeof GESTES)[number]
/** Où se range l'outil dans la main : penché, debout, ou tenu à deux mains. */
export type Tenue = 'main' | 'baton' | 'barre'

const RANG = Object.fromEntries(OS.map((o, i) => [o, i])) as Record<Os, number>, PERE = OS.map((o) => (PARENT[o] ? RANG[PARENT[o]!] : -1))
const DECALAGE = OS.map((o) => { const p = PARENT[o], a = REPOS[o], b = p ? REPOS[p] : [0, 0, 0]; return new Vector3(a[0] - b[0]!, a[1] - b[1]!, a[2] - b[2]!) })
const RETOUR = OS.map((o) => new Matrix4().makeTranslation(-REPOS[o][0], -REPOS[o][1], -REPOS[o][2]))
const CUISSE = REPOS.cuisseG[1] - REPOS.tibiaG[1], TIBIA = REPOS.tibiaG[1] - REPOS.piedG[1]

/* Poses de bras propres au village. Écrites pour la gauche, retournées pour la droite, comme dans poses.ts. */
const g = (b: Bras): Bras => { const m = (v: V3): V3 => [-v[0], v[1], v[2]]; return { p: m(b.p), c: m(b.c), d: m(b.d), n: m(b.n), main: b.main } }
const B = (p: V3, c: V3, d: V3, n: V3 = [-1, 0, 0]): Bras => ({ p, c, d, n, main: 'poing' })
const LONG = POSES.repos.G
const HAUT = B([0.24, 1.17, 0.16], [0.5, 1, 0], [0, 0.8, 0.6]), TAPE = B([0.17, 0.75, 0.33], [0.36, 0.74, 0.02], [0, -0.95, -0.25]), PRET = B([0.25, 0.9, 0.24], [0.38, 0.72, -0.05], [0, 0.35, 0.94])
const HAUT2 = B([0.07, 1.06, 0.31], [0.42, 0.9, 0.1], [0, 0.7, 0.7]), TAPE2 = B([0.05, 0.72, 0.35], [0.36, 0.72, 0.08], [0, -0.92, -0.2])
const DEVANT = B([0.17, 0.93, 0.31], [0.34, 0.84, 0.05], [0, 0.05, 1], [0, -1, 0]), PLIE = B([0.21, 0.92, 0.13], [0.42, 0.82, -0.06], [0, 0.05, 1], [0, -1, 0])
const PORTE = B([0.19, 0.8, 0.28], [0.36, 0.72, -0.02], [-0.25, 0.1, 1]), COUD = B([0.08, 0.87, 0.27], [0.36, 0.76, 0.06], [-0.6, 0.2, 0.7]), GENOU = B([0.13, 0.63, 0.24], [0.32, 0.72, -0.02], [-0.1, -0.3, 1], [0, -1, 0])
const BAS2 = B([0.21, 0.62, 0.17], [0.3, 0.76, -0.04], [0, -1, 0.05], [0, 0, -1]), EPAULES = B([0.24, 0.98, 0.17], [0.34, 0.78, 0.06], [0, 0.9, 0.35], [0, 0.2, 1]), CIEL2 = B([0.27, 1.21, 0.1], [0.4, 1.02, 0], [0, 1, 0], [0, 0, 1])
const PLUS = {
  leveD: { G: LONG, D: g(HAUT) }, tapeD: { G: LONG, D: g(TAPE) }, pretD: { G: LONG, D: g(PRET) },
  leve2: { G: HAUT2, D: g(HAUT2) }, tape2: { G: TAPE2, D: g(TAPE2) },
  fourcheHaut: { G: B([0.03, 0.86, 0.3], [0.34, 0.76, 0.06], [-0.3, 0.2, 0.9]), D: g(B([0.22, 0.98, 0.18], [0.42, 0.84, -0.02], [0, 0.3, 0.94])) },
  fourcheBas: { G: B([0.03, 0.7, 0.34], [0.34, 0.7, 0.06], [-0.3, -0.5, 0.8]), D: g(B([0.2, 0.84, 0.24], [0.42, 0.78, 0], [0, -0.7, 0.7])) },
  devant: { G: DEVANT, D: g(DEVANT) }, plie: { G: PLIE, D: g(PLIE) }, porte: { G: PORTE, D: g(PORTE) }, coud: { G: COUD, D: g(COUD) }, genoux: { G: GENOU, D: g(GENOU) },
  barreBas: { G: BAS2, D: g(BAS2) }, barreEpaules: { G: EPAULES, D: g(EPAULES) }, barreCiel: { G: CIEL2, D: g(CIEL2) },
} satisfies Record<string, { G: Bras; D: Bras }>
type Nom = NomPose | keyof typeof PLUS
const plis = new Map<Nom, Pli>()
const pli = (n: Nom): Pli => { let p = plis.get(n); if (!p) plis.set(n, (p = plier(n in PLUS ? PLUS[n as keyof typeof PLUS] : POSES[n as NomPose]))); return p }

const doux = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
const cycle = (t: number, d: number): number => (((t % d) + d) % d) / d
const E = new Euler(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), M = new Matrix4(), MONDE = new Matrix4(), OSM = OS.map(() => new Matrix4())

/** Corps en train de bouger : l'orientation de ses os glisse vers celle du geste demandé. */
export class Corps {
  private readonly q = OS.map(() => new Quaternion())
  private readonly v = OS.map(() => new Quaternion())
  private etG = 1
  private etD = 1
  /** Hanches plus basses, recul des hanches, bascule du corps entier autour des pieds, saut. */
  private bas = 0
  private recul = 0
  private couche = 0
  private saut = 0
  private but = { etG: 1, etD: 1, bas: 0, recul: 0, couche: 0, saut: 0 }
  private neuf = true
  /** Où il regarde, en radians. Il tourne sans à-coup. */
  angle = 0
  /** Part montrée de l'outil et de la caisse, de 0 à 1. */
  private outil = 0
  private charge = 0
  phase = Math.random() * 6.28
  readonly alea = Math.random() * 100

  private bras(a: Nom, b: Nom = a, k = 0) {
    const x = pli(a), y = pli(b)
    for (const o of ['torse', 'tete', 'brasG', 'avantG', 'mainG', 'brasD', 'avantD', 'mainD'] as const) { const v = this.v[RANG[o]]!.copy(x.q[o]); if (k) v.slerp(y.q[o], k) }
    this.but.etG = x.etire.G + (y.etire.G - x.etire.G) * k; this.but.etD = x.etire.D + (y.etire.D - x.etire.D) * k
  }
  /** Enchaîne des poses : `[moment, pose]`, moments de 0 à 1. */
  private suite(u: number, l: readonly (readonly [number, Nom])[]) {
    let i = l.length - 1
    while (i > 0 && l[i]![0] > u) i--
    const a = l[i]!, b = l[(i + 1) % l.length]!, fin = i + 1 < l.length ? b[0] : 1
    this.bras(a[1], b[1], doux((u - a[0]) / Math.max(1e-3, fin - a[0])))
  }
  private tour(o: Os, x: number, y = 0, z = 0) { this.v[RANG[o]]!.premultiply(Q.setFromEuler(E.set(x, y, z))) }
  private jambe(c: 'G' | 'D', a: number, plie: number) { this.tour(`cuisse${c}`, -a); this.tour(`tibia${c}`, plie); this.tour(`pied${c}`, a * 0.4 - plie * 0.5) }
  /** Fléchit les deux jambes : `a`, la cuisse vers l'avant ; `b`, le tibia vers l'arrière. Les pieds restent à plat. */
  private flechir(a: number, b: number) {
    for (const c of ['G', 'D'] as const) { this.tour(`cuisse${c}`, -a); this.tour(`tibia${c}`, a + b); this.tour(`pied${c}`, -b) }
    this.but.bas = CUISSE * (1 - Math.cos(a)) + TIBIA * (1 - Math.cos(b)); this.but.recul = CUISSE * Math.sin(a) - TIBIA * Math.sin(b)
  }

  /** `t` : secondes depuis le début du geste. `avance` : distance parcourue depuis la dernière image, pour que les pieds ne glissent pas. */
  animer(geste: Geste, t: number, dt: number, avance = 0, taille = 1) {
    const n = this.but, a = this.alea
    Object.assign(n, { bas: 0, recul: 0, couche: 0, saut: 0 })
    for (const v of this.v) v.identity()
    let outil = 0, charge = 0, vif = 13
    if (geste === 'marche' || geste === 'porte' || geste === 'pousse' || geste === 'court') {
      const A = geste === 'court' ? 0.95 : geste === 'marche' ? 0.6 : 0.46
      this.phase += (avance / taille / (4 * (CUISSE + TIBIA + 0.08) * Math.sin(A))) * Math.PI * 2
      const f = this.phase, s = Math.sin(f), c = Math.cos(f)
      this.bras(geste === 'porte' ? 'porte' : geste === 'pousse' ? 'devant' : geste === 'court' ? 'garde' : 'repos')
      this.jambe('G', s * A, Math.max(0, -Math.cos(f + 0.5)) * A * 1.3 + 0.08); this.jambe('D', -s * A, Math.max(0, Math.cos(f + 0.5)) * A * 1.3 + 0.08)
      if (geste === 'marche') { this.tour('brasG', s * A * 0.85); this.tour('brasD', -s * A * 0.85); this.tour('avantG', -0.22 - 0.22 * Math.max(0, -s)); this.tour('avantD', -0.22 - 0.22 * Math.max(0, s)) } else if (geste === 'court') { this.tour('brasG', s * 0.7 + 0.35); this.tour('brasD', -s * 0.7 + 0.35) }
      this.tour('torse', A * 0.15, s * 0.11, c * 0.025); this.tour('tete', -A * 0.1, -s * 0.09, -c * 0.02); this.tour('bassin', 0, -s * 0.07, c * 0.035)
      n.saut = Math.abs(c) * 0.042 * (A / 0.6) - 0.022
      charge = geste === 'porte' ? 1 : 0; vif = 26
    } else if (geste === 'pause') {
      // Il regarde autour de lui, change d'appui, et prend une autre attitude de temps en temps.
      const k = Math.floor((t + a) / 7), pose = (['repos', 'hanches', 'repos', 'croise', 'reflechit', 'hanches', 'hausse'] as const)[(((k * 5 + Math.floor(a)) % 7) + 7) % 7]!
      this.bras(pose)
      const regard = Math.sin((t + a) * 0.5) * Math.sin((t + a) * 0.23) * 0.75, appui = Math.sin((t + a) * 0.62)
      this.tour('tete', Math.sin((t + a) * 0.37) * 0.07, regard, regard * 0.08); this.tour('torse', 0.014 * Math.sin(t * 1.9), regard * 0.2, 0); this.tour('bassin', 0, 0, appui * 0.03)
      this.jambe('G', 0.05 * appui, 0.05 + 0.06 * Math.max(0, appui)); this.jambe('D', -0.05 * appui, 0.05 + 0.06 * Math.max(0, -appui))
    } else if (geste === 'coucou') { this.bras('coucou'); this.tour('avantD', 0, 0, Math.sin(t * 10.5) * 0.36); this.tour('torse', 0, 0, 0.04 * Math.sin(t * 5)); this.jambe('D', 0.04, 0.06) } else if (geste === 'parle') {
      const u = cycle(t + a, 3.2)
      this.suite(u, [[0, 'repos'], [0.18, 'explique'], [0.42, 'hausse'], [0.6, 'explique'], [0.85, 'repos']])
      this.tour('tete', 0.09 * Math.sin(t * 6.3), 0.08 * Math.sin(t * 1.7), 0); this.tour('torse', 0.02 * Math.sin(t * 3.1), 0.06 * Math.sin(t * 1.3), 0)
    } else if (geste === 'marteau' || geste === 'hache') {
      const u = cycle(t, 1.1), deux = geste === 'hache'
      this.suite(u, deux ? [[0, 'pretD'], [0.12, 'leve2'], [0.46, 'leve2'], [0.6, 'tape2'], [0.76, 'tape2']] : [[0, 'pretD'], [0.12, 'pretD'], [0.42, 'leveD'], [0.58, 'tapeD'], [0.74, 'tapeD']])
      const k = u < 0.44 ? -0.2 * doux(u / 0.44) : u < 0.6 ? -0.2 + 0.6 * doux((u - 0.44) / 0.14) : 0.4 * (1 - doux((u - 0.66) / 0.34))
      this.tour('torse', k, deux ? 0 : k * 0.5, 0); this.tour('tete', -k * 0.4); this.jambe('G', 0.34, 0.24); this.jambe('D', -0.3, 0.2); n.bas = 0.03 + Math.max(0, k) * 0.05
      outil = 1; vif = 22
    } else if (geste === 'fourche') {
      const u = cycle(t, 1.9)
      this.suite(u, [[0, 'fourcheHaut'], [0.35, 'fourcheBas'], [0.5, 'fourcheBas'], [0.75, 'fourcheHaut']])
      const k = u < 0.5 ? doux(u / 0.35) : 1 - doux((u - 0.5) / 0.3)
      this.tour('torse', 0.42 * k, 0.35 * (1 - k)); this.tour('tete', -0.18 * k); this.jambe('G', 0.36, 0.3 * k + 0.1); this.jambe('D', -0.26, 0.2); n.bas = 0.03 + 0.03 * k
      outil = 1
    } else if (geste === 'poele') {
      const u = cycle(t, 1.5), k = Math.sin(Math.PI * doux(u * 2.4)) * (u < 0.42 ? 1 : 0)
      this.bras('pretD'); this.tour('avantD', -0.42 * k); this.tour('torse', 0.05, 0.08 * Math.sin(t * 2.1)); this.tour('tete', 0.14, -0.12 * k); this.jambe('G', 0.06, 0.08)
      outil = 1; vif = 20
    } else if (geste === 'couture') { this.bras('coud'); this.tour('avantG', -0.2 * Math.sin(t * 7)); this.tour('avantD', -0.32 * Math.sin(t * 7 + 1.6), 0, 0.12 * Math.sin(t * 3.5)); this.tour('tete', 0.2, 0.05 * Math.sin(t)); this.tour('torse', 0.08) } else if (geste === 'vend') {
      const u = cycle(t + a, 5)
      this.suite(u, [[0, 'explique'], [0.22, 'hausse'], [0.4, 'coucou'], [0.62, 'coucou'], [0.75, 'pouce'], [0.93, 'pouce']])
      if (u > 0.4 && u < 0.62) this.tour('avantD', 0, 0, Math.sin(t * 10) * 0.3)
      this.tour('tete', 0.05 * Math.sin(t * 5), 0.25 * Math.sin(t * 0.9)); this.tour('torse', 0, 0.1 * Math.sin(t * 0.9))
    } else if (geste === 'squat') { const k = doux(0.5 - 0.5 * Math.cos(cycle(t, 1.9) * Math.PI * 2)); this.bras('repos', 'devant', 0.35 + 0.65 * k); this.flechir(1.42 * k + 0.04, 0.62 * k + 0.02); this.tour('torse', 0.42 * k); this.tour('tete', -0.3 * k); vif = 20 } else if (geste === 'pompes') {
      const k = doux(0.5 - 0.5 * Math.cos(cycle(t, 1.5) * Math.PI * 2)), z = 0.31 - 0.17 * k
      this.bras('devant', 'plie', k); n.couche = Math.atan2(0.93, z) - 0.04; this.tour('tete', -0.5); this.tour('piedG', -1.1); this.tour('piedD', -1.1); vif = 18
    } else if (geste === 'jack') { const u = cycle(t, 0.95), k = doux(0.5 - 0.5 * Math.cos(u * Math.PI * 2)); this.bras('repos', 'victoire', k); this.tour('cuisseG', 0, 0, 0.4 * k); this.tour('cuisseD', 0, 0, -0.4 * k); this.tour('piedG', 0, 0, -0.35 * k); this.tour('piedD', 0, 0, 0.35 * k); n.saut = Math.abs(Math.sin(u * Math.PI * 2)) * 0.11; vif = 26 } else if (geste === 'curl') { const k = doux(0.5 - 0.5 * Math.cos(cycle(t, 1.8) * Math.PI * 2)); this.bras('curlBas', 'curlHaut', k); this.tour('torse', -0.05 * k); this.tour('tete', 0.05, -0.2 * k); this.jambe('G', 0.08, 0.08); this.jambe('D', -0.08, 0.08) } else if (geste === 'danse') {
      const u = cycle(t, 1.1), k = doux(0.5 - 0.5 * Math.cos(u * Math.PI * 2)), dab = cycle(t + a, 8.8) > 0.84
      if (dab) this.bras('dab'); else this.bras('ciel', 'cielG', k)
      const b = Math.abs(Math.sin(u * Math.PI * 2)); this.flechir(0.32 * b, 0.26 * b); this.tour('bassin', 0, (k - 0.5) * 0.5, (0.5 - k) * 0.16); this.tour('tete', 0, (0.5 - k) * 0.4); vif = 18
    } else if (geste === 'etire') { this.bras('victoire'); const k = Math.sin(t * 1.3); this.tour('torse', -0.06, 0, 0.3 * k); this.tour('tete', 0, 0, 0.12 * k) } else if (geste === 'assis') {
      this.bras('genoux'); for (const c of ['G', 'D'] as const) { this.tour(`cuisse${c}`, -1.5, 0, c === 'G' ? 0.07 : -0.07); this.tour(`tibia${c}`, 1.42 + 0.08 * Math.sin(t * 1.4 + (c === 'G' ? 0 : 2))) }
      n.bas = CUISSE - 0.02; this.tour('tete', 0.03, 0.4 * Math.sin((t + a) * 0.4)); this.tour('torse', -0.04 + 0.012 * Math.sin(t * 1.8))
    } else if (geste === 'dort') { this.bras('dort'); n.couche = -1.52; n.saut = 0.16; this.tour('torse', 0.02 * Math.sin(t * 1.4)) } else if (geste === 'bagarre') {
      const u = cycle(t, 0.88)
      this.suite(u, [[0, 'garde'], [0.12, 'directD'], [0.28, 'directD'], [0.5, 'garde'], [0.62, 'directG'], [0.78, 'directG']])
      this.jambe('G', 0.34, 0.26); this.jambe('D', -0.32, 0.22); this.tour('torse', 0.1); n.bas = 0.03; vif = 30
    } else if (geste === 'lance') { const u = cycle(t, 1.15); this.suite(u, [[0, 'pretD'], [0.3, 'leve2'], [0.5, 'barreCiel'], [0.75, 'barreCiel']]); this.jambe('G', 0.2, 0.2); this.jambe('D', -0.2, 0.2); n.saut = u > 0.35 && u < 0.7 ? Math.sin(((u - 0.35) / 0.35) * Math.PI) * 0.16 : 0; outil = u < 0.5 ? 1 : 0; vif = 26 } else if (geste === 'souleve') {
      const u = cycle(t, 2.4), k = u < 0.2 ? 1 : u < 0.4 ? 1 - doux((u - 0.2) / 0.2) : u < 0.86 ? 0 : doux((u - 0.86) / 0.14)
      this.suite(u, [[0, 'barreBas'], [0.18, 'barreBas'], [0.4, 'barreEpaules'], [0.5, 'barreEpaules'], [0.62, 'barreCiel'], [0.8, 'barreCiel'], [0.88, 'barreEpaules']])
      this.flechir(1.15 * k + 0.05, 0.5 * k + 0.03); this.tour('torse', 0.55 * k); this.tour('tete', -0.35 * k); outil = 1; vif = 18
    } else if (geste === 'sort') { const u = cycle(t, 1.2); this.suite(u, [[0, 'pretD'], [0.3, 'ciel'], [0.6, 'directD'], [0.85, 'pretD']]); this.jambe('G', 0.16, 0.14); this.jambe('D', -0.14, 0.12); outil = 1; vif = 20 } else if (geste === 'tombe') {
      // Assommé, jamais blessé : il part à la renverse, bras ballants.
      const k = doux(t / 0.4); this.bras('explique', 'hausse', k); this.jambe('G', 0.3 + 0.2 * k, 0.4); this.jambe('D', 0.1 + 0.25 * k, 0.3); n.couche = -1.5 * k; n.saut = 0.13 * k; vif = 24
    } else { const u = Math.abs(Math.sin(t * 5.2)); this.bras('victoire'); n.saut = u * 0.2; this.jambe('G', 0.1, 0.3 * (1 - u)); this.jambe('D', -0.05, 0.3 * (1 - u)); this.tour('tete', -0.08, 0.2 * Math.sin(t * 3)); vif = 20 }

    const k = this.neuf ? 1 : 1 - Math.exp(-dt * vif)
    this.neuf = false
    for (let i = 0; i < OS.length; i++) this.q[i]!.slerp(this.v[i]!, k)
    this.etG += (n.etG - this.etG) * k; this.etD += (n.etD - this.etD) * k; this.bas += (n.bas - this.bas) * k; this.recul += (n.recul - this.recul) * k; this.couche += (n.couche - this.couche) * k; this.saut += (n.saut - this.saut) * k
    const vu = this.neuf ? 1 : 1 - Math.exp(-dt * 16)
    this.outil += (outil - this.outil) * vu; this.charge += (charge - this.charge) * vu
  }
  /** Tourne vers une direction du terrain, par le plus court. */
  tourner(dx: number, dy: number, dt: number, direct = false) {
    let e = Math.atan2(dx, dy) - this.angle
    e = Math.atan2(Math.sin(e), Math.cos(e))
    this.angle += direct ? e : e * (1 - Math.exp(-dt * 11))
  }

  /** Écrit les matrices de tous les os, trois lignes de quatre nombres chacune, à partir de la case `o` du tableau. */
  ecrire(T: Float32Array, o: number, x: number, h: number, z: number, taille: number, tenue: Tenue = 'main') {
    MONDE.makeRotationY(this.angle).scale(S.setScalar(taille)).setPosition(x, h, z)
    if (this.couche || this.saut) MONDE.multiply(M.makeRotationX(this.couche).setPosition(0, this.saut, 0))
    for (let i = 0; i < OS.length; i++) {
      const d = DECALAGE[i]!, e = i === RANG.avantG || i === RANG.mainG ? this.etG : i === RANG.avantD || i === RANG.mainD ? this.etD : 1
      P.copy(d).multiplyScalar(e)
      if (!i) { P.y -= this.bas; P.z -= this.recul }
      M.makeRotationFromQuaternion(this.q[i]!).setPosition(P)
      OSM[i]!.multiplyMatrices(PERE[i]! < 0 ? MONDE : OSM[PERE[i]!]!, M)
      this.noter(T, o + i * 12, M.multiplyMatrices(OSM[i]!, RETOUR[i]!))
    }
    // L'outil suit la main ; une barre se tient entre les deux.
    if (tenue === 'barre') { const a = OSM[RANG.mainG]!.elements, b = OSM[RANG.mainD]!.elements; M.copy(OSM[RANG.torse]!).setPosition((a[12]! + b[12]!) / 2, (a[13]! + b[13]!) / 2, (a[14]! + b[14]!) / 2) } else { M.makeRotationX(tenue === 'baton' ? 1.5 : 0).setPosition(-0.03, -0.05, 0.02); M.premultiply(OSM[RANG.mainD]!) }
    this.noter(T, o + OUTIL * 12, M.scale(S.setScalar(this.outil < 0.02 ? 0 : this.outil)))
    M.copy(OSM[RANG.torse]!).multiply(MONDE.makeTranslation(0, 0.13, 0.31)).scale(S.setScalar(this.charge < 0.02 ? 0 : this.charge))
    this.noter(T, o + CHARGE * 12, M)
  }
  private noter(T: Float32Array, o: number, m: Matrix4) { const e = m.elements; for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) T[o + l * 4 + c] = e[c * 4 + l]! }
}
