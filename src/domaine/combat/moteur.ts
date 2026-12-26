import { BATIMENTS, type TypeBatiment } from '../../catalogue/batiments.ts'
import { DEFENSES, PIEGES, type FicheDefense } from '../../catalogue/defenses.ts'
import { TAILLE } from '../../catalogue/economie.ts'
import { AIDES, COMBATTANTS, FORCE, HEROS, POUVOIR, type Cible, type FicheCombattant, type TypeAide, type TypeCombattant, type TypeHeros } from '../../catalogue/equipiers.ts'
import { hasard, type Hasard } from '../hasard.ts'
import { casier, COTE, dansChamp, MARGE, MUR, PLEIN, tracer, VIDE, type Champ } from './chemins.ts'
import type { Action, Bilan, Config, Evenement } from './types.ts'

/** À augmenter dès qu'un changement modifie un résultat : les anciens combats ne se revoient plus. */
export const VERSION_COMBAT = 1
export const PAS = 20
export const DUREE = 180 * PAS
export const REPERAGE = 30
const DT = 1 / PAS
/** Un champ de chemins périmé sert encore un quart de seconde : casser dix murs d'un coup ne le refait pas dix fois. */
const FRAICHEUR = 5

export interface Unite {
  id: number; type: TypeCombattant; f: FicheCombattant; niveau: number
  x: number; y: number; px: number; py: number; pv: number; max: number
  /** Direction du regard. */
  dx: number; dy: number
  cible: number; allie: number; recharge: number; vivant: boolean
  etat: 'marche' | 'frappe' | 'pause'
  /** Pas du dernier coup porté, pour l'image. */
  coup: number
  /** Jusqu'à quel pas : arrêté, freiné, accéléré. */
  arret: number; freine: number; elan: number
  frein: number
  sauts: number
  /** Glissade en cours : vitesse et fin. */
  gx: number; gy: number; gfin: number
  glisse: number; mort: number
}
export interface Edifice { id: number; type: TypeBatiment; niveau: number; x: number; y: number; n: number; pv: number; max: number; debout: boolean; recharge: number; cible: number; def: FicheDefense | undefined; /** Compte dans le pourcentage. */ compte: boolean; vu: boolean; angle: [number, number]; tir: number; touche: number }
export interface Tir { id: number; de: TypeBatiment | TypeCombattant; x: number; y: number; px: number; py: number; ox: number; oy: number; vx: number; vy: number; unite: number; edifice: number; bx: number; by: number; v: number; degats: number; zone: number; pousse: number; source: number; fini: boolean }
export interface Zone { type: TypeAide; x: number; y: number; rayon: number; fin: number }

const carre = (a: number) => a * a
/** Distance au carré d'un point au bord d'un bâtiment. */
const ecart = (e: Edifice, x: number, y: number): number => carre(Math.max(e.x - x, 0, x - e.x - e.n)) + carre(Math.max(e.y - y, 0, y - e.y - e.n))
const VISE: Record<Exclude<Cible, 'proche' | 'allies' | 'mur'>, 'ressources' | 'defense'> = { ressources: 'ressources', defense: 'defense' }

/** Un combat entier : mêmes configuration et actions, même résultat. Seulement + - × ÷ et racine carrée, pour ne pas dépendre du navigateur. */
export class Combat {
  t = 0
  readonly unites: Unite[] = []
  readonly edifices: Edifice[] = []
  tirs: Tir[] = []
  zones: Zone[] = []
  evenements: Evenement[] = []
  readonly actions: Action[] = []
  readonly reserve: Partial<Record<TypeCombattant, number>> = {}
  readonly sac: Partial<Record<TypeAide, number>>
  readonly config: Config
  fini = false
  disques = 0
  pouvoirs = 0
  readonly pouvoirPris = new Set<TypeHeros>()
  private readonly niveaux: Partial<Record<TypeCombattant, number>> = {}
  private readonly posees: Partial<Record<TypeCombattant, number>> = {}
  private readonly aidesPrises: Partial<Record<TypeAide, number>> = {}
  private readonly h: Hasard
  private readonly sol = new Uint8Array(COTE * COTE)
  /** Quel bâtiment occupe la case, plus un. */
  private readonly qui = new Int32Array(COTE * COTE)
  private readonly interdit = new Uint8Array(COTE * COTE)
  private version = 0
  private readonly champs = new Map<number, Champ>()
  private readonly pieges: Edifice[] = []
  private readonly total: number
  private detruits = 0
  private suivant = 0
  private salleTombee = false

  constructor(config: Config) {
    this.config = config
    this.h = hasard(config.graine)
    for (const { type, niveau, x, y } of config.base.batiments) {
      const f = BATIMENTS[type]
      if (f.famille === 'decor' || niveau < 1) continue
      const max = f.pv[Math.min(niveau, f.pv.length) - 1]!, piege = f.famille === 'piege'
      const e: Edifice = { id: this.edifices.length, type, niveau, x, y, n: f.taille, pv: max, max, debout: true, recharge: 0, cible: -1, def: DEFENSES[type], compte: !piege && type !== 'mur', vu: !piege, angle: [0, 1], tir: -99, touche: -99 }
      this.edifices.push(e)
      if (piege) { this.pieges.push(e); continue }
      for (let j = y; j < y + e.n; j++) for (let i = x; i < x + e.n; i++) { const c = casier(i, j); this.sol[c] = type === 'mur' ? MUR : PLEIN; this.qui[c] = e.id + 1 }
      for (let j = y - 1; j <= y + e.n; j++) for (let i = x - 1; i <= x + e.n; i++) this.interdit[casier(i, j)] = 1
    }
    this.total = this.edifices.filter((e) => e.compte).length
    for (const t of config.attaquant.troupes) { this.reserve[t.type] = (this.reserve[t.type] ?? 0) + t.nombre; this.niveaux[t.type] = t.niveau }
    for (const h of config.attaquant.heros) { this.reserve[h.type] = 1; this.niveaux[h.type] = h.niveau }
    this.sac = { ...config.attaquant.aides }
  }

  /** Peut-on poser un équipier ici ? Pas contre un bâtiment, ni hors du terrain. */
  posable(x: number, y: number): boolean { return dansChamp(x, y) && !this.interdit[casier(x, y)] }
  /** Cases où l'on ne peut pas poser, pour l'image. */
  get zoneInterdite(): Uint8Array { return this.interdit }
  get pourcent(): number { return this.total ? Math.floor((this.detruits * 100) / this.total) : 100 }
  /** Reste-t-il quelqu'un à poser ou au combat ? */
  get actif(): boolean {
    return (Object.keys(this.reserve) as TypeCombattant[]).some((t) => t !== 'ange' && this.reserve[t]! > 0) || this.unites.some((u) => u.vivant && u.type !== 'ange')
  }
  heros(t: TypeHeros): Unite | undefined { return this.unites.find((u) => u.type === t) }

  /** Joue une action maintenant et la note. Rend faux si elle est impossible. */
  jouer(a: Omit<Extract<Action, { a: 'pose' }>, 't'> | Omit<Extract<Action, { a: 'aide' }>, 't'> | Omit<Extract<Action, { a: 'pouvoir' }>, 't'> | { a: 'arret' }): boolean {
    if (this.fini || !this.appliquer(a as Action)) return false
    this.actions.push({ ...a, t: this.t } as Action)
    return true
  }
  private appliquer(a: Action): boolean {
    if (a.a === 'pose') {
      if (!(this.reserve[a.type]! > 0) || !this.posable(a.x, a.y)) return false
      this.reserve[a.type]!--
      this.posees[a.type] = (this.posees[a.type] ?? 0) + 1
      const f = COMBATTANTS[a.type], niveau = this.niveaux[a.type] ?? 1, max = Math.round(f.pv * FORCE[niveau - 1]!)
      const u: Unite = { id: this.unites.length, type: a.type, f, niveau, x: a.x, y: a.y, px: a.x, py: a.y, pv: max, max, dx: 0, dy: 1, cible: -1, allie: -1, recharge: 0, vivant: true, etat: 'pause', coup: -99, arret: 0, freine: 0, elan: 0, frein: 1, sauts: a.type === 'rato' ? 1 : 0, gx: 0, gy: 0, gfin: 0, glisse: 0, mort: 0 }
      this.unites.push(u)
      this.evenements.push({ e: 'pose', u: u.id })
      return true
    }
    if (a.a === 'aide') {
      if (!(this.sac[a.type]! > 0) || !dansChamp(a.x, a.y)) return false
      this.sac[a.type]!--
      this.aidesPrises[a.type] = (this.aidesPrises[a.type] ?? 0) + 1
      const f = AIDES[a.type]
      this.zones.push({ type: a.type, x: a.x, y: a.y, rayon: f.rayon, fin: this.t + f.duree * PAS })
      this.evenements.push({ e: 'aide', type: a.type, x: a.x, y: a.y })
      return true
    }
    if (a.a === 'pouvoir') {
      const u = this.heros(a.type)
      if (!u?.vivant || this.pouvoirPris.has(a.type)) return false
      this.pouvoirPris.add(a.type)
      this.pouvoirs++
      this.evenements.push({ e: 'pouvoir', type: a.type, x: u.x, y: u.y })
      if (a.type === 'livio') {
        const p = POUVOIR.livio
        for (const v of this.unites) if (v.vivant && carre(v.x - u.x) + carre(v.y - u.y) <= carre(p.rayon)) v.elan = this.t + p.duree * PAS
        u.pv = Math.min(u.max, u.pv + u.max * 0.4)
      } else {
        const p = POUVOIR.rato, d = u.f.degats * FORCE[u.niveau - 1]! * p.degats
        for (const e of this.edifices) if (e.debout && e.vu && ecart(e, u.x, u.y) <= carre(p.rayon)) this.abimer(e, d)
        u.pv = Math.min(u.max, u.pv + u.max * 0.25)
        u.sauts++
        this.evenements.push({ e: 'onde', x: u.x, y: u.y, rayon: p.rayon })
      }
      return true
    }
    this.finir()
    return true
  }

  /** Avance d'un vingtième de seconde. */
  pas(): void {
    if (this.fini) return
    this.t++
    for (const z of this.zones) if (z.fin >= this.t && this.t % 10 === 0) this.agirZone(z)
    if (this.t % 20 === 0) this.zones = this.zones.filter((z) => z.fin > this.t)
    this.ecarter()
    for (const u of this.unites) if (u.vivant) this.bouger(u)
    for (const e of this.edifices) if (e.debout && e.def) this.defendre(e, e.def)
    for (const s of this.tirs) this.voler(s)
    if (this.tirs.some((s) => s.fini)) this.tirs = this.tirs.filter((s) => !s.fini)
    if (this.t >= DUREE || this.detruits === this.total || !this.actif) this.finir()
  }
  private finir() { if (!this.fini) { this.fini = true; this.evenements.push({ e: 'fin' }) } }

  private agirZone(z: Zone) {
    const f = AIDES[z.type]
    for (const u of this.unites) {
      if (!u.vivant || carre(u.x - z.x) + carre(u.y - z.y) > carre(z.rayon)) continue
      if (f.soin) u.pv = Math.min(u.max, u.pv + f.soin * 0.5 * FORCE[u.niveau - 1]! * (1 + u.max / 700))
      if (f.elan) u.elan = Math.max(u.elan, this.t + 12)
    }
  }

  /* Équipiers */

  /** Deux équipiers sur la même case s'écartent un peu : la troupe reste lisible. */
  private readonly tetes = new Int32Array(COTE * COTE)
  private ecarter() {
    const tete = this.tetes.fill(0), apres: number[] = []
    for (const u of this.unites) {
      u.px = u.x; u.py = u.y
      if (!u.vivant || !dansChamp(u.x, u.y)) continue
      const c = casier(u.x, u.y)
      for (let k = tete[c]! - 1; k >= 0; k = apres[k]!) {
        const v = this.unites[k]!, dx = u.x - v.x, dy = u.y - v.y, d = dx * dx + dy * dy
        if (d > 0.2 || !!u.f.vole !== !!v.f.vole) continue
        // Confondus : le numéro décide du côté, jamais le hasard du navigateur.
        const l = d > 1e-6 ? Math.sqrt(d) : 1, ex = d > 1e-6 ? dx / l : (u.id % 3) - 1, ey = d > 1e-6 ? dy / l : (u.id % 2) * 2 - 1
        this.glisser(u, ex * 0.025, ey * 0.025); this.glisser(v, -ex * 0.025, -ey * 0.025)
      }
      apres[u.id] = tete[c]! - 1
      tete[c] = u.id + 1
    }
  }
  /** Déplace sans entrer dans un mur ou un bâtiment. */
  private glisser(u: Unite, dx: number, dy: number): boolean {
    const x = u.x + dx, y = u.y + dy
    if (!dansChamp(x, y)) return false
    if (!u.f.vole && this.sol[casier(x, y)] !== VIDE && this.sol[casier(u.x, u.y)] === VIDE) return false
    u.x = x; u.y = y
    return true
  }

  private choisir(u: Unite): number {
    let m = -1, d = Infinity
    const cible = u.f.cible
    if (cible === 'mur') { const s = this.edifices.find((e) => e.type === 'salle' && e.debout); if (s) return s.id }
    const v = cible === 'ressources' || cible === 'defense' ? VISE[cible] : null
    for (const veut of v ? [v, null] : [null]) {
      for (const e of this.edifices) {
        if (!e.debout || !e.compte || (veut && BATIMENTS[e.type].famille !== veut)) continue
        const q = ecart(e, u.x, u.y)
        if (q < d) { d = q; m = e.id }
      }
      if (m >= 0) break
    }
    return m
  }
  private champ(e: Edifice, casseur: boolean): Champ {
    const cle = e.id * 2 + (casseur ? 1 : 0)
    let c = this.champs.get(cle)
    if (!c || (c.version !== this.version && this.t - c.t >= FRAICHEUR)) {
      c = { ...tracer(this.sol, e.x, e.y, e.n, casseur), version: this.version, t: this.t }
      this.champs.set(cle, c)
    }
    return c
  }

  private bouger(u: Unite) {
    if (u.recharge > 0) u.recharge--
    if (this.t < u.gfin) { this.glisser(u, u.gx * DT, u.gy * DT); u.etat = 'pause'; return }
    if (this.t < u.arret) { u.etat = 'pause'; return }
    if (!u.f.vole && this.surveiller(u)) return
    if (u.f.cible === 'allies') { this.soigner(u); return }
    if (u.cible < 0 || !this.edifices[u.cible]!.debout) { u.cible = this.choisir(u); if (u.cible < 0) { u.etat = 'pause'; return } }
    const e = this.edifices[u.cible]!, portee = u.f.portee + (u.f.portee < 1 ? 0.3 : 0)
    if (ecart(e, u.x, u.y) <= carre(portee)) { this.frapper(u, e); return }
    if (u.f.vole) { this.aller(u, e.x + e.n / 2, e.y + e.n / 2); return }
    const c = casier(u.x, u.y), s = this.champ(e, u.f.cible === 'mur').suite[c]!
    if (s < 0) { u.cible = -1; return }
    const nx = (s % COTE) - MARGE, ny = (s - (s % COTE)) / COTE - MARGE
    if (this.sol[s] !== VIDE && s !== c) {
      const o = this.edifices[this.qui[s]! - 1]!
      if (o.id !== e.id) {
        if (u.sauts > 0 && o.type === 'mur' && this.sauter(u, s, c)) return
        if (ecart(o, u.x, u.y) <= carre(Math.max(portee, 0.9))) { this.frapper(u, o); return }
      }
    }
    // Chacun vise un point un peu à lui dans la case, pour ne pas marcher en file.
    const b = ((u.id * 7) % 5) - 2, k = ((u.id * 3) % 5) - 2
    this.aller(u, nx + 0.5 + b * 0.11, ny + 0.5 + k * 0.11)
  }
  /** Rato passe par-dessus un mur si la case d'après est libre. */
  private sauter(u: Unite, s: number, c: number): boolean {
    const dx = (s % COTE) - (c % COTE), dy = (s - (s % COTE)) / COTE - (c - (c % COTE)) / COTE
    const x = Math.floor(u.x) + 2 * dx, y = Math.floor(u.y) + 2 * dy
    if (!dansChamp(x, y) || this.sol[casier(x, y)] !== VIDE) return false
    u.sauts--
    u.x = x + 0.5; u.y = y + 0.5; u.dx = dx; u.dy = dy
    this.evenements.push({ e: 'saut', u: u.id })
    return true
  }
  private allure(u: Unite): number { return (this.t < u.freine ? u.frein : 1) * (this.t < u.elan ? AIDES.musique.elan! : 1) }
  private aller(u: Unite, x: number, y: number) {
    const dx = x - u.x, dy = y - u.y, l = Math.sqrt(dx * dx + dy * dy)
    u.etat = 'marche'
    if (l < 1e-6) return
    const v = Math.min(l, u.f.vitesse * this.allure(u) * DT)
    u.dx = dx / l; u.dy = dy / l
    if (!this.glisser(u, u.dx * v, u.dy * v)) { if (!this.glisser(u, u.dx * v, 0)) this.glisser(u, 0, u.dy * v) }
  }
  private frapper(u: Unite, e: Edifice) {
    u.etat = 'frappe'
    const cx = Math.min(e.x + e.n, Math.max(e.x, u.x)) - u.x, cy = Math.min(e.y + e.n, Math.max(e.y, u.y)) - u.y, l = Math.sqrt(cx * cx + cy * cy)
    if (l > 0.01) { u.dx = cx / l; u.dy = cy / l }
    if (u.recharge > 0) return
    u.recharge = Math.max(4, Math.round((u.f.cadence * PAS) / (this.t < u.elan ? POUVOIR.livio.cadence : 1)))
    u.coup = this.t
    const d = u.f.degats * FORCE[u.niveau - 1]! * (e.type === 'mur' ? u.f.murs ?? 1 : 1)
    if (u.f.portee > 1) this.tirer({ de: u.type, x: u.x, y: u.y, edifice: e.id, bx: e.x + e.n / 2, by: e.y + e.n / 2, v: 11, degats: d, zone: u.f.zone ?? 0, source: -1 })
    else { this.abimer(e, d); this.evenements.push({ e: 'coup', x: u.x + u.dx * 0.6, y: u.y + u.dy * 0.6, fort: d > 60 }) }
  }
  private soigner(u: Unite) {
    if (u.allie < 0 || !this.unites[u.allie]!.vivant || this.t % 20 === u.id % 20) {
      let m = -1, d = Infinity
      for (const v of this.unites) {
        if (!v.vivant || v.f.cible === 'allies') continue
        // Le plus abîmé, mais pas à l'autre bout du terrain.
        const q = v.pv / v.max + Math.sqrt(carre(v.x - u.x) + carre(v.y - u.y)) * 0.06
        if (q < d) { d = q; m = v.id }
      }
      u.allie = m
    }
    if (u.allie < 0) { u.etat = 'pause'; return }
    const v = this.unites[u.allie]!
    if (carre(v.x - u.x) + carre(v.y - u.y) > carre(u.f.portee * 0.7)) { this.aller(u, v.x, v.y); return }
    u.etat = 'frappe'
    if (u.recharge > 0) return
    u.recharge = Math.round(u.f.cadence * PAS)
    u.coup = this.t
    for (const w of this.unites) if (w.vivant && w.id !== u.id && carre(w.x - v.x) + carre(w.y - v.y) <= carre(u.f.zone!)) w.pv = Math.min(w.max, w.pv + u.f.degats * FORCE[u.niveau - 1]!)
    this.evenements.push({ e: 'soin', x: v.x, y: v.y })
  }
  private surveiller(u: Unite): boolean {
    for (const p of this.pieges) {
      if (!p.debout) continue
      const f = p.type === 'banane' ? PIEGES.banane : PIEGES.tapis, d = carre(u.x - p.x - 0.5) + carre(u.y - p.y - 0.5)
      if (d > carre(f.rayon)) continue
      p.debout = false; p.vu = true
      this.evenements.push({ e: 'piege', b: p.id })
      for (const v of p.type === 'tapis' ? this.unites : [u]) {
        if (!v.vivant || v.f.vole || carre(v.x - p.x - 0.5) + carre(v.y - p.y - 0.5) > carre(f.rayon + 0.6)) continue
        const s = p.type === 'banane' ? 1 : -1, l = p.type === 'banane' ? PIEGES.banane.glisse : PIEGES.tapis.recul
        v.gx = v.dx * s * l * 2; v.gy = v.dy * s * l * 2; v.gfin = this.t + PAS / 2
        v.arret = this.t + Math.round(f.arret * PAS)
        v.glisse = v.arret
        if (f.degats) this.blesser(v, f.degats * FORCE[2]!)
      }
      return true
    }
    return false
  }
  private blesser(u: Unite, d: number) {
    if (!u.vivant) return
    u.pv -= d
    if (u.pv <= 0) { u.pv = 0; u.vivant = false; u.mort = this.t; this.evenements.push({ e: 'chute', u: u.id }) }
  }

  /* Bâtiments */

  private defendre(e: Edifice, f: FicheDefense) {
    if (e.recharge > 0) { e.recharge--; return }
    const cx = e.x + e.n / 2, cy = e.y + e.n / 2, loin = carre(f.portee), pres = carre(f.aveugle ?? 0), degats = f.degats[e.niveau - 1]!
    const vise = (u: Unite) => { const d = carre(u.x - cx) + carre(u.y - cy); return u.vivant && (u.f.vole ? f.air : f.sol) && d <= loin && d >= pres ? d : -1 }
    if (!f.vol) {
      let n = 0
      for (const u of this.unites) if (vise(u) >= 0) { this.blesser(u, degats); n++ }
      if (n) { e.recharge = Math.round(f.cadence * PAS); e.tir = this.t; this.evenements.push({ e: 'onde', x: cx, y: cy, rayon: f.portee }) }
      return
    }
    // Elle garde sa cible tant qu'elle est à portée.
    if (e.cible < 0 || vise(this.unites[e.cible]!) < 0) {
      e.cible = -1
      let m = Infinity
      for (const u of this.unites) { const d = vise(u); if (d >= 0 && d < m) { m = d; e.cible = u.id } }
      if (e.cible < 0) return
    }
    const u = this.unites[e.cible]!, l = Math.sqrt(carre(u.x - cx) + carre(u.y - cy)) || 1
    e.angle = [(u.x - cx) / l, (u.y - cy) / l]
    e.recharge = Math.round(f.cadence * PAS)
    e.tir = this.t
    // Les tirs de zone partent vers un endroit : on peut leur échapper en courant.
    const zone = f.zone ?? 0
    this.tirer({ de: e.type, x: cx, y: cy, unite: zone ? -1 : u.id, bx: u.x + (zone ? (this.h() - 0.5) * 0.6 : 0), by: u.y + (zone ? (this.h() - 0.5) * 0.6 : 0), v: f.vol, degats, zone, pousse: f.pousse ?? 0, source: e.id })
  }
  private tirer(q: Partial<Tir> & Pick<Tir, 'de' | 'x' | 'y' | 'bx' | 'by' | 'v' | 'degats' | 'zone' | 'source'>) {
    this.tirs.push({ id: this.suivant++, px: q.x, py: q.y, ox: q.x, oy: q.y, vx: 0, vy: 0, unite: -1, edifice: -1, pousse: 0, fini: false, ...q })
    this.evenements.push({ e: 'tir', de: this.suivant - 1, x: q.x, y: q.y })
  }
  private voler(s: Tir) {
    s.px = s.x; s.py = s.y
    if (s.unite >= 0) { const u = this.unites[s.unite]!; if (u.vivant) { s.bx = u.x; s.by = u.y } }
    const dx = s.bx - s.x, dy = s.by - s.y, l = Math.sqrt(dx * dx + dy * dy), v = s.v * DT
    if (l > v) { s.vx = dx / l; s.vy = dy / l; s.x += s.vx * v; s.y += s.vy * v; return }
    s.x = s.bx; s.y = s.by; s.fini = true
    this.evenements.push({ e: 'impact', x: s.x, y: s.y, zone: s.zone })
    if (s.source < 0) {
      if (!s.zone) { const e = this.edifices[s.edifice]!; if (e.debout) this.abimer(e, s.degats); return }
      for (const e of this.edifices) if (e.debout && e.vu && (e.id === s.edifice || ecart(e, s.x, s.y) <= carre(s.zone))) this.abimer(e, e.id === s.edifice ? s.degats : s.degats * 0.6)
      return
    }
    if (!s.zone) { this.blesser(this.unites[s.unite]!, s.degats); return }
    const e = this.edifices[s.source]!, f = e.def!
    for (const u of this.unites) {
      if (!u.vivant || (u.f.vole ? !f.air : !f.sol) || carre(u.x - s.x) + carre(u.y - s.y) > carre(s.zone)) continue
      this.blesser(u, s.degats)
      if (s.pousse) {
        const px = u.x - e.x - e.n / 2, py = u.y - e.y - e.n / 2, q = Math.sqrt(px * px + py * py) || 1, part = 1 / (u.f.gabarit ? 1.8 : 1)
        u.gx = (px / q) * s.pousse * 2.5 * part; u.gy = (py / q) * s.pousse * 2.5 * part; u.gfin = this.t + Math.round(PAS * 0.4)
      }
      if (f.freine) { u.freine = this.t + f.freine.duree * PAS; u.frein = f.freine.part }
    }
  }
  private abimer(e: Edifice, d: number) {
    if (!e.debout) return
    e.pv -= d
    e.touche = this.t
    if (e.pv > 0) return
    e.pv = 0; e.debout = false
    this.version++
    for (let j = e.y; j < e.y + e.n; j++) for (let i = e.x; i < e.x + e.n; i++) { const c = casier(i, j); this.sol[c] = VIDE; this.qui[c] = 0 }
    this.evenements.push({ e: 'detruit', b: e.id })
    if (!e.compte) return
    this.detruits++
    const avant = this.disques
    if (e.type === 'salle') this.salleTombee = true
    this.disques = (this.detruits * 2 >= this.total ? 1 : 0) + (this.salleTombee ? 1 : 0) + (this.detruits === this.total ? 1 : 0)
    if (this.disques > avant) this.evenements.push({ e: 'disque', n: this.disques })
  }

  bilan(): Bilan {
    const part = (r: 'fonte' | 'proteines') => {
      const POIDS: Partial<Record<TypeBatiment, number>> = r === 'fonte' ? { fonderie: 1, depot: 3, salle: 3 } : { bar: 1, frigo: 3, salle: 3 }
      let tout = 0, pris = 0
      for (const e of this.edifices) { const p = POIDS[e.type] ?? 0; tout += p; pris += p * (1 - e.pv / e.max) }
      return tout ? Math.floor((this.config.base.butin[r] * pris) / tout) : 0
    }
    return {
      pourcent: this.pourcent, disques: this.disques, salle: this.salleTombee, butin: { fonte: part('fonte'), proteines: part('proteines') },
      poses: { ...this.posees }, aides: { ...this.aidesPrises }, battus: (Object.keys(HEROS) as TypeHeros[]).filter((h) => { const u = this.heros(h); return u && !u.vivant }),
      detruits: this.detruits, pouvoirs: this.pouvoirs, duree: this.t,
    }
  }
}

/** Relit un combat gardé : applique chaque action à son pas. `jusqua` : s'arrête à ce pas. */
export class Relecture {
  readonly combat: Combat
  private i = 0
  private readonly actions: readonly Action[]
  constructor(config: Config, actions: readonly Action[]) { this.combat = new Combat(config); this.actions = actions; this.poser() }
  private poser() {
    for (; this.i < this.actions.length && this.actions[this.i]!.t <= this.combat.t; this.i++) { const { t: _t, ...a } = this.actions[this.i]!; this.combat.jouer(a as Parameters<Combat['jouer']>[0]) }
  }
  pas(): void { this.combat.pas(); this.poser() }
}
export function rejouer(config: Config, actions: readonly Action[]): Bilan {
  const r = new Relecture(config, actions)
  while (!r.combat.fini) r.pas()
  return r.combat.bilan()
}
export const TERRAIN = { min: -MARGE, max: TAILLE + MARGE }
