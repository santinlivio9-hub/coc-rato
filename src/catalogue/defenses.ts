import type { TypeBatiment } from './batiments.ts'

export interface FicheDefense {
  portee: number
  /** Zone morte autour d'elle. */
  aveugle?: number
  cadence: number
  /** Dégâts par coup, niveaux 1 à 10. */
  degats: number[]
  sol: boolean
  air: boolean
  zone?: number
  /** Vitesse du projectile en cases par seconde ; absent : effet immédiat autour d'elle. */
  vol?: number
  pousse?: number
  /** Vitesse gardée par ce qui est touché, et pendant combien de temps. */
  freine?: { part: number; duree: number }
}
/** Force de toutes les défenses, par niveau : le premier réglage à toucher pour l'équilibre des raids. */
const FORCE_DEFENSE = [6.7, 3.5, 7.2, 11.2, 7.9, 10.9, 12.6, 19.8, 27, 32]
const paliers = (n: number) => FORCE_DEFENSE.map((k) => Math.round(n * k * 10) / 10)

export const DEFENSES: Partial<Record<TypeBatiment, FicheDefense>> = {
  disques: { portee: 6.5, cadence: 0.8, degats: paliers(9), sol: true, air: false, vol: 14 },
  elastiques: { portee: 8.5, cadence: 0.7, degats: paliers(8), sol: true, air: true, vol: 20 },
  catapulte: { portee: 9.5, aveugle: 3, cadence: 3.6, degats: paliers(20), sol: true, air: false, zone: 1.6, vol: 6 },
  ventilo: { portee: 7, cadence: 3.2, degats: paliers(4), sol: true, air: true, zone: 2, vol: 10, pousse: 2.2, freine: { part: 0.55, duree: 2 } },
  enceinte: { portee: 4.2, cadence: 1.6, degats: paliers(15), sol: true, air: true },
}
export const PIEGES = {
  banane: { rayon: 0.6, glisse: 2, arret: 1.6, degats: 12 },
  tapis: { rayon: 0.8, recul: 4, arret: 0.6, degats: 0 },
}
