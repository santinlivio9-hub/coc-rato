/** Mise en page des planches de personnages : 8 directions en lignes, images en colonnes. Partagée par la fabrique et le jeu. */
export const PLANCHE = { l: 112, h: 128, marche: 6, coup: 4, pause: 1, chute: 3, directions: 8, /** Hauteur de la case en mètres, et du pied au bas de la case. */ metres: 2.06, pied: 0.33 }
export const COLONNES = PLANCHE.marche + PLANCHE.coup + PLANCHE.pause + PLANCHE.chute
/** Hauteur de la caméra du jeu : les personnages sont dessinés sous le même angle. */
export const ELEVATION = (38 * Math.PI) / 180
/** Habitants du village. `gestes` : la planche contient aussi le travail (4 images). Sans chute : personne ne tombe chez soi. */
export const VILLAGEOIS = {
  fermier: { gestes: true }, cuisinier: { gestes: true }, bucheron: { gestes: true }, couturiere: { gestes: true }, vendeur: { gestes: true },
  livreur: { gestes: false }, etudiant: { gestes: false }, randonneur: { gestes: false }, ancien: { gestes: false }, pyjama: { gestes: false },
} as const
export type Villageois = keyof typeof VILLAGEOIS
/** Nombre d'images par ligne : marche, puis travail, puis pause, puis chute. Une planche courte s'arrête avant. */
export const colonnesDe = (t: string): number => (t in VILLAGEOIS ? PLANCHE.marche + (VILLAGEOIS[t as Villageois].gestes ? PLANCHE.coup : 0) + PLANCHE.pause : COLONNES)
