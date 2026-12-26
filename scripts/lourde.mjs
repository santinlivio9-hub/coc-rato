// Un village tel qu'il serait après tant de jours de jeu. Sert aux captures et à la mesure de fluidité.
import { simuler } from '../src/domaine/simulation.ts'
import { mettreAJour } from '../src/domaine/partie.ts'
import { relierTout } from '../src/domaine/terrain.ts'
const faites = new Map()
export function villageApres(jours = 60) {
  if (!faites.has(jours)) { let p = simuler(jours).partie; const r = relierTout(p, 1); if (r.ok) p = r.partie; faites.set(jours, mettreAJour(p, p.horloge + 2 * 3_600_000)) }
  return { ...faites.get(jours), medailles: 240, nom: 'Ratoville' }
}
