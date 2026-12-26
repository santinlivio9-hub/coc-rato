import { BATIMENTS } from '../catalogue/batiments.ts'
import { AIDES, FLEMMES, TYPES_EQUIPIERS, TYPES_HEROS, type TypeCombattant } from '../catalogue/equipiers.ts'
import { Combat, PAS, type Unite } from '../domaine/combat/moteur.ts'
import type { Evenement } from '../domaine/combat/types.ts'
import { jouer } from '../ui/son.ts'
import { TETES } from './batiments.ts'
import { Corps, type Geste } from './mouvements.ts'
import { GENS, reduit, type Dessin, type Personnage, type Terrain } from './scene.ts'

/** Le geste de chacun quand il s'attaque à un bâtiment. */
const FRAPPES: Partial<Record<TypeCombattant, Geste>> = { basketteur: 'lance', haltero: 'souleve', sorcier: 'sort', ange: 'sort', ouvrier: 'marteau' }
const FEUX = ['#ffb347', '#ff7a1c', '#ffd25a'], GRAVATS = ['#8c8078', '#b57a45', '#5b5158', '#c3ced9'], FLEMMARD = (t: TypeCombattant): t is keyof typeof FLEMMES => t in FLEMMES

/** Montre un combat : lit son état à chaque image, entre deux pas, et change les évènements en effets et en sons. */
export class SceneCombat {
  readonly combat: Combat
  vitesse = 1
  lance = false
  /** Un pas du combat : joueur, relecture ou pilote automatique. */
  private readonly avancerCombat: () => void
  private readonly terrain: Terrain
  private readonly dessins: Dessin[]
  private reste = 0
  private readonly corps = new Map<number, Corps>()
  private readonly calme = reduit()
  private dt = 0
  /** `flemme` : la base attaquée est celle de La Flemme, sa Grande Salle est un canapé géant. */
  constructor(terrain: Terrain, combat: Combat, avancer: () => void, flemme: boolean) {
    this.terrain = terrain; this.combat = combat; this.avancerCombat = avancer
    this.dessins = combat.edifices.map((e) => ({ id: e.id, modele: flemme && e.type === 'salle' ? 'canape-geant' : e.type, n: e.n, niveau: Math.max(1, e.niveau), x: e.x, y: e.y, plein: 4, variante: e.type === 'maison' ? e.id % 5 : 0, cache: !e.vu, ...(TETES[e.type] && { tete: TETES[e.type]! }) }))
    terrain.montrer([...this.dessins, ...this.decors()])
    terrain.preparer([...Object.keys(combat.reserve), ...combat.unites.map((u) => u.type)].filter((t) => !FLEMMARD(t as TypeCombattant)) as Personnage[])
    terrain.repos = 60
    terrain.avant = (dt) => this.image(dt)
  }
  /** Les décorations ne comptent pas dans le combat, mais elles sont là. */
  private decors(): Dessin[] { return this.combat.config.base.batiments.filter((b) => BATIMENTS[b.type].famille === 'decor').map((b, i) => ({ id: 10_000 + i, modele: b.type, n: BATIMENTS[b.type].taille, x: b.x, y: b.y, niveau: Math.max(1, b.niveau), muet: true })) }

  private image(dt: number) {
    this.dt = dt
    const c = this.combat
    if (this.lance && !c.fini) {
      this.reste += dt * this.vitesse
      let n = 0
      while (this.reste >= 1 / PAS && !c.fini && n++ < 14) { this.reste -= 1 / PAS; this.avancerCombat(); this.effets(c.evenements); c.evenements = [] }
      if (n >= 14) this.reste = 0
    } else if (c.evenements.length) { this.effets(c.evenements); c.evenements = [] }
    const a = Math.min(1, this.reste * PAS), t = c.t + a, T = this.terrain
    let change = false
    for (const e of c.edifices) {
      const d = this.dessins[e.id]!
      if (!e.debout && !d.ruine && !d.cache) { if (BATIMENTS[e.type].famille === 'piege') { if (t - e.touche > 16) d.cache = true } else d.ruine = true; change = true }
      if (e.vu && d.cache && e.debout) { d.cache = false; change = true }
      if (e.def && e.debout && e.tir > 0) { const angle = Math.atan2(e.angle[0], e.angle[1]); if (Math.abs((d.angle ?? 9) - angle) > 0.02) { let k = angle - (d.angle ?? angle); k = Math.atan2(Math.sin(k), Math.cos(k)); d.angle = (d.angle ?? angle) + k * Math.min(1, dt * 14); change = true } }
      if (e.debout && e.pv < e.max && t - e.touche < 70) T.barre(e.x + e.n / 2, T.hauteur(d) + 0.3, e.y + e.n / 2, e.pv / e.max, 1, Math.max(1.1, e.n * 0.62))
    }
    if (change) T.toucherDessins()
    T.viderTroupes()
    for (const u of c.unites) this.unite(u, t, a)
    for (const s of c.tirs) {
      const x = s.px + (s.x - s.px) * a, y = s.py + (s.y - s.py) * a, l = Math.hypot(s.bx - s.ox, s.by - s.oy) || 1, k = Math.min(1, Math.hypot(x - s.ox, y - s.oy) / l)
      const depart = s.source < 0 ? 1 : T.hauteur(this.dessins[s.source]!) * 0.9, cloche = Math.sin(Math.PI * k) * (s.de === 'catapulte' ? 3.4 : s.de === 'basketteur' ? 1.3 : 0.35), h = depart * (1 - k) + 0.5 * k + cloche, niveau = s.source < 0 ? 1 : c.edifices[s.source]!.niveau
      if (s.de === 'disques') T.mobiles.ajouter('plaque', niveau, 0, x, h, y, t * 0.9)
      else if (s.de === 'catapulte') T.mobiles.ajouter('boulet', niveau, 0, x, h, y, t * 0.3)
      else if (s.de === 'basketteur') T.mobiles.ajouter('ballon', 1, 0, x, h, y, t * 0.5)
      else if (s.de === 'elastiques') T.grain({ x, y: h, z: y, max: 0.12, taille: 0.17, c: niveau > 4 ? '#ff7a1c' : '#3fcf95', durete: 0.6 })
      else if (s.de === 'ventilo') T.grain({ x, y: h, z: y, max: 0.35, taille: 0.5, gonfle: 1.6, c: '#d8f0ff', a: 0.4, durete: 0 })
      else T.grain({ x, y: h, z: y, max: 0.25, taille: 0.3, c: '#c78bff', durete: 0.3 })
      if (s.de === 'catapulte') T.ombre(x, y, 0.35, 0.35)
    }
    T.reperes.cercles(c.zones.filter((z) => z.fin > c.t).slice(-6).map((z) => [z.x, z.y, z.rayon, z.type === 'shaker' ? 1 : 2]))
    if (!this.calme) for (const z of c.zones) if (z.fin > c.t && Math.random() < dt * 16) { const r = Math.sqrt(Math.random()) * z.rayon, q = Math.random() * 6.3; T.grain({ x: z.x + Math.cos(q) * r, y: 0.1, z: z.y + Math.sin(q) * r, vy: 1.4, max: 0.8, taille: 0.14, c: z.type === 'shaker' ? '#7df5bf' : '#d6b3ff', durete: 0.4 }) }
    T.poserTroupes()
  }
  private unite(u: Unite, t: number, a: number) {
    const T = this.terrain, x = u.px + (u.x - u.px) * a, z = u.py + (u.y - u.py) * a, g = u.f.gabarit ?? 1, depuis = (t - u.mort) / PAS
    if (!u.vivant && depuis > 1.6) return
    const s = t / PAS, elan = t < u.elan, coup = (t - u.coup) / PAS, tombe = t < u.glisse
    if (FLEMMARD(u.type)) {
      const ry = Math.atan2(u.dx, u.dy), marche = u.etat === 'marche'
      const saut = u.vivant ? (marche ? Math.abs(Math.sin(s * 9 + u.id)) * 0.16 : coup < 0.2 ? 0.28 - coup : 0) : 0, k = u.vivant ? 1 : Math.max(0.05, 1 - depuis / 0.5)
      T.mobiles.ajouter(u.type, 1, 0, x, saut, z, ry + (u.type === 'reveil' ? Math.sin(s * 40 + u.id) * 0.16 : 0), g * (2 - k) ** 0.5, g * k)
      T.ombre(x, z, 0.42 * g, 0.4)
    } else {
      const vole = u.f.vole && u.vivant ? 1.05 + Math.sin(s * 3 + u.id) * 0.1 : 0
      const marche = u.etat === 'marche', geste: Geste = !u.vivant || tombe ? 'tombe' : marche ? (u.f.vitesse > 2.4 ? 'court' : 'marche') : coup < 1.2 ? FRAPPES[u.type] ?? 'bagarre' : this.combat.fini ? 'fete' : 'pause'
      let k = this.corps.get(u.id)
      if (!k) { this.corps.set(u.id, (k = new Corps())); k.tourner(u.dx, u.dy, 0, true) }
      const vif = this.dt * (this.lance ? this.vitesse : 1)
      k.tourner(u.dx, u.dy, vif); k.animer(geste, !u.vivant ? depuis : tombe ? 0.4 : s + u.id * 0.13, vif, marche && u.vivant ? Math.hypot(u.x - u.px, u.y - u.py) * vif * PAS : 0, g * GENS)
      T.personnage(u.type, k, x, vole - (u.vivant ? 0 : Math.max(0, depuis - 1.1) * 0.9), z, g, elan ? 1.25 : t < u.freine ? 0.75 : 1, elan ? 1.1 : t < u.freine ? 0.9 : 1, t < u.freine ? 1.25 : 1)
      if (elan && !this.calme && Math.random() < 0.14) T.grain({ x: x + (Math.random() - 0.5) * 0.5, y: 0.2 + Math.random() * 0.8, z, vy: 1.3, max: 0.4, taille: 0.12, forme: 1, angle: 0.7, c: '#ffd25a' })
    }
    const chef = TYPES_HEROS.includes(u.type as never)
    if (u.vivant && (u.pv < u.max || chef)) T.barre(x, 1.65 * g + (u.f.vole ? 1.05 : 0), z, u.pv / u.max, FLEMMARD(u.type) ? 1 : 0, chef ? 1.15 : 0.8)
  }
  private effets(l: readonly Evenement[]) {
    const T = this.terrain, c = this.combat
    for (const v of l) switch (v.e) {
      case 'pose': { const u = c.unites[v.u]!; T.fumee(u.x, 0.1, u.y, 3, '#e8dccf', 0.35); T.anneau(u.x, u.y, 0.5, '#ffffff', 0.3, 0.5); jouer('depot'); break }
      case 'tir': jouer('tir'); break
      case 'coup': T.eclats(v.x, 0.6, v.y, v.fort ? 6 : 3, FEUX, v.fort ? 0.9 : 0.5, 0.1); jouer('coup'); break
      case 'impact': if (v.zone) { T.fumee(v.x, 0.15, v.y, 5, '#cdbfb2', 0.55); T.anneau(v.x, v.y, v.zone, '#ffb347', 0.35); T.eclats(v.x, 0.3, v.y, 6, FEUX, 0.9); jouer('boum') } else T.eclats(v.x, 0.6, v.y, 2, ['#fff6ee', '#ffd25a'], 0.4, 0.09); break
      case 'onde': T.anneau(v.x, v.y, v.rayon, '#ff9b3d', 0.5, 0.7); jouer('basse'); break
      case 'chute': { const u = c.unites[v.u]!; T.fumee(u.x, 0.1, u.y, 3, '#e8dccf', 0.4); jouer('chute'); break }
      case 'detruit': { const e = c.edifices[v.b]!, m = e.n / 2; T.eclats(e.x + m, 0.6, e.y + m, 12 + e.n * 5, GRAVATS, 0.7 + e.n * 0.18, 0.14 + e.n * 0.04); T.fumee(e.x + m, 0.2, e.y + m, e.n * 5, '#b8a99c', 0.4 + e.n * 0.25, 0.6); if (e.n > 1) { T.secouer(0.05 + e.n * 0.05); T.anneau(e.x + m, e.y + m, e.n * 0.8, '#ffd9a0') } jouer('casse'); break }
      case 'soin': T.anneau(v.x, v.y, 1.4, '#7df5bf', 0.4, 0.5); jouer('soin'); break
      case 'aide': T.anneau(v.x, v.y, AIDES[v.type].rayon, v.type === 'shaker' ? '#7df5bf' : '#c9a6ff', 0.5); jouer('aide'); break
      case 'pouvoir': T.anneau(v.x, v.y, 5, '#ffd25a', 0.6, 1); T.eclats(v.x, 0.8, v.y, 22, FEUX, 1.3); T.secouer(0.22); jouer('pouvoir'); break
      case 'piege': { const e = c.edifices[v.b]!; e.touche = c.t; T.anneau(e.x + 0.5, e.y + 0.5, 1, '#ffd25a'); T.animer(e.id, 'secousse'); jouer('piege'); break }
      case 'disque': jouer('disque'); break
      case 'fin': break
    }
  }
}
export const ALLURES: readonly Personnage[] = [...TYPES_EQUIPIERS, ...TYPES_HEROS]
