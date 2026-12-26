import { SUCCES } from '../catalogue/succes.ts'
import { BOBINES } from '../catalogue/garde.ts'
import { filer } from './garde.ts'
import type { Partie, Resultat } from './types.ts'

export const succesAPrendre = (p: Partie): number => SUCCES.filter((s) => !p.succes.includes(s.id) && s.mesure(p) >= s.but).length
export function prendreSucces(p: Partie, id: string): Resultat {
  const s = SUCCES.find((e) => e.id === id)
  if (!s || p.succes.includes(id)) return { ok: false, raison: 'Déjà pris.' }
  if (s.mesure(p) < s.but) return { ok: false, raison: 'Pas encore.' }
  return { ok: true, partie: filer({ ...p, medailles: p.medailles + s.medailles, succes: [...p.succes, id] }, BOBINES.succes) }
}
