import { OrthographicCamera, Vector3 } from 'three'
import { TAILLE } from '../catalogue/economie.ts'
import { ELEVATION } from './images.ts'

const RAC = Math.SQRT1_2, RECUL = 60
/** Caméra du jeu : orthographique, à 45°, on la déplace et on la rapproche. `zoom` : pixels par case. */
export class Vue {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 160)
  /** Point du sol au milieu de l'écran. */
  readonly cible = new Vector3()
  zoom = 26
  largeur = 1
  hauteur = 1
  private readonly bord: number
  /** Côté du terrain montré. */
  readonly cote: number
  constructor(cote = TAILLE, bord = 3) { this.cote = cote; this.bord = bord; this.cible.set(cote / 2, 0, cote / 2) }

  get zoomMin(): number { return Math.min(22, Math.max(8, Math.min(this.largeur / (this.cote * 1.5), this.hauteur / (this.cote * 0.82)))) }
  readonly zoomMax = 84
  taille(l: number, h: number) { this.largeur = l; this.hauteur = h; this.appliquer() }
  appliquer() {
    this.zoom = Math.min(this.zoomMax, Math.max(this.zoomMin, this.zoom))
    const c = this.camera, b = this.bord
    this.cible.x = Math.min(this.cote + b, Math.max(-b, this.cible.x)); this.cible.z = Math.min(this.cote + b, Math.max(-b, this.cible.z))
    c.left = -this.largeur / 2 / this.zoom; c.right = -c.left; c.top = this.hauteur / 2 / this.zoom; c.bottom = -c.top
    const e = Math.cos(ELEVATION) * RECUL * RAC
    c.position.set(this.cible.x + e, Math.sin(ELEVATION) * RECUL, this.cible.z + e)
    c.lookAt(this.cible)
    c.updateProjectionMatrix(); c.updateMatrixWorld()
  }
  /** Point du sol sous un point de l'écran, à la hauteur `y`. */
  sol(px: number, py: number, y = 0): [number, number] {
    const dx = (px - this.largeur / 2) / this.zoom, dy = (py - this.hauteur / 2) / this.zoom + y * Math.cos(ELEVATION), v = dy / Math.sin(ELEVATION)
    return [this.cible.x + (dx + v) * RAC, this.cible.z + (v - dx) * RAC]
  }
  /** Point de l'écran où tombe un point du monde. */
  ecran(x: number, y: number, z: number): [number, number] {
    const a = x - this.cible.x, b = z - this.cible.z
    return [this.largeur / 2 + (a - b) * RAC * this.zoom, this.hauteur / 2 + ((a + b) * RAC * Math.sin(ELEVATION) - y * Math.cos(ELEVATION)) * this.zoom]
  }
  glisser(dx: number, dy: number) {
    const u = -dx / this.zoom, v = -dy / this.zoom / Math.sin(ELEVATION)
    this.cible.x += (u + v) * RAC; this.cible.z += (v - u) * RAC
    this.appliquer()
  }
  /** Zoome en gardant sous le doigt le point qui y était. */
  zoomer(k: number, px: number, py: number) {
    const [x, z] = this.sol(px, py)
    this.zoom = Math.min(this.zoomMax, Math.max(this.zoomMin, this.zoom * k))
    const [u, v] = this.sol(px, py)
    this.cible.x += x - u; this.cible.z += z - v
    this.appliquer()
  }
}
/** Vecteurs de l'écran dans le monde : un panneau posé dessus fait toujours face à la caméra. */
export const DROITE = new Vector3(RAC, 0, -RAC)
export const HAUT = new Vector3(-Math.sin(ELEVATION) * RAC, Math.cos(ELEVATION), -Math.sin(ELEVATION) * RAC)
