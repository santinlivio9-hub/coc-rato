import type { Partie } from './types.ts'

/**
 * Le temps de jeu avance de l'écart entre deux lectures de l'horloge. Si elle recule, l'écart vaut zéro :
 * on ne gagne rien, on ne perd rien, et tout repart de la nouvelle heure.
 */
export function avancer(p: Partie, horlogeMs: number): Partie {
  const ecart = Math.max(0, (horlogeMs - p.horloge) / 1000)
  return { ...p, t: p.t + ecart, horloge: horlogeMs }
}
export const jourDeJeu = (t: number): number => Math.floor(t / 86_400)
/** Jour du calendrier du téléphone, AAAA-MM-JJ. */
export const jourCivil = (ms: number): string => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Lundi de la semaine d'un jour AAAA-MM-JJ. */
export const lundi = (jour: string): string => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }

export function duree(s: number): string {
  s = Math.ceil(Math.max(0, s))
  const j = Math.floor(s / 86_400), h = Math.floor((s % 86_400) / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  if (j) return h ? `${j} j ${h} h` : `${j} j`
  if (h) return m ? `${h} h ${m} min` : `${h} h`
  if (m) return r && m < 10 ? `${m} min ${r} s` : `${m} min`
  return `${r} s`
}
const NOMBRE = new Intl.NumberFormat('fr-FR')
export const nombre = (n: number): string => NOMBRE.format(Math.floor(n)).replace(/\s/g, '\u00a0')
