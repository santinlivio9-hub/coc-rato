import { expect, test } from 'vitest'
import { jouerAuto } from './automatique.ts'
import { attaquantType } from './equipes.ts'
import { generer, toutAccessible } from './generateur.ts'
import { VERSION_COMBAT } from './moteur.ts'

/** 200 bases de tous niveaux, un joueur automatique simple. S'il échoue : corriger le catalogue, pas ce test. */
test('raids libres équilibrés sur 200 bases', () => {
  const disques = Array.from({ length: 200 }, (_, i) => {
    const salle = (i % 10) + 1, base = generer(i * 7 + 11, salle)
    expect(toutAccessible(base.batiments), `base ${i}`).toBe(true)
    return jouerAuto({ version: VERSION_COMBAT, graine: i, base, attaquant: attaquantType(salle) }).bilan().disques
  })
  const part = (n: number) => disques.filter((d) => d >= n).length / disques.length
  console.log(`Au moins 1 disque : ${Math.round(part(1) * 100)} % ; 3 disques : ${Math.round(part(3) * 100)} %`)
  expect(part(1)).toBeGreaterThanOrEqual(0.7)
  expect(part(1)).toBeLessThanOrEqual(0.9)
  expect(part(3)).toBeGreaterThanOrEqual(0.15)
  expect(part(3)).toBeLessThanOrEqual(0.35)
})
