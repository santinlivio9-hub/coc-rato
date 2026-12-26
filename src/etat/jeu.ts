import { useSyncExternalStore } from 'react'
import { charger, enregistrer, remplacer, toutEffacer } from '../db/base.ts'
import { mettreAJour, nouvellePartie } from '../domaine/partie.ts'
import type { Partie, Resultat } from '../domaine/types.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { jouer } from '../ui/son.ts'

/** La partie en cours, en mémoire. Elle s'enregistre toute seule : une seconde après un changement, et en quittant l'appli. */
let partie: Partie | null = null
let etat: 'charge' | 'pret' | 'panne' = 'charge'
let minuterie: ReturnType<typeof setTimeout> | undefined
let echec = false
/** Absence avant ce lancement, en secondes : sert au retour (« pendant ton absence »). */
export let absence = 0
const suivis = new Set<() => void>()
const dire = () => suivis.forEach((f) => f())
const suivre = (f: () => void) => { suivis.add(f); return () => void suivis.delete(f) }

export const lire = (): Partie => partie!
export const useEtat = () => useSyncExternalStore(suivre, () => etat)
export const usePartie = (): Partie => useSyncExternalStore(suivre, lire)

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
  const p = mettreAJour(partie, Date.now())
  const change = p.batiments !== partie.batiments || p.cours !== partie.cours
  partie = p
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
    absence = p ? Math.max(0, (t - p.horloge) / 1000) : 0
    partie = p ? mettreAJour(p, t) : nouvellePartie(t, Math.floor(Math.random() * 1e9) + 1)
    etat = 'pret'
    if (abimee) annoncer(p ? 'La dernière sauvegarde était illisible : celle de la veille est reprise.' : 'La sauvegarde était illisible.')
    void navigator.storage?.persist?.()
  } catch {
    // Navigation privée ou stockage refusé : on joue quand même, et on le dit.
    partie = nouvellePartie(Date.now(), 1); etat = 'pret'
    annoncer('Ce navigateur refuse la sauvegarde : la partie sera perdue en fermant.')
  }
  dire()
  setInterval(tic, 1000)
  document.addEventListener('visibilitychange', () => { if (document.hidden) void sauver(); else tic() })
  addEventListener('pagehide', () => void sauver())
}
export async function importerPartie(p: Partie): Promise<void> { await remplacer(p); partie = mettreAJour(p, Date.now()); dire() }
export async function recommencer(): Promise<void> { await toutEffacer(); partie = nouvellePartie(Date.now(), Math.floor(Math.random() * 1e9) + 1); await sauver(); dire() }
