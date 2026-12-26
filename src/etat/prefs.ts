import { useSyncExternalStore } from 'react'
import { reglerSons } from '../ui/son.ts'

/** Réglages de cet appareil, hors de la partie : ils ne partent pas dans une sauvegarde. */
export type Theme = 'sombre' | 'clair' | 'systeme'
/** `nuit` : le village suit l'heure du téléphone. `saisons` : il suit aussi le mois. */
export interface Prefs { sons: boolean; volume: number; theme: Theme; nuit: boolean; saisons: boolean }
const CLE = 'rato-fort-reglages', CLE_THEME = 'rato-fort-theme', suivis = new Set<() => void>(), jour = matchMedia('(prefers-color-scheme: light)')
let prefs: Prefs = { sons: true, volume: 0.7, theme: 'sombre', nuit: true, saisons: true }

function appliquer() {
  reglerSons(prefs.sons, prefs.volume)
  const clair = prefs.theme === 'clair' || (prefs.theme === 'systeme' && jour.matches)
  document.documentElement.dataset.theme = clair ? 'clair' : 'sombre'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', clair ? '#fff8f1' : '#0e0a0d')
}
export function lirePrefs(): void {
  try {
    const q = JSON.parse(localStorage.getItem(CLE) ?? '{}') as Partial<Prefs>, t = localStorage.getItem(CLE_THEME)
    prefs = { sons: q.sons !== false, volume: typeof q.volume === 'number' ? Math.min(1, Math.max(0, q.volume)) : 0.7, theme: t === 'clair' || t === 'systeme' ? t : 'sombre', nuit: q.nuit !== false, saisons: q.saisons !== false }
  } catch { /* stockage refusé : réglages d'origine */ }
  appliquer()
  jour.addEventListener('change', appliquer)
}
export function reglerPrefs(q: Partial<Prefs>): void {
  prefs = { ...prefs, ...q }
  try { localStorage.setItem(CLE, JSON.stringify({ sons: prefs.sons, volume: prefs.volume, nuit: prefs.nuit, saisons: prefs.saisons })); localStorage.setItem(CLE_THEME, prefs.theme) } catch { /* stockage refusé */ }
  appliquer(); suivis.forEach((f) => f())
}
export const usePrefs = (): Prefs => useSyncExternalStore((f) => { suivis.add(f); return () => void suivis.delete(f) }, () => prefs)
export const installee = (): boolean => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
