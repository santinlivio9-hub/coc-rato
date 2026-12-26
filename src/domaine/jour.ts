import { A_GAGNER, RARETES, type Rarete, prixArticle } from '../catalogue/garde.ts'
import { BUTIN, TAILLE } from '../catalogue/economie.ts'
import * as J from '../catalogue/jour.ts'
import { estPlein } from '../catalogue/batiments.ts'
import { non, oui, payer } from './caisse.ts'
import { totalDisques } from './campagne.ts'
import { gagner } from './comptes.ts'
import { filer, possede } from './garde.ts'
import { hasard, melanger } from './hasard.ts'
import { jetonsTotal, mois, palierAtteint, paliersAPrendre } from './saison.ts'
import { PALIERS, REPOUSSE } from '../catalogue/saison.ts'
import { occupation } from './terrain.ts'
import { jourCivil, lundi } from './temps.ts'
import type { Jour, Partie, Resultat } from './types.ts'
import { enStock, niveauSalle, parcelleDe, sortir } from './village.ts'

export const nouveauJour = (): Jour => ({ date: '', seances: [], vitrine: [], presence: 0, pointe: '', semaine: { cle: '', faites: 0, prises: 0 } })
const graineDe = (p: Partie, date: string, k: number): number => Number(date.replaceAll('-', '')) * 31 + p.naissance * 7 + k * 101

/** Donne un cadeau. Les pièces suivent le niveau du village. */
export const enPieces = (p: Partie, k: number): number => Math.round((BUTIN[niveauSalle(p) - 1]! * k) / 10) * 10
export function donner(p: Partie, c: J.Cadeau): Partie {
  let q = c.pieces ? gagner(p, 'divers', enPieces(p, c.pieces)) : p
  if (c.bobines) q = filer(q, c.bobines)
  if (c.medailles) q = { ...q, medailles: q.medailles + c.medailles }
  if (c.cafes) q = { ...q, cafes: q.cafes + c.cafes }
  return c.sac ? { ...q, sacs: { ...q.sacs, [c.sac]: q.sacs[c.sac] + 1 } } : q
}

/* Séances du jour */
export const seance = (id: string): J.Seance => J.SEANCES.find((s) => s.id === id)!
export const avancement = (p: Partie, s: Jour['seances'][number]): number => Math.max(0, Math.min(s.but, p.compteurs[seance(s.id).mesure] - s.de))
export const seanceFaite = (p: Partie, s: Jour['seances'][number]): boolean => avancement(p, s) >= s.but
function tirerSeances(p: Partie, date: string): Jour['seances'] {
  const l: J.Seance[] = []
  for (const s of melanger(J.SEANCES, hasard(graineDe(p, date, 1)))) if (l.length < J.SEANCES_PAR_JOUR && (s.possible?.(p) ?? true) && !(s.raid && l.some((e) => e.raid))) l.push(s)
  return l.map((s) => ({ id: s.id, de: p.compteurs[s.mesure], but: s.but[niveauSalle(p) - 1]!, prise: false }))
}
export function prendreSeance(p: Partie, id: string): Resultat {
  const s = p.jour.seances.find((e) => e.id === id)
  if (!s || s.prise) return non('Déjà prise.')
  if (!seanceFaite(p, s)) return non('Pas encore.')
  const seances = p.jour.seances.map((e) => (e === s ? { ...e, prise: true } : e))
  const q = donner({ ...p, jour: { ...p.jour, seances, semaine: { ...p.jour.semaine, faites: p.jour.semaine.faites + 1 } }, compteurs: { ...p.compteurs, seances: p.compteurs.seances + 1 } }, J.GAIN_SEANCE)
  return oui(seances.every((e) => e.prise) ? donner(q, J.GAIN_JOUR) : q)
}
/* Semaine */
export const palierPret = (p: Partie): boolean => { const s = p.jour.semaine, e = J.SEMAINE[s.prises]; return !!e && s.faites >= e.n }
export function prendrePalier(p: Partie): Resultat {
  if (!palierPret(p)) return non('Pas encore.')
  const s = p.jour.semaine
  return oui(donner({ ...p, jour: { ...p.jour, semaine: { ...s, prises: s.prises + 1 } } }, J.SEMAINE[s.prises]!.gain))
}

/**
 * Un nouveau jour civil commence : ce qui était gagné mais pas pris se range tout seul, puis de nouvelles séances arrivent.
 * Une horloge qui recule ne rouvre rien.
 */
export function ouvrirJour(p: Partie): Partie {
  const date = jourCivil(p.horloge)
  if (date <= p.jour.date) return p.saison.cle ? p : ouvrirSaison(p, p.jour.date)
  let q = p
  for (const s of p.jour.seances) if (!s.prise && seanceFaite(q, s)) { const r = prendreSeance(q, s.id); if (r.ok) q = r.partie }
  const cle = lundi(date)
  if (cle !== q.jour.semaine.cle) { while (palierPret(q)) { const r = prendrePalier(q); if (!r.ok) break; q = r.partie } q = { ...q, jour: { ...q.jour, semaine: { cle, faites: 0, prises: 0 } } } }
  q = repousser(ouvrirSaison(q, date), date)
  const restent = [...A_GAGNER.keys()].filter((id) => !possede(q, id))
  return { ...q, jour: { ...q.jour, date, seances: tirerSeances(q, date), vitrine: melanger(restent, hasard(graineDe(q, date, 2))).slice(0, J.VITRINE.nombre) } }
}

/* Saison */
export function prendrePalierSaison(p: Partie, n: number): Resultat {
  if (p.saison.prises.includes(n)) return non('Déjà pris.')
  if (n < 1 || n > palierAtteint(p)) return non('Pas encore.')
  return oui(donner({ ...p, saison: { ...p.saison, prises: [...p.saison.prises, n] } }, PALIERS[n - 1]!))
}
/** Change de saison avec le mois : ce qui était gagné se range d'abord. Un mois qui recule ne rouvre rien. */
function ouvrirSaison(p: Partie, date: string): Partie {
  if (mois(date) <= p.saison.cle) return p
  let q = p
  if (p.saison.cle) for (const n of paliersAPrendre(p)) q = donner(q, PALIERS[n - 1]!)
  return { ...q, saison: { cle: mois(date), depart: jetonsTotal(p), prises: [] } }
}
/** Un peu de verdure repousse chez soi, sur des cases vraiment libres. */
function repousser(p: Partie, date: string): Partie {
  const chez = p.nature.filter((n) => p.parcelles.includes(parcelleDe(n.x, n.y))).length, combien = Math.min(REPOUSSE.parJour, REPOUSSE.max - chez)
  if (combien <= 0 || !p.jour.date) return p
  const h = hasard(graineDe(p, date, 3)), dodo = new Set(p.dormeurs.liste.map((d) => d.y * TAILLE + d.x)), libres = [...occupation(p)].flatMap((v, c) => (!v && !p.chemins[c] && !dodo.has(c) ? [c] : []))
  const pris = melanger(libres, h).slice(0, combien)
  return { ...p, nature: [...p.nature, ...pris.map((c) => ({ x: c % TAILLE, y: Math.floor(c / TAILLE), g: h.choix(['arbre', 'souche', 'cartons'] as const) }))] }
}

/* Présence */
export const cadeauPret = (p: Partie): boolean => p.jour.date > p.jour.pointe
export const cadeauDuJour = (p: Partie): J.Cadeau => J.PRESENCE[p.jour.presence % J.PRESENCE.length]!
export function pointer(p: Partie): Resultat {
  if (!cadeauPret(p)) return non('Déjà pris aujourd’hui. À demain.')
  return oui(donner({ ...p, jour: { ...p.jour, presence: p.jour.presence + 1, pointe: p.jour.date } }, cadeauDuJour(p)))
}

/* Sacs */
export interface Contenu { sac: J.Sac; pieces: number; bobines: number; medailles: number; article: string | null; rarete: Rarete | null }
export const nombreSacs = (p: Partie): number => J.TYPES_SACS.reduce((n, s) => n + p.sacs[s], 0)
/** Ouvre un sac. Le vêtement est toujours nouveau ; une rareté épuisée passe à la suivante, puis tout devient des bobines. */
export function ouvrirSac(p: Partie, sac: J.Sac): { partie: Partie; contenu: Contenu } | null {
  if (p.sacs[sac] < 1) return null
  const f = J.SACS[sac], h = hasard(p.naissance * 97 + p.tires * 7919), pieces = enPieces(p, f.pieces)
  let bobines = h.entier(...f.bobines), article: string | null = null, rarete: Rarete | null = null
  if (h() < f.vetement) {
    let r = h()
    const parts = Object.entries(f.parts) as [Rarete, number][], voulue = parts.find(([, k]) => (r -= k) < 0)?.[0] ?? parts[0]![0]
    for (const q of [voulue, ...parts.map(([e]) => e)]) { const l = [...A_GAGNER].filter(([id, e]) => e === q && !possede(p, id)).map(([id]) => id); if (l.length) { article = h.choix(l); rarete = q; break } }
    if (!article) bobines += Math.round(RARETES[voulue].prix / 2)
  }
  let q = donner({ ...p, tires: p.tires + 1, sacs: { ...p.sacs, [sac]: p.sacs[sac] - 1 } }, { bobines, medailles: f.medailles })
  q = gagner(q, 'divers', pieces)
  if (article) q = { ...q, garde: { ...q.garde, articles: [...q.garde.articles, article] } }
  return { partie: q, contenu: { sac, pieces, bobines, medailles: f.medailles, article, rarete } }
}
export function acheterSac(p: Partie, sac: J.Sac): Resultat { const r = payer(p, 'medailles', J.SACS[sac].prix); return r.ok ? oui(donner(r.partie, { sac })) : r }

/* Boutique du jour */
export const prixPromo = (id: string): number => Math.ceil(prixArticle(id) * J.VITRINE.remise)
export function acheterPromo(p: Partie, id: string): Resultat {
  if (!p.jour.vitrine.includes(id)) return non('Cette promotion est passée.')
  if (possede(p, id)) return non('Tu l’as déjà.')
  const n = prixPromo(id), m = n - p.garde.bobines
  if (m > 0) return non(`Il manque ${m} bobine${m > 1 ? 's' : ''}.`)
  return oui({ ...p, garde: { ...p.garde, bobines: p.garde.bobines - n, articles: [...p.garde.articles, id] } })
}

/* Carrière */
export function points(p: Partie): number {
  const c = p.compteurs, k = J.POINTS
  return p.batiments.reduce((n, b) => n + (estPlein(b.type) ? k.batiment * b.niveau * b.niveau : 0), 0) + c.commandes * k.commandes + c.raids * k.raids + c.troisDisques * k.troisDisques + c.reveils * k.reveils + c.repas * k.repas
    + c.seances * k.seances + totalDisques(p.campagne) * k.disque + p.etage * k.etage + p.etoiles * k.etoile + p.missions.length * k.mission + p.succes.length * k.succes
}
export function niveauFort(p: Partie): number { const x = points(p); let n = 1; while (J.seuil(n + 1) <= x) n++; return n }
/** Prend la récompense du premier niveau pas encore payé. */
export function prendreNiveau(p: Partie): Resultat { return p.rang < niveauFort(p) ? oui(donner({ ...p, rang: p.rang + 1 }, J.gainNiveau(p.rang + 1))) : non('Pas encore.') }

/* Étoiles */
export const prixEtoile = (p: Partie): { pieces: number; bois: number; fonte: number } => { const k = 1 + p.etoiles * J.ETOILE.hausse; return { pieces: Math.round((J.ETOILE.pieces * k) / 10_000) * 10_000, bois: J.ETOILE.bois, fonte: J.ETOILE.fonte } }
export function etoiler(p: Partie): Resultat {
  if (niveauSalle(p) < J.ETOILE.salle) return non(`Il faut la Grande Salle ${J.ETOILE.salle}.`)
  const c = prixEtoile(p)
  for (const b of ['bois', 'fonte'] as const) if (enStock(p, b) < c[b]) return non(`Il manque ${c[b] - enStock(p, b)} ${b}.`)
  const r = payer(p, 'pieces', c.pieces)
  return r.ok ? oui(donner({ ...sortir(r.partie, [{ bien: 'bois', n: c.bois }, { bien: 'fonte', n: c.fonte }]), etoiles: p.etoiles + 1 }, J.ETOILE.gain)) : r
}

/** Tout ce qui attend d'être pris. */
export const aPrendreAujourdhui = (p: Partie): number => (cadeauPret(p) ? 1 : 0) + p.jour.seances.filter((s) => !s.prise && seanceFaite(p, s)).length + (palierPret(p) ? 1 : 0) + nombreSacs(p) + paliersAPrendre(p).length + (p.rang < niveauFort(p) ? 1 : 0)

/** Relit cette part de la partie, et remet à neuf ce qui ne tient pas debout. */
export function relireJour(v: unknown): Jour {
  const n = nouveauJour(), q = (typeof v === 'object' && v ? v : {}) as Partial<Jour>, entier = (e: unknown): number => (Number.isInteger(e) && (e as number) >= 0 ? (e as number) : 0), date = (e: unknown): string => (typeof e === 'string' && /^\d{4}-\d\d-\d\d$/.test(e) ? e : '')
  const seances = Array.isArray(q.seances) ? q.seances.filter((s) => s && J.SEANCES.some((e) => e.id === s.id) && Number.isFinite(s.de) && Number.isFinite(s.but)).map((s) => ({ id: s.id, de: s.de, but: s.but, prise: !!s.prise })) : []
  return { date: date(q.date), seances, vitrine: Array.isArray(q.vitrine) ? q.vitrine.filter((e) => A_GAGNER.has(e)) : [], presence: entier(q.presence), pointe: date(q.pointe), semaine: q.semaine ? { cle: date(q.semaine.cle), faites: entier(q.semaine.faites), prises: Math.min(J.SEMAINE.length, entier(q.semaine.prises)) } : n.semaine }
}
