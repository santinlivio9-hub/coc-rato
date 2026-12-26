import { expect, test } from 'vitest'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { MODELES, sculpter } from './batiments.ts'

test('chaque bâtiment tient dans 1 500 triangles et dans ses cases', () => {
  let max = [0, ''] as [number, string]
  for (const m of MODELES) for (let n = 1; n <= 6; n++) {
    const { g, triangles } = sculpter(m, n, 4)
    if (triangles > max[0]) max = [triangles, `${m} ${n}`]
    expect(triangles, `${m} ${n}`).toBeLessThanOrEqual(1500)
    g.computeBoundingBox()
    if (m in BATIMENTS) { const c = BATIMENTS[m as keyof typeof BATIMENTS].taille / 2 + 0.06, b = g.boundingBox!; for (const v of [b.max.x, b.max.z, -b.min.x, -b.min.z]) expect(v, `${m} ${n} déborde`).toBeLessThanOrEqual(c) }
  }
  console.log(`Le plus lourd : ${max[1]}, ${max[0]} triangles`)
})
