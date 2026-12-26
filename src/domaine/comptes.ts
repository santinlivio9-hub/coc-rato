import { jourDeJeu } from './temps.ts'
import type { Compte, Partie, Source } from './types.ts'

export const JOURS_COMPTES = 7
const vide = (jour: number): Compte => ({ jour, boutique: 0, commandes: 0, marche: 0, pillage: 0, divers: 0 })
/** Encaisse des pièces et note d'où elles viennent, sur sept jours. */
export function gagner(p: Partie, source: Source, n: number): Partie {
  if (n <= 0) return p
  const jour = jourDeJeu(p.t), c = p.comptes.at(-1)?.jour === jour ? p.comptes : [...p.comptes, vide(jour)].slice(-JOURS_COMPTES)
  return { ...p, pieces: p.pieces + n, comptes: c.map((e, i) => (i === c.length - 1 ? { ...e, [source]: e[source] + n } : e)), compteurs: { ...p.compteurs, gagne: p.compteurs.gagne + n } }
}
/** Les sept derniers jours, du plus ancien au plus récent, jours sans recette compris. */
export const septJours = (p: Partie): Compte[] => Array.from({ length: JOURS_COMPTES }, (_, i) => { const j = jourDeJeu(p.t) - JOURS_COMPTES + 1 + i; return p.comptes.find((c) => c.jour === j) ?? vide(j) })
export const totalJour = (c: Compte): number => c.boutique + c.commandes + c.marche + c.pillage + c.divers
