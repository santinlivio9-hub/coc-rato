import { BATIMENTS } from '../catalogue/batiments.ts'
import { nouvellePartie, placementValable, VERSION_PARTIE } from './partie.ts'
import type { Partie } from './types.ts'

/** Une fonction par version : elle amène de la version `n` à `n + 1`. On n'en modifie jamais une déjà publiée. */
export const MIGRATIONS: Record<number, (p: Record<string, unknown>) => Record<string, unknown>> = {
  // Version 0 (prototype) : ni médailles comptées, ni plans.
  0: (p) => ({ ...p, medailles: p.medailles ?? 20, plans: p.plans ?? [null, null, null] }),
}
const nombreValable = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0
const table = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Relit une partie gardée ou importée : migre, complète, et refuse ce qui n'en est pas une. */
export function relire(brut: unknown): Partie | null {
  if (!table(brut)) return null
  let p = { ...(brut as Record<string, unknown>) }
  if (!Array.isArray(p.batiments)) return null
  let v = typeof p.version === 'number' ? p.version : 0
  if (v > VERSION_PARTIE) return null
  for (; v < VERSION_PARTIE; v++) p = { ...MIGRATIONS[v]!(p), version: v + 1 }
  const base = nouvellePartie(0)
  const q = { ...base, ...p } as Partie
  q.compteurs = { ...base.compteurs, ...(table(p.compteurs) ? (p.compteurs as object) : {}) }
  if (![q.t, q.horloge, q.suivant, q.fonte, q.proteines, q.medailles, q.guide].every(nombreValable)) return null
  if (!Object.values(q.compteurs).every(nombreValable)) return null
  if (![q.equipe, q.modele, q.aides, q.niveaux, q.repos, q.campagne, q.flemme].every(table) || !Array.isArray(q.plans) || !Array.isArray(q.succes)) return null
  if (![q.equipe, q.modele, q.aides, q.niveaux, q.repos, q.campagne].every((t) => Object.values(t).every(nombreValable))) return null
  if (!Array.isArray(q.batiments) || q.batiments.filter((b) => b?.type === 'salle').length !== 1) return null
  const ids = new Set<number>()
  for (const b of q.batiments) {
    if (!b || !Object.hasOwn(BATIMENTS, b.type) || ![b.id, b.x, b.y, b.niveau].every(Number.isInteger) || b.niveau < 0 || b.niveau > BATIMENTS[b.type].cout.length || ids.has(b.id)) return null
    if (b.chantier && ![b.chantier.fin, b.chantier.duree].every(nombreValable)) return null
    if (b.plein && ![b.plein.depuis, b.plein.reste].every(nombreValable)) return null
    ids.add(b.id)
  }
  if (q.batiments.find((b) => b.type === 'salle')!.niveau < 1 || !placementValable(q, [])) return null
  q.suivant = Math.max(q.suivant, ...ids) + (ids.has(q.suivant) ? 1 : 0)
  return q
}
