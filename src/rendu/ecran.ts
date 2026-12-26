/*
 * Le jeu est toujours en paysage. Si l'écran est en portrait (rotation verrouillée sur l'iPhone), styles.css fait pivoter
 * toute la page d'un quart de tour : le haut du téléphone devient la gauche du jeu. Les doigts, eux, arrivent en repère d'écran.
 */
const debout = matchMedia('(orientation: portrait)')
export const tourne = (): boolean => debout.matches

/** Point d'écran → point dans un élément du jeu. */
export function dansElement(el: Element, x: number, y: number): { x: number; y: number } {
  const r = el.getBoundingClientRect()
  return tourne() ? { x: y - r.top, y: r.right - x } : { x: x - r.left, y: y - r.top }
}
/** Point dans un élément du jeu → point d'écran. */
export function surEcran(el: Element, x: number, y: number): { x: number; y: number } {
  const r = el.getBoundingClientRect()
  return tourne() ? { x: r.right - y, y: r.top + x } : { x: r.left + x, y: r.top + y }
}
