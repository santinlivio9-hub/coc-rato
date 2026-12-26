import { BATIMENTS } from '../catalogue/batiments.ts'
import { TAILLE } from '../catalogue/economie.ts'
import { occuper } from '../domaine/grille.ts'
import type { Partie } from '../domaine/types.ts'
import { COLONNE, reduit, type Personnage, type Terrain } from './scene.ts'

interface Promeneur { qui: Personnage; x: number; y: number; dx: number; dy: number; chemin: [number, number][]; attend: number; t: number; vitesse: number }
const cle = (x: number, y: number) => y * TAILLE + x

/** La base vit : Livio et Rato se promènent, les ouvriers tapent sur les chantiers, la fonderie fume. Rien de tout ça ne compte dans le jeu. */
export class Vie {
  private readonly gens: Promeneur[] = []
  private libre = new Uint8Array(TAILLE * TAILLE)
  private batiments: Partie['batiments'] = []
  private t = 0
  private souffle = 0
  private readonly terrain: Terrain
  constructor(terrain: Terrain) {
    this.terrain = terrain
    terrain.preparer(['livio', 'rato', 'ouvrier'])
  }
  base(p: Partie) {
    if (p.batiments === this.batiments) return
    this.batiments = p.batiments
    const o = occuper(p.batiments)
    this.libre = Uint8Array.from(o, (v) => (v ? 0 : 1))
    if (!this.gens.length) {
      const s = p.batiments.find((b) => b.type === 'salle')!
      for (const [qui, x, y] of [['livio', s.x + 1.5, s.y + 4.6], ['rato', s.x + 3.5, s.y + 4.6]] as const) { const c = this.proche(x, y); this.gens.push({ qui, x: c[0] + 0.5, y: c[1] + 0.5, dx: 1, dy: 1, chemin: [], attend: 1 + Math.random() * 2, t: 0, vitesse: 1.25 }) }
    }
    for (const g of this.gens) { g.chemin = []; if (!this.libre[cle(Math.floor(g.x), Math.floor(g.y))]) { const c = this.proche(g.x, g.y); g.x = c[0] + 0.5; g.y = c[1] + 0.5 } }
  }
  private proche(x: number, y: number): [number, number] {
    let m: [number, number] = [0, 0], d = Infinity
    for (let j = 0; j < TAILLE; j++) for (let i = 0; i < TAILLE; i++) if (this.libre[cle(i, j)]) { const e = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2; if (e < d) { d = e; m = [i, j] } }
    return m
  }
  /** Va quelque part à moins de dix cases, à pied. */
  private partir(g: Promeneur) {
    const x = Math.floor(g.x), y = Math.floor(g.y), de = new Map([[cle(x, y), -1]]), file: [number, number][] = [[x, y]]
    for (let k = 0; k < file.length && k < 160; k++) { const [a, b] = file[k]!; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = a + i, v = b + j; if (u >= 0 && v >= 0 && u < TAILLE && v < TAILLE && this.libre[cle(u, v)] && !de.has(cle(u, v))) { de.set(cle(u, v), cle(a, b)); file.push([u, v]) } } }
    if (file.length < 3) { g.attend = 5; return }
    let [u, v] = file[Math.floor(file.length * (0.4 + Math.random() * 0.6))] ?? file[1]!, c = cle(u, v)
    g.chemin = []
    while (c >= 0 && c !== cle(x, y)) { u = c % TAILLE; v = (c - u) / TAILLE; g.chemin.unshift([u + 0.5, v + 0.5]); c = de.get(c)! }
  }
  avancer(dt: number, cache: ReadonlySet<number>) {
    const T = this.terrain, calme = reduit()
    if (calme) dt = 0
    this.t += dt; this.souffle += dt
    T.viderTroupes()
    for (const g of this.gens) {
      if (!calme && !g.chemin.length && (g.attend -= dt) <= 0) { this.partir(g); g.attend = 2 + Math.random() * 6 }
      const c = g.chemin[0]
      if (c) { const dx = c[0] - g.x, dy = c[1] - g.y, l = Math.hypot(dx, dy), v = g.vitesse * dt; if (l > 1e-3) { g.dx = dx / l; g.dy = dy / l } if (l <= v) { g.x = c[0]; g.y = c[1]; g.chemin.shift() } else { g.x += g.dx * v; g.y += g.dy * v } g.t += dt } else { g.dx = 0.7; g.dy = 0.7 }
      T.personnage(g.qui, g.x, 0, g.y, g.dx, g.dy, c ? COLONNE.marche(g.t, 1.5) : COLONNE.pause())
    }
    for (const b of this.batiments) {
      if (cache.has(b.id)) continue
      const n = BATIMENTS[b.type].taille
      if (b.chantier) for (const [k, x, y, dx, dy] of [[0, b.x + n + 0.25, b.y + n * 0.5, -1, 0], [1, b.x + n * 0.5, b.y + n + 0.25, 0, -1]] as const) {
        const t = (this.t + k * 0.37 + b.id) % 0.8
        T.personnage('ouvrier', x, 0, y, dx, dy, COLONNE.coup(t))
        if (!calme && t < dt) T.eclats(x + dx * 0.5, 0.6, y + dy * 0.5, 3, ['#ffd25a', '#ff9b3d'], 0.5, 0.09)
      }
      if (!calme && this.souffle > 0.42 && b.type === 'fonderie' && b.niveau && !b.chantier) T.grain({ x: b.x + 2.22, y: 2.1 + b.niveau * 0.1, z: b.y + 0.72, vy: 0.55, vx: 0.18, vz: -0.05, max: 2.4, taille: 0.3, gonfle: 0.3, c: '#cfc4bd', a: 0.3, durete: 0 })
    }
    if (this.souffle > 0.42) this.souffle = 0
    T.poserTroupes()
  }
}
