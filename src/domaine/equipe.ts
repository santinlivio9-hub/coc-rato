import * as E from '../catalogue/economie.ts'
import { AIDES, AIDES_MAX, COURS_COUT, COURS_DUREE, COUT_NIVEAU, DEBLOQUE, EQUIPIERS, HEROS, TYPES_EQUIPIERS, TYPES_HEROS, type TypeAide, type TypeEquipier, type TypeHeros } from '../catalogue/equipiers.ts'
import { non, oui, payer } from './caisse.ts'
import { nombre } from './temps.ts'
import type { Equipe, Partie, Resultat } from './types.ts'
import { enStock, niveauDe, niveauSalle, ranger, somme, sortir } from './village.ts'

/** Places dans l'équipe : les vestiaires du plus haut au plus bas, chacun sur sa ligne du barème. */
export const places = (p: Partie): number => somme(p.batiments.filter((b) => b.type === 'vestiaire' && b.niveau).map((b) => b.niveau).sort((a, b) => b - a).map((n, i) => E.PLACES_VESTIAIRE[i]![n - 1]!))
export const placesPrises = (e: Equipe): number => somme(TYPES_EQUIPIERS.map((t) => (e[t] ?? 0) * EQUIPIERS[t].places))
export const debloque = (p: Partie, t: TypeEquipier): boolean => niveauDe(p, 'entrainement') >= DEBLOQUE[t]
export const niveauEquipier = (p: Partie, t: TypeEquipier): number => p.niveaux[t] ?? 1
/** Prix d'un équipier, en shakers. */
export const coutEquipier = (p: Partie, t: TypeEquipier): number => Math.round(EQUIPIERS[t].cout * COUT_NIVEAU[niveauEquipier(p, t) - 1]!)
export const heros = (p: Partie): TypeHeros[] => (niveauDe(p, 'podium') ? TYPES_HEROS.filter((h) => niveauSalle(p) >= HEROS[h].salle) : [])
export const herosPrets = (p: Partie): TypeHeros[] => heros(p).filter((h) => (p.repos[h] ?? 0) <= p.t)
export const aidesMax = (p: Partie): number => AIDES_MAX[niveauSalle(p) - 1]!
export const coutAide = (p: Partie, a: TypeAide): number => AIDES[a].cout * niveauSalle(p)
const shakers = (p: Partie, n: number): Resultat => {
  const m = n - enStock(p, 'shaker')
  return m > 0 ? non(`Il manque ${nombre(m)} shaker${m > 1 ? 's' : ''}.`) : oui(sortir(p, [{ bien: 'shaker', n }]))
}

export function entrainer(p: Partie, type: TypeEquipier, n = 1): Resultat {
  if (!niveauDe(p, 'vestiaire')) return non('Il faut un vestiaire.')
  if (!debloque(p, type)) return non(`Il faut la Salle d’entraînement ${DEBLOQUE[type]}.`)
  const libres = Math.floor((places(p) - placesPrises(p.equipe)) / EQUIPIERS[type].places)
  if (libres < 1) return non('L’équipe est complète.')
  const c = coutEquipier(p, type), k = Math.min(n, libres, Math.floor(enStock(p, 'shaker') / c)), r = shakers(p, Math.max(1, k) * c)
  if (!r.ok) return r
  const equipe = { ...p.equipe, [type]: (p.equipe[type] ?? 0) + k }
  return oui({ ...r.partie, equipe, modele: equipe })
}
/** Renvoie des équipiers : leurs shakers reviennent, s'il y a la place. */
export function renvoyer(p: Partie, type: TypeEquipier, n = 1): Resultat {
  const k = Math.min(n, p.equipe[type] ?? 0)
  if (k < 1) return non('Personne à renvoyer.')
  const equipe = { ...p.equipe, [type]: p.equipe[type]! - k }
  if (!equipe[type]) delete equipe[type]
  return oui({ ...ranger(p, 'shaker', k * coutEquipier(p, type)).partie, equipe, modele: equipe })
}
/** Reforme la dernière équipe choisie, autant que la place et les shakers le permettent. */
export function reformer(p: Partie): Resultat {
  let q = p
  for (const t of TYPES_EQUIPIERS) { const m = (p.modele[t] ?? 0) - (q.equipe[t] ?? 0); if (m > 0) { const r = entrainer(q, t, m); if (r.ok) q = r.partie } }
  return q === p ? non('Rien à reformer, ou pas assez de shakers.') : oui({ ...q, modele: p.modele })
}
export const prixReformer = (p: Partie): number => somme(TYPES_EQUIPIERS.map((t) => Math.max(0, (p.modele[t] ?? 0) - (p.equipe[t] ?? 0)) * coutEquipier(p, t)))

export function preparerAide(p: Partie, a: TypeAide): Resultat {
  if (niveauSalle(p) < AIDES[a].salle) return non(`Il faut la Grande Salle ${AIDES[a].salle}.`)
  if (somme(Object.values(p.aides)) >= aidesMax(p)) return non('Le sac est plein.')
  const r = shakers(p, coutAide(p, a))
  return r.ok ? oui({ ...r.partie, aides: { ...p.aides, [a]: (p.aides[a] ?? 0) + 1 } }) : r
}
export function prendreCours(p: Partie, type: TypeEquipier): Resultat {
  const n = niveauEquipier(p, type), b = niveauDe(p, 'coach')
  if (!b) return non('Il faut un Bureau du coach.')
  if (p.cours) return non('Le coach est déjà occupé.')
  if (!debloque(p, type)) return non('Équipier pas encore débloqué.')
  if (n >= E.NIVEAU_MAX) return non('Niveau maximum.')
  if (n >= b) return non(`Il faut le Bureau du coach ${n + 1}.`)
  const r = payer(p, 'pieces', COURS_COUT[n]!)
  return r.ok ? oui({ ...r.partie, cours: { type, fin: p.t + COURS_DUREE[n]!, duree: COURS_DUREE[n]! } }) : r
}
export function finirCours(p: Partie): Resultat {
  if (!p.cours) return non('Aucun cours.')
  const r = payer(p, 'medailles', Math.max(1, Math.ceil((p.cours.fin - p.t) / 60 / E.MINUTES_PAR_MEDAILLE)))
  return r.ok ? oui(regler({ ...r.partie, cours: { ...p.cours, fin: p.t } })) : r
}
/** Le cours arrivé à son terme donne son niveau. */
export const regler = (p: Partie): Partie => (p.cours && p.cours.fin <= p.t ? { ...p, niveaux: { ...p.niveaux, [p.cours.type]: niveauEquipier(p, p.cours.type) + 1 }, cours: null } : p)
