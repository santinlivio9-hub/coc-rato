import { useSyncExternalStore } from 'react'
import { ALLURES } from '../catalogue/allures.ts'
import { garderAllure, lireAllures, oublierAllure } from '../db/base.ts'
import { cleDe, lookDe, porteeDe } from '../domaine/garde.ts'
import type { Partie } from '../domaine/types.ts'
import { poserAllure, retirerAllure } from '../rendu/gens.ts'

/** Personnages refaits sur ce téléphone, avec la tenue qu'ils portaient alors. La partie ne garde que la tenue : le reste se refait. */
const faits = new Map<string, { cle: string; url: string }>()
const suivis = new Set<() => void>(), ecoutes = new Set<(nom: string) => void>()
const image = (b: ArrayBuffer): string => URL.createObjectURL(new Blob([b], { type: 'image/webp' }))
function noter(nom: string, cle: string, portrait: ArrayBuffer) { const a = faits.get(nom); if (a) URL.revokeObjectURL(a.url); faits.set(nom, { cle, url: image(portrait) }) }
const dire = (nom: string) => { suivis.forEach((f) => f()); ecoutes.forEach((f) => f(nom)) }

export const usePortrait = (nom: string): string | undefined => useSyncExternalStore((f) => { suivis.add(f); return () => void suivis.delete(f) }, () => faits.get(nom)?.url)
/** Prévient quand quelqu'un a changé de tenue. Rend de quoi arrêter. */
export const surRhabille = (f: (nom: string) => void): (() => void) => { ecoutes.add(f); return () => void ecoutes.delete(f) }

/** Au démarrage : reprend les personnages déjà faits, avant que le village ne se dessine. */
export async function ouvrirGarde(p: Partie): Promise<void> {
  for (const a of await lireAllures()) if (Object.hasOwn(p.garde.portees, a.nom) && a.cle === cleDe(porteeDe(p, a.nom))) { poserAllure(a.nom, a.corps); noter(a.nom, a.cle, a.portrait) }
}
const aRefaire = (p: Partie): string[] => Object.keys(ALLURES).filter((n) => (Object.hasOwn(p.garde.portees, n) ? faits.get(n)?.cle !== cleDe(porteeDe(p, n)) : faits.has(n)))
let travail: Promise<void> | null = null
const rates = new Set<string>()
/** Refait ceux dont la tenue a changé, un par un. Un échec (3D refusée, vêtement introuvable) laisse l'ancienne tenue dans le village. */
export function mettreAuPropre(lire: () => Partie): Promise<void> {
  return travail ??= (async () => {
    for (let l: string[]; (l = aRefaire(lire()).filter((n) => !rates.has(n + cleDe(porteeDe(lire(), n))))).length;) {
      const nom = l[0]!, p = lire(), q = porteeDe(p, nom), cle = cleDe(q), a = ALLURES[nom]!
      if (!Object.hasOwn(p.garde.portees, nom)) { URL.revokeObjectURL(faits.get(nom)!.url); faits.delete(nom); retirerAllure(nom); await oublierAllure(nom).catch(() => undefined); dire(nom); continue }
      try {
        const { coudre } = await import('../rendu/tailleur.ts'), f = await coudre(lookDe(p, nom), a.visage, a.outil, nom === 'livio' || nom === 'rato')
        poserAllure(nom, f.corps); noter(nom, cle, f.portrait)
        await garderAllure({ nom, cle, ...f }).catch(() => undefined)
        dire(nom)
      } catch { rates.add(nom + cle) }
    }
  })().finally(() => { travail = null })
}

/** Met tous les vêtements de côté pour jouer sans réseau, une fois le village tranquille. */
export async function rangerVetements(): Promise<void> {
  if (!import.meta.env.PROD || !('caches' in window) || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  try {
    for (const k of await caches.keys()) if (k.startsWith('rato-fort-garde-') && k !== __GARDE__) await caches.delete(k)
    const c = await caches.open(__GARDE__), base = import.meta.env.BASE_URL, liste = await (await fetch(`${base}garde.json`)).json() as string[], la = new Set((await c.keys()).map((r) => new URL(r.url).pathname)), file = liste.map((f) => `${base}mascottes/${f}`).filter((u) => !la.has(u))
    await Promise.all([0, 1, 2].map(async () => { for (let u; (u = file.shift());) { const r = await fetch(u); if (r.ok) await c.put(u, r) } }))
  } catch { /* pas de réseau : on reprendra à la prochaine ouverture */ }
}
