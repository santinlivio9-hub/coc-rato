import { BOBINES } from '../catalogue/garde.ts'
import { filer } from './garde.ts'
import { estProducteur, PRODUCTION } from '../catalogue/batiments.ts'
import { BIENS, estMatiere, PRODUITS, RECETTES, TOUS_BIENS, type Bien } from '../catalogue/biens.ts'
import { CLIENTS } from '../catalogue/clients.ts'
import * as E from '../catalogue/economie.ts'
import { bonus } from './saison.ts'
import { EVENEMENTS, type Evenement } from '../catalogue/evenements.ts'
import { non, oui, payer } from './caisse.ts'
import { gagner } from './comptes.ts'
import { hasard, melanger } from './hasard.ts'
import { jourDeJeu, nombre } from './temps.ts'
import type { Commande, Partie, Resultat } from './types.ts'
import { assez, capacite, enStock, niveauDe, niveauSalle, ranger, sortir, village } from './village.ts'

const graineDuJour = (p: Partie, jour: number) => Math.imul(p.naissance, 2654435761) + jour * 40503
/** Événement du jour de jeu : le même toute la journée. Le premier jour est tranquille, il y a déjà assez à découvrir. */
export function evenement(p: Partie): Evenement {
  const j = jourDeJeu(p.t), calme = EVENEMENTS.at(-1)!
  return j ? hasard(graineDuJour(p, j)).choix(EVENEMENTS) : calme
}

/** Biens que le village sait produire en ce moment. */
export function biensPossibles(p: Partie): Bien[] {
  const m = new Set<Bien>(p.batiments.filter((b) => b.niveau && estProducteur(b.type)).map((b) => PRODUCTION[b.type as keyof typeof PRODUCTION].bien))
  for (const r of PRODUITS) if (niveauDe(p, RECETTES[r].atelier) >= RECETTES[r].niveau && (Object.keys(RECETTES[r].pour) as Bien[]).every((i) => m.has(i))) m.add(r)
  return TOUS_BIENS.filter((b) => m.has(b))
}
/** Invente la commande suivante, à la mesure du village. */
function inventer(p: Partie, id: number): Commande | null {
  const h = hasard(p.graine + id * 7919), possibles = biensPossibles(p), produits = possibles.filter((b) => !estMatiere(b)), matieres = possibles.filter(estMatiere)
  if (!possibles.length) return null
  const deja = new Set(p.quai.map((c) => ('id' in c ? c.qui : -1))), qui = melanger(CLIENTS.map((_, i) => i), h).find((i) => !deja.has(i)) ?? 0
  // Deux tiers de choses fabriquées, un tiers de matières ; les matières de chantier restent rares.
  const choix = melanger(produits, h).slice(0, h.entier(1, 2)), brut = melanger(matieres.filter((b) => h() < (b === 'bois' || b === 'fonte' ? 0.35 : 1)), h)
  const lots = [...choix, ...(choix.length < 2 || h() < 0.4 ? brut.slice(0, choix.length ? 1 : 2) : [])].slice(0, 3)
  const biens = lots.length ? lots : possibles.slice(0, 1), total = E.VALEUR_COMMANDE[niveauSalle(p) - 1]! * (0.6 + h() * 0.9)
  const demande = biens.map((bien) => ({ bien, n: Math.max(1, Math.min(Math.round(total / biens.length / BIENS[bien].valeur), Math.floor(capacite(p, bien) / 2))) }))
  const valeur = demande.reduce((s, l) => s + l.n * BIENS[l.bien].valeur, 0)
  return { id, qui, mot: h.entier(0, CLIENTS[qui]!.mots.length - 1), lots: demande, pieces: Math.round(valeur * E.PRIME), medailles: id % 5 === 4 ? 1 + (niveauSalle(p) > 3 ? 1 : 0) : 0 }
}
export const placesQuai = (p: Partie): number => { const n = niveauDe(p, 'quai'); return n ? E.PLACES_QUAI[n - 1]! : 0 }
/** Fait arriver les commandes dont l'heure est passée, et ouvre les places d'un quai agrandi. */
export function approvisionnerQuai(p: Partie): Partie {
  const n = placesQuai(p)
  if (!n || (p.quai.length >= n && p.quai.every((c) => 'id' in c || c.retour > p.t))) return p
  let q: Partie = { ...p, quai: [...p.quai, ...Array.from({ length: Math.max(0, n - p.quai.length) }, () => ({ retour: p.t }))] }
  for (let i = 0; i < q.quai.length; i++) {
    const c = q.quai[i]!
    if ('id' in c || c.retour > q.t) continue
    const neuve = inventer(q, q.suivant)
    if (!neuve) return p
    q = { ...q, suivant: q.suivant + 1, quai: q.quai.map((e, k) => (k === i ? neuve : e)) }
  }
  return q
}
export const commandes = (p: Partie): Commande[] => p.quai.filter((c): c is Commande => 'id' in c)
/** Quantité d'un bien attendue par les commandes en cours. */
export const promis = (p: Partie, b: Bien): number => commandes(p).reduce((s, c) => s + c.lots.reduce((t, l) => t + (l.bien === b ? l.n : 0), 0), 0)
export const pretesALivrer = (p: Partie): number => commandes(p).filter((c) => assez(p, c.lots)).length
export const paieCommande = (p: Partie, c: Commande): number => Math.round(c.pieces * (evenement(p).commande ?? 1) * bonus(p, 'commande') * (village(p).trophees.has('couronne') ? 1 + E.TROPHEE * 2 : 1))
export function livrer(p: Partie, id: number): Resultat {
  const c = commandes(p).find((e) => e.id === id)
  if (!c) return non('Cette commande n’est plus là.')
  const m = c.lots.find((l) => enStock(p, l.bien) < l.n)
  if (m) return non(`Il manque ${nombre(m.n - enStock(p, m.bien))} ${BIENS[m.bien].plusieurs}.`)
  const q = filer(gagner(sortir(p, c.lots), 'commandes', paieCommande(p, c)), BOBINES.commande)
  return oui({ ...q, medailles: q.medailles + c.medailles, quai: q.quai.map((e) => ('id' in e && e.id === id ? { retour: p.t + E.RETOUR.livree } : e)), compteurs: { ...q.compteurs, commandes: q.compteurs.commandes + 1 } })
}
export function refuser(p: Partie, id: number): Resultat {
  if (!commandes(p).some((e) => e.id === id)) return non('Cette commande n’est plus là.')
  return oui({ ...p, quai: p.quai.map((e) => ('id' in e && e.id === id ? { retour: p.t + E.RETOUR.refusee } : e)) })
}

/** Cours du jour d'un bien : part de sa valeur payée au marché. */
export function cours(p: Partie, b: Bien, jour = jourDeJeu(p.t)): number {
  const r = hasard(graineDuJour(p, jour) + TOUS_BIENS.indexOf(b) * 101)()
  return Math.min(1, (E.COURS.bas + (E.COURS.haut - E.COURS.bas) * r + 0.02 * Math.max(0, niveauDe(p, 'marche') - 1)) * (jour === jourDeJeu(p.t) ? evenement(p).marche ?? 1 : 1))
}
export const prixVente = (p: Partie, b: Bien, n: number): number => Math.floor(n * BIENS[b].valeur * cours(p, b))
export const prixAchat = (b: Bien, n: number): number => n * BIENS[b].valeur * E.COURS.achat
export function vendre(p: Partie, b: Bien, n: number): Resultat {
  if (!niveauDe(p, 'marche')) return non('Il faut un marché.')
  const k = Math.min(Math.floor(n), enStock(p, b))
  if (k < 1) return non(`Plus de ${BIENS[b].plusieurs} en stock.`)
  const gain = prixVente(p, b, k), q = gagner(sortir(p, [{ bien: b, n: k }]), 'marche', gain)
  return oui({ ...q, compteurs: { ...q.compteurs, marche: q.compteurs.marche + gain } })
}
export function acheter(p: Partie, b: Bien, n: number): Resultat {
  if (!niveauDe(p, 'marche')) return non('Il faut un marché.')
  if (!estMatiere(b)) return non('Le marché ne vend que des matières.')
  const k = Math.min(Math.floor(n), capacite(p, b) - enStock(p, b))
  if (k < 1) return non('Plus de place en réserve.')
  const q = payer(p, 'pieces', prixAchat(b, k))
  return q.ok ? oui(ranger(q.partie, b, k).partie) : q
}
