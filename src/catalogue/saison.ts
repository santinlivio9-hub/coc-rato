import type { Cadeau } from './jour.ts'

/* La saison : un mois, une piste de paliers, tout est gratuit. Au changement de mois, ce qui était gagné mais pas pris se range tout seul. */

/** Ce que rapporte chaque geste, en jetons. */
export const JETONS = { presence: 40, seances: 50, victoires: 15, commandes: 3, reveils: 2 }
/** Jetons par palier : 30 paliers en deux semaines très actives, ou en passant une fois par jour. */
export const PALIER = 150
export const PALIERS: readonly Cadeau[] = [
  { pieces: 0.5 }, { cafes: 1 }, { bobines: 10 }, { medailles: 3 }, { sac: 'toile' },
  { pieces: 0.8 }, { cafes: 1 }, { bobines: 15 }, { medailles: 4 }, { sac: 'cuir' },
  { pieces: 0.8 }, { cafes: 2 }, { bobines: 15 }, { medailles: 4 }, { sac: 'toile' },
  { pieces: 1 }, { cafes: 2 }, { bobines: 20 }, { medailles: 5 }, { sac: 'cuir' },
  { pieces: 1.2 }, { cafes: 2 }, { bobines: 20 }, { medailles: 6 }, { sac: 'toile' },
  { pieces: 1.5 }, { cafes: 3 }, { bobines: 30 }, { medailles: 10 }, { sac: 'or' },
]
/** Avantages : actifs dès le palier atteint, jusqu'à la fin du mois. Le plus fort de chaque sorte compte. */
export interface Avantage { palier: number; nom: string; dit: string; chantier?: number; commande?: number; butin?: number }
export const AVANTAGES: readonly Avantage[] = [
  { palier: 3, nom: 'Bras motivés', dit: 'Chantiers −5 %', chantier: 0.95 },
  { palier: 8, nom: 'Bons clients', dit: 'Commandes +5 %', commande: 1.05 },
  { palier: 13, nom: 'Grandes poches', dit: 'Butin +10 %', butin: 1.1 },
  { palier: 19, nom: 'Équipe rodée', dit: 'Chantiers −10 %', chantier: 0.9 },
  { palier: 25, nom: 'Clients fidèles', dit: 'Commandes +10 %', commande: 1.1 },
]
export const NOMS_SAISON = ['Reprise', 'Grand froid', 'Dégel', 'Bourgeons', 'Plein air', 'Premières chaleurs', 'Plein soleil', 'Siestes interdites', 'Rentrée', 'Feuilles mortes', 'Sous la couette', 'Dernière ligne droite']

/** Un café fait gagner une heure à chaque chantier en cours. */
export const CAFE = { secondes: 3600 }
/** Chaque matin, un peu de verdure repousse chez soi, sans jamais envahir. */
export const REPOUSSE = { parJour: 3, max: 10 }
