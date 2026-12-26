import type { Ressource } from '../catalogue/economie.ts'

const COULEUR: Record<Ressource | 'medailles', string> = { fonte: '#ffa14a', proteines: '#7ee6b0', medailles: '#ffd25a' }
/** Des jetons partent du doigt et rejoignent leur compteur, qui rebondit. */
export function envoler(r: Ressource | 'medailles', x: number, y: number, n = 7): void {
  const but = document.querySelector<HTMLElement>(`[data-compteur=${r}]`)
  if (!but || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const b = but.getBoundingClientRect(), bx = b.left + 14, by = b.top + b.height / 2
  for (let i = 0; i < n; i++) {
    const e = document.createElement('span'), a = Math.random() * 6.28, d = 18 + Math.random() * 34
    e.className = 'envol'; e.setAttribute('aria-hidden', 'true')
    e.style.cssText = `width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%, #fff, ${COULEUR[r]} 45%, #0006);`
    document.body.append(e)
    const mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d
    e.animate([{ transform: `translate(${x - 6}px,${y - 6}px) scale(.4)` }, { transform: `translate(${mx - 6}px,${my - 6}px) scale(1.25)`, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${bx - 6}px,${by - 6}px) scale(.7)`, opacity: 0.9 }], { duration: 520 + i * 45, easing: 'ease-out' }).onfinish = () => e.remove()
  }
  setTimeout(() => { but.classList.remove('gonfle'); void but.offsetWidth; but.classList.add('gonfle') }, 560)
}
