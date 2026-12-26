import { dansElement } from '../rendu/ecran.ts'
import type { Image } from '../rendu/images.ts'
import { calme, styleObjet } from './objets.ts'

/** Où dessiner : dans la fenêtre ouverte si elle montre le compteur, sinon sur le jeu. */
function hote(quoi: Image): { el: HTMLElement; but: HTMLElement | null } {
  const f = [...document.querySelectorAll<HTMLElement>('dialog[open]')].reverse().find((d) => d.querySelector(`[data-compteur=${quoi}]`)), el = f ?? document.getElementById('racine')!
  return { el, but: el.querySelector<HTMLElement>(`[data-compteur=${quoi}]`) ?? el.querySelector<HTMLElement>('[data-compteur=reserve]') }
}
/** Ce qu'on vient de ramasser part du doigt (point d'écran) et rejoint son compteur, ou le bouton Réserve, qui rebondit. */
export function envoler(quoi: Image, ex: number, ey: number, n = 6): void {
  const { el, but } = hote(quoi)
  if (!but || calme()) return
  const { x, y } = dansElement(el, ex, ey), b = but.getBoundingClientRect(), { x: bx, y: by } = dansElement(el, b.left + b.width / 2, b.top + b.height / 2)
  for (let i = 0; i < n; i++) {
    const e = document.createElement('span'), a = Math.random() * 6.28, d = 16 + Math.random() * 34, t = 26 + Math.random() * 8
    e.className = 'envol'; e.setAttribute('aria-hidden', 'true')
    Object.assign(e.style, styleObjet(quoi, t), { width: `${t}px`, height: `${t}px` })
    el.append(e)
    const mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d, m = t / 2
    e.animate([{ transform: `translate(${x - m}px,${y - m}px) scale(.4)` }, { transform: `translate(${mx - m}px,${my - m}px) scale(1.2)`, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${bx - m}px,${by - m}px) scale(.55)` }], { duration: 560 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => e.remove()
  }
  setTimeout(() => { but.classList.remove('gonfle'); void but.offsetWidth; but.classList.add('gonfle') }, 560)
}
/** « +350 » qui monte au-dessus de ce qu'on ramasse. */
export function monter(texte: string, ex: number, ey: number): void {
  const el = document.getElementById('racine')!, { x, y } = dansElement(el, ex, ey), e = document.createElement('span')
  e.className = 'envol envol-texte chiffres'; e.setAttribute('aria-hidden', 'true'); e.textContent = texte
  el.append(e)
  const a = `translate(calc(${x}px - 50%),`, haut = calme() ? 0 : 46
  e.animate([{ transform: `${a}${y - 14}px)`, opacity: 0 }, { transform: `${a}${y - 24}px)`, opacity: 1, offset: 0.15 }, { transform: `${a}${y - 14 - haut * 0.8}px)`, opacity: 1, offset: 0.75 }, { transform: `${a}${y - 14 - haut}px)`, opacity: 0 }], { duration: 1100, easing: 'ease-out' }).onfinish = () => e.remove()
}
