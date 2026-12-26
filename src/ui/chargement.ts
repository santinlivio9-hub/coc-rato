import { useSyncExternalStore } from 'react'
import { ASTUCES } from '../catalogue/astuces.ts'

/* L'écran de chargement d'index.html. Sa barre suit de vraies étapes : le code, la partie, puis le village dessiné. */
const ETAPES = { code: 0.35, partie: 0.6, village: 1 }
/** Le temps de lire la phrase, sans faire attendre pour rien ; et jamais bloqué si la 3D ne vient pas. */
const MINIMUM = 1400, SECOURS = 12_000
let part = 0, fini = false
const suivis = new Set<() => void>()
/** Vrai quand le jeu se voit : une fenêtre ouverte plus tôt passerait devant l'écran de chargement. */
export const useCharge = (): boolean => useSyncExternalStore((f) => { suivis.add(f); return () => void suivis.delete(f) }, () => fini)
const fermer = () => { const e = document.getElementById('chargement'); if (!e || e.classList.contains('fini')) return; e.classList.add('fini'); fini = true; suivis.forEach((f) => f()); setTimeout(() => e.remove(), 420) }

export function avancer(etape: keyof typeof ETAPES): void {
  const e = document.getElementById('chargement')
  if (!e || ETAPES[etape] <= part) return
  part = ETAPES[etape]
  const barre = e.querySelector('span')!
  barre.setAttribute('aria-valuenow', String(Math.round(part * 100)))
  barre.querySelector('i')!.style.transform = `scaleX(${part})`
  if (part === 1) setTimeout(fermer, Math.max(350, MINIMUM - performance.now()))
}
export function ouvrirChargement(): void {
  const p = document.querySelector('#chargement p')
  if (p) p.textContent = ASTUCES[Math.floor(Math.random() * ASTUCES.length)]!
  avancer('code')
  setTimeout(fermer, SECOURS)
}
