import type { Partie, Resultat } from './types.ts'
import { nombre } from './temps.ts'

export const non = (raison: string): { ok: false; raison: string } => ({ ok: false, raison })
export const oui = (partie: Partie): Resultat => ({ ok: true, partie })
/** Paie en pièces ou en médailles, ou dit combien il manque. */
export function payer(p: Partie, r: 'pieces' | 'medailles', n: number): Resultat {
  if (p[r] >= n) return oui(n ? { ...p, [r]: p[r] - n } : p)
  const m = Math.ceil(n - p[r])
  return non(`Il manque ${nombre(m)} ${r === 'pieces' ? 'pièce' : 'médaille'}${m > 1 ? 's' : ''}.`)
}
