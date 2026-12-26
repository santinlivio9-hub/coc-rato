import { Color, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, Matrix4, Quaternion, Scene, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { TAILLE } from '../catalogue/economie.ts'
import type { TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'
import { hasard } from '../domaine/hasard.ts'
import { allumer, ambiance, type Ambiance, type Saison } from './ambiance.ts'
import { HAUTEUR, REMPLIS, sculpter, type Modele, type Sculpture } from './batiments.ts'
import { Vue } from './camera.ts'
import { eclairer, matiereVolumes, TEMPS } from './formes.ts'
import { ecouter } from './gestes.ts'
import { Foule } from './gens.ts'
import { debout, surSens } from './ecran.ts'
import { ELEVATION, type Villageois } from './images.ts'
import { Masse } from './masse.ts'
import { prendreMoteur, rendreMoteur, type Moteur } from './moteur.ts'
import type { Corps } from './mouvements.ts'
import { faireBulles, faireGrains, rangPastille, type Pastille } from './panneaux.ts'
import { faireSol, milieuRiviere, Reperes, RIVIERE, type Quartier, type Sol } from './sol.ts'

/** Un objet à dessiner. `x, y` : son coin, en cases ; `n` : son côté (0 : `x, y` est son milieu). */
export interface Dessin {
  id: number; modele: Modele; n: number; x: number; y: number; niveau: number
  variante?: number; plein?: number
  /** Avancement du chantier ; `neuf` : première construction, il sort de terre. */
  part?: number; neuf?: boolean
  ruine?: boolean; cache?: boolean
  /** Tourelle : tête séparée et sa direction. */
  tete?: Modele; angle?: number
  /** Décor : le doigt passe à travers. */
  muet?: boolean; ry?: number; k?: number
}
export interface Lieu { /** Point du sol, en cases. */ x: number; y: number; /** Bâtiment touché, ou rien. */ id: number | null; px: number; py: number }
export interface Reactions {
  toucher(l: Lieu): void
  long?(l: Lieu): boolean
  saisir?(l: Lieu): boolean
  tirer?(l: Lieu): void
  lacher?(l: Lieu, annule: boolean): void
}
export type Personnage = TypeEquipier | TypeHeros | Villageois
export interface Bulle { id: number; genre: Pastille; /** Réserve pleine : la bulle passe au jaune. */ plein?: boolean }
interface Grain { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; vie: number; max: number; taille: number; gonfle: number; forme: number; angle: number; va: number; c: Color; a: number; sol: boolean; durete: number }

const formes = new Map<string, Sculpture>()
export const forme = (m: Modele, n: number, plein = 0, variante = 0): Sculpture => { const k = `${m}/${n}/${plein}/${variante}`; let g = formes.get(k); if (!g) { g = sculpter(m, n, plein, variante); formes.set(k, g) } return g }
const matiere = matiereVolumes()
const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), E = new Vector3(), Y = new Vector3(0, 1, 0), T = new Color()

/** Toutes les copies d'un même volume : un seul appel de dessin. */
class Lot {
  objet: InstancedMesh
  n = 0
  private readonly g: BufferGeometry
  private readonly ombre: boolean
  private readonly parent: Scene
  constructor(g: BufferGeometry, parent: Scene, ombre: boolean) { this.g = g; this.parent = parent; this.ombre = ombre; this.objet = this.creer(16) }
  private creer(max: number): InstancedMesh {
    const o = new InstancedMesh(this.g, matiere, max)
    o.setColorAt(0, T.set('#ffffff'))
    o.instanceMatrix.setUsage(DynamicDrawUsage)
    o.frustumCulled = false; o.castShadow = this.ombre; o.receiveShadow = true
    this.parent.add(o)
    return o
  }
  ajouter(m: Matrix4, c: Color) {
    if (this.n >= this.objet.instanceMatrix.count) {
      const a = this.objet, b = this.creer(this.n * 2)
      ;(b.instanceMatrix.array as Float32Array).set(a.instanceMatrix.array); (b.instanceColor!.array as Float32Array).set(a.instanceColor!.array)
      this.parent.remove(a); a.dispose(); this.objet = b
    }
    this.objet.setMatrixAt(this.n, m); this.objet.setColorAt(this.n++, c)
  }
  poser() { this.objet.count = this.n; this.objet.visible = this.n > 0; this.objet.instanceMatrix.needsUpdate = true; this.objet.instanceColor!.needsUpdate = true }
  liberer() { this.parent.remove(this.objet); this.objet.dispose() }
}
class Lots {
  private readonly l = new Map<string, Lot>()
  private readonly parent: Scene
  private readonly ombre: boolean
  constructor(parent: Scene, ombre: boolean) { this.parent = parent; this.ombre = ombre }
  vider() { for (const l of this.l.values()) l.n = 0 }
  ajouter(m: Modele, niveau: number, plein: number, x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, teinte: string | number = '#ffffff', force = 1) {
    const k = `${m}/${niveau}/${plein}`
    let l = this.l.get(k)
    if (!l) this.l.set(k, (l = new Lot(forme(m, niveau, plein).g, this.parent, this.ombre)))
    l.ajouter(M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, ry), E.set(sx, sy, sz)), T.set(teinte).multiplyScalar(force))
  }
  poser() { for (const l of this.l.values()) l.poser() }
  get presents(): boolean { return this.l.size > 0 }
  liberer() { for (const l of this.l.values()) l.liberer(); this.l.clear() }
}

/** Chez La Flemme, il est toujours la même heure : une lumière par quartier. */
const chez = (ciel: string, bas: string, soleil: string, forceSoleil: number, nuit = 0): Ambiance => ({ nuit, neige: 0, saison: 1, ciel, bas, soleil, forceCiel: 1.9, forceSoleil })
const LUMIERES: Record<Quartier, Ambiance> = {
  maison: ambiance(null), salon: chez('#f0dfe6', '#8a5c4c', '#ffcf9a', 2.6), chambre: chez('#cdd6ff', '#565a86', '#e6dcff', 2.1, 0.35),
  bureau: chez('#e2ecee', '#6b6f6a', '#fff0cf', 2.4), canapeville: chez('#dcc6f5', '#6a4a72', '#ffb98a', 2.3, 0.2),
}
const memoire = new Map<string, [number, number, number]>()
/** Une personne mesure 1,72 m debout ; au village, un peu moins d'une case et demie. */
export const GENS = 0.8
/** Les bâtiments n'occupent pas toute leur place : l'air passe entre eux. */
const AIR = 0.9
export const reduit = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Le terrain à l'écran : sol, bâtiments, personnages, effets, doigts. Un seul par écran, sur le moteur commun. */
export class Terrain {
  readonly scene = new Scene()
  readonly vue: Vue
  readonly reperes: Reperes
  /** Côté du terrain, en cases. */
  readonly cote: number
  readonly mobiles: Lots
  /** Appelé avant chaque image, avec le temps écoulé en secondes. */
  avant: ((dt: number) => void) | null = null
  /** Images par seconde visées au repos : la base vit à 30, un combat à 60. */
  repos = 30
  private readonly moteur: Moteur
  private readonly el: HTMLElement
  private readonly fixes: Masse
  private readonly tetes: Lots
  private readonly decor: Masse
  private readonly sol: Sol
  private readonly ciel = new HemisphereLight()
  private readonly soleil = new DirectionalLight()
  private readonly quartier: Quartier
  private readonly graine: number
  private readonly desordre: boolean
  private lumiere: Ambiance
  private saisonPosee: Saison | -1 = -1
  private readonly foule = new Foule(this.scene)
  private readonly bulles = faireBulles(260)
  private readonly grainsAir = faireGrains(700)
  private readonly grainsSol = faireGrains(420, true)
  private grains: Grain[] = []
  private dessins: Dessin[] = []
  private readonly parId = new Map<number, Dessin>()
  private pastilles: Bulle[] = []
  private barres: { id: number; part: number; genre: number }[] = []
  private readonly sauts = new Map<number, { t: number; genre: 'rebond' | 'secousse' | 'pose' }>()
  private leve: number | null = null
  private souleve = 0
  private aRefaire = true
  private sale = true
  private image = 0
  private dernier = 0
  private eveil = 0
  private lent = 0
  private paliers = [2, 1.5, 1.2]
  private vx = 0
  private vy = 0
  private tremble = 0
  private vise: { x: number; z: number; zoom: number } | null = null
  private readonly nettoyer: (() => void)[] = []
  private readonly nom: string
  private readonly calme = reduit()
  detruit = false
  private arrete = false
  /** Le doigt a déjà bougé la vue : on ne la recadre plus. */
  private touche = false
  /** Rien ne se dessine tant qu'une page couvre le terrain : c'est de la batterie gagnée. */
  set pause(v: boolean) { this.arrete = v; this.veiller() }
  private readonly veiller = () => { if (document.hidden || this.arrete || debout()) { cancelAnimationFrame(this.image); this.image = 0 } else if (!this.image && !this.detruit) { this.dernier = performance.now(); this.sale = true; this.image = requestAnimationFrame(this.tour) } }
  /** Cadre tout le terrain, tant que le doigt n'a pas bougé la vue. */
  private tout: boolean
  /** Le village et ses habitants sont vraiment à l'écran. */
  get pret(): boolean { return this.mesures.images > 1 && !this.foule.attend }
  mesures = { images: 0, temps: 0, appels: 0, triangles: 0, ecart: 0 }

  constructor(el: HTMLElement, reactions: Reactions, { quartier = 'maison' as Quartier, nom = 'base', graine = 7, desordre = false, tout = false, cote = TAILLE } = {}) {
    this.tout = tout; this.cote = cote; this.vue = new Vue(cote); this.reperes = new Reperes(cote)
    this.el = el; this.nom = nom
    this.moteur = prendreMoteur()
    this.fixes = new Masse(this.scene, matiere, true, 60_000); this.tetes = new Lots(this.scene, true); this.decor = new Masse(this.scene, matiere, true, 24_000); this.mobiles = new Lots(this.scene, false)
    this.sol = faireSol(quartier, cote); this.quartier = quartier; this.graine = graine; this.desordre = desordre; this.lumiere = LUMIERES[quartier]
    const s = this.soleil, m = cote / 2, b = cote * 0.94
    s.position.set(m - 21, 39, m + 30); s.target.position.set(m, 0, m)
    s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.autoUpdate = false; s.shadow.normalBias = 0.05; s.shadow.bias = -0.0006; s.shadow.intensity = 0.72
    Object.assign(s.shadow.camera, { left: -b, right: b, top: b * 0.92, bottom: -b * 0.92, near: 2, far: 110 })
    this.scene.add(this.ciel, s, s.target, this.sol.objet, this.reperes.objet, this.bulles.objet, this.grainsAir.objet, this.grainsSol.objet)
    this.eclairage(this.lumiere)

    const c = this.moteur.r.domElement
    Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' })
    c.setAttribute('aria-hidden', 'true')
    el.prepend(c)
    const v = tout ? undefined : memoire.get(nom)
    if (v) { this.vue.cible.set(v[0], 0, v[1]); this.vue.zoom = v[2] }
    const ro = new ResizeObserver(() => this.tailler(!v && !this.touche))
    ro.observe(el)
    this.tailler(!v)
    const lieu = (px: number, py: number): Lieu => { const [x, y] = this.vue.sol(px, py); return { x, y, id: this.trouver(px, py), px, py } }
    this.nettoyer.push(() => ro.disconnect(), ecouter(c, {
      debut: () => { this.tout = false; this.touche = true; this.vx = this.vy = 0; this.vise = null; this.reveiller() },
      glisser: (dx, dy) => { this.vue.glisser(dx, dy); this.reveiller() },
      zoomer: (k, x, y) => { this.vue.zoomer(k, x, y); this.reveiller() },
      elan: (x, y) => { if (!this.calme) { this.vx = x; this.vy = y } },
      toucher: (x, y) => reactions.toucher(lieu(x, y)),
      long: (x, y) => reactions.long?.(lieu(x, y)) ?? false,
      saisir: (x, y) => reactions.saisir?.(lieu(x, y)) ?? false,
      tirer: (x, y) => { reactions.tirer?.(lieu(x, y)); this.reveiller() },
      lacher: (x, y, a) => reactions.lacher?.(lieu(x, y), a),
    }))
    const visible = this.veiller
    document.addEventListener('visibilitychange', visible)
    this.nettoyer.push(() => document.removeEventListener('visibilitychange', visible), surSens(visible))
    this.dernier = performance.now()
    this.image = requestAnimationFrame(this.tour)
  }

  /* Ce qu'on montre */
  montrer(l: Dessin[]) { this.dessins = l; this.parId.clear(); for (const d of l) this.parId.set(d.id, d); this.aRefaire = true }
  dessin(id: number): Dessin | undefined { return this.parId.get(id) }
  /** Chemins et parcelles dessinés au sol. */
  carte(chemins: Readonly<Record<string, number>>, parcelles: readonly number[]) { this.sol.carte(chemins, parcelles); this.sale = true }
  /** Lumière, neige et arbres du moment. */
  eclairage(a: Ambiance) {
    this.lumiere = a
    allumer(a, this.ciel, this.soleil)
    if (a.saison !== this.saisonPosee) { this.saisonPosee = a.saison; this.paysage(a.saison) }
    this.soleil.shadow.needsUpdate = true
    this.aRefaire = true
  }
  get nuit(): number { return this.lumiere.nuit }
  /** Met à jour une donnée sans tout remplacer (combat). */
  toucherDessins() { this.aRefaire = true }
  bullesDe(l: Bulle[]) { this.pastilles = l; this.sale = true }
  barresDe(l: { id: number; part: number; genre: number }[]) { this.barres = l; this.sale = true }
  grille(oui: boolean) { this.sol.grille.value = oui ? 1 : 0; this.sale = true }
  /** Bâtiment soulevé : choisi, ou tenu au bout du doigt. */
  soulever(id: number | null) { if (this.leve !== id) { this.leve = id; this.souleve = 0; this.aRefaire = true } }
  animer(id: number, genre: 'rebond' | 'secousse' | 'pose') { if (!this.calme) { this.sauts.set(id, { t: 0, genre }); this.aRefaire = true } }
  secouer(f: number) { if (!this.calme) this.tremble = Math.min(0.5, this.tremble + f) }
  reveiller() { this.eveil = performance.now() + 1200; this.sale = true }
  salir() { this.sale = true }
  viser(x: number, z: number, zoom = this.vue.zoom) { if (this.calme) { this.vue.cible.set(x, 0, z); this.vue.zoom = zoom; this.vue.appliquer(); this.sale = true } else { this.vise = { x, z, zoom }; this.reveiller() } }
  /** Haut d'un bâtiment, à l'écran. */
  hautDe(id: number): [number, number] | null {
    const d = this.parId.get(id)
    return d ? this.vue.ecran(d.x + d.n / 2, this.hauteur(d), d.y + d.n / 2) : null
  }
  hauteur(d: Dessin): number { return d.ruine ? 0.4 : (HAUTEUR[d.modele] ?? 1) * (d.n > 1 ? AIR : 1) }

  /** Bulle sous le doigt : elle passe avant les bâtiments. */
  bulleSous(px: number, py: number): number | null {
    const k = Math.max(1, 30 / this.vue.zoom)
    for (const b of this.pastilles) { const d = this.parId.get(b.id); if (!d) continue; const [x, y] = this.vue.ecran(d.x + d.n / 2, this.hauteur(d) + 0.85 * k, d.y + d.n / 2); if (Math.hypot(px - x, py - y) < Math.max(26, 0.7 * k * this.vue.zoom)) return b.id }
    return null
  }
  /** Bâtiment sous le doigt : le premier volume traversé par le regard, sinon la case du sol. */
  trouver(px: number, py: number): number | null {
    const [gx, gz] = this.vue.sol(px, py), c = Math.cos(ELEVATION) * Math.SQRT1_2, s = Math.sin(ELEVATION)
    let m: number | null = null, dm = Infinity
    for (const d of this.dessins) {
      if (d.ruine || d.cache || d.muet) continue
      const n = d.n, r = n === 1 ? 0 : 0.12, h = this.hauteur(d) * 0.92
      // Droite du regard : (gx, 0, gz) + k (c, s, c), vers la caméra. On cherche le plus grand k dans la boîte.
      const x0 = (d.x + r - gx) / c, x1 = (d.x + n - r - gx) / c, z0 = (d.y + r - gz) / c, z1 = (d.y + n - r - gz) / c, k0 = Math.max(x0, z0, 0), k1 = Math.min(x1, z1, h / s)
      if (k0 > k1) continue
      if (-k1 < dm) { dm = -k1; m = d.id }
    }
    return m
  }

  /* Personnages, tirs et effets, à remplir dans `avant` */
  /** Charge les personnages utiles. */
  preparer(l: readonly Personnage[]) { this.foule.preparer(l, () => { this.sale = true }) }
  /** Le joueur vient de changer la tenue d'un héros. */
  rhabiller(t: Personnage) { this.foule.oublier(t); this.preparer([t]) }
  viderTroupes() { this.foule.vider(); this.mobiles.vider() }
  poserTroupes() { this.foule.poser(); this.mobiles.poser(); this.sale = true }
  /** `c` : son corps, déjà tourné et animé. `r, v, b` : teinte. */
  personnage(t: Personnage, c: Corps, x: number, h: number, z: number, taille = 1, r = 1, v = 1, b = 1) {
    this.foule.ajouter(t, c, x, h, z, taille * GENS, r, v, b)
    this.ombre(x, z, 0.36 * taille, 0.42)
  }
  private ombres: [number, number, number, number][] = []
  ombre(x: number, z: number, r: number, a: number) { this.ombres.push([x, z, r, a]) }
  private vies: [number, number, number, number, number, number][] = []
  barre(x: number, h: number, z: number, part: number, genre: number, taille = 1) { this.vies.push([x, h, z, part, genre, taille]) }

  grain(g: Partial<Omit<Grain, 'c'>> & { x: number; y: number; z: number; c?: string }) {
    if (this.grains.length > 900) return
    const max = g.max ?? 0.6
    this.grains.push({ vx: 0, vy: 0, vz: 0, g: 0, taille: 0.2, gonfle: 0, forme: 0, angle: 0, va: 0, a: 1, sol: false, durete: 0.2, ...g, vie: g.vie ?? 0, max, c: new Color(g.c ?? '#ffffff') })
  }
  eclats(x: number, y: number, z: number, n: number, couleurs: readonly string[], force = 1, taille = 0.16) {
    if (this.calme) return
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (0.6 + Math.random() * 1.9) * force; this.grain({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.6 + Math.random() * 2.6 * force, g: 8, max: 0.45 + Math.random() * 0.4, taille: taille * (0.6 + Math.random() * 0.9), forme: 1, angle: a, va: (Math.random() - 0.5) * 14, c: couleurs[i % couleurs.length]! }) }
  }
  fumee(x: number, y: number, z: number, n: number, c = '#d9cfc6', taille = 0.5, a = 0.5) {
    if (this.calme) return
    for (let i = 0; i < n; i++) this.grain({ x: x + (Math.random() - 0.5) * taille, y: y + Math.random() * 0.2, z: z + (Math.random() - 0.5) * taille, vx: (Math.random() - 0.5) * 0.7, vz: (Math.random() - 0.5) * 0.7, vy: 0.5 + Math.random() * 0.7, max: 0.7 + Math.random() * 0.6, taille: taille * (0.5 + Math.random() * 0.6), gonfle: taille * 1.1, c, a, durete: 0 })
  }
  anneau(x: number, z: number, rayon: number, c: string, max = 0.45, a = 0.8) { this.grain({ x, y: 0.06, z, sol: true, forme: 2, taille: rayon * 0.5, gonfle: (rayon * 1.6) / max, max, c, a }) }

  /** Alentours : forêt, buissons, rochers, touffes, et le désordre de La Flemme chez elle. Au village, la rivière et la route restent libres. */
  private paysage(saison: Saison) {
    const h = hasard(this.graine * 97 + 13), T_ = this.cote, D = this.decor, village = this.quartier === 'maison', n = saison + 1
    let cle = 0
    const place = (min: number, d: number): [number, number] | null => {
      const c = h.entier(0, 3), k = -6 + h() * (T_ + 12), e = min + h() * d, [x, z] = (c === 0 ? [k, -e] : c === 1 ? [k, T_ + e] : c === 2 ? [-e, k] : [T_ + e, k]) as [number, number]
      return village && (Math.abs(z - milieuRiviere(x)) < RIVIERE.demi + 0.9 || (Math.abs(x - RIVIERE.route) < 1.5 && z < 0)) ? null : [x, z]
    }
    const semer = (combien: number, min: number, d: number, m: Modele, niveau: number, variantes: number, k0: number, k1: number) => {
      for (let i = 0; i < combien; i++) { const p = place(min, d), ry = h() * 6, k = k0 + h() * k1; if (p) D.poser(cle++, forme(m, niveau, 0, i % variantes).g, p[0], 0, p[1], ry, k) }
    }
    D.debut()
    const q = (n_: number) => Math.round((n_ * T_) / 28)
    semer(q(74), 1.6, 12, 'arbre', n, 3, 0.85, 0.6); semer(q(46), 2.4, 13, 'sapin', 1, 2, 0.9, 0.7); semer(q(60), 0.7, 10, 'buisson', n, 1, 0.7, 0.7); semer(q(24), 0.7, 9, 'rocher', 1, 1, 0.7, 1); semer(q(70), 0.5, 8, 'epi', 1, 1, 0.8, 0.8)
    if (this.desordre) semer(24, 0.8, 2.6, 'oreiller', 1, 1, 0.9, 0.5)
    if (village) { D.poser(cle++, forme('pont', 1).g, RIVIERE.route, 0, RIVIERE.z); for (const [x, z] of [[-1.3, 3.4], [1.3, -3.6]] as const) D.poser(cle++, forme('lampadaire', 1).g, RIVIERE.route + x, 0, RIVIERE.z + z) }
    D.fin()
  }

  private refaire(dt: number) {
    const F = this.fixes, H = this.tetes, lampes: [number, number, number, number][] = this.quartier === 'maison' ? [[RIVIERE.route - 1.3, RIVIERE.z + 3.4, 3.6, 1], [RIVIERE.route + 1.3, RIVIERE.z - 3.6, 3.6, 1]] : []
    F.debut(); H.vider()
    if (this.leve !== null) this.souleve = Math.min(1, this.souleve + (this.calme ? 1 : dt * 7))
    for (const d of this.dessins) {
      if (d.cache) continue
      const { n } = d, x = d.x + n / 2, z = d.y + n / 2, cle = d.id * 2
      if (d.ruine) { if (n > 1) F.poser(cle, forme('ruine', n).g, x, 0, z); continue }
      const s = this.sauts.get(d.id), tenu = d.id === this.leve, e = this.souleve, k = (d.k ?? 1) * (n > 1 ? AIR : 1)
      let y = tenu ? 0.32 * this.elastique(e * 0.5) : 0, sx = k, sy = k, dx = 0
      if (s) { const q = s.t; if (s.genre === 'secousse') dx = Math.sin(q * 60) * 0.06 * Math.max(0, 1 - q * 4); else { const b = this.elastique(q); if (s.genre === 'pose') { y += Math.max(0, 0.5 - q * 3); sy *= b; sx *= 2 - b > 1 ? 1 + (1 - b) * 0.25 : 1 } else { sy *= 1 + (b - 1) * 0.5; sx *= 1 - (b - 1) * 0.25 } } }
      if (d.part !== undefined) {
        F.poser(cle + 1, forme('chantier', n).g, x, 0, z)
        if (d.neuf) sy *= 0.18 + 0.7 * d.part
      }
      const f = forme(d.modele, d.niveau, REMPLIS.has(d.modele) ? d.plein ?? 0 : 0, d.variante ?? 0), force = tenu ? 1.22 : 1
      F.poser(cle, f.g, x + dx, y, z, d.ry ?? 0, sx, sy, sx, force)
      if (d.tete) H.ajouter(d.tete, d.niveau, 0, x + dx, y, z, d.angle ?? 0.6, sx, sy, sx, '#ffffff', force)
      if (this.lumiere.nuit && !d.neuf) for (const [a, b, portee, brille] of f.lampes) lampes.push([x + a * k, z + b * k, portee, brille])
    }
    H.poser()
    if (F.fin() || this.tetes.presents) this.soleil.shadow.needsUpdate = true
    if (this.lumiere.nuit) eclairer(lampes)
    this.aRefaire = this.sauts.size > 0 || (this.leve !== null && this.souleve < 1)
    this.sale = true
  }
  /** Ressort amorti : dépasse un peu, puis se pose. */
  private elastique(t: number): number { return t >= 0.5 ? 1 : 1 - Math.exp(-t * 9) * Math.cos(t * 26) * 0.9 }

  private readonly tour = (a: number) => {
    this.image = requestAnimationFrame(this.tour)
    const ips = a < this.eveil || this.sauts.size || this.grains.length > 12 ? 60 : this.repos, brut = a - this.dernier
    if (brut < 1000 / ips - 4) return
    const dt = Math.min(0.1, Math.max(0, brut / 1000))
    this.dernier = a
    const debut = performance.now()
    if (!this.calme) TEMPS.value = (TEMPS.value + dt) % 3600
    this.bougerVue(dt)
    for (const [id, s] of this.sauts) { s.t += dt; if (s.t > 0.5) this.sauts.delete(id); this.aRefaire = true }
    this.avant?.(dt)
    if (this.aRefaire) this.refaire(dt)
    this.effets(dt)
    if (!this.sale && this.calme) return
    this.sale = false
    this.reperes.temps(TEMPS.value)
    const r = this.moteur.r
    r.render(this.scene, this.vue.camera)
    const m = this.mesures
    m.images++; m.temps += performance.now() - debut; m.ecart += brut; m.appels = Math.max(m.appels, r.info.render.calls); m.triangles = r.info.render.triangles
    this.adapter(brut, ips)
  }
  /** Si l'appareil n'y arrive pas, l'image devient un peu moins fine plutôt que saccadée. */
  private adapter(brut: number, ips: number) {
    if (navigator.webdriver || this.paliers.length < 2) return
    this.lent += brut > 1000 / ips + 9 ? 1 : -0.5
    this.lent = Math.max(0, this.lent)
    if (this.lent > 45) { this.lent = 0; this.paliers.shift(); this.tailler(false) }
  }
  private bougerVue(dt: number) {
    if (this.vise) {
      const v = this.vise, k = 1 - Math.exp(-dt * 7), c = this.vue.cible
      c.x += (v.x - c.x) * k; c.z += (v.z - c.z) * k; this.vue.zoom += (v.zoom - this.vue.zoom) * k
      this.vue.appliquer(); this.reveiller()
      if (Math.abs(v.x - c.x) + Math.abs(v.z - c.z) < 0.03 && Math.abs(v.zoom - this.vue.zoom) < 0.1) this.vise = null
    } else if (Math.abs(this.vx) + Math.abs(this.vy) > 0.02) {
      this.vue.glisser(this.vx * dt * 1000, this.vy * dt * 1000)
      const k = Math.exp(-dt * 5); this.vx *= k; this.vy *= k
      this.reveiller()
    } else this.vx = this.vy = 0
    if (this.tremble > 0.004) {
      const x = this.vue.cible.x, z = this.vue.cible.z, f = this.tremble
      this.vue.cible.x += (Math.random() - 0.5) * f; this.vue.cible.z += (Math.random() - 0.5) * f
      this.vue.appliquer(); this.vue.cible.x = x; this.vue.cible.z = z
      this.tremble *= Math.exp(-dt * 9)
      if (this.tremble <= 0.004) this.vue.appliquer()
      this.sale = true
    }
  }
  private effets(dt: number) {
    const A = this.grainsAir, S = this.grainsSol, B = this.bulles
    A.vider(); S.vider(); B.vider()
    for (const [x, z, r, a] of this.ombres) S.ajouter(x, 0.045, z, r * 2, 3, 0, a, 0, 0.05, 0.03, 0.06)
    this.ombres = []
    if (this.grains.length) {
      for (const g of this.grains) { g.vie += dt; g.vy -= g.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.angle += g.va * dt; g.taille += g.gonfle * dt; if (g.y < 0.05 && g.g) { g.y = 0.05; g.vy *= -0.35; g.vx *= 0.6; g.vz *= 0.6 } }
      this.grains = this.grains.filter((g) => g.vie < g.max)
      for (const g of this.grains) if (g.vie >= 0) { const k = 1 - g.vie / g.max; (g.sol ? S : A).ajouter(g.x, g.y, g.z, g.taille * (g.sol ? 2 : 1), g.forme, g.angle, g.a * Math.min(1, k * 1.8), g.durete, g.c.r, g.c.g, g.c.b) }
      this.sale = true
    }
    const t = TEMPS.value
    for (const b of this.pastilles) {
      const d = this.parId.get(b.id)
      if (!d || d.cache) continue
      const k = Math.max(1, 30 / this.vue.zoom)
      B.ajouter(d.x + d.n / 2, this.hauteur(d) + 0.85 * k + Math.sin(t * 2.4 + d.x) * 0.07 + (d.id === this.leve ? 0.3 : 0), d.y + d.n / 2, 1.5 * k, rangPastille(b.genre), b.plein ? 1 : 0)
    }
    for (const b of this.barres) { const d = this.parId.get(b.id); if (d && !d.cache) B.ajouter(d.x + d.n / 2, this.hauteur(d) + 0.35, d.y + d.n / 2, Math.max(1.3, d.n * 0.72), -1, b.part, b.genre) }
    for (const [x, h, z, part, genre, taille] of this.vies) B.ajouter(x, h, z, taille, -1, part, genre)
    this.vies = []
    A.poser(); S.poser(); B.poser()
  }

  private tailler(cadrer: boolean) {
    const l = this.el.clientWidth, h = this.el.clientHeight, r = this.moteur.r
    if (!l || !h) return
    const ratio = Math.min(devicePixelRatio || 1, this.paliers[0]!)
    r.setPixelRatio(ratio); r.setSize(l, h, false)
    this.vue.taille(l, h)
    if (this.tout) this.cadrer()
    else if (cadrer) { this.vue.zoom = Math.max(this.vue.zoomMin, Math.min(l / 30, h / 16)); this.vue.appliquer() }
    this.reveiller()
  }
  /** Montre tout le terrain. */
  cadrer(zoom = Math.min(this.vue.largeur / (this.cote * (this.vue.hauteur > this.vue.largeur ? 1.1 : 1.36)), (this.vue.hauteur - 60) / (this.cote * 0.72))) { this.vue.cible.set(this.cote / 2 + 0.6, 0, this.cote / 2 + 0.6); this.vue.zoom = zoom; this.vue.appliquer(); this.sale = true }

  liberer() {
    this.detruit = true
    cancelAnimationFrame(this.image)
    memoire.set(this.nom, [this.vue.cible.x, this.vue.cible.z, this.vue.zoom])
    this.nettoyer.forEach((f) => f())
    for (const l of [this.fixes, this.tetes, this.decor, this.mobiles]) l.liberer()
    this.foule.liberer()
    for (const p of [this.bulles, this.grainsAir, this.grainsSol]) p.liberer()
    this.sol.liberer(); this.reperes.objet.geometry.dispose(); this.reperes.objet.material.dispose()
    this.soleil.shadow.dispose()
    if (this.moteur.r.domElement.parentElement === this.el) this.moteur.r.domElement.remove()
    rendreMoteur()
  }
}
