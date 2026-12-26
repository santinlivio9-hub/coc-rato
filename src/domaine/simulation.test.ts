import { expect, test } from 'vitest'
import { simuler } from './simulation.ts'

/** S'il échoue : ajuster src/catalogue/economie.ts, pas ce test. */
test('un joueur régulier finit en 18 à 28 jours, sans jour creux', () => {
  const j = simuler()
  console.log(`Fin : jour ${j.fin?.toFixed(1)} ; Grandes Salles : ${j.salles.map((s) => s.toFixed(1)).join(', ')} ; attente max ${j.attente.toFixed(1)} h`)
  expect(j.salles[1]).toBeLessThan(1)
  expect(j.fin).toBeGreaterThanOrEqual(18)
  expect(j.fin).toBeLessThanOrEqual(28)
  expect(j.attente).toBeLessThanOrEqual(24)
})
