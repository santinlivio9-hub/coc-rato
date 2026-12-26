import { expect, test } from 'vitest'
import { simuler } from './simulation.ts'

/** S'il échoue : ajuster src/catalogue/economie.ts, pas ce test. */
test('un joueur régulier finit en trois à cinq mois, et a toujours quelque chose devant lui', () => {
  const j = simuler()
  console.log(`Fin : jour ${j.fin?.toFixed(1)} ; Grandes Salles : ${j.salles.map((s) => s.toFixed(1)).join(', ')} ; attente max ${j.attente.toFixed(1)} h`)
  expect(j.salles[1]).toBeLessThan(1)
  expect(j.fin).toBeGreaterThanOrEqual(90)
  expect(j.fin).toBeLessThanOrEqual(150)
  // Les six premiers niveaux gardent leur rythme : un chantier à lancer chaque jour. Ensuite les travaux durent des jours.
  expect(j.salles[5]).toBeLessThan(20)
  expect(j.attente).toBeLessThanOrEqual(96)
})
