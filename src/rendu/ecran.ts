/*
 * Le jeu se joue couché. Aucune appli web ne peut coucher un iPhone à la place du joueur : tenu debout, l'écran
 * « Tourne ton téléphone » d'index.html couvre tout, et le jeu attend.
 */
const sens = matchMedia('(orientation: portrait)')
export const debout = (): boolean => sens.matches
/** Prévient quand le téléphone se couche ou se relève. Rend de quoi arrêter. */
export function surSens(f: () => void): () => void { sens.addEventListener('change', f); return () => sens.removeEventListener('change', f) }

/** Point d'écran → point dans un élément du jeu. */
export function dansElement(el: Element, x: number, y: number): { x: number; y: number } { const r = el.getBoundingClientRect(); return { x: x - r.left, y: y - r.top } }
/** Point dans un élément du jeu → point d'écran. */
export function surEcran(el: Element, x: number, y: number): { x: number; y: number } { const r = el.getBoundingClientRect(); return { x: r.left + x, y: r.top + y } }
