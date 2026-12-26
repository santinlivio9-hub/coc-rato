import { emplois, type TypeBatiment } from '../catalogue/batiments.ts'
import { BIENS, PLATS, type Bien } from '../catalogue/biens.ts'
import { PENSEES, PRENOMS } from '../catalogue/clients.ts'
import * as E from '../catalogue/economie.ts'
import { non, oui } from './caisse.ts'
import { hasard } from './hasard.ts'
import { nombre } from './temps.ts'
import type { Partie, Resultat } from './types.ts'
import { enStock, solder, sortir, village } from './village.ts'

export interface Habitant { rang: number; nom: string; plat: Bien; /** Maison où il dort, bâtiment où il travaille. */ maison: number; travail: number | null; metier: TypeBatiment | null }
/** Les habitants du village, dans l'ordre d'arrivée. Rien n'est gardé : la graine de naissance les redonne à l'identique. */
export function habitants(p: Partie): Habitant[] {
  const postes = p.batiments.filter((b) => b.niveau && !b.pause).flatMap((b) => Array.from({ length: emplois(b.type, b.niveau) }, () => b))
  const l: Habitant[] = []
  for (const m of p.batiments) {
    if (m.type !== 'maison' || !m.niveau) continue
    for (let k = 0; k < E.HABITANTS[m.niveau - 1]!; k++) {
      const rang = l.length, h = hasard(p.naissance * 977 + m.id * 1009 + k * 13), poste = postes[rang] ?? null
      l.push({ rang, nom: h.choix(PRENOMS), plat: h.choix(PLATS.slice(0, 4)), maison: m.id, travail: poste?.id ?? null, metier: poste?.type ?? null })
    }
  }
  return l
}
/** Ce que pense quelqu'un en ce moment : l'humeur du village, et un peu de hasard. */
export function pensee(p: Partie, rang: number, tour: number): string {
  const b = village(p).bonheur
  return hasard(rang * 7 + tour * 131 + p.naissance).choix(PENSEES[b >= 70 ? 'content' : b >= 45 ? 'moyen' : 'triste'])
}

export const partsRepas = (p: Partie): number => village(p).habitants
export const bonusRepas = (p: Partie, plat: Bien): number => (plat === p.dernierPlat ? E.BONHEUR.repete : E.BONHEUR.repas)
/** Offre un plat à tout le village. Un repas en cours est remplacé. */
export function offrirRepas(p0: Partie, plat: Bien): Resultat {
  if (!BIENS[plat].plat) return non('Ça ne se mange pas.')
  const p = solder(p0), n = partsRepas(p)
  if (enStock(p, plat) < n) return non(`Il faut ${nombre(n)} ${BIENS[plat].plusieurs}, un par habitant.`)
  return oui({ ...sortir(p, [{ bien: plat, n }]), repas: { plat, fin: p.t + E.HEURES_REPAS * 3600, bonus: bonusRepas(p, plat) }, dernierPlat: plat, compteurs: { ...p.compteurs, repas: p.compteurs.repas + 1 } })
}
