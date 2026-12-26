import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { TAILLE } from '../catalogue/economie.ts'
import { contour } from '../domaine/grille.ts'
import { habitants } from '../domaine/habitants.ts'
import { occupation } from '../domaine/terrain.ts'
import type { Batiment, Partie } from '../domaine/types.ts'
import { vendu, village } from '../domaine/village.ts'
import { aller, ENTREE, sols, type Pas } from './marche.ts'
import { Corps, type Geste } from './mouvements.ts'
import { forme, GENS as TAILLE_GENS, reduit, type Personnage, type Terrain } from './scene.ts'
import { milieuRiviere, RIVIERE } from './sol.ts'

/** Quelqu'un du village. `rang` : son numéro d'habitant ; −1 pour un visiteur, −2 pour le livreur, −3 et −4 pour Livio et Rato. */
export interface Passant {
  rang: number; qui: Personnage; x: number; y: number; dx: number; dy: number; chemin: Pas[]
  /** Ce qu'il fait : `dedans`, il est chez lui et on ne le voit pas. */
  fait: 'marche' | 'pause' | 'travail' | 'dedans'
  attend: number; t: number; vitesse: number; travail: number | null; maison: number | null
  /** Suite d'étapes prévues (visiteurs, livreur). */
  suite: (() => void)[]; fini?: boolean; pousse?: boolean
  corps: Corps
  /** Son geste quand il ne marche pas, commencé à l'instant `des` (sur son horloge `t`). */
  geste: Geste; des: number
  /** Il emporte une caisse. */
  porte?: boolean
  /** Assis sur ce banc. */
  banc?: Batiment
}
export const METIERS: Partial<Record<TypeBatiment, Personnage>> = {
  champ: 'fermier', etable: 'fermier', poulailler: 'fermier', coton: 'fermier', serre: 'fermier', scierie: 'bucheron', bar: 'cuisinier', cuisine: 'cuisinier',
  forge: 'ouvrier', fonderie: 'ouvrier', menuiserie: 'bucheron', couture: 'couturiere', boutique: 'vendeur', quai: 'vendeur', marche: 'vendeur',
}
/** Ce qu'on fait devant son lieu de travail. */
const TRAVAIL: Partial<Record<TypeBatiment, Geste>> = {
  champ: 'fourche', etable: 'fourche', poulailler: 'fourche', coton: 'fourche', serre: 'fourche', scierie: 'hache', menuiserie: 'hache', bar: 'poele', cuisine: 'poele',
  forge: 'marteau', fonderie: 'marteau', couture: 'couture', boutique: 'vend', quai: 'vend', marche: 'vend',
}
/** Ce qu'on fait en sortie, selon l'endroit. */
const LOISIRS: Partial<Record<TypeBatiment, readonly Geste[]>> = {
  parc: ['squat', 'jack', 'pompes', 'etire'], kiosque: ['danse', 'danse', 'coucou'], salle: ['squat', 'etire', 'jack', 'pause'], fontaine: ['parle', 'pause'], arche: ['etire', 'fete'], sauna: ['etire', 'pause'],
}
const SPORT: readonly Geste[] = ['squat', 'pompes', 'jack', 'curl', 'etire', 'danse', 'coucou']
export const SANS: readonly Personnage[] = ['etudiant', 'ancien', 'couturiere', 'pyjama', 'randonneur']
const VISITEURS: readonly Personnage[] = ['randonneur', 'etudiant', 'ancien']
const SORTIES: readonly TypeBatiment[] = ['boutique', 'marche', 'parc', 'fontaine', 'kiosque', 'sauna', 'salle', 'statue', 'bar', 'arche', 'bancpublic', 'bancpublic']
/** Au plus autant de promeneurs à l'écran. */
const FOULE = 22, VISITES = 6, PORTE = RIVIERE.route
const hasard = (a: number, b: number): number => a + Math.random() * (b - a), un = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!

interface Poule { x: number; y: number; ry: number; cx: number; cy: number; vx: number; vy: number; attend: number; robe: number }

/** Le village vit : chacun va travailler, se promener, rentrer. Rien de tout ça ne compte dans le jeu. */
export class Vie {
  private gens: Passant[] = []
  private poules: Poule[] = []
  private sol: Uint8Array = new Uint8Array(TAILLE * TAILLE)
  private partie: Partie | null = null
  private batiments = new Map<number, Batiment>()
  private t = 0
  private souffle = 0
  private prochain = 3
  private readonly ouvriers = new Map<number, Corps>()
  private readonly calme = reduit()
  private readonly terrain: Terrain
  constructor(terrain: Terrain) { this.terrain = terrain; terrain.preparer(['livio', 'rato', 'ouvrier']) }

  base(p: Partie) {
    const v = this.partie, change = !v || v.batiments !== p.batiments || v.chemins !== p.chemins || v.nature !== p.nature || v.parcelles !== p.parcelles || v.dormeurs !== p.dormeurs
    this.partie = p
    if (!change) return
    this.batiments = new Map(p.batiments.map((b) => [b.id, b]))
    const o = occupation(p)
    for (const d of p.dormeurs.liste) o[d.y * TAILLE + d.x] = -1
    this.sol = sols(o, p.chemins)
    const l = habitants(p).slice(0, FOULE), avant = new Map(this.gens.map((g) => [g.rang, g])), debut = !v
    const neufs: Passant[] = []
    for (const [rang, qui] of [[-3, 'livio'], [-4, 'rato']] as const) neufs.push(avant.get(rang) ?? this.naitre(rang, qui, null, null, debut))
    for (const h of l) {
      const qui = (h.metier && METIERS[h.metier]) ?? SANS[h.rang % SANS.length]!, g = avant.get(h.rang)
      if (g) { g.travail = h.travail; g.maison = h.maison; g.qui = qui; neufs.push(g) } else neufs.push(this.naitre(h.rang, qui, h.travail, h.maison, debut))
    }
    this.gens = [...neufs, ...this.gens.filter((g) => g.rang === -1 || g.rang === -2)]
    // Le terrain a changé : chacun reprend sa route depuis une case libre.
    for (const g of this.gens) if (g.fait !== 'dedans' && g.y > 0 && !this.sol[Math.floor(g.y) * TAILLE + Math.floor(g.x)]) { const c = this.proche(g.x, g.y); g.x = c[0]; g.y = c[1]; g.chemin = []; g.fait = 'pause' } else if (g.chemin.some(([x, y]) => y > 0 && !this.sol[Math.floor(y) * TAILLE + Math.floor(x)])) { g.chemin = []; g.fait = 'pause'; g.attend = 0.2 }
    const poulaillers = p.batiments.filter((b) => b.type === 'poulailler' && b.niveau)
    this.poules = poulaillers.flatMap((b) => Array.from({ length: Math.min(4, 1 + b.niveau) }, (_, k) => this.poules.find((q) => q.cx === b.x + 1.5 && q.cy === b.y + 1.5 && q.robe === (k % 3) + 1) ?? { x: b.x + 1.5 + Math.cos(k * 2.1) * 2.2, y: b.y + 1.5 + Math.sin(k * 2.1) * 2.2, ry: k, cx: b.x + 1.5, cy: b.y + 1.5, vx: 0, vy: 0, attend: k * 0.7, robe: (k % 3) + 1 }))
    this.terrain.preparer(this.gens.map((g) => g.qui))
  }
  private naitre(rang: number, qui: Personnage, travail: number | null, maison: number | null, debut: boolean): Passant {
    const s = this.partie!.batiments.find((b) => b.type === 'salle')!, m = maison !== null ? this.batiments.get(maison) : undefined, d = m ?? s, n = BATIMENTS[d.type].taille
    let c = this.proche(d.x + n / 2 + (m ? 0 : rang === -3 ? -1 : 1), d.y + n + 0.5)
    // Au premier affichage, le village est déjà en route : tout le monde ne sort pas de chez soi en même temps.
    if (debut && rang >= 0) { const libres: number[] = []; for (let k = 0; k < this.sol.length; k++) if (this.sol[k] === 1) libres.push(k); if (libres.length) { const k = libres[(rang * 37 + 11) % libres.length]!; c = [(k % TAILLE) + 0.5, Math.floor(k / TAILLE) + 0.5] } }
    return { rang, qui, x: c[0], y: c[1], dx: 0.7, dy: 0.7, chemin: [], fait: 'pause', attend: debut ? (Math.abs(rang) * 0.37) % 2.5 : 1, t: rang, vitesse: 1.1 + ((Math.abs(rang) * 7) % 5) * 0.07, travail, maison, suite: [], corps: new Corps(), geste: 'pause', des: 0 }
  }
  private proche(x: number, y: number): Pas {
    let m: Pas = [PORTE, 0.5], d = Infinity
    for (let c = 0; c < this.sol.length; c++) if (this.sol[c]) { const i = (c % TAILLE) + 0.5, j = Math.floor(c / TAILLE) + 0.5, e = (i - x) ** 2 + (j - y) ** 2 + (this.sol[c]! > 1 ? 0.4 : 0); if (e < d) { d = e; m = [i, j] } }
    return m
  }
  /** Envoie quelqu'un au pied d'un bâtiment. Faux s'il n'y a pas de passage. */
  private vers(g: Passant, b: Batiment): boolean {
    const l = new Set(contour(b)), c = aller(this.sol, g.x, g.y, (k) => l.has(k))
    if (!c) return false
    g.chemin = c; g.fait = 'marche'
    return true
  }
  private regarder(g: Passant, b: Batiment) { const n = BATIMENTS[b.type].taille, dx = b.x + n / 2 - g.x, dy = b.y + n / 2 - g.y; if (Math.abs(dx) > Math.abs(dy)) { g.dx = Math.sign(dx); g.dy = 0 } else { g.dx = 0; g.dy = Math.sign(dy) } }
  private faire(g: Passant, geste: Geste, attend: number, fait: 'pause' | 'travail' = 'pause') { g.fait = fait; g.attend = attend; g.geste = geste; g.des = g.t }
  /** Que faire maintenant ? Travailler souvent, sortir parfois, rentrer un peu ; la nuit, surtout rentrer. */
  private decider(g: Passant) {
    if (g.banc) { const c = this.proche(g.x, g.y); g.x = c[0]; g.y = c[1]; delete g.banc }
    if (g.suite.length) { g.suite.shift()!(); return }
    g.porte = false
    if (g.rang === -1 || g.rang === -2) { g.fini = true; return }
    const nuit = this.terrain.nuit > 0.6, r = Math.random(), travail = g.travail !== null ? this.batiments.get(g.travail) : undefined, maison = g.maison !== null ? this.batiments.get(g.maison) : undefined
    const poste = (b: Batiment) => { if (!this.vers(g, b)) return false; g.suite = [() => { this.regarder(g, b); this.faire(g, TRAVAIL[b.type] ?? 'pause', hasard(9, 20), 'travail') }, () => { g.porte = Math.random() < 0.6; this.sortir(g) }]; return true }
    if (travail && r < (nuit ? 0.25 : 0.55) && poste(travail)) return
    if (maison && r < (nuit ? 0.85 : 0.68) && this.vers(g, maison)) { g.suite = [() => { g.fait = 'dedans'; g.attend = nuit ? hasard(15, 45) : hasard(5, 12) }]; return }
    // Livio et Rato s'entraînent où ils se trouvent.
    if (g.rang < -2 && r < 0.4) { this.faire(g, un(SPORT), hasard(4, 8)); g.dx = g.dy = 0.7; return }
    this.sortir(g)
  }
  private sortir(g: Passant) {
    const r = Math.random(), l = this.partie!.batiments.filter((b) => b.niveau && SORTIES.includes(b.type))
    if (l.length && r < 0.92) { const b = un(l); if (this.vers(g, b)) { g.suite = [() => { 
      g.porte = false
      if (b.type === 'bancpublic' && !this.gens.some((q) => q.banc === b)) { g.banc = b; g.x = b.x + 0.5; g.y = b.y + 0.5; g.dx = 0; g.dy = 1; this.faire(g, 'assis', hasard(8, 18)); return }
      this.regarder(g, b)
      const voisin = this.gens.find((q) => q !== g && q.fait === 'pause' && !q.banc && Math.abs(q.x - g.x) + Math.abs(q.y - g.y) < 2.2)
      if (voisin) { g.dx = voisin.x - g.x; g.dy = voisin.y - g.y; voisin.dx = -g.dx; voisin.dy = -g.dy; this.faire(voisin, 'parle', 5); this.faire(g, 'parle', 5) } else this.faire(g, un(LOISIRS[b.type] ?? ['pause']), hasard(3, 8))
    }]; return } }
    const x = Math.floor(g.x + hasard(-5, 5)), y = Math.floor(g.y + hasard(-5, 5)), c = aller(this.sol, g.x, g.y, (k) => k === y * TAILLE + x || (Math.abs((k % TAILLE) - x) + Math.abs(Math.floor(k / TAILLE) - y) < 2 && this.sol[k] === 1))
    if (c?.length) { g.chemin = c; g.fait = 'marche'; g.suite = [() => this.faire(g, 'pause', hasard(1, 4))] } else this.faire(g, 'pause', hasard(1, 3))
  }
  /** Quelqu'un arrive par la route, passe à la boutique ou au marché, et repart. */
  private visiter() {
    const p = this.partie!, l = p.batiments.filter((b) => b.niveau && !b.chantier && (b.type === 'marche' || (b.type === 'boutique' && vendu(p, b).rayons.some((r) => r && r.reste >= 1))))
    if (!l.length || !this.sol[ENTREE]) return
    const b = un(l), g: Passant = { ...this.naitre(-1, un(VISITEURS), null, null, false), x: PORTE, y: RIVIERE.z - 6, fait: 'marche', chemin: [[PORTE, 0.5]], vitesse: hasard(1.15, 1.45), t: Math.random() * 5 }
    const repartir = () => { const c = aller(this.sol, g.x, g.y, (k) => k === ENTREE); if (!c) { g.fini = true; return } g.chemin = [...c, [PORTE, RIVIERE.z - 6]]; g.fait = 'marche' }
    g.suite = [() => { if (!this.vers(g, b)) repartir() }, () => { this.regarder(g, b); this.faire(g, 'parle', hasard(2.5, 5)) }, () => { if (b.type === 'boutique') this.terrain.eclats(b.x + 1.5, 1.6, b.y + 2.4, 5, ['#ffcb45', '#ffe9a0'], 0.5, 0.1); g.porte = true; repartir() }]
    this.terrain.preparer([g.qui])
    this.gens.push(g)
  }
  /** Le livreur emmène une commande : du quai jusqu'à la route. */
  livrer(id: number) {
    const b = this.batiments.get(id)
    if (!b || this.calme || this.gens.some((g) => g.rang === -2)) return
    const n = BATIMENTS[b.type].taille, c = this.proche(b.x + n / 2, b.y + n + 0.5), route = aller(this.sol, c[0], c[1], (k) => k === ENTREE)
    if (!route) return
    this.terrain.preparer(['livreur'])
    this.gens.push({ ...this.naitre(-2, 'livreur', null, null, false), x: c[0], y: c[1], pousse: true, fait: 'marche', chemin: [...route, [PORTE, RIVIERE.z - 6]], vitesse: 1.9 })
  }
  /** Qui est sous le doigt ? */
  sous(px: number, py: number): Passant | null {
    const v = this.terrain.vue
    let m: Passant | null = null, d = Math.max(20, v.zoom * 0.62)
    for (const g of this.gens) { if (g.fait === 'dedans' || g.rang === -2) continue; const [x, y] = v.ecran(g.x, 0.7, g.y), e = Math.hypot((px - x) * 1.25, py - y); if (e < d) { d = e; m = g } }
    return m
  }
  /** Arrête quelqu'un un moment : il se tourne vers nous. */
  arreter(g: Passant, s = 4) { if (!g.banc) this.faire(g, 'coucou', s); g.dx = g.dy = 0.7; if (g.chemin.length) { const c = g.chemin; g.chemin = []; g.suite.unshift(() => { g.chemin = c; g.fait = 'marche' }) } g.attend = s }

  avancer(dt: number, cache: ReadonlySet<number>) {
    const T = this.terrain, p = this.partie
    if (!p) return
    if (this.calme) dt = 0
    this.t += dt; this.souffle += dt
    T.viderTroupes()
    if (!this.calme && (this.prochain -= dt) <= 0) {
      const v = village(p)
      this.prochain = hasard(4, 11) / Math.max(0.4, v.affluence)
      if (this.gens.filter((g) => g.rang === -1).length < VISITES && T.nuit < 0.8) this.visiter()
    }
    const avant = this.gens.map((g) => [g.x, g.y] as const)
    for (const g of this.gens) this.bouger(g, dt)
    this.gens.forEach((g, i) => {
      const marche = g.fait === 'marche', [x, y] = avant[i]!, geste: Geste = marche ? (g.pousse ? 'pousse' : g.porte ? 'porte' : 'marche') : g.fait === 'dedans' ? 'pause' : g.geste
      g.corps.tourner(g.dx, g.dy, dt)
      g.corps.animer(geste, g.t - (marche ? 0 : g.des), dt, marche ? Math.hypot(g.x - x, g.y - y) : 0, TAILLE_GENS)
    })
    if (this.gens.some((g) => g.fini)) this.gens = this.gens.filter((g) => !g.fini)
    for (const g of this.gens) {
      if (g.fait === 'dedans') continue
      const h = Math.abs(g.y - RIVIERE.z) < 2.6 && Math.abs(g.x - PORTE) < 1 ? 0.12 + (0.25 - ((g.y - RIVIERE.z) / 5.2) ** 2) * 1.1 : 0
      T.personnage(g.qui, g.corps, g.x, h, g.y)
      if (g.pousse) T.mobiles.ajouter('chariot', 1, 0, g.x + Math.sin(g.corps.angle) * 0.95, h, g.y + Math.cos(g.corps.angle) * 0.95, g.corps.angle)
    }
    for (const q of this.poules) this.picorer(q, dt)
    this.fumer(p, cache, dt)
    if (this.souffle > 0.42) this.souffle = 0
    T.poserTroupes()
  }
  private bouger(g: Passant, dt: number) {
    if (this.calme) return
    g.t += dt
    if (g.fait === 'marche') {
      const c = g.chemin[0]
      if (!c) { this.decider(g); return }
      const dx = c[0] - g.x, dy = c[1] - g.y, l = Math.hypot(dx, dy), v = g.vitesse * dt
      if (l > 1e-3) { g.dx = dx / l; g.dy = dy / l }
      if (l <= v) { g.x = c[0]; g.y = c[1]; g.chemin.shift() } else { g.x += g.dx * v; g.y += g.dy * v }
    } else if ((g.attend -= dt) <= 0) this.decider(g)
  }
  private picorer(q: Poule, dt: number) {
    if ((q.attend -= dt) <= 0) {
      q.attend = hasard(0.8, 3.2)
      if (q.vx || q.vy || Math.random() < 0.3) q.vx = q.vy = 0
      else { const a = Math.hypot(q.x - q.cx, q.y - q.cy) > 3.2 ? Math.atan2(q.cx - q.x, q.cy - q.y) : hasard(0, 6.3); q.vx = Math.sin(a) * 0.55; q.vy = Math.cos(a) * 0.55; q.ry = a }
    }
    const x = q.x + q.vx * dt, y = q.y + q.vy * dt
    if (this.sol[Math.floor(y) * TAILLE + Math.floor(x)]) { q.x = x; q.y = y } else q.vx = q.vy = 0
    this.terrain.mobiles.ajouter('poule', q.robe, 0, q.x, q.vx || q.vy ? Math.abs(Math.sin(this.t * 13 + q.robe)) * 0.05 : 0, q.y, q.ry, 1)
  }
  /** Chantiers, fumées, fontaine, papillons le jour et lucioles la nuit. */
  private fumer(p: Partie, cache: ReadonlySet<number>, dt: number) {
    const T = this.terrain, souffle = !this.calme && this.souffle > 0.42
    for (const b of p.batiments) {
      if (cache.has(b.id)) continue
      const n = BATIMENTS[b.type].taille
      if (b.chantier) for (const [k, x, y, dx, dy] of [[0, b.x + n + 0.25, b.y + n * 0.5, -1, 0], [1, b.x + n * 0.5, b.y + n + 0.25, 0, -1]] as const) {
        const t = this.t + k * 0.47 + b.id, cle = b.id * 2 + k
        let c = this.ouvriers.get(cle)
        if (!c) this.ouvriers.set(cle, (c = new Corps()))
        c.tourner(dx, dy, dt, true); c.animer('marteau', t, dt)
        T.personnage('ouvrier', c, x, 0, y)
        const coup = (t + 0.5) % 1.1
        if (!this.calme && coup < dt) T.eclats(x + dx * 0.5, 0.6, y + dy * 0.5, 3, ['#ffd25a', '#ff9b3d'], 0.5, 0.09)
      } else if (souffle && b.niveau && !b.pause && (b.type !== 'maison' || (b.id + Math.floor(this.t / 20)) % 3 === 0)) for (const [x, y, z] of forme(b.type, b.niveau).fumees)
        T.grain({ x: b.x + n / 2 + x, y, z: b.y + n / 2 + z, vy: 0.5, vx: 0.16, vz: -0.05, max: 2.4, taille: b.type === 'maison' ? 0.2 : 0.28, gonfle: 0.3, c: '#dcd3cc', a: 0.32, durete: 0 })
      if (!this.calme && b.type === 'fontaine' && b.niveau && !b.chantier && Math.random() < dt * 26) { const a = Math.random() * 6.3; T.grain({ x: b.x + n / 2, y: 1.15, z: b.y + n / 2, vx: Math.cos(a) * 0.5, vz: Math.sin(a) * 0.5, vy: 1.5, g: 5, max: 0.62, taille: 0.1, c: '#bfeaff', a: 0.85, durete: 0.4 }) }
    }
    if (souffle && Math.random() < 0.5) {
      const x = hasard(8, TAILLE - 8), z = hasard(8, TAILLE - 8), nuit = T.nuit > 0.5
      T.grain(nuit ? { x, y: hasard(0.4, 1.4), z, vx: hasard(-0.3, 0.3), vz: hasard(-0.3, 0.3), vy: 0.08, max: hasard(1.4, 2.6), taille: 0.12, c: '#e6ff8a', durete: 0.2 } : { x, y: hasard(0.5, 1.2), z, vx: hasard(-0.6, 0.6), vz: hasard(-0.6, 0.6), vy: hasard(0, 0.25), max: 3, taille: 0.13, forme: 1, angle: 0.8, va: 9, c: un(['#ffffff', '#ffd25a', '#ff9ac0', '#9ad0ff']) })
    }
    // Reflets qui filent sur la rivière
    if (souffle) { const x = hasard(8, TAILLE - 8); T.grain({ x, y: 0.05, z: milieuRiviere(x) + hasard(-0.8, 0.8), vx: 0.7, max: 1.6, taille: 0.16, sol: true, c: '#e8fbff', a: 0.5, durete: 0.1 }) }
  }
}
