import type { Bien } from '../catalogue/biens.ts'
import type { Config, Rapport } from '../domaine/combat/types.ts'
import type { Lieu } from '../domaine/raid.ts'
import type { Quartier } from '../rendu/sol.ts'

/** Le combat qu'on s'apprête à voir. Gardé en mémoire : un rechargement ramène au village, équipe intacte. */
export interface Prevu { lieu: Lieu; nom: string; config: Config; quartier: Quartier; bien: Bien; idee?: string; /** Combat déjà joué, à revoir. */ revoir?: Rapport }
let prevu: Prevu | null = null
export const prevoir = (p: Prevu | null): void => { prevu = p }
export const lirePrevu = (): Prevu | null => prevu
