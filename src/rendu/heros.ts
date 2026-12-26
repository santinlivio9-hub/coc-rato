import { PerspectiveCamera, Scene } from 'three'
import type { TypeHeros } from '../catalogue/equipiers.ts'
import { LOOK_DEFAUT, TENUES } from '../mascotte/garderobe.ts'
import { Mascotte } from '../mascotte/mascotte.ts'
import { allumer, cadrerPlan, CHAMP } from '../mascotte/studio.ts'
import { prendreMoteur, rendreMoteur } from './moteur.ts'

const TENUE: Record<TypeHeros, string> = { livio: 'treillis', rato: 'jean' }
/** Un héros en vraie 3D, un seul à la fois. On le tourne au doigt, on le touche pour sa pose. */
export function montrerHeros(boite: HTMLElement, qui: TypeHeros, pret: () => void): () => void {
  const m = prendreMoteur(), { r } = m, scene = new Scene(), cam = new PerspectiveCamera(CHAMP, 1, 0.1, 30), masc = new Mascotte(), eteindre = allumer(scene, r), calme = matchMedia('(prefers-reduced-motion: reduce)').matches
  const toile = r.domElement
  let vif = true, image = 0, avant = 0, angle = 0, but = 0.35, doigt: { x: number; b: number; bouge: boolean } | null = null, retour: ReturnType<typeof setTimeout> | undefined
  scene.add(masc.groupe)
  r.setClearColor(0, 0)
  toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none'
  toile.setAttribute('aria-hidden', 'true')
  boite.append(toile)
  const taille = () => { const { clientWidth: l, clientHeight: h } = boite; if (!l || !h) return; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(l, h, false); cam.aspect = l / h; cadrerPlan(cam, 'pied') }
  const ro = new ResizeObserver(taille)
  ro.observe(boite); taille()
  const tour = (t: number) => {
    image = requestAnimationFrame(tour)
    if (document.hidden || t - avant < 30) return
    const dt = Math.min(0.1, (t - avant) / 1000); avant = t
    angle += (but - angle) * (calme ? 1 : 1 - Math.exp(-dt * 10))
    masc.maj(t / 1000, dt, calme)
    masc.groupe.rotation.y = angle
    r.render(scene, cam)
  }
  const pose = () => { masc.prendre(qui === 'livio' ? 'garde' : 'dab'); masc.humeur(qui === 'livio' ? 'severe' : 'mechant'); if (!calme) masc.sauter(); clearTimeout(retour); retour = setTimeout(() => { masc.prendre('hanches'); masc.humeur('content') }, 1700) }
  const bas = (e: PointerEvent) => { doigt = { x: e.clientX, b: but, bouge: false }; toile.setPointerCapture(e.pointerId) }
  const va = (e: PointerEvent) => { if (!doigt) return; const d = e.clientX - doigt.x; if (Math.abs(d) > 6) doigt.bouge = true; if (doigt.bouge) but = doigt.b + d * 0.012 }
  const haut = () => { if (doigt && !doigt.bouge) pose(); doigt = null }
  toile.addEventListener('pointerdown', bas); toile.addEventListener('pointermove', va); toile.addEventListener('pointerup', haut); toile.addEventListener('pointercancel', haut)
  void masc.vetir({ ...LOOK_DEFAUT[qui], habits: { ...LOOK_DEFAUT[qui].habits, ...TENUES.find((t) => t.id === TENUE[qui])!.habits } }).then(() => { if (!vif) return; masc.prendre('hanches', true); masc.humeur('content'); image = requestAnimationFrame(tour); pret() }, () => { if (vif) pret() })
  return () => {
    vif = false
    cancelAnimationFrame(image); clearTimeout(retour); ro.disconnect()
    toile.removeEventListener('pointerdown', bas); toile.removeEventListener('pointermove', va); toile.removeEventListener('pointerup', haut); toile.removeEventListener('pointercancel', haut)
    toile.remove(); masc.liberer(); eteindre(); rendreMoteur()
  }
}
