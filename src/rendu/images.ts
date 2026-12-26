/** Mise en page des planches de personnages : 8 directions en lignes, images en colonnes. Partagée par la fabrique et le jeu. */
export const PLANCHE = { l: 112, h: 128, marche: 6, coup: 4, pause: 1, chute: 3, directions: 8, /** Hauteur de la case en mètres, et du pied au bas de la case. */ metres: 2.06, pied: 0.33 }
export const COLONNES = PLANCHE.marche + PLANCHE.coup + PLANCHE.pause + PLANCHE.chute
/** Hauteur de la caméra du jeu : les personnages sont dessinés sous le même angle. */
export const ELEVATION = (38 * Math.PI) / 180
