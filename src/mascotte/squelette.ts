import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { AXE_BRAS, L_AVANT, L_BRAS, OS, REPOS, type Os, type V3 } from './os.ts'
import type { Bras } from './poses.ts'

const v3 = (v: V3) => new Vector3(...v)
const repereMain = (d: Vector3, n: Vector3) => { const y = d.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new Matrix4().makeBasis(y.clone().cross(z), y, z) }
const deg = (v: V3 = [0, 0, 0]) => new Quaternion().setFromEuler(new Euler(...(v.map((a) => (a * Math.PI) / 180) as V3)))

export interface Pli { q: Record<Os, Quaternion>; /** Bras un peu allongés pour que la main atteigne son but. */ etire: { G: number; D: number } }
/** Orientation de chaque os pour une pose : les poignets vont où la pose les demande, les coudes du côté voulu. */
export function plier(base: { G: Bras; D: Bras; tete?: V3; buste?: V3 }): Pli {
  const q = Object.fromEntries(OS.map((o) => [o, new Quaternion()])) as Record<Os, Quaternion>, etire = { G: 1, D: 1 }
  q.torse.copy(deg(base.buste)); q.tete.copy(deg(base.tete))
  for (const c of ['G', 'D'] as const) {
    const s = c === 'G' ? 1 : -1, b = base[c], e = v3(REPOS[`bras${c}`]), axe = new Vector3(AXE_BRAS[0] * s, AXE_BRAS[1], 0)
    const u = v3(b.p).sub(e), L = u.length(), k = Math.min(1.45, Math.max(1, L / ((L_BRAS + L_AVANT) * 0.992))), a = L_BRAS * k, f = L_AVANT * k, D = Math.min(L, (a + f) * 0.999)
    u.normalize()
    const cos = Math.min(1, Math.max(-1, (a * a + D * D - f * f) / (2 * a * D))), pole = v3(b.c).sub(e)
    pole.addScaledVector(u, -pole.dot(u)).normalize()
    const d1 = u.clone().multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos)), coude = e.clone().addScaledVector(d1, a), d2 = e.clone().addScaledVector(u, D).sub(coude).normalize()
    const q1 = new Quaternion().setFromUnitVectors(axe, d1), q2 = new Quaternion().setFromUnitVectors(d1, d2).multiply(q1), paume = new Vector3(-Math.cos((40 * Math.PI) / 180) * s, -Math.sin((40 * Math.PI) / 180), 0)
    const q3 = new Quaternion().setFromRotationMatrix(repereMain(v3(b.d), v3(b.n)).multiply(repereMain(axe, paume).invert()))
    q[`bras${c}`].copy(q1); q[`avant${c}`].copy(q1).invert().multiply(q2); q[`main${c}`].copy(q2).invert().multiply(q3)
    etire[c] = k
  }
  return { q, etire }
}
