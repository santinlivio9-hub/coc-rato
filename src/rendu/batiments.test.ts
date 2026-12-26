import { expect, test } from 'vitest'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { NIVEAU_MAX } from '../catalogue/economie.ts'
import { MODELES, sculpter } from './batiments.ts'
import { sculpterBien } from './biens.ts'
import { IMAGES } from './images.ts'

test('chaque bâtiment tient dans 1 500 triangles et dans ses cases', () => {
  let max = [0, ''] as [number, string]
  const defauts: string[] = []
  for (const m of MODELES) for (let n = 1; n <= NIVEAU_MAX; n++) {
    const { g, triangles } = sculpter(m, n, 4)
    if (triangles > max[0]) max = [triangles, `${m} ${n}`]
    if (triangles > 1500) defauts.push(`${m} ${n} : ${triangles} triangles`)
    g.computeBoundingBox()
    if (m in BATIMENTS) { const c = BATIMENTS[m as keyof typeof BATIMENTS].taille / 2 + 0.06, b = g.boundingBox!, v = Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z); if (v > c) defauts.push(`${m} ${n} : déborde de ${(v - c).toFixed(2)}`) }
  }
  expect(defauts).toEqual([])
  console.log(`Le plus lourd : ${max[1]}, ${max[0]} triangles`)
})
test('chaque bien a son petit modèle', () => { for (const b of IMAGES) expect(sculpterBien(b).triangles, b).toBeGreaterThan(20) })
