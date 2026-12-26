/** Valeurs communes de l'économie. Une case par niveau, de 1 à 6. Tout réglage se fait ici. */
export const NIVEAU_MAX = 6
export type Ressource = 'fonte' | 'proteines'

export const DEPART = { fonte: 750, proteines: 750, medailles: 20 }
export const TAILLE = 28

export const COUT_BASE = [150, 600, 2_500, 9_000, 28_000, 75_000]
/** En secondes. */
export const DUREE_BASE = [10, 5 * 60, 45 * 60, 3 * 3600, 8 * 3600, 20 * 3600]
export const PRODUCTION = [200, 400, 800, 1_500, 2_600, 4_000]
export const COUT_SALLE = [0, 1_000, 5_000, 22_000, 75_000, 200_000]
export const DUREE_SALLE = [0, 5 * 60, 3600, 5 * 3600, 14 * 3600, 30 * 3600]
/** Prix pour amener un mur à ce niveau. La pose, au niveau 1, est gratuite : seul le nombre limite. */
export const COUT_MUR = [0, 30, 120, 450, 1_400, 3_700]
export const COUT_PIEGE = [0, 0, 400, 900, 1_800, 3_000]

/** Un producteur se remplit en 10 h, puis s'arrête. */
export const HEURES_PLEIN = 10
export const OUVRIERS = [2, 2, 3, 3, 4, 4]

/** La Grande Salle garde de quoi payer n'importe quel achat de son niveau, dépôts ou pas (testé). Les dépôts s'ajoutent. */
export const RESERVE_SALLE = [2_000, 7_000, 27_000, 90_000, 240_000, 240_000]
export const RESERVE_DEPOT = [1_500, 4_000, 12_000, 30_000, 70_000, 130_000]

/** Places dans l'équipe : le vestiaire le plus haut compte sur la première ligne, le suivant sur la deuxième, etc. */
export const PLACES_VESTIAIRE = [
  [20, 25, 25, 26, 28, 30],
  [6, 10, 15, 24, 26, 30],
  [4, 8, 12, 16, 21, 30],
]

/** Médailles pour finir un chantier : une par tranche de 20 min entamée. */
export const MINUTES_PAR_MEDAILLE = 20
export const MEDAILLES_VICTOIRE_DU_JOUR = 3

/** Un héros battu se repose 10 min. */
export const REPOS_HEROS = 10 * 60

/** Butin d'un raid libre, par niveau de Grande Salle, si tout est pris. */
export const BUTIN = [600, 1_700, 6_000, 17_000, 42_000, 70_000]

export const FLEMME = { joursDeCalme: 3, parJour: 2, perteMax: 0.1, /** Absence minimale, en heures, pour une attaque. */ absence: 4 }
