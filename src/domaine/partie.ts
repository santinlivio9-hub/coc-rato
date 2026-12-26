import { BATIMENTS, estAtelier, estPlein, estProducteur, MIENS, niveauMaxDe, type TypeBatiment, type TypeTrophee } from '../catalogue/batiments.ts'
import * as E from '../catalogue/economie.ts'
import { non, oui, payer } from './caisse.ts'
import { approvisionnerQuai, evenement } from './commerce.ts'
import { gagner } from './comptes.ts'
import { regler as reglerCours } from './equipe.ts'
import { contour, libre, taille } from './grille.ts'
import { hasard } from './hasard.ts'
import { nouveauJour, ouvrirJour } from './jour.ts'
import { CAFE } from '../catalogue/saison.ts'
import { bonus, nouvelleSaison } from './saison.ts'
import { avancer, nombre } from './temps.ts'
import { BOBINES } from '../catalogue/garde.ts'
import { filer, nouvelleGarde } from './garde.ts'
import { obstacle, occupation, semer, sousBatiment } from './terrain.ts'
import type { Batiment, Dormeur, Partie, Place, Resultat } from './types.ts'
import { compte, enStock, niveauSalle, solder, sortir, village } from './village.ts'

export const VERSION_PARTIE = 6
export const NOM_DEPART = 'Ratoville'

/** Ce qu'un bâtiment a dans le ventre dès qu'il est bâti. */
const garni = (b: Batiment, t: number, reste = 0): Batiment =>
  estProducteur(b.type) ? { ...b, plein: { depuis: t, reste } } : estAtelier(b.type) ? { ...b, file: b.file ?? [] } : b.type === 'boutique' ? { ...b, vente: b.vente ?? { depuis: t, caisse: 0, rayons: [] } } : b

export function nouvellePartie(horloge: number, graine = 1): Partie {
  let id = 0
  const b = (type: TypeBatiment, x: number, y: number, reste = 0): Batiment => garni({ id: ++id, type, x, y, niveau: 1 }, 0, reste)
  // Les fermes démarrent garnies : il y a tout de suite quelque chose à récolter.
  const batiments = [b('salle', 19, 18), b('maison', 16, 15), b('champ', 23, 14, 40), b('etable', 25, 18, 30), b('bar', 19, 24), b('boutique', 14, 18)]
  const chemins: Partie['chemins'] = {}
  for (const c of contour(batiments[0]!)) chemins[c] = 1
  for (const [x, y] of [[18, 17], [23, 17], [18, 22], [23, 22], [17, 17], [17, 19], [24, 19], [20, 23], [E.ROUTE, 14], [E.ROUTE, 15], [E.ROUTE, 16]] as const) chemins[y * E.TAILLE + x] = 1
  const p: Partie = {
    version: VERSION_PARTIE, nom: NOM_DEPART, t: 0, horloge, suivant: id + 1, naissance: graine, graine, pieces: E.DEPART.pieces, medailles: E.DEPART.medailles, stock: { ...E.DEPART.stock },
    batiments, chemins, parcelles: [...E.PARCELLES_DEPART], nature: semer(graine, batiments).filter((n) => !chemins[n.y * E.TAILLE + n.x]), repas: null, dernierPlat: null, quai: [], dormeurs: { liste: [], prochain: 60 },
    tuto: 0, missions: [], trophees: [], equipe: {}, modele: {}, aides: {}, niveaux: {}, cours: null, repos: {}, campagne: {}, voisins: {}, succes: [],
    compteurs: { recoltes: 0, fabriques: 0, ventes: 0, commandes: 0, marche: 0, gagne: 0, raids: 0, victoires: 0, troisDisques: 0, butin: 0, detruits: 0, pouvoirs: 0, reveils: 0, degages: 0, repas: 0, ameliorations: 0, garnis: 0, seances: 0 },
    comptes: [], garde: nouvelleGarde(), jour: nouveauJour(), saison: nouvelleSaison(), cafes: 0, sacs: { toile: 0, cuir: 0, or: 0 }, tires: 0, rang: 1, etage: 0, etoiles: 0, jourVictoire: '',
  }
  return ouvrirJour(p)
}

/* Lecture */
/** Nombre permis. Un trophée ne se pose qu'une fois gagné. */
export const permis = (p: Partie, t: TypeBatiment): number => (BATIMENTS[t].famille === 'trophee' ? (p.trophees.includes(t as TypeTrophee) ? 1 : 0) : BATIMENTS[t].nombre[niveauSalle(p) - 1]!)
/** Grande Salle qu'il faut pour en poser un de plus, ou `null` si c'est le maximum. */
export const prochaineSalle = (p: Partie, t: TypeBatiment): number | null => { const n = compte(p, t), i = BATIMENTS[t].nombre.findIndex((k) => k > n); return i < 0 ? null : i + 1 }
export const ouvriers = (p: Partie): number => E.OUVRIERS[niveauSalle(p) - 1]!
export const ouvriersLibres = (p: Partie): number => ouvriers(p) - p.batiments.filter((b) => b.chantier).length
export const niveauMax = (p: Partie, b: Batiment): number => (b.type === 'salle' ? E.NIVEAU_MAX : BATIMENTS[b.type].famille === 'service' ? (niveauSalle(p) >= E.NIVEAU_MAX ? niveauMaxDe(b.type) : Math.min(niveauMaxDe(b.type), Math.max(1, niveauSalle(p) - BATIMENTS[b.type].nombre.findIndex((n) => n > 0)))) : Math.min(niveauMaxDe(b.type), niveauSalle(p)))
export interface Cout { pieces: number; bois: number; fonte: number; medailles: number }
export function prix(t: TypeBatiment, niveau: number): Cout {
  const f = BATIMENTS[t], i = niveau - 1, n = f.cout[i] ?? 0
  return { pieces: f.medailles ? 0 : n, medailles: f.medailles ? n : 0, bois: f.bois[i] ?? 0, fonte: f.fonte[i] ?? 0 }
}
/** Durée d'un chantier lancé maintenant, événement du jour compris. */
export const tempsChantier = (p: Partie, t: TypeBatiment, niveau: number): number => Math.round((BATIMENTS[t].duree[niveau - 1] ?? 0) * (evenement(p).chantier ?? 1) * bonus(p, 'chantier'))
/** Un café pour tout le monde : chaque chantier en cours avance d'une heure. */
export function boireCafe(p: Partie): Resultat {
  if (p.cafes < 1) return non('Plus de café. La saison en offre.')
  if (!p.batiments.some((b) => b.chantier)) return non('Personne ne travaille : le café refroidirait.')
  return oui({ ...p, cafes: p.cafes - 1, batiments: p.batiments.map((b) => (b.chantier ? { ...b, chantier: { ...b.chantier, fin: Math.max(p.t, b.chantier.fin - CAFE.secondes) } } : b)) })
}
export const medaillesPour = (secondes: number): number => Math.max(1, Math.ceil(secondes / 60 / E.MINUTES_PAR_MEDAILLE))
/** Ce qui manque pour payer, dit en clair, ou `null`. */
export function manque(p: Partie, c: Cout): string | null {
  const l: string[] = [], plus = (n: number, un: string, x = '') => { if (n > 0) l.push(`${nombre(Math.ceil(n))} ${un}${Math.ceil(n) > 1 ? x : ''}`) }
  plus(c.pieces - p.pieces, 'pièce', 's'); plus(c.medailles - p.medailles, 'médaille', 's'); plus(c.bois - enStock(p, 'bois'), 'bois'); plus(c.fonte - enStock(p, 'fonte'), 'fonte')
  return l.length ? `Il manque ${l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0]}.` : null
}
function regler(p: Partie, c: Cout): Resultat {
  const m = manque(p, c)
  if (m) return non(m)
  const q = sortir({ ...p, pieces: p.pieces - c.pieces, medailles: p.medailles - c.medailles }, [{ bien: 'bois', n: c.bois }, { bien: 'fonte', n: c.fonte }].filter((l) => l.n > 0) as Parameters<typeof sortir>[1])
  return oui(q)
}

/* Temps */
/** Fin d'un chantier : un niveau de plus, et le bâtiment se met au travail. */
const aboutir = (b: Batiment, t: number): Batiment => { const { chantier: _, ...reste } = b; const n = { ...reste, niveau: b.niveau + 1 }; return b.niveau ? n : garni(n, t) }
/**
 * Amène la partie à l'heure donnée. Tout ce qui change une vitesse (fin de chantier, fin de repas) est traité
 * dans l'ordre, chacun à son heure : une absence de dix heures donne le même résultat que dix heures passées à regarder.
 */
export function mettreAJour(p: Partie, horloge: number): Partie {
  let q = avancer(p, horloge), bobines = 0
  const but = q.t
  for (;;) {
    const fins = q.batiments.flatMap((b) => (b.chantier && b.chantier.fin <= but ? [b.chantier.fin] : []))
    if (q.repas && q.repas.fin <= but) fins.push(q.repas.fin)
    if (!fins.length) break
    const t = Math.min(...fins)
    q = solder({ ...q, t })
    for (const b of q.batiments) if (b.chantier && b.chantier.fin <= t) bobines += BOBINES.chantier * (b.niveau + 1)
    q = { ...q, repas: q.repas && q.repas.fin <= t ? null : q.repas, batiments: q.batiments.some((b) => b.chantier && b.chantier.fin <= t) ? q.batiments.map((b) => (b.chantier && b.chantier.fin <= t ? aboutir(b, t) : b)) : q.batiments }
  }
  return ouvrirJour(dormir(approvisionnerQuai(reglerCours(filer({ ...q, t: but }, bobines)))))
}
/** Des flemmards viennent dormir au village, un par un, trois au plus. */
function dormir(p: Partie): Partie {
  let q = p
  while (q.dormeurs.prochain <= q.t) {
    const h = hasard(q.naissance * 53 + q.suivant * 997), attente = h.entier(...E.DORMEURS.attente)
    const plusTard = (): Partie => ({ ...q, dormeurs: { ...q.dormeurs, prochain: q.dormeurs.prochain + attente } })
    if (q.dormeurs.liste.length >= E.DORMEURS.max) { q = plusTard(); continue }
    const o = occupation(q), pris = new Set(q.dormeurs.liste.map((d) => d.y * E.TAILLE + d.x)), libres: number[] = []
    o.forEach((v, c) => { if (!v && !q.chemins[c] && !pris.has(c)) libres.push(c) })
    if (!libres.length) { q = plusTard(); continue }
    const c = h.choix(libres), d: Dormeur = { id: q.suivant, x: c % E.TAILLE, y: Math.floor(c / E.TAILLE), g: h.choix(['canape', 'couette', 'reveil'] as const) }
    q = { ...q, suivant: q.suivant + 1, dormeurs: { liste: [...q.dormeurs.liste, d], prochain: q.dormeurs.prochain + attente } }
  }
  return q
}
export const gainReveil = (p: Partie): number => Math.round(E.DORMEURS.pieces[niveauSalle(p) - 1]! * (evenement(p).reveil ?? 1))
export function reveiller(p: Partie, id: number): Resultat {
  if (!p.dormeurs.liste.some((d) => d.id === id)) return non('Il est déjà parti.')
  const q = gagner(p, 'divers', gainReveil(p))
  return oui({ ...q, dormeurs: { ...q.dormeurs, liste: q.dormeurs.liste.filter((d) => d.id !== id) }, compteurs: { ...q.compteurs, reveils: q.compteurs.reveils + 1 } })
}

/* Construire */
export function construire(p: Partie, type: TypeBatiment, x: number, y: number): Resultat {
  if (compte(p, type) >= permis(p, type)) return non(BATIMENTS[type].famille === 'trophee' ? 'Ce trophée se gagne chez La Flemme.' : prochaineSalle(p, type) ? `Il faut la Grande Salle ${prochaineSalle(p, type)}.` : 'Tu les as déjà tous.')
  const o = obstacle(p, type, x, y)
  if (o) return non(o)
  if (estPlein(type) && ouvriersLibres(p) < 1) return non('Tous les ouvriers sont occupés.')
  const r = regler(p, prix(type, 1))
  if (!r.ok) return r
  const q = solder(r.partie), duree = tempsChantier(p, type, 1), b: Batiment = estPlein(type) ? { id: p.suivant, type, x, y, niveau: 0, chantier: { fin: p.t + duree, duree } } : { id: p.suivant, type, x, y, niveau: 1 }
  return oui(installer({ ...q, suivant: p.suivant + 1, batiments: [...q.batiments, b] }, b))
}
/** Ce qui était au sol sous un bâtiment s'en va : chemins et dormeurs. */
function installer(p: Partie, b: Batiment): Partie {
  const n = taille(b.type), dessous = (d: Dormeur) => d.x >= b.x && d.y >= b.y && d.x < b.x + n && d.y < b.y + n
  return { ...p, chemins: sousBatiment(p.chemins, b), dormeurs: p.dormeurs.liste.some(dessous) ? { ...p.dormeurs, liste: p.dormeurs.liste.filter((d) => !dessous(d)) } : p.dormeurs }
}
/** Conditions pour agrandir la Grande Salle : des habitants et des commandes livrées. */
export function besoins(p: Partie): { nom: string; a: number; but: number }[] {
  const n = niveauSalle(p)
  if (n >= E.NIVEAU_MAX) return []
  return [{ nom: 'Habitants', a: village(p).habitants, but: E.BESOIN_HABITANTS[n]! }, { nom: 'Commandes livrées', a: p.compteurs.commandes, but: E.BESOIN_COMMANDES[n]! }]
}
export function peutAmeliorer(p: Partie, b: Batiment): string | null {
  if (b.chantier) return 'Déjà en chantier.'
  if (b.niveau >= niveauMaxDe(b.type)) return 'Niveau maximum.'
  if (b.niveau >= niveauMax(p, b)) return `Il faut la Grande Salle ${niveauSalle(p) + 1}.`
  if (b.type === 'salle') { const m = besoins(p).find((e) => e.a < e.but); if (m) return `${m.nom} : ${nombre(m.a)} sur ${nombre(m.but)}.` }
  return null
}
export function ameliorer(p: Partie, id: number): Resultat {
  const b = p.batiments.find((e) => e.id === id)
  if (!b) return non('Bâtiment introuvable.')
  const bloque = peutAmeliorer(p, b)
  if (bloque) return non(bloque)
  if (ouvriersLibres(p) < 1) return non('Tous les ouvriers sont occupés.')
  const r = regler(p, prix(b.type, b.niveau + 1))
  if (!r.ok) return r
  const duree = tempsChantier(p, b.type, b.niveau + 1), q = r.partie
  return oui({ ...q, batiments: q.batiments.map((e) => (e.id === id ? { ...e, chantier: { fin: p.t + duree, duree } } : e)), compteurs: { ...q.compteurs, ameliorations: q.compteurs.ameliorations + 1 } })
}
export function terminer(p: Partie, id: number): Resultat {
  const b = p.batiments.find((e) => e.id === id)
  if (!b?.chantier) return non('Aucun chantier ici.')
  const r = payer(p, 'medailles', medaillesPour(b.chantier.fin - p.t))
  if (!r.ok) return r
  const q = solder(r.partie)
  return oui(mettreAJour({ ...q, batiments: q.batiments.map((e) => (e.id === id ? { ...e, chantier: { ...e.chantier!, fin: q.t } } : e)) }, q.horloge))
}
/** Retire un décor (la moitié du prix revient) ou un trophée (il attend dans la réserve). */
export function enlever(p: Partie, id: number): Resultat {
  const b = p.batiments.find((e) => e.id === id)
  if (!b || estPlein(b.type)) return non('Seuls les décors se retirent.')
  const c = prix(b.type, 1), q = solder(p), r = gagner({ ...q, medailles: q.medailles + Math.floor(c.medailles / 2) }, 'divers', Math.floor(c.pieces / 2))
  return oui({ ...r, batiments: r.batiments.filter((e) => e.id !== id) })
}

/* Aménager */
export function placementValable(p: Partie, places: readonly Place[]): boolean {
  const m = new Map(places.map((q) => [q.id, q])), o = occupation({ ...p, batiments: [] })
  for (const b of p.batiments) {
    const q = m.get(b.id) ?? b
    if (!libre(o, b.type, q.x, q.y)) return false
    const n = taille(b.type)
    for (let y = q.y; y < q.y + n; y++) for (let x = q.x; x < q.x + n; x++) o[y * E.TAILLE + x] = b.id
  }
  return true
}
export function deplacer(p0: Partie, places: readonly Place[]): Resultat {
  if (!placementValable(p0, places)) return non('La place est prise.')
  const p = solder(p0), m = new Map(places.map((q) => [q.id, q]))
  let q: Partie = { ...p, batiments: p.batiments.map((b) => { const e = m.get(b.id); return e ? { ...b, x: e.x, y: e.y } : b }) }
  for (const b of q.batiments) if (m.has(b.id)) q = installer(q, b)
  return oui(q)
}

/** Ce qu'il reste à bâtir ou à améliorer à ce niveau de Grande Salle. Sert aux conseils et à la simulation. */
export interface Achat { type: TypeBatiment; id?: number; niveau: number; cout: Cout; duree: number }
export function achatsPossibles(p: Partie): Achat[] {
  const r: Achat[] = []
  for (const type of MIENS) {
    if (!estPlein(type)) continue
    if (compte(p, type) < permis(p, type)) r.push({ type, niveau: 1, cout: prix(type, 1), duree: tempsChantier(p, type, 1) })
    for (const b of p.batiments) if (b.type === type && !peutAmeliorer(p, b)) r.push({ type, id: b.id, niveau: b.niveau + 1, cout: prix(type, b.niveau + 1), duree: tempsChantier(p, type, b.niveau + 1) })
  }
  return r
}
/** Tous les bâtiments, chacun à son niveau le plus haut. */
export const toutFini = (p: Partie): boolean => MIENS.every((t) => !estPlein(t) || (compte(p, t) >= BATIMENTS[t].nombre.at(-1)! && p.batiments.every((b) => b.type !== t || (b.niveau >= niveauMaxDe(t) && !b.chantier))))
