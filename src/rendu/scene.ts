import { Color, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, Matrix4, Quaternion, Scene, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { TAILLE } from '../catalogue/economie.ts'
import type { TypeEquipier, TypeHeros } from '../catalogue/equipiers.ts'
import { raccords } from '../domaine/grille.ts'
import { hasard } from '../domaine/hasard.ts'
import { HAUTEUR, REMPLIS, sculpter, TETES, type Modele } from './batiments.ts'
import { Vue } from './camera.ts'
import { matiereVolumes, TEMPS } from './formes.ts'
import { ecouter } from './gestes.ts'
import { ELEVATION, PLANCHE } from './images.ts'
import { prendreMoteur, rendreMoteur, type Moteur } from './moteur.ts'
import { faireBulles, faireGrains, fairePersonnages, planche, rangPastille, type Panneaux, type Pastille } from './panneaux.ts'
import { faireSol, Reperes, type Quartier } from './sol.ts'

/** Un bâtiment à dessiner. `part` : avancement du chantier. `angle` : direction de sa tête. */
export interface Dessin { id: number; type: TypeBatiment; niveau: number; x: number; y: number; plein?: number; part?: number; ruine?: boolean; angle?: number; modele?: Modele; cache?: boolean }
export interface Lieu { /** Point du sol, en cases. */ x: number; y: number; /** Bâtiment touché, ou rien. */ id: number | null; px: number; py: number }
export interface Reactions {
  toucher(l: Lieu): void
  long?(l: Lieu): boolean
  saisir?(l: Lieu): boolean
  tirer?(l: Lieu): void
  lacher?(l: Lieu, annule: boolean): void
}
export type Personnage = TypeEquipier | TypeHeros
export interface Bulle { id: number; genre: Pastille }
interface Grain { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; vie: number; max: number; taille: number; gonfle: number; forme: number; angle: number; va: number; c: Color; a: number; sol: boolean; durete: number }

const formes = new Map<string, BufferGeometry>()
const forme = (m: Modele, n: number, plein: number) => { const k = `${m}/${n}/${plein}`; let g = formes.get(k); if (!g) { g = sculpter(m, n, plein).g; formes.set(k, g) } return g }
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
    if (!l) this.l.set(k, (l = new Lot(forme(m, niveau, plein), this.parent, this.ombre)))
    l.ajouter(M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, ry), E.set(sx, sy, sz)), T.set(teinte).multiplyScalar(force))
  }
  poser() { for (const l of this.l.values()) l.poser() }
  liberer() { for (const l of this.l.values()) l.liberer(); this.l.clear() }
}

/** Lumière de fin de journée : ciel mauve, sol chaud, soleil bas doré. Une ambiance par quartier. */
const LUMIERES: Record<Quartier, [ciel: string, sol: string, soleil: string, force: number]> = {
  maison: ['#e6e4f5', '#8a6a5c', '#ffdcae', 2.6], salon: ['#f0dfe6', '#8a5c4c', '#ffcf9a', 2.6], chambre: ['#cdd6ff', '#565a86', '#e6dcff', 2.1],
  bureau: ['#e2ecee', '#6b6f6a', '#fff0cf', 2.4], canapeville: ['#dcc6f5', '#6a4a72', '#ffb98a', 2.3],
}
const memoire = new Map<string, [number, number, number]>()
export const reduit = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Le terrain à l'écran : sol, bâtiments, personnages, effets, doigts. Un seul par écran, sur le moteur commun. */
export class Terrain {
  readonly scene = new Scene()
  readonly vue = new Vue()
  readonly reperes = new Reperes()
  readonly mobiles: Lots
  /** Appelé avant chaque image, avec le temps écoulé en secondes. */
  avant: ((dt: number) => void) | null = null
  /** Images par seconde visées au repos : la base vit à 30, un combat à 60. */
  repos = 30
  private readonly moteur: Moteur
  private readonly el: HTMLElement
  private readonly fixes: Lots
  private readonly tetes: Lots
  private readonly decor: Lots
  private readonly sol: ReturnType<typeof faireSol>
  private readonly soleil: DirectionalLight
  private readonly troupes = new Map<Personnage, Panneaux | null>()
  private readonly bulles = faireBulles(260)
  private readonly grainsAir = faireGrains(700)
  private readonly grainsSol = faireGrains(420, true)
  private grains: Grain[] = []
  private dessins: Dessin[] = []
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
  /** Cadre tout le terrain, tant que le doigt n'a pas bougé la vue. */
  private tout: boolean
  mesures = { images: 0, temps: 0, appels: 0, triangles: 0, ecart: 0 }

  constructor(el: HTMLElement, reactions: Reactions, { quartier = 'maison' as Quartier, nom = 'base', graine = 7, desordre = false, tout = false } = {}) {
    this.tout = tout
    this.el = el; this.nom = nom
    this.moteur = prendreMoteur()
    this.fixes = new Lots(this.scene, true); this.tetes = new Lots(this.scene, true); this.decor = new Lots(this.scene, true); this.mobiles = new Lots(this.scene, false)
    this.sol = faireSol(quartier)
    const [ciel, bas, soleil, force] = LUMIERES[quartier]
    this.soleil = new DirectionalLight(soleil, force)
    const s = this.soleil, m = TAILLE / 2
    s.position.set(m - 14, 26, m + 20); s.target.position.set(m, 0, m)
    s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.autoUpdate = false; s.shadow.normalBias = 0.05; s.shadow.bias = -0.0006; s.shadow.intensity = 0.72
    Object.assign(s.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 2, far: 75 })
    this.scene.add(new HemisphereLight(ciel, bas, 1.9), s, s.target, this.sol, this.reperes.objet, this.bulles.objet, this.grainsAir.objet, this.grainsSol.objet)
    this.paysage(graine, desordre)

    const c = this.moteur.r.domElement
    Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' })
    c.setAttribute('aria-hidden', 'true')
    el.prepend(c)
    const v = tout ? undefined : memoire.get(nom)
    if (v) { this.vue.cible.set(v[0], 0, v[1]); this.vue.zoom = v[2] }
    const ro = new ResizeObserver(() => this.tailler(!v && this.mesures.images < 3))
    ro.observe(el)
    this.tailler(!v)
    const lieu = (px: number, py: number): Lieu => { const [x, y] = this.vue.sol(px, py); return { x, y, id: this.trouver(px, py), px, py } }
    this.nettoyer.push(() => ro.disconnect(), ecouter(c, {
      debut: () => { this.tout = false; this.vx = this.vy = 0; this.vise = null; this.reveiller() },
      glisser: (dx, dy) => { this.vue.glisser(dx, dy); this.reveiller() },
      zoomer: (k, x, y) => { this.vue.zoomer(k, x, y); this.reveiller() },
      elan: (x, y) => { if (!this.calme) { this.vx = x; this.vy = y } },
      toucher: (x, y) => reactions.toucher(lieu(x, y)),
      long: (x, y) => reactions.long?.(lieu(x, y)) ?? false,
      saisir: (x, y) => reactions.saisir?.(lieu(x, y)) ?? false,
      tirer: (x, y) => { reactions.tirer?.(lieu(x, y)); this.reveiller() },
      lacher: (x, y, a) => reactions.lacher?.(lieu(x, y), a),
    }))
    const visible = () => { if (document.hidden) { cancelAnimationFrame(this.image); this.image = 0 } else if (!this.image && !this.detruit) { this.dernier = performance.now(); this.sale = true; this.image = requestAnimationFrame(this.tour) } }
    document.addEventListener('visibilitychange', visible)
    this.nettoyer.push(() => document.removeEventListener('visibilitychange', visible))
    this.dernier = performance.now()
    this.image = requestAnimationFrame(this.tour)
  }

  /* Ce qu'on montre */
  montrer(l: Dessin[]) { this.dessins = l; this.aRefaire = true }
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
    const d = this.dessins.find((e) => e.id === id)
    if (!d) return null
    const n = BATIMENTS[d.type].taille
    return this.vue.ecran(d.x + n / 2, this.hauteur(d), d.y + n / 2)
  }
  private hauteur(d: Dessin): number { return d.ruine ? 0.4 : HAUTEUR[d.modele ?? d.type] ?? 1 }

  /** Bulle sous le doigt : elle passe avant les bâtiments. */
  bulleSous(px: number, py: number): number | null {
    const k = Math.max(1, 30 / this.vue.zoom)
    for (const b of this.pastilles) { const d = this.dessins.find((e) => e.id === b.id); if (!d) continue; const n = BATIMENTS[d.type].taille, [x, y] = this.vue.ecran(d.x + n / 2, this.hauteur(d) + 0.75 * k, d.y + n / 2); if (Math.hypot(px - x, py - y) < Math.max(26, 0.7 * k * this.vue.zoom)) return b.id }
    return null
  }
  /** Bâtiment sous le doigt : le premier volume traversé par le regard, sinon la case du sol. */
  trouver(px: number, py: number): number | null {
    const [gx, gz] = this.vue.sol(px, py), c = Math.cos(ELEVATION) * Math.SQRT1_2, s = Math.sin(ELEVATION)
    let m: number | null = null, dm = Infinity
    for (const d of this.dessins) {
      if (d.ruine || d.cache) continue
      const n = BATIMENTS[d.type].taille, r = n === 1 ? 0 : 0.12, h = this.hauteur(d) * 0.92
      // Droite du regard : (gx, 0, gz) + k (c, s, c), vers la caméra. On cherche le plus grand k dans la boîte.
      const x0 = (d.x + r - gx) / c, x1 = (d.x + n - r - gx) / c, z0 = (d.y + r - gz) / c, z1 = (d.y + n - r - gz) / c, k0 = Math.max(x0, z0, 0), k1 = Math.min(x1, z1, h / s)
      if (k0 > k1) continue
      if (-k1 < dm) { dm = -k1; m = d.id }
    }
    return m
  }

  /* Personnages, tirs et effets, à remplir dans `avant` */
  /** Charge les planches utiles. */
  preparer(l: readonly Personnage[]) {
    for (const t of new Set(l)) {
      if (this.troupes.has(t)) continue
      this.troupes.set(t, null)
      void planche(t).then((image) => { if (this.detruit) return; const p = fairePersonnages(image, 100); this.troupes.set(t, p); this.scene.add(p.objet); this.sale = true }).catch(() => this.troupes.delete(t))
    }
  }
  viderTroupes() { for (const p of this.troupes.values()) p?.vider(); this.mobiles.vider() }
  poserTroupes() { for (const p of this.troupes.values()) p?.poser(); this.mobiles.poser(); this.sale = true }
  /** `colonne` : image de la planche. `dx, dy` : direction du regard sur le terrain. */
  personnage(t: Personnage, x: number, h: number, z: number, dx: number, dy: number, colonne: number, taille = 1, eclat = 0, alpha = 1, r = 1, v = 1, b = 1) {
    const a = Math.atan2((dx - dy) * Math.SQRT1_2, (dx + dy) * Math.SQRT1_2), d = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8
    this.troupes.get(t)?.ajouter(x, h, z, taille, colonne, d, eclat, alpha, r, v, b)
    this.ombre(x, z, 0.36 * taille, 0.42 * alpha)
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

  /** Sol et alentours : arbres, buissons, rochers, et le désordre de La Flemme chez elle. */
  private paysage(graine: number, desordre: boolean) {
    const h = hasard(graine * 97 + 13), T_ = TAILLE
    const dehors = (d: number): [number, number] => { const c = h.entier(0, 3), k = -5 + h() * (T_ + 10), e = 4.3 + h() * d; return c === 0 ? [k, -e] : c === 1 ? [k, T_ + e] : c === 2 ? [-e, k] : [T_ + e, k] }
    for (let i = 0; i < 60; i++) { const [x, z] = dehors(9); this.decor.ajouter('arbre', (i % 3) + 1, 0, x, 0, z, h() * 6, 0.9 + h() * 0.7) }
    for (let i = 0; i < 70; i++) { const [x, z] = dehors(7); this.decor.ajouter('buisson', 1, 0, x, 0, z, h() * 6, 0.8 + h() * 0.8) }
    for (let i = 0; i < 26; i++) { const [x, z] = dehors(6); this.decor.ajouter('rocher', 1, 0, x, 0, z, h() * 6, 0.7 + h()) }
    if (desordre) for (let i = 0; i < 22; i++) { const [x, z] = dehors(2.2); this.decor.ajouter('oreiller', 1, 0, x, 0, z, h() * 6, 0.9 + h() * 0.5) }
    this.decor.poser()
  }

  private refaire(dt: number) {
    const F = this.fixes, H = this.tetes
    F.vider(); H.vider()
    if (this.leve !== null) this.souleve = Math.min(1, this.souleve + (this.calme ? 1 : dt * 7))
    const l = this.dessins.filter((d) => !d.cache), murs = l.filter((d) => d.type === 'mur' && !d.ruine && d.id !== this.leve), lien = raccords(murs)
    murs.forEach((m, i) => {
      const s = this.sauts.get(m.id), k = s?.genre === 'pose' ? this.elastique(s.t) : 1
      F.ajouter('mur', m.niveau, 0, m.x + 0.5, 0, m.y + 0.5, 0, 1, k)
      if (lien[i]! & 1) F.ajouter('mur-x', m.niveau, 0, m.x + 0.5, 0, m.y + 0.5, 0, 1, k)
      if (lien[i]! & 2) F.ajouter('mur-z', m.niveau, 0, m.x + 0.5, 0, m.y + 0.5, 0, 1, k)
    })
    for (const d of l) {
      if (d.type === 'mur' && !d.ruine && d.id !== this.leve) continue
      const n = BATIMENTS[d.type].taille, x = d.x + n / 2, z = d.y + n / 2
      if (d.ruine) { if (n > 1 || d.type === 'mur') F.ajouter('ruine', n, 0, x, 0, z); continue }
      const m = d.modele ?? d.type, nv = Math.max(1, d.niveau), s = this.sauts.get(d.id), tenu = d.id === this.leve, e = this.souleve
      let y = tenu ? 0.32 * this.elastique(e * 0.5) : 0, sx = 1, sy = 1, dx = 0
      if (s) { const k = s.t; if (s.genre === 'secousse') dx = Math.sin(k * 60) * 0.06 * Math.max(0, 1 - k * 4); else { const b = this.elastique(k); if (s.genre === 'pose') { y += Math.max(0, 0.5 - k * 3); sy = b; sx = 2 - b > 1 ? 1 + (1 - b) * 0.25 : 1 } else { sy = 1 + (b - 1) * 0.5; sx = 1 - (b - 1) * 0.25 } } }
      if (d.part !== undefined) {
        F.ajouter('chantier', n, 0, x, 0, z)
        if (!d.niveau) sy *= 0.18 + 0.7 * d.part
      }
      const plein = REMPLIS.has(m) ? d.plein ?? 0 : 0, force = tenu ? 1.22 : 1
      F.ajouter(m, nv, plein, x + dx, y, z, 0, sx, sy, sx, '#ffffff', force)
      const t = TETES[d.type]
      if (t && !d.modele) H.ajouter(t, nv, 0, x + dx, y, z, d.angle ?? 0.6, sx, sy, sx, '#ffffff', force)
    }
    F.poser(); H.poser()
    this.soleil.shadow.needsUpdate = true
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
      const d = this.dessins.find((e) => e.id === b.id)
      if (!d || d.cache) continue
      const n = BATIMENTS[d.type].taille, k = Math.max(1, 30 / this.vue.zoom)
      B.ajouter(d.x + n / 2, this.hauteur(d) + 0.75 * k + Math.sin(t * 2.4 + d.x) * 0.07 + (d.id === this.leve ? 0.3 : 0), d.y + n / 2, 1.25 * k, rangPastille(b.genre))
    }
    for (const b of this.barres) { const d = this.dessins.find((e) => e.id === b.id); if (d && !d.cache) { const n = BATIMENTS[d.type].taille; B.ajouter(d.x + n / 2, this.hauteur(d) + 0.35, d.y + n / 2, Math.max(1.3, n * 0.72), -1, b.part, b.genre) } }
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
    else if (cadrer) { this.vue.zoom = Math.max(this.vue.zoomMin, Math.min(l / 27, h / 14)); this.vue.appliquer() }
    this.reveiller()
  }
  /** Montre tout le terrain. */
  cadrer(zoom = Math.min(this.vue.largeur / (this.vue.hauteur > this.vue.largeur ? 31 : 38), (this.vue.hauteur - 60) / 20)) { this.vue.cible.set(TAILLE / 2 + 0.6, 0, TAILLE / 2 + 0.6); this.vue.zoom = zoom; this.vue.appliquer(); this.sale = true }

  liberer() {
    this.detruit = true
    cancelAnimationFrame(this.image)
    memoire.set(this.nom, [this.vue.cible.x, this.vue.cible.z, this.vue.zoom])
    this.nettoyer.forEach((f) => f())
    for (const l of [this.fixes, this.tetes, this.decor, this.mobiles]) l.liberer()
    for (const p of this.troupes.values()) p?.liberer()
    for (const p of [this.bulles, this.grainsAir, this.grainsSol]) p.liberer()
    this.sol.geometry.dispose(); this.sol.material.dispose(); this.reperes.objet.geometry.dispose(); this.reperes.objet.material.dispose()
    this.soleil.shadow.dispose()
    if (this.moteur.r.domElement.parentElement === this.el) this.moteur.r.domElement.remove()
    rendreMoteur()
  }
}
/** Colonne de la planche selon ce que fait le personnage. `t` : secondes depuis le début du geste. */
export const COLONNE = {
  marche: (t: number, vitesse = 2) => Math.floor(t * 3.1 * Math.max(0.6, vitesse)) % PLANCHE.marche,
  coup: (t: number) => (t > 0.42 ? PLANCHE.marche + PLANCHE.coup : PLANCHE.marche + Math.min(PLANCHE.coup - 1, Math.floor(t / 0.11))),
  pause: () => PLANCHE.marche + PLANCHE.coup,
  chute: (t: number) => PLANCHE.marche + PLANCHE.coup + PLANCHE.pause + Math.min(PLANCHE.chute - 1, Math.floor(t / 0.12)),
}
