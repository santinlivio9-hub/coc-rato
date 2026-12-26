import type { Config, Rapport } from '../domaine/combat/types.ts'
import type { Quartier } from '../rendu/sol.ts'

/** Le combat qu'on s'apprête à voir. Gardé en mémoire : un rechargement ramène à la base, équipe intacte. */
export interface Prevu { genre: Rapport['genre']; nom: string; config: Config; quartier: Quartier; /** Base de campagne. */ base?: string; idee?: string; /** Combat déjà joué, à revoir. */ revoir?: Rapport; /** Raids libres : combien de bases déjà passées. */ essai?: number }
let prevu: Prevu | null = null
export const prevoir = (p: Prevu | null): void => { prevu = p }
export const lirePrevu = (): Prevu | null => prevu
