import { BATIMENTS, emplois, estAtelier, estProducteur, PRODUCTION, type TypeBatiment } from '../catalogue/batiments.ts'
import { BIENS, type Bien } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { contour, occuper, voisines } from './grille.ts'
import type { Batiment, Lot, Partie, Stock } from './types.ts'

export const somme = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0)
export const niveauSalle = (p: Partie): number => p.batiments.find((b) => b.type === 'salle')!.niveau
export const compte = (p: Partie, t: TypeBatiment): number => p.batiments.filter((b) => b.type === t).length
export const niveauDe = (p: Partie, t: TypeBatiment): number => Math.max(0, ...p.batiments.filter((b) => b.type === t).map((b) => b.niveau))

/** Stock */
export const enStock = (p: Partie, b: Bien): number => p.stock[b] ?? 0
/** Place prévue pour un bien : celle de la Grande Salle, plus celle des frigos ou des dépôts. */
export function capacite(p: Partie, b: Bien): number {
  const type = BIENS[b].garde === 'frais' ? 'frigo' : 'depot'
  return E.RESERVE_SALLE[niveauSalle(p) - 1]! + somme(p.batiments.filter((e) => e.type === type && e.niveau).map((e) => E.RESERVE_DEPOT[e.niveau - 1]!))
}
/** Ajoute un bien au stock, dans la limite de la place. Rend ce qui est entré. */
export function ranger(p: Partie, b: Bien, n: number): { partie: Partie; entre: number } {
  const entre = Math.max(0, Math.min(Math.floor(n), capacite(p, b) - enStock(p, b)))
  return { partie: entre ? { ...p, stock: { ...p.stock, [b]: enStock(p, b) + entre } } : p, entre }
}
export const assez = (p: Partie, lots: readonly Lot[]): boolean => lots.every((l) => enStock(p, l.bien) >= l.n)
/** Sort des biens du stock. À n'appeler qu'après `assez`. */
export function sortir(p: Partie, lots: readonly Lot[]): Partie {
  const stock: Stock = { ...p.stock }
  for (const l of lots) { const n = (stock[l.bien] ?? 0) - l.n; if (n > 0) stock[l.bien] = n; else delete stock[l.bien] }
  return { ...p, stock }
}

/** État du village, déduit de ce qui est posé : rien de tout cela n'est gardé, tout se recalcule. */
export interface Village {
  habitants: number
  emplois: number
  /** Part des postes occupés, de 0,25 à 1. */
  main: number
  charme: number
  /** Charme qu'il faudrait pour contenter tout le monde. */
  charmeVoulu: number
  parts: { depart: number; charme: number; services: number; repas: number }
  bonheur: number
  humeur: number
  affluence: number
  /** Bâtiments reliés à la Grande Salle par un chemin. */
  relies: ReadonlySet<number>
  trophees: ReadonlySet<TypeBatiment>
}
function relier(p: Partie): Set<number> {
  const o = occuper(p.batiments), salle = p.batiments.find((b) => b.type === 'salle')!, r = new Set([salle.id]), vu = new Set<number>(), file: number[] = []
  const voir = (c: number) => { if (o[c]) r.add(o[c]!); else if (p.chemins[c] && !vu.has(c)) { vu.add(c); file.push(c) } }
  contour(salle).forEach(voir)
  while (file.length) voisines(file.pop()!).forEach(voir)
  return r
}
export const parcelleDe = (x: number, y: number): number => Math.floor(y / E.PARCELLE) * E.PARCELLES + Math.floor(x / E.PARCELLE)
const entre = (r: { bas: number; haut: number }, k: number) => r.bas + (r.haut - r.bas) * k

const memoire = new WeakMap<Batiment[], { de: Partie; v: Village }>()
export function village(p: Partie): Village {
  const m = memoire.get(p.batiments)
  if (m && m.de.chemins === p.chemins && m.de.nature === p.nature && m.de.parcelles === p.parcelles && m.de.repas === p.repas) return m.v
  const actifs = p.batiments.filter((b) => b.niveau > 0)
  const habitants = E.HABITANTS_SALLE + somme(actifs.filter((b) => b.type === 'maison').map((b) => E.HABITANTS[b.niveau - 1]!))
  const postes = somme(actifs.filter((b) => !b.pause).map((b) => emplois(b.type, b.niveau)))
  const aMoi = new Set(p.parcelles)
  const charme = somme(actifs.map((b) => BATIMENTS[b.type].charme ?? 0)) + somme(Object.values(p.chemins).map((r) => E.REVETEMENTS[r].charme))
    + somme(p.nature.filter((n) => aMoi.has(parcelleDe(n.x, n.y))).map((n) => E.NATURE[n.g].charme))
  const charmeVoulu = Math.max(1, Math.round(habitants * E.BONHEUR.parHabitant)), k = Math.min(1, charme / charmeVoulu)
  const parts = {
    depart: E.BONHEUR.depart, charme: Math.round(E.BONHEUR.charme * k),
    services: Math.min(E.BONHEUR.services, somme(actifs.filter((b) => BATIMENTS[b.type].famille === 'service').map((b) => E.SERVICE[b.niveau - 1]!))), repas: p.repas?.bonus ?? 0,
  }
  const bonheur = Math.min(100, parts.depart + parts.charme + parts.services + parts.repas)
  const v: Village = {
    habitants, emplois: postes, main: postes ? Math.max(E.MAIN_MIN, Math.min(1, habitants / postes)) : 1, charme, charmeVoulu, parts, bonheur,
    humeur: entre(E.HUMEUR, bonheur / 100), affluence: entre(E.AFFLUENCE, k), relies: relier(p), trophees: new Set(actifs.filter((b) => BATIMENTS[b.type].famille === 'trophee').map((b) => b.type)),
  }
  memoire.set(p.batiments, { de: p, v })
  return v
}

/** Vitesse d'un bâtiment par rapport à la normale : bras, humeur, chemin et trophées. */
export function vitesse(p: Partie, b: Batiment): number {
  if (b.pause) return 0
  const v = village(p)
  if (b.type === 'boutique') return v.main * v.affluence * (v.trophees.has('canapedor') ? 1 + E.TROPHEE : 1)
  return v.main * v.humeur * (1 + (v.relies.has(b.id) ? E.RELIE : 0) + (estProducteur(b.type) && v.trophees.has('reveilgeant') ? E.TROPHEE : 0) + (estAtelier(b.type) && v.trophees.has('cafetiere') ? E.TROPHEE : 0))
}
/** Ce que donne un producteur par heure, tout compris. */
export const cadence = (p: Partie, b: Batiment): number => (estProducteur(b.type) && b.niveau ? PRODUCTION[b.type].heure * E.ELAN[b.niveau - 1]! * vitesse(p, b) : 0)
export const contenance = (b: Batiment): number => (estProducteur(b.type) && b.niveau ? Math.round(PRODUCTION[b.type].heure * E.ELAN[b.niveau - 1]! * E.HEURES_PLEIN) : 0)
/** Ce qu'un producteur contient à l'instant présent. */
export function contenu(p: Partie, b: Batiment): number {
  if (!b.plein || !b.niveau) return 0
  return Math.min(Math.max(contenance(b), b.plein.reste), b.plein.reste + (Math.max(0, p.t - b.plein.depuis) * cadence(p, b)) / 3600)
}
export const remplissage = (p: Partie, b: Batiment): number => { const c = contenance(b); return c ? contenu(p, b) / c : 0 }

/** Boutique : unités vendues par heure dans un rayon, puis l'état des rayons à l'instant présent. */
export const debitRayon = (p: Partie, b: Batiment, r: { bien: Bien; prix: 0 | 1 | 2 }): number => (E.DEBIT[b.niveau - 1]! * E.PRIX[r.prix].elan * vitesse(p, b)) / BIENS[r.bien].valeur
export const placesRayon = (b: Batiment, bien: Bien): number => Math.max(1, Math.round((E.DEBIT[Math.max(1, b.niveau) - 1]! * E.HEURES_RAYON) / BIENS[bien].valeur))
export function vendu(p: Partie, b: Batiment): NonNullable<Batiment['vente']> {
  const v = b.vente ?? { depuis: p.t, caisse: 0, rayons: [] }
  if (!b.niveau || p.t <= v.depuis) return v
  const h = (p.t - v.depuis) / 3600
  let caisse = v.caisse
  const rayons = v.rayons.map((r) => {
    if (!r || r.reste <= 0) return r
    const n = Math.min(r.reste, debitRayon(p, b, r) * h)
    caisse += n * BIENS[r.bien].valeur * E.PRIX[r.prix].prix
    return { ...r, reste: r.reste - n }
  })
  return { depuis: p.t, caisse, rayons }
}
/** Dans combien de temps le dernier rayon sera vide ; 0 si tout l'est déjà, `Infinity` si la boutique est arrêtée. */
export function ferme(p: Partie, b: Batiment): number {
  return Math.max(0, ...vendu(p, b).rayons.map((r) => (r && r.reste >= 1 ? (r.reste / debitRayon(p, b, r)) * 3600 : 0)))
}

/**
 * Arrête les comptes à l'instant présent : producteurs et boutiques repartent de ce qu'ils contiennent.
 * À appeler avant tout ce qui change une vitesse. Sinon, le nouveau rythme s'appliquerait au passé.
 */
export function solder(p: Partie): Partie {
  let change = false
  const batiments = p.batiments.map((b) => {
    if (b.plein && b.niveau && b.plein.depuis < p.t) { change = true; return { ...b, plein: { depuis: p.t, reste: contenu(p, b) } } }
    if (b.vente && b.niveau && b.vente.depuis < p.t) { change = true; return { ...b, vente: vendu(p, b) } }
    return b
  })
  return change ? { ...p, batiments } : p
}
