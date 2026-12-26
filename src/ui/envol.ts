import type { Image } from '../rendu/images.ts'
import { calme, styleObjet } from './objets.ts'

/** Ce qu'on vient de ramasser part du doigt et rejoint son compteur (ou le bouton Réserve), qui rebondit. */
export function envoler(quoi: Image, x: number, y: number, n = 6): void {
  const but = document.querySelector<HTMLElement>(`[data-compteur=${quoi}]`) ?? document.querySelector<HTMLElement>('[data-compteur=reserve]')
  if (!but || calme()) return
  const b = but.getBoundingClientRect(), bx = b.left + Math.min(16, b.width / 2), by = b.top + b.height / 2
  for (let i = 0; i < n; i++) {
    const e = document.createElement('span'), a = Math.random() * 6.28, d = 16 + Math.random() * 34, t = 26 + Math.random() * 8
    e.className = 'envol'; e.setAttribute('aria-hidden', 'true')
    Object.assign(e.style, styleObjet(quoi, t), { width: `${t}px`, height: `${t}px` })
    document.body.append(e)
    const mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d, m = t / 2
    e.animate([{ transform: `translate(${x - m}px,${y - m}px) scale(.4)` }, { transform: `translate(${mx - m}px,${my - m}px) scale(1.2)`, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${bx - m}px,${by - m}px) scale(.55)` }], { duration: 560 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => e.remove()
  }
  setTimeout(() => { but.classList.remove('gonfle'); void but.offsetWidth; but.classList.add('gonfle') }, 560)
}
