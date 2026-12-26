import { ETAPES, TUTO_FINI, type Etape } from '../catalogue/tuto.ts'
import { cadeauPret } from './jour.ts'
import { missionsAPrendre } from './missions.ts'
import type { Partie } from './types.ts'

/** L'étape en cours, ou `null` quand le tutoriel est fini. */
export const etapeTuto = (p: Partie): Etape | null => ETAPES[p.tuto] ?? null
/** Déjà fait pour de vrai, dans cette séance ou dans une autre : on ne le redemande pas. */
export function etapeFaite(p: Partie, e: Etape): boolean {
  switch (e.id) {
    case 'recolte': return p.compteurs.recoltes > 0
    case 'paie': case 'paie2': case 'paie3': return missionsAPrendre(p) === 0
    case 'fabriquer': return p.compteurs.fabriques > 0
    case 'vendre': return p.compteurs.garnis > 0
    case 'construire': return p.batiments.some((b) => b.type === 'scierie')
    case 'cadeau': return !cadeauPret(p)
    default: return false
  }
}
/** Passe à l'étape suivante, en sautant celles qui sont déjà faites. */
export function suivreTuto(p: Partie): Partie {
  let n = p.tuto + 1
  while (ETAPES[n] && etapeFaite(p, ETAPES[n]!)) n++
  return { ...p, tuto: ETAPES[n] ? n : TUTO_FINI }
}
export const revoirTuto = (p: Partie): Partie => ({ ...p, tuto: 0 })
