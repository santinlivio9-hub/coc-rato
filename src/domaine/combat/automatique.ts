import { DEFENSES } from '../../catalogue/defenses.ts'
import { TAILLE } from '../../catalogue/economie.ts'
import { COMBATTANTS, type TypeCombattant } from '../../catalogue/equipiers.ts'
import { Combat, PAS } from './moteur.ts'
import type { Config } from './types.ts'

/** Ordre de sortie : ceux qui encaissent, puis les casseurs, puis les autres, puis les fragiles. */
const VAGUES: [TypeCombattant[], number][] = [[['haltero', 'canape'], 0], [['boxeur', 'livio', 'rato'], 1.5], [['ouvrier'], 2.5], [['debutant', 'couette'], 3], [['ange'], 4], [['sorcier', 'basketteur'], 5], [['coureur', 'reveil'], 14]]

/**
 * Joueur automatique, volontairement simple : il choisit le côté le moins défendu, y sort tout le monde par vagues,
 * lance une aide quand la troupe souffre et le pouvoir de chaque héros à mi-vie. Sert à l'équilibrage et à La Flemme.
 */
export class Pilote {
  readonly combat: Combat
  private readonly file: { t: number; type: TypeCombattant; x: number; y: number }[] = []
  constructor(combat: Combat) {
    this.combat = combat
    const m = TAILLE / 2, cotes: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
    const peine = cotes.map(([dx, dy]) => combat.edifices.reduce((s, e) => { const f = DEFENSES[e.type]; return s + (f ? f.degats[e.niveau - 1]! * Math.max(0, ((e.x - m) * dx + (e.y - m) * dy) / m + 0.8) : 0) }, 0))
    const [dx, dy] = cotes[peine.indexOf(Math.min(...peine))]!
    for (const [types, debut] of VAGUES) for (const type of types) {
      const n = combat.reserve[type] ?? 0
      for (let i = 0; i < n; i++) {
        const large = Math.min(12, n * 0.9), l = n > 1 ? (i / (n - 1) - 0.5) * large : 0
        const p = this.bord(dx, dy, l)
        if (p) this.file.push({ t: Math.round((debut + (i % 6) * 0.15 + Math.floor(i / 6) * 0.5) * PAS), type, x: p[0], y: p[1] })
      }
    }
    this.file.sort((a, b) => a.t - b.t)
  }
  /** Premier point posable en venant de l'extérieur jusqu'à toucher la base, à `l` cases du milieu. */
  private bord(dx: number, dy: number, l: number): [number, number] | null {
    let p: [number, number] | null = null
    for (let d = TAILLE / 2 + 3; d > 2; d -= 0.5) {
      const x = TAILLE / 2 + dx * d + dy * l, y = TAILLE / 2 + dy * d + dx * l
      if (this.combat.posable(x, y)) p = [x, y]; else if (p) return p
    }
    return p
  }
  pas(): void {
    const c = this.combat
    while (this.file.length && this.file[0]!.t <= c.t) { const { type, x, y } = this.file.shift()!; c.jouer({ a: 'pose', type, x, y }) }
    if (c.t % PAS === 0) {
      const l = c.unites.filter((u) => u.vivant)
      for (const h of ['livio', 'rato'] as const) { const u = c.heros(h); if (u?.vivant && u.pv < u.max * 0.55) c.jouer({ a: 'pouvoir', type: h }) }
      const mal = l.filter((u) => u.pv < u.max * 0.7 && u.etat === 'frappe')
      if (l.length > 2 && c.t % (4 * PAS) === 0 && (mal.length >= 3 || mal.some((u) => COMBATTANTS[u.type].places >= 5))) {
        const u = mal[0]!
        if (!c.zones.some((z) => z.fin > c.t)) c.jouer({ a: 'aide', type: c.sac.shaker ? 'shaker' : 'musique', x: u.x, y: u.y })
      }
    }
    c.pas()
  }
}
export function jouerAuto(config: Config): Combat {
  const c = new Combat(config), p = new Pilote(c)
  while (!c.fini) p.pas()
  return c
}
