import { useSyncExternalStore } from 'react'
import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { charger, enregistrer, remplacer, toutEffacer } from '../db/base.ts'
import { mettreAJour, nouvellePartie } from '../domaine/partie.ts'
import type { Partie, Resultat } from '../domaine/types.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { jouer } from '../ui/son.ts'

import { ouvrirGarde, rangerVetements } from './garde.ts'

/** La partie en cours, en mémoire. Elle s'enregistre toute seule : une seconde après un changement, et en quittant l'appli. */
let partie: Partie | null = null
let etat: 'charge' | 'pret' | 'panne' = 'charge'
let minuterie: ReturnType<typeof setTimeout> | undefined
let echec = false
/** Ce qui s'est passé pendant l'absence : montré une fois, au retour. */
export interface Absence { duree: number; finis: { type: TypeBatiment; niveau: number }[] }
let absence: Absence | null = null
const suivis = new Set<() => void>()
const dire = () => suivis.forEach((f) => f())
const suivre = (f: () => void) => { suivis.add(f); return () => void suivis.delete(f) }

export const lire = (): Partie => partie!
export const useEtat = () => useSyncExternalStore(suivre, () => etat)
export const usePartie = (): Partie => useSyncExternalStore(suivre, lire)

export const useAbsence = (): Absence | null => useSyncExternalStore(suivre, () => absence)
export const oublierAbsence = (): void => { absence = null; dire() }
/** Chantiers finis entre deux états de la partie. */
const finis = (a: Partie, b: Partie): Absence['finis'] => a.batiments.flatMap((e) => { const n = e.chantier && b.batiments.find((q) => q.id === e.id); return n && n.niveau > e.niveau ? [{ type: n.type, niveau: n.niveau }] : [] })
/** Reprend une partie laissée de côté : le village a continué sans nous. */
function revenir(p: Partie, t: number): Partie {
  const duree = Math.max(0, (t - p.horloge) / 1000), q = mettreAJour(p, t)
  if (duree > 1800) absence = { duree, finis: finis(p, q) }
  return q
}

export async function sauver(): Promise<void> {
  clearTimeout(minuterie); minuterie = undefined
  if (!partie || etat !== 'pret') return
  try { await enregistrer(partie); echec = false } catch { if (!echec) annoncer('La sauvegarde n’a pas pu s’écrire. Libère de la place sur le téléphone.'); echec = true }
}
export function poser(p: Partie, attente = 900): void {
  if (p === partie) return
  partie = p
  minuterie ??= setTimeout(() => void sauver(), attente)
  dire()
}
/** Fait avancer le temps. N'enregistre pas : rien n'est perdu, tout se recalcule. */
export function tic(): void {
  if (!partie || document.hidden) return
  const t = Date.now(), long = t - partie.horloge > 1_800_000, p = long ? revenir(partie, t) : mettreAJour(partie, t)
  const l = long ? [] : finis(partie, p), change = long || l.length > 0 || p.cours !== partie.cours
  partie = p
  if (l.length) annoncer(`${l.map((e) => `${BATIMENTS[e.type].nom} niveau ${e.niveau}`).join(', ')} : chantier fini.`)
  if (change) { jouer('fini'); minuterie ??= setTimeout(() => void sauver(), 200) }
  dire()
}
/** Applique une règle du jeu. Un refus se dit, avec sa raison. */
export function agir(f: (p: Partie) => Resultat, son: Parameters<typeof jouer>[0] = 'valide'): boolean {
  const r = f(mettreAJour(partie!, Date.now()))
  if (!r.ok) { annoncer(r.raison); jouer('refus'); return false }
  poser(r.partie)
  jouer(son)
  return true
}

export async function demarrer(): Promise<void> {
  try {
    const { partie: p, abimee } = await charger(), t = Date.now()
    partie = p ? revenir(p, t) : nouvellePartie(t, Math.floor(Math.random() * 1e9) + 1)
    await ouvrirGarde(partie).catch(() => undefined)
    etat = 'pret'
    if (abimee) annoncer(p ? 'La dernière sauvegarde était illisible : celle de la veille est reprise.' : 'La sauvegarde était illisible.')
    minuterie = setTimeout(() => void sauver(), 200)
    void navigator.storage?.persist?.()
  } catch {
    // Navigation privée ou stockage refusé : on joue quand même, et on le dit.
    partie = nouvellePartie(Date.now(), 1); etat = 'pret'
    annoncer('Ce navigateur refuse la sauvegarde : la partie sera perdue en fermant.')
  }
  dire()
  setInterval(tic, 1000)
  setTimeout(() => void rangerVetements(), 20_000)
  document.addEventListener('visibilitychange', () => { if (document.hidden) void sauver(); else tic() })
  addEventListener('pagehide', () => void sauver())
}
export async function importerPartie(p: Partie): Promise<void> { await remplacer(p); partie = mettreAJour(p, Date.now()); dire() }
export async function recommencer(): Promise<void> { await toutEffacer(); partie = nouvellePartie(Date.now(), Math.floor(Math.random() * 1e9) + 1); await sauver(); dire() }
