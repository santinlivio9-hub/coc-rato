import { SUCCES } from '../catalogue/succes.ts'
import type { Partie, Resultat } from './types.ts'

export const succesAPrendre = (p: Partie): number => SUCCES.filter((s) => !p.succes.includes(s.id) && s.mesure(p) >= s.but).length
export function prendreSucces(p: Partie, id: string): Resultat {
  const s = SUCCES.find((e) => e.id === id)
  if (!s || p.succes.includes(id)) return { ok: false, raison: 'Déjà pris.' }
  if (s.mesure(p) < s.but) return { ok: false, raison: 'Pas encore.' }
  return { ok: true, partie: { ...p, medailles: p.medailles + s.medailles, succes: [...p.succes, id] } }
}

/** Guidage des trois premières minutes. L'étape se lit dans la partie : fermer l'appli au milieu ne la perd pas. */
export type Etape = 'recolter' | 'defense' | 'attaquer' | 'suite' | null
export const GUIDE_FINI = 99
export function etapeGuide(p: Partie): Etape {
  if (p.guide >= GUIDE_FINI) return null
  if (!p.compteurs.recoltes) return 'recolter'
  if (!p.batiments.some((b) => b.type === 'disques')) return 'defense'
  return p.compteurs.victoires ? 'suite' : 'attaquer'
}
