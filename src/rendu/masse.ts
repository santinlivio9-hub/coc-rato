import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, type Material, type Scene } from 'three'

interface Place { g: BufferGeometry; v: number; nv: number; i: number; ni: number; t: Float64Array; vu: number }
const NOMS = ['position', 'normal', 'color', 'lueur', 'vie'] as const, PAS = [3, 3, 3, 1, 4]

/**
 * Beaucoup d'objets tous différents dans un seul tampon : un appel de dessin, quel que soit leur nombre.
 * À chaque passe on repose tout ; seul ce qui a changé est réécrit. Ce qui n'est pas reposé disparaît.
 */
export class Masse {
  readonly objet: Mesh<BufferGeometry, Material>
  private readonly places = new Map<string | number, Place>()
  private t: Float32Array[] = []
  private x = new Uint32Array(0)
  private nv = 0
  private ni = 0
  private perdus = 0
  private passe = 0
  private change = false
  constructor(parent: Scene, matiere: Material, ombre = true, sommets = 40_000) {
    this.objet = new Mesh(new BufferGeometry(), matiere)
    this.objet.frustumCulled = false; this.objet.castShadow = ombre; this.objet.receiveShadow = true
    parent.add(this.objet)
    this.allouer(sommets, sommets * 2)
  }
  get triangles(): number { return this.ni / 3 }
  private allouer(nv: number, ni: number) {
    const g = new BufferGeometry(), v = this.t, x = this.x
    this.t = PAS.map((p, k) => { const a = new Float32Array(nv * p); if (v[k]) a.set(v[k]!.subarray(0, this.nv * p)); return a })
    this.x = new Uint32Array(ni); this.x.set(x.subarray(0, this.ni))
    NOMS.forEach((n, k) => { const a = new BufferAttribute(this.t[k]!, PAS[k]!); a.setUsage(DynamicDrawUsage); g.setAttribute(n, a) })
    const i = new BufferAttribute(this.x, 1); i.setUsage(DynamicDrawUsage); g.setIndex(i)
    this.objet.geometry.dispose()
    this.objet.geometry = g
  }
  debut() { this.passe++ }
  /** `ry` : rotation ; `sx, sy, sz` : étirement ; `force` : éclat. */
  poser(cle: string | number, g: BufferGeometry, x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, force = 1) {
    let p = this.places.get(cle)
    if (p && p.g !== g) { this.oter(p); p = undefined }
    if (!p) {
      const nv = g.getAttribute('position').count, ni = g.index!.count
      if (this.nv + nv > this.t[0]!.length / 3 || this.ni + ni > this.x.length) {
        if (this.perdus > this.nv * 0.3) this.tasser()
        if (this.nv + nv > this.t[0]!.length / 3 || this.ni + ni > this.x.length) this.allouer(Math.ceil((this.nv + nv) * 1.5), Math.ceil((this.ni + ni) * 1.5))
      }
      p = { g, v: this.nv, nv, i: this.ni, ni, t: new Float64Array(8).fill(NaN), vu: 0 }
      this.nv += nv; this.ni += ni
      this.places.set(cle, p)
      this.indexer(p)
    }
    p.vu = this.passe
    const t = p.t
    if (t[0] !== x || t[1] !== y || t[2] !== z || t[3] !== ry || t[4] !== sx || t[5] !== sy || t[6] !== sz || t[7] !== force) { t[0] = x; t[1] = y; t[2] = z; t[3] = ry; t[4] = sx; t[5] = sy; t[6] = sz; t[7] = force; this.ecrire(p) }
  }
  /** Retire ce qui n'a pas été reposé. Vrai si quelque chose a changé depuis le début de la passe. */
  fin(): boolean {
    for (const [k, p] of this.places) if (p.vu !== this.passe) { this.oter(p); this.places.delete(k) }
    this.objet.geometry.setDrawRange(0, this.ni)
    this.objet.visible = this.places.size > 0
    const c = this.change
    this.change = false
    return c
  }
  private oter(p: Place) {
    this.x.fill(0, p.i, p.i + p.ni)
    this.objet.geometry.index!.addUpdateRange(p.i, p.ni); this.objet.geometry.index!.needsUpdate = true
    this.perdus += p.nv; this.change = true
  }
  private indexer(p: Place) {
    const s = p.g.index!.array
    for (let k = 0; k < p.ni; k++) this.x[p.i + k] = s[k]! + p.v
    this.objet.geometry.index!.addUpdateRange(p.i, p.ni); this.objet.geometry.index!.needsUpdate = true
  }
  /** Referme les trous laissés par ce qui est parti. */
  private tasser() {
    this.nv = this.ni = this.perdus = 0
    for (const p of this.places.values()) { p.v = this.nv; p.i = this.ni; this.nv += p.nv; this.ni += p.ni; this.indexer(p); this.ecrire(p) }
  }
  private ecrire(p: Place) {
    const [x, y, z, ry, sx, sy, sz, force] = p.t as unknown as [number, number, number, number, number, number, number, number], c = Math.cos(ry), s = Math.sin(ry), [P, N, C, L, V] = this.t as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array]
    const a = NOMS.map((n) => p.g.getAttribute(n).array) as Float32Array[], [p0, n0, c0, l0, v0] = a as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array]
    for (let k = 0; k < p.nv; k++) {
      const o = (p.v + k) * 3, i = k * 3, q = (p.v + k) * 4, j = k * 4
      const X = p0[i]! * sx, Z = p0[i + 2]! * sz
      P[o] = X * c + Z * s + x; P[o + 1] = p0[i + 1]! * sy + y; P[o + 2] = Z * c - X * s + z
      N[o] = n0[i]! * c + n0[i + 2]! * s; N[o + 1] = n0[i + 1]!; N[o + 2] = n0[i + 2]! * c - n0[i]! * s
      C[o] = c0[i]! * force; C[o + 1] = c0[i + 1]! * force; C[o + 2] = c0[i + 2]! * force
      L[p.v + k] = l0[k]!
      // Le pivot des petits mouvements suit l'objet : il donne aussi son rythme à chacun.
      const vx = v0[j + 1]! * sx, vz = v0[j + 3]! * sz
      V[q] = v0[j]!; V[q + 1] = vx * c + vz * s + x; V[q + 2] = v0[j + 2]! * sy + y; V[q + 3] = vz * c - vx * s + z
    }
    NOMS.forEach((n, k) => { const t = this.objet.geometry.getAttribute(n) as BufferAttribute; t.addUpdateRange(p.v * PAS[k]!, p.nv * PAS[k]!); t.needsUpdate = true })
    this.change = true
  }
  liberer() { this.objet.parent?.remove(this.objet); this.objet.geometry.dispose() }
}
