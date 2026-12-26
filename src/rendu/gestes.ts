/** Doigts sur le terrain : glisser, pincer, toucher, appui long. Rend des coordonnées d'écran, relatives au terrain. */
export interface Ecoute {
  glisser(dx: number, dy: number): void
  zoomer(k: number, x: number, y: number): void
  toucher(x: number, y: number): void
  long(x: number, y: number): boolean
  /** Vrai si ce doigt prend un objet au lieu du terrain. */
  saisir(x: number, y: number): boolean
  tirer(x: number, y: number): void
  lacher(x: number, y: number, annule: boolean): void
  elan(vx: number, vy: number): void
  debut(): void
}
const SEUIL = 9, LONG = 420

export function ecouter(el: HTMLElement, e: Ecoute): () => void {
  const doigts = new Map<number, { x: number; y: number }>()
  let bouge = false, tient = false, depart = { x: 0, y: 0 }, minuterie: ReturnType<typeof setTimeout> | undefined, v = { x: 0, y: 0, t: 0 }, pince = false
  const lieu = (p: PointerEvent | WheelEvent) => { const r = el.getBoundingClientRect(); return { x: p.clientX - r.left, y: p.clientY - r.top } }
  const finLong = () => { clearTimeout(minuterie); minuterie = undefined }
  const bas = (p: PointerEvent) => {
    if (p.button) return
    try { el.setPointerCapture(p.pointerId) } catch { /* doigt déjà levé */ }
    const l = lieu(p)
    doigts.set(p.pointerId, l)
    e.debut()
    finLong()
    if (doigts.size > 1) { if (tient) { tient = false; e.lacher(l.x, l.y, true) } pince = true; return }
    bouge = false; pince = false; depart = l; v = { x: 0, y: 0, t: p.timeStamp }
    tient = e.saisir(l.x, l.y)
    if (!tient) minuterie = setTimeout(() => { minuterie = undefined; if (!bouge && doigts.size === 1 && e.long(depart.x, depart.y)) { tient = true; bouge = true } }, LONG)
  }
  const mouvement = (p: PointerEvent) => {
    const a = doigts.get(p.pointerId)
    if (!a) return
    const l = lieu(p)
    if (doigts.size === 2) {
      const [m, n] = [...doigts.values()] as [typeof a, typeof a], autre = m === a ? n : m
      const d0 = Math.hypot(a.x - autre.x, a.y - autre.y), d1 = Math.hypot(l.x - autre.x, l.y - autre.y)
      e.glisser((l.x - a.x) / 2, (l.y - a.y) / 2)
      if (d0 > 8 && d1 > 8) e.zoomer(d1 / d0, (l.x + autre.x) / 2, (l.y + autre.y) / 2)
      doigts.set(p.pointerId, l)
      return
    }
    if (!bouge && Math.hypot(l.x - depart.x, l.y - depart.y) < SEUIL) return
    if (!bouge) { bouge = true; finLong() }
    if (tient) e.tirer(l.x, l.y)
    else if (doigts.size === 1) {
      const dt = Math.max(1, p.timeStamp - v.t), k = 0.35
      v = { x: v.x * (1 - k) + ((l.x - a.x) / dt) * k, y: v.y * (1 - k) + ((l.y - a.y) / dt) * k, t: p.timeStamp }
      e.glisser(l.x - a.x, l.y - a.y)
    }
    doigts.set(p.pointerId, l)
  }
  const haut = (p: PointerEvent) => {
    if (!doigts.delete(p.pointerId)) return
    finLong()
    const l = lieu(p), annule = p.type === 'pointercancel'
    if (doigts.size) return
    if (tient) { tient = false; e.lacher(l.x, l.y, annule); return }
    if (annule || pince) return
    if (!bouge) e.toucher(l.x, l.y)
    else if (p.timeStamp - v.t < 60) e.elan(v.x, v.y)
  }
  const roue = (w: WheelEvent) => { w.preventDefault(); const l = lieu(w); e.debut(); e.zoomer(Math.exp(-w.deltaY * 0.0016), l.x, l.y) }
  const non = (x: Event) => x.preventDefault()
  el.addEventListener('pointerdown', bas); el.addEventListener('pointermove', mouvement); el.addEventListener('pointerup', haut); el.addEventListener('pointercancel', haut)
  el.addEventListener('wheel', roue, { passive: false }); el.addEventListener('contextmenu', non); el.addEventListener('touchmove', non, { passive: false })
  return () => { finLong(); el.removeEventListener('pointerdown', bas); el.removeEventListener('pointermove', mouvement); el.removeEventListener('pointerup', haut); el.removeEventListener('pointercancel', haut); el.removeEventListener('wheel', roue); el.removeEventListener('contextmenu', non); el.removeEventListener('touchmove', non) }
}
