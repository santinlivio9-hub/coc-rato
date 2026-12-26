import { AVANTAGES, JETONS, NOMS_SAISON, PALIER, PALIERS, type Avantage } from '../catalogue/saison.ts'
import type { Partie, Saison } from './types.ts'

export const nouvelleSaison = (): Saison => ({ cle: '', depart: 0, prises: [] })
/** Mois d'un jour AAAA-MM-JJ. */
export const mois = (jour: string): string => jour.slice(0, 7)
/** Tout ce qu'on a fait depuis toujours, en jetons : la saison compte à partir de sa valeur au premier jour. */
export const jetonsTotal = (p: Partie): number => p.jour.presence * JETONS.presence + p.compteurs.seances * JETONS.seances + p.compteurs.victoires * JETONS.victoires + p.compteurs.commandes * JETONS.commandes + p.compteurs.reveils * JETONS.reveils
export const jetons = (p: Partie): number => Math.max(0, jetonsTotal(p) - p.saison.depart)
export const palierAtteint = (p: Partie): number => Math.min(PALIERS.length, Math.floor(jetons(p) / PALIER))
/** Paliers atteints et pas encore pris, à partir de 1. */
export const paliersAPrendre = (p: Partie): number[] => Array.from({ length: palierAtteint(p) }, (_, i) => i + 1).filter((n) => !p.saison.prises.includes(n))
export const avantages = (p: Partie): Avantage[] => { const n = palierAtteint(p); return AVANTAGES.filter((a) => a.palier <= n) }
/** Facteur en vigueur, 1 sans avantage. */
export const bonus = (p: Partie, quoi: 'chantier' | 'commande' | 'butin'): number => avantages(p).reduce((k, a) => a[quoi] ?? k, 1)
export const nomSaison = (p: Partie): string => NOMS_SAISON[Number(p.saison.cle.slice(5)) - 1] ?? NOMS_SAISON[0]!
/** Secondes avant le mois suivant, à l'heure du téléphone. */
export const resteSaison = (p: Partie): number => { const d = new Date(p.horloge); return Math.max(0, (new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() - p.horloge) / 1000) }

export function relireSaison(v: unknown): Saison {
  const q = (typeof v === 'object' && v ? v : {}) as Partial<Saison>
  if (typeof q.cle !== 'string' || !/^\d{4}-\d\d$/.test(q.cle) || !Number.isFinite(q.depart) || q.depart! < 0) return nouvelleSaison()
  return { cle: q.cle, depart: q.depart!, prises: Array.isArray(q.prises) ? [...new Set(q.prises.filter((n) => Number.isInteger(n) && n >= 1 && n <= PALIERS.length))] : [] }
}
