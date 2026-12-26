import { DEBLOQUE, EQUIPIERS, AIDES_MAX, HEROS, TYPES_HEROS, type TypeEquipier, type TypeFlemme } from '../../catalogue/equipiers.ts'
import { PLACES_VESTIAIRE } from '../../catalogue/economie.ts'
import { BATIMENTS } from '../../catalogue/batiments.ts'
import type { Attaquant } from './types.ts'

/** Équipe équilibrée, en parts de places, selon la Grande Salle. Sert au joueur automatique et au bouton « Équipe conseillée ». */
export const CONSEIL: Partial<Record<TypeEquipier, number>>[] = [
  { debutant: 0.65, basketteur: 0.35 },
  { debutant: 0.5, basketteur: 0.3, ouvrier: 0.2 },
  { haltero: 0.38, boxeur: 0.15, ouvrier: 0.15, basketteur: 0.32 },
  { haltero: 0.3, sorcier: 0.32, ouvrier: 0.12, boxeur: 0.12, basketteur: 0.14 },
  { haltero: 0.27, sorcier: 0.32, ange: 0.08, ouvrier: 0.11, boxeur: 0.12, basketteur: 0.1 },
  { haltero: 0.28, sorcier: 0.32, ange: 0.13, ouvrier: 0.09, boxeur: 0.1, basketteur: 0.08 },
]
export const placesDe = (salle: number): number => Array.from({ length: BATIMENTS.vestiaire.nombre[salle - 1]! }, (_, i) => PLACES_VESTIAIRE[i]![salle - 1]!).reduce((a, b) => a + b, 0)

/** Remplit `total` places selon ces parts, avec ce qui est débloqué ; les restes vont aux petits. */
export function composer(total: number, salle: number, entrainement = salle): Partial<Record<TypeEquipier, number>> {
  const r: Partial<Record<TypeEquipier, number>> = {}
  let reste = total
  for (const [t, part] of Object.entries(CONSEIL[salle - 1]!) as [TypeEquipier, number][]) {
    if (DEBLOQUE[t] > entrainement) continue
    const n = Math.min(Math.floor(reste / EQUIPIERS[t].places), Math.round((total * part) / EQUIPIERS[t].places))
    if (n) { r[t] = n; reste -= n * EQUIPIERS[t].places }
  }
  if (reste) r.debutant = (r.debutant ?? 0) + reste
  return r
}
/** Équipe type d'un joueur de ce niveau, qui n'a pas encore tout amélioré. */
export function attaquantType(salle: number): Attaquant {
  const niveau = Math.max(1, salle - 1), e = composer(placesDe(salle), salle)
  return {
    troupes: (Object.entries(e) as [TypeEquipier, number][]).map(([type, nombre]) => ({ type, niveau, nombre })),
    heros: TYPES_HEROS.filter((h) => salle >= HEROS[h].salle).map((type) => ({ type, niveau })),
    aides: { shaker: Math.ceil(AIDES_MAX[salle - 1]! / 2), musique: salle >= 3 ? Math.floor(AIDES_MAX[salle - 1]! / 2) : 0 },
  }
}
/** Troupe de La Flemme qui vient tester une base. */
export function troupeFlemme(salle: number): Attaquant {
  const total = Math.round(placesDe(salle) * 0.9), canape = salle < 3 ? Math.min(1, salle - 1) : Math.floor((total * 0.5) / 5), reste = total - canape * 5, reveil = Math.floor(reste * 0.3)
  const l: [TypeFlemme, number][] = [['canape', canape], ['couette', reste - reveil], ['reveil', reveil]]
  return { troupes: l.filter(([, n]) => n > 0).map(([type, nombre]) => ({ type, niveau: Math.max(1, salle - 1), nombre })), heros: [], aides: {} }
}
