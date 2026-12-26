let ctx: AudioContext | null = null

/**
 * iOS n'autorise le son qu'après un appui : on prépare le contexte au premier toucher.
 * Le mode « ambient » évite de couper la musique en cours.
 */
export function preparerSon(): void {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'ambient'
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') void ctx.resume()
  } catch { /* pas de son sur cet appareil : le signal visuel suffit */ }
}

type Note = [frequence: number, debut: number, duree: number, force: number, forme?: OscillatorType | 'souffle', vers?: number]
/** Tout est fabriqué ici, note par note. « souffle » : du bruit filtré, pour les chocs et le vent. */
const SONS = {
  appui: [[420, 0, 0.045, 0.09, 'sine', 210]],
  valide: [[520, 0, 0.09, 0.18, 'triangle'], [780, 0.07, 0.16, 0.2, 'triangle']],
  refus: [[190, 0, 0.09, 0.16, 'triangle'], [150, 0.09, 0.14, 0.16, 'triangle']],
  recolte: [[880, 0, 0.07, 0.12, 'sine', 1180], [1320, 0.05, 0.12, 0.12, 'sine']],
  pose: [[130, 0, 0.16, 0.4, 'sine', 60], [900, 0, 0.05, 0.12, 'souffle']],
  leve: [[260, 0, 0.09, 0.12, 'sine', 420]],
  fini: [[523, 0, 0.12, 0.18, 'triangle'], [784, 0.1, 0.12, 0.18, 'triangle'], [1047, 0.2, 0.3, 0.2, 'triangle']],
  depot: [[330, 0, 0.06, 0.12, 'triangle', 480]],
  coup: [[210, 0, 0.05, 0.1, 'triangle', 90], [1600, 0, 0.03, 0.05, 'souffle']],
  tir: [[620, 0, 0.07, 0.05, 'triangle', 240]],
  boum: [[95, 0, 0.28, 0.42, 'sine', 38], [420, 0, 0.22, 0.3, 'souffle']],
  casse: [[150, 0, 0.2, 0.34, 'triangle', 48], [900, 0, 0.3, 0.26, 'souffle'], [320, 0.06, 0.2, 0.2, 'souffle']],
  basse: [[62, 0, 0.24, 0.4, 'sine', 40]],
  chute: [[330, 0, 0.18, 0.09, 'triangle', 120]],
  soin: [[740, 0, 0.14, 0.06, 'sine', 990]],
  aide: [[392, 0, 0.12, 0.18, 'triangle'], [588, 0.08, 0.12, 0.18, 'triangle'], [784, 0.16, 0.26, 0.2, 'triangle']],
  pouvoir: [[196, 0, 0.3, 0.3, 'sawtooth', 392], [784, 0.12, 0.34, 0.2, 'triangle'], [700, 0, 0.3, 0.14, 'souffle']],
  piege: [[900, 0, 0.22, 0.14, 'sine', 240]],
  disque: [[523, 0, 0.14, 0.22, 'triangle'], [659, 0.09, 0.14, 0.22, 'triangle'], [880, 0.18, 0.36, 0.24, 'triangle']],
  victoire: [[392, 0, 0.16, 0.2, 'triangle'], [523, 0.13, 0.16, 0.2, 'triangle'], [659, 0.26, 0.16, 0.2, 'triangle'], [784, 0.39, 0.5, 0.24, 'triangle'], [523, 0.39, 0.5, 0.14, 'triangle']],
  defaite: [[330, 0, 0.22, 0.18, 'triangle'], [262, 0.2, 0.22, 0.18, 'triangle'], [196, 0.4, 0.5, 0.2, 'triangle']],
} satisfies Record<string, Note[]>
export type Son = keyof typeof SONS

let actif = true, volume = 0.8, bruit: AudioBuffer | null = null
/** Rien ne sonne avant le premier appui : le contexte n'existe pas encore. */
export const reglerSons = (oui: boolean, v: number): void => { actif = oui; volume = v }
const derniers = new Map<Son, number>()

export function jouer(son: Son): void {
  if (!actif || !volume || !ctx || ctx.state !== 'running') return
  const t = ctx.currentTime + 0.002
  // Vingt coups dans la même seconde : on n'en garde que quelques-uns, sinon ça sature.
  if (t - (derniers.get(son) ?? -1) < 0.055) return
  derniers.set(son, t)
  for (const [f, d, duree, force, forme = 'sine', vers] of SONS[son] as Note[]) {
    const g = ctx.createGain()
    let o: OscillatorNode | AudioBufferSourceNode
    if (forme === 'souffle') {
      if (!bruit) { bruit = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const l = bruit.getChannelData(0); for (let i = 0; i < l.length; i++) l[i] = Math.random() * 2 - 1 }
      const b = ctx.createBufferSource(), q = ctx.createBiquadFilter()
      b.buffer = bruit; q.type = 'lowpass'; q.frequency.value = f * 2.2
      b.connect(q).connect(g); o = b
    } else {
      const b = ctx.createOscillator()
      b.type = forme; b.frequency.setValueAtTime(f, t + d)
      if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + d + duree)
      b.connect(g); o = b
    }
    g.gain.setValueAtTime(0, t + d)
    g.gain.linearRampToValueAtTime(force * volume, t + d + 0.006)
    g.gain.exponentialRampToValueAtTime(0.001, t + d + duree)
    g.connect(ctx.destination)
    o.start(t + d)
    o.stop(t + d + duree + 0.02)
  }
}

/** Un petit clic sur tout ce qui s'appuie. Un son plus précis le remplace : `data-son="autre"`. */
export function ecouterAppuis(): void {
  addEventListener('pointerdown', preparerSon)
  // Sans cet écouteur, Safari n'applique jamais l'état « appuyé » : les boutons ne s'enfoncent pas.
  document.addEventListener('touchstart', () => {}, { passive: true })
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest?.('button, a, [role=switch]')
    if (b && !b.closest('[data-son=autre]')) jouer('appui')
  }, true)
}
