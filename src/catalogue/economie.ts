import type { Bien } from './biens.ts'

/** Valeurs communes de l'économie. Une case par niveau, de 1 à 10. Tout réglage se fait ici. */
export const NIVEAU_MAX = 10
/** Côté du village, en cases. */
export const TAILLE = 42
/** Côté d'un village à piller : plus petit, on le voit d'un coup d'œil. */
export const CHAMP = 28

export const DEPART = { pieces: 400, medailles: 20, stock: { lait: 10, bois: 40 } as Partial<Record<Bien, number>> }

/** Prix d'un bâtiment moyen, en pièces, puis en bois et en fonte. Chaque fiche le multiplie. */
export const COUT_BASE = [120, 800, 3_200, 9_500, 21_000, 40_000, 85_000, 190_000, 430_000, 1_000_000]
export const BOIS_BASE = [12, 40, 110, 260, 520, 900, 1_500, 2_500, 4_000, 6_500]
export const FONTE_BASE = [0, 12, 50, 140, 320, 600, 1_050, 1_800, 3_000, 4_800]
/** En secondes. */
export const DUREE_BASE = [10, 5 * 60, 45 * 60, 3 * 3600, 8 * 3600, 18 * 3600, 34 * 3600, 60 * 3600, 102 * 3600, 160 * 3600]
export const COUT_SALLE = [0, 1_500, 9_000, 38_000, 110_000, 260_000, 620_000, 1_400_000, 3_000_000, 6_000_000]
export const BOIS_SALLE = [0, 60, 220, 600, 1_200, 2_200, 3_500, 5_500, 8_500, 13_000]
export const FONTE_SALLE = [0, 0, 100, 350, 900, 1_800, 2_800, 4_500, 7_000, 10_500]
export const DUREE_SALLE = [0, 5 * 60, 3600, 5 * 3600, 12 * 3600, 20 * 3600, 24 * 3600, 30 * 3600, 36 * 3600, 42 * 3600]
/** Ce qu'il faut réunir avant d'agrandir la Grande Salle : des habitants et des commandes livrées. */
export const BESOIN_HABITANTS = [0, 8, 16, 28, 44, 64, 84, 104, 124, 150]
export const BESOIN_COMMANDES = [0, 2, 10, 24, 45, 75, 130, 210, 320, 460]
export const OUVRIERS = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]

/** Producteurs et ateliers vont plus vite à chaque niveau. */
export const ELAN = [1, 1.6, 2.5, 3.8, 5.6, 8, 11, 15, 20, 27]
/** Un producteur se remplit en 8 h, puis s'arrête. */
export const HEURES_PLEIN = 8
/** Les ateliers fabriquent tant de pièces de valeur par heure : un sac de frappe prend plus longtemps qu'un shaker. */
export const RYTHME_ATELIER = [3_000, 3_600, 4_500, 6_000, 9_000, 13_000, 18_000, 25_000, 34_000, 46_000]
export const PLACES_ATELIER = [2, 3, 3, 4, 4, 5, 5, 5, 6, 6]
export const FOURNEE = [20, 30, 45, 60, 80, 110, 140, 180, 230, 300]

/** Ce que le village garde de chaque bien. Les réserves s'ajoutent, chacune pour sa famille. */
export const RESERVE_SALLE = [300, 700, 1_300, 2_200, 3_600, 5_500, 8_000, 11_500, 16_500, 23_000]
export const RESERVE_DEPOT = [400, 800, 1_500, 2_600, 4_200, 6_500, 9_500, 14_000, 20_000, 28_000]

/** Boutique : rayons, pièces encaissées par heure et par rayon, et heures de vente dans un rayon plein. */
export const RAYONS = [2, 3, 3, 4, 4, 5, 5, 5, 6, 6]
export const DEBIT = [240, 400, 650, 1_000, 1_500, 2_200, 3_100, 4_300, 6_000, 8_200]
export const HEURES_RAYON = 6
export const PRIX = [
  { nom: 'Soldé', prix: 0.8, elan: 1.6 },
  { nom: 'Normal', prix: 1, elan: 1 },
  { nom: 'Cher', prix: 1.25, elan: 0.55 },
] as const

/** Quai : commandes en attente, valeur moyenne d'une commande, et ce qu'elle rapporte en plus. */
export const PLACES_QUAI = [3, 3, 4, 4, 5, 6, 6, 6, 6, 6]
export const VALEUR_COMMANDE = [80, 260, 700, 1_700, 3_600, 7_000, 12_000, 20_000, 32_000, 50_000]
export const PRIME = 1.5
export const RETOUR = { livree: 3 * 60, refusee: 10 * 60 }

/** Marché : on y vend tout, tout de suite, sous le prix. On y achète les matières au double. */
export const COURS = { bas: 0.55, haut: 0.85, achat: 2 }

/** Habitants par maison. Livio et Rato logent à la Grande Salle. */
export const HABITANTS = [4, 5, 8, 10, 13, 16, 18, 20, 22, 24]
export const HABITANTS_SALLE = 2
/** Bonheur, sur 100 : le départ, puis ce que chaque chose peut ajouter au plus. */
export const BONHEUR = { depart: 30, charme: 30, services: 30, repas: 20, /** Le même plat deux fois de suite plaît moins. */ repete: 12, /** Charme attendu par habitant. */ parHabitant: 0.95 }
export const SERVICE = [4, 6, 8]
export const HEURES_REPAS = 8
/** Vitesse du village selon le bonheur : de 0,8 à 1,2. */
export const HUMEUR = { bas: 0.8, haut: 1.2 }
/** Clients de la boutique selon le charme : de 0,8 à 1,2. */
export const AFFLUENCE = { bas: 0.8, haut: 1.2 }
/** Vitesse gardée quand presque personne ne travaille. */
export const MAIN_MIN = 0.25
/** Un bâtiment relié à la Grande Salle par un chemin va plus vite. */
export const RELIE = 0.1
/** Chaque trophée posé au village accélère quelque chose. */
export const TROPHEE = 0.05

/** Terrain : 36 parcelles de 7 cases, les quatre du milieu au départ. */
export const PARCELLE = 7
export const PARCELLES = 6
export const PARCELLES_DEPART = [14, 15, 20, 21]
/** Colonne de la route : elle descend du nord et entre au village par là. */
export const ROUTE = 20
/** La route descend jusqu'à cette ligne : au-delà, c'est le village. */
export const FIN_ROUTE = 14
export const PRIX_PARCELLE = [200, 600, 1_800, 4_000, 8_000, 13_000, 22_000, 32_000, 46_000, 62_000, 85_000, 120_000, 150_000, 185_000, 225_000, 270_000, 320_000, 380_000, 440_000, 510_000, 590_000, 680_000, 780_000, 890_000, 1_010_000, 1_140_000, 1_280_000, 1_430_000, 1_590_000, 1_760_000, 1_940_000, 2_130_000]
export const PARCELLES_MAX = [6, 9, 12, 16, 20, 25, 28, 31, 34, 36]
export type TypeNature = 'arbre' | 'sapin' | 'souche' | 'rocher' | 'cartons'
export const NATURE: Record<TypeNature, { nom: string; cout: number; gain: Partial<Record<Bien, number>>; pieces?: number; charme: number; verbe: string }> = {
  arbre: { nom: 'Arbre', cout: 10, gain: { bois: 10 }, charme: 0.5, verbe: 'Couper' },
  sapin: { nom: 'Sapin', cout: 10, gain: { bois: 12 }, charme: 0.5, verbe: 'Couper' },
  souche: { nom: 'Souche', cout: 5, gain: { bois: 6 }, charme: 0, verbe: 'Arracher' },
  rocher: { nom: 'Rocher', cout: 20, gain: { fonte: 8 }, charme: 0, verbe: 'Casser' },
  cartons: { nom: 'Cartons oubliés', cout: 0, gain: {}, pieces: 40, charme: 0, verbe: 'Ouvrir' },
}
export type Revetement = 1 | 2 | 3
export const REVETEMENTS: Record<Revetement, { nom: string; cout: number; charme: number }> = {
  1: { nom: 'Terre', cout: 0, charme: 0 }, 2: { nom: 'Pavés', cout: 8, charme: 0.1 }, 3: { nom: 'Piste', cout: 25, charme: 0.25 },
}

/** Flemmards venus dormir au village : on les réveille d'un doigt, ils laissent la monnaie tombée de leurs poches. */
export const DORMEURS = { max: 3, attente: [90 * 60, 4 * 3600] as const, pieces: [30, 90, 240, 600, 1_300, 2_500, 4_500, 8_000, 14_000, 24_000] }

/** Places dans l'équipe : le vestiaire le plus haut compte sur la première ligne, le suivant sur la deuxième. */
export const PLACES_VESTIAIRE = [
  [20, 28, 36, 46, 52, 60, 66, 72, 78, 84],
  [6, 10, 16, 24, 26, 30, 34, 38, 42, 46],
]

/** Médailles pour finir un chantier : une par tranche de 20 min entamée. */
export const MINUTES_PAR_MEDAILLE = 20
export const MEDAILLES_VICTOIRE_DU_JOUR = 3
/** Un héros battu se repose 10 min. */
export const REPOS_HEROS = 10 * 60

/** Pillage : pièces d'un village à piller, nombre de caisses, et valeur de chaque caisse, selon la Grande Salle. */
export const BUTIN = [260, 900, 3_000, 8_000, 17_000, 30_000, 52_000, 90_000, 150_000, 240_000]
export const CAISSES = [3, 4, 5, 6, 8, 10, 10, 11, 12, 12]
export const VALEUR_CAISSE = [40, 120, 320, 750, 1_300, 2_000, 3_300, 5_200, 8_000, 12_000]
/** Un village voisin refait ses réserves en 10 h. */
export const HEURES_VOISIN = 10
