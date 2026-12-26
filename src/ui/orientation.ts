import { debout, surSens } from '../rendu/ecran.ts'
import { installee } from '../etat/prefs.ts'
import { annoncer } from './Annonces.tsx'

/** Android sait se coucher tout seul quand l'appli est installée ; l'iPhone refuse, et l'écran d'index.html prend le relais. */
function coucher(): void {
  const o = screen.orientation as (ScreenOrientation & { lock?: (s: string) => Promise<void> }) | undefined
  try { void o?.lock?.('landscape').catch(() => {}) } catch { /* pas permis ici */ }
}
/**
 * Une appli de l'écran d'accueil lancée déjà couchée peut perdre une bande en bas (bug d'iOS, WebKit 336512) ; la redresser puis la
 * recoucher la rend. Sur iPhone, `screen` garde ses mesures debout : son petit côté est la hauteur qu'on devrait avoir.
 */
const bande = (): boolean => installee() && !debout() && Math.min(screen.width, screen.height) - innerHeight > 24
let dit = false
function mesurer(): void {
  const b = bande()
  document.documentElement.style.setProperty('--sb', b ? '0px' : '')
  if (!b) document.documentElement.style.removeProperty('--sb')
  else if (!dit) { dit = true; annoncer('Bande vide en bas ? Redresse ton téléphone, puis recouche-le.') }
}
export function surveillerSens(): void {
  coucher(); document.addEventListener('pointerup', coucher, { once: true })
  surSens(() => setTimeout(mesurer, 400)); addEventListener('resize', () => setTimeout(mesurer, 400)); setTimeout(mesurer, 4000)
}
