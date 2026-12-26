import { BATIMENTS, estAtelier, estProducteur, PRODUCTION } from '../catalogue/batiments.ts'
import { BIENS, du, estMatiere, RECETTES, recettesDe, TOUS_BIENS, type Bien, type Produit } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { non, oui, payer } from './caisse.ts'
import { promis } from './commerce.ts'
import { gagner } from './comptes.ts'
import type { Batiment, Fournee, Lot, Partie, Resultat, Stock } from './types.ts'
import { contenu, enStock, placesRayon, ranger, solder, sortir, vendu, vitesse } from './village.ts'

const trouver = (p: Partie, id: number) => p.batiments.find((b) => b.id === id)
const poser = (p: Partie, id: number, f: (b: Batiment) => Batiment): Partie => ({ ...p, batiments: p.batiments.map((b) => (b.id === id ? f(b) : b)) })

/* Récolte */
export interface Recolte { partie: Partie; lots: Stock; pieces: number; /** Resté sur place, faute de place en réserve. */ bloque: Bien[] }
export const pretes = (p: Partie, b: Batiment): Fournee[] => (b.file ?? []).filter((f) => f.fin <= p.t)
/** Ramasse un bâtiment, ou tout le village sans `id` : récoltes, fournées finies et caisses. */
export function ramasser(p: Partie, qui?: number | ((b: Batiment) => boolean)): Recolte {
  let q = p, pieces = 0, recoltes = 0, fabriques = 0
  const lots: Stock = {}, bloque = new Set<Bien>()
  const prendre = (bien: Bien, n: number) => { const r = ranger(q, bien, n); q = r.partie; if (r.entre) lots[bien] = (lots[bien] ?? 0) + r.entre; if (r.entre < Math.floor(n)) bloque.add(bien); return r.entre }
  const batiments = p.batiments.map((b) => {
    if (typeof qui === 'number' ? b.id !== qui : qui && !qui(b)) return b
    if (b.plein && estProducteur(b.type)) {
      const c = contenu(p, b), pris = c >= 1 ? prendre(PRODUCTION[b.type].bien, c) : 0
      if (!pris) return b
      recoltes += pris
      return { ...b, plein: { depuis: p.t, reste: c - pris } }
    }
    if (b.file?.length) {
      const file: Fournee[] = []
      let sortis = 0
      for (const f of b.file) {
        const pris = f.fin <= p.t ? prendre(f.recette, f.n) : 0
        sortis += pris
        if (pris < f.n) file.push(pris ? { ...f, n: f.n - pris } : f)
      }
      fabriques += sortis
      return sortis ? { ...b, file } : b
    }
    if (b.vente) {
      const v = vendu(p, b), n = Math.floor(v.caisse)
      if (n < 1) return b
      pieces += n
      return { ...b, vente: { ...v, caisse: v.caisse - n } }
    }
    return b
  })
  if (!pieces && !Object.keys(lots).length) return { partie: p, lots, pieces: 0, bloque: [...bloque] }
  q = { ...q, batiments, compteurs: { ...q.compteurs, recoltes: q.compteurs.recoltes + recoltes, fabriques: q.compteurs.fabriques + fabriques, ventes: q.compteurs.ventes + pieces } }
  return { partie: gagner(q, 'boutique', pieces), lots, pieces, bloque: [...bloque] }
}
/** Y a-t-il quelque chose à ramasser ici ? Rend le bien à montrer, ou les pièces. */
export function aRamasser(p: Partie, b: Batiment): { bien: Bien | 'pieces'; n: number; plein: boolean } | null {
  if (!b.niveau) return null
  if (b.plein && estProducteur(b.type)) {
    const c = contenu(p, b), max = PRODUCTION[b.type].heure * E.ELAN[b.niveau - 1]! * E.HEURES_PLEIN
    return c >= Math.min(8, max * 0.05) ? { bien: PRODUCTION[b.type].bien, n: Math.floor(c), plein: c >= max * 0.99 } : null
  }
  const f = pretes(p, b)[0]
  if (f) return { bien: f.recette, n: pretes(p, b).filter((e) => e.recette === f.recette).reduce((s, e) => s + e.n, 0), plein: false }
  if (b.vente) { const n = Math.floor(vendu(p, b).caisse); return n >= E.DEBIT[b.niveau - 1]! * 0.05 ? { bien: 'pieces', n, plein: false } : null }
  return null
}

/* Ateliers */
export const fourneeMax = (b: Batiment): number => E.FOURNEE[Math.max(1, b.niveau) - 1]!
export const placesAtelier = (b: Batiment): number => E.PLACES_ATELIER[Math.max(1, b.niveau) - 1]!
export const ingredients = (r: Produit, n: number): Lot[] => (Object.entries(RECETTES[r].pour) as [Bien, number][]).map(([bien, k]) => ({ bien, n: k * n }))
/** Combien le stock permet d'en fabriquer, dans la limite d'une fournée. */
export const possibles = (p: Partie, b: Batiment, r: Produit): number => Math.min(fourneeMax(b), ...ingredients(r, 1).map((l) => Math.floor(enStock(p, l.bien) / l.n)))
export const dureeFournee = (p: Partie, b: Batiment, r: Produit, n: number): number => Math.max(5, (n * BIENS[r].valeur * 3600) / (E.RYTHME_ATELIER[Math.max(1, b.niveau) - 1]! * vitesse(p, b)))
export function fabriquer(p: Partie, id: number, r: Produit, n: number): Resultat {
  const b = trouver(p, id)
  if (!b || !estAtelier(b.type) || RECETTES[r].atelier !== b.type) return non('Cet atelier ne fait pas ça.')
  if (!b.niveau) return non('L’atelier n’est pas encore bâti.')
  if (b.pause) return non('L’atelier est à l’arrêt.')
  if (b.niveau < RECETTES[r].niveau) return non(`Il faut ${BATIMENTS[b.type].le} niveau ${RECETTES[r].niveau}.`)
  if ((b.file?.length ?? 0) >= placesAtelier(b)) return non(pretes(p, b).length ? 'Ramasse d’abord ce qui est prêt.' : 'Toutes les places sont prises.')
  const k = Math.min(Math.floor(n), possibles(p, b, r))
  if (k < 1) return non(`Il manque ${du(ingredients(r, 1).find((l) => enStock(p, l.bien) < l.n)!.bien)}.`)
  const duree = dureeFournee(p, b, r, k), debut = Math.max(p.t, b.file?.at(-1)?.fin ?? 0)
  return oui(poser(sortir(p, ingredients(r, k)), id, (e) => ({ ...e, file: [...(e.file ?? []), { recette: r, n: k, fin: debut + duree, duree }] })))
}
/** Annule une fournée pas encore finie : les ingrédients reviennent, les suivantes avancent. */
export function annuler(p: Partie, id: number, i: number): Resultat {
  const f = trouver(p, id)?.file?.[i]
  if (!f || f.fin <= p.t) return non('Trop tard, c’est prêt.')
  let q = p
  for (const l of ingredients(f.recette, f.n)) q = { ...q, stock: { ...q.stock, [l.bien]: enStock(q, l.bien) + l.n } }
  const gagne = Math.min(f.duree, f.fin - p.t)
  return oui(poser(q, id, (b) => ({ ...b, file: b.file!.flatMap((e, k) => (k === i ? [] : [k > i ? { ...e, fin: e.fin - gagne } : e])) })))
}
/** Termine tout de suite la fournée en cours, contre des médailles. */
export function presser(p: Partie, id: number): Resultat {
  const b = trouver(p, id), i = b?.file?.findIndex((f) => f.fin > p.t) ?? -1, f = b?.file?.[i]
  if (!b || !f) return non('Rien en cours ici.')
  const reste = f.fin - p.t, q = payer(p, 'medailles', Math.max(1, Math.ceil(reste / 60 / E.MINUTES_PAR_MEDAILLE)))
  return q.ok ? oui(poser(q.partie, id, (e) => ({ ...e, file: e.file!.map((g, k) => (k >= i ? { ...g, fin: g.fin - reste } : g)) }))) : q
}
/** Meilleure recette à lancer ici avec ce qu'il y a en stock : d'abord ce que les commandes attendent, puis ce qui rapporte le plus. */
export function conseil(p: Partie, b: Batiment): Produit | null {
  if (!estAtelier(b.type)) return null
  const l = recettesDe(b.type).filter((r) => RECETTES[r].niveau <= b.niveau && possibles(p, b, r) > 0)
  const enRoute = (r: Produit) => (b.file ?? []).reduce((s, f) => s + (f.recette === r ? f.n : 0), 0), attendu = (r: Produit) => promis(p, r) > enStock(p, r) + enRoute(r)
  return l.sort((x, y) => Number(attendu(y)) - Number(attendu(x)) || possibles(p, b, y) * BIENS[y].valeur - possibles(p, b, x) * BIENS[x].valeur)[0] ?? null
}

/* Boutique */
export const rayonsDe = (b: Batiment): number => E.RAYONS[Math.max(1, b.niveau) - 1]!
/** Remplit un rayon. L'ancien contenu, s'il change, retourne au stock. */
export function garnir(p0: Partie, id: number, i: number, bien: Bien, n = Infinity): Resultat {
  const p = solder(p0), b = trouver(p, id)
  if (!b?.vente || !b.niveau || i < 0 || i >= rayonsDe(b)) return non('Ce rayon n’existe pas.')
  const avant = b.vente.rayons[i] ?? null, meme = avant?.bien === bien
  let q = p
  if (avant && !meme) q = { ...q, stock: { ...q.stock, [avant.bien]: enStock(q, avant.bien) + Math.floor(avant.reste) } }
  const k = Math.min(n, enStock(q, bien), Math.ceil(placesRayon(b, bien) - (meme ? avant!.reste : 0)))
  if (k < 1) return non(enStock(q, bien) ? 'Ce rayon est déjà plein.' : `Plus de ${BIENS[bien].plusieurs} en stock.`)
  q = sortir(q, [{ bien, n: k }])
  const rayons = Array.from({ length: rayonsDe(b) }, (_, j) => (j === i ? { bien, reste: (meme ? avant!.reste : 0) + k, prix: avant?.prix ?? 1 } : b.vente!.rayons[j] ?? null))
  return oui({ ...poser(q, id, (e) => ({ ...e, vente: { ...e.vente!, rayons } })), compteurs: { ...q.compteurs, garnis: q.compteurs.garnis + k } })
}
export function vider(p0: Partie, id: number, i: number): Resultat {
  const p = solder(p0), r = trouver(p, id)?.vente?.rayons[i]
  if (!r) return non('Ce rayon est vide.')
  return oui(poser({ ...p, stock: { ...p.stock, [r.bien]: enStock(p, r.bien) + Math.floor(r.reste) } }, id, (b) => ({ ...b, vente: { ...b.vente!, rayons: b.vente!.rayons.map((e, k) => (k === i ? null : e)) } })))
}
export function etiqueter(p0: Partie, id: number, i: number, prix: 0 | 1 | 2): Resultat {
  const p = solder(p0), r = trouver(p, id)?.vente?.rayons[i]
  if (!r) return non('Ce rayon est vide.')
  return oui(poser(p, id, (b) => ({ ...b, vente: { ...b.vente!, rayons: b.vente!.rayons.map((e, k) => (k === i && e ? { ...e, prix } : e)) } })))
}
/** Complète tous les rayons sans toucher à ce que les commandes attendent : ce qui s'y vend déjà, puis ce qui rapporte le plus. */
export function toutGarnir(p: Partie, id: number): Resultat {
  const b = trouver(p, id)
  if (!b?.vente) return non('Ce n’est pas une boutique.')
  let q = p
  const dispo = (e: Bien) => Math.max(0, enStock(q, e) - promis(q, e)), vides: number[] = []
  for (let i = 0; i < rayonsDe(b); i++) {
    const r = vendu(q, trouver(q, id)!).rayons[i]
    if (r && (r.reste >= 1 || dispo(r.bien) >= 1)) { const s = garnir(q, id, i, r.bien, dispo(r.bien)); if (s.ok) q = s.partie } else vides.push(i)
  }
  for (const i of vides) {
    const pris = new Set(trouver(q, id)!.vente!.rayons.map((r, k) => (k !== i && r ? r.bien : null)))
    // Une matière ne passe en rayon que s'il n'y a rien de fabriqué : les ateliers en font plus d'argent.
    const vaut = (e: Bien) => Math.min(dispo(e), placesRayon(b, e)) * BIENS[e].valeur * (estMatiere(e) ? 0.05 : 1)
    const bien = TOUS_BIENS.filter((e) => !pris.has(e) && dispo(e) >= 1 && e !== 'bois' && e !== 'fonte').sort((x, y) => vaut(y) - vaut(x))[0]
    if (bien) { const s = garnir(q, id, i, bien, dispo(bien)); if (s.ok) q = s.partie }
  }
  return q === p ? non('Rien de plus à mettre en rayon.') : oui(q)
}
/** Arrête ou relance un bâtiment : ses bras vont travailler ailleurs. */
export function arreter(p0: Partie, id: number): Resultat {
  const p = solder(p0), b = trouver(p, id)
  if (!b || (!estProducteur(b.type) && !estAtelier(b.type) && b.type !== 'boutique')) return non('Celui-là ne s’arrête pas.')
  if (!b.pause && b.file?.some((f) => f.fin > p.t)) return non('Une fournée est en cours.')
  return oui(poser(p, id, (e) => { const { pause, ...reste } = e; return pause ? reste : { ...reste, pause: true } }))
}
