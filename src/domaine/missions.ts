import type { Bien } from '../catalogue/biens.ts'
import { MISSIONS, MISSIONS_GUIDE, type Mission } from '../catalogue/missions.ts'
import { non, oui } from './caisse.ts'
import { BOBINES } from '../catalogue/garde.ts'
import { filer } from './garde.ts'
import { gagner } from './comptes.ts'
import type { Partie, Resultat } from './types.ts'
import { niveauSalle, ranger, solder } from './village.ts'

/** Missions proposées en ce moment : une pendant l'apprentissage, trois ensuite. */
export function missionsEnCours(p: Partie): Mission[] {
  const faites = new Set(p.missions), ouvertes = MISSIONS.filter((m) => !faites.has(m.id) && (m.salle ?? 1) <= niveauSalle(p)), disques = ouvertes.find((m) => m.id.startsWith('disques'))
  // Une seule mission de disques à la fois : qui pille peu garde de quoi faire au village.
  const l = ouvertes.filter((m) => !m.id.startsWith('disques') || m === disques)
  return l.slice(0, l[0] && MISSIONS.indexOf(l[0]) < MISSIONS_GUIDE ? 1 : 3)
}
export const finie = (p: Partie, m: Mission): boolean => m.mesure(p) >= m.but
export const missionsAPrendre = (p: Partie): number => missionsEnCours(p).filter((m) => finie(p, m)).length
export function prendreMission(p0: Partie, id: string): Resultat {
  const m = missionsEnCours(p0).find((e) => e.id === id)
  if (!m) return non('Mission déjà payée.')
  if (!finie(p0, m)) return non('Pas encore.')
  let q = gagner({ ...solder(p0), missions: [...p0.missions, id] }, 'divers', m.pieces)
  for (const [b, n] of Object.entries(m.biens ?? {}) as [Bien, number][]) q = ranger(q, b, n).partie
  return oui(filer({ ...q, medailles: q.medailles + (m.medailles ?? 0) }, BOBINES.mission))
}
/** Passe toutes les missions d'apprentissage. Elles restent payables d'un geste si elles sont déjà faites. */
export const passerGuide = (p: Partie): Partie => ({ ...p, missions: [...new Set([...p.missions, ...MISSIONS.slice(0, MISSIONS_GUIDE).map((m) => m.id)])] })
