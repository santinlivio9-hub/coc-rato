import { BUTIN } from './economie.ts'
import type { TypeBatiment } from './batiments.ts'
import type { Quartier } from '../rendu/sol.ts'

/**
 * Campagne : 24 bases dessinées à la main. Une idée par base, dite au joueur avant l'attaque.
 *
 * Dessin : une lettre et une case, « d12,9 » ; « ^5 » pour un niveau à part. Un mur suit ses points : « #8,8>19,8>19,19 ».
 * S Grande Salle, F fonderie, B bar, D dépôt, G frigo, V vestiaire, E entraînement, C coach, P podium,
 * d lance-disques, e élastiques, c catapulte, v ventilo, b enceinte, n banane, t tapis, o plante, l néon.
 */
export interface BaseCampagne { id: string; nom: string; idee: string; /** Grande Salle conseillée. */ salle: number; niveau: number; dessin: string }
export interface QuartierCampagne { id: Quartier; nom: string; dit: string; bases: BaseCampagne[] }
export const LETTRES: Record<string, TypeBatiment> = { S: 'salle', F: 'fonderie', B: 'bar', D: 'depot', G: 'frigo', V: 'vestiaire', E: 'entrainement', C: 'coach', P: 'podium', d: 'disques', e: 'elastiques', c: 'catapulte', v: 'ventilo', b: 'enceinte', n: 'banane', t: 'tapis', o: 'plante', l: 'neon' }

export const CAMPAGNE: QuartierCampagne[] = [
  { id: 'salon', nom: 'Le Salon', dit: 'La Flemme s’y est assise « cinq minutes ». C’était en mars.', bases: [
    { id: 's1', nom: 'La sieste', idee: 'Une seule défense, et elle dort côté nord. Arrive par le sud.', salle: 1, niveau: 1, dessin: 'S12,12 d13,8 F7,13 B18,13 V12,18 o10,17 o17,17' },
    { id: 's2', nom: 'Le plateau télé', idee: 'Les réserves en vitrine sont un appât : le lance-disques les surveille.', salle: 1, niveau: 1, dessin: 'S18,12 D5,10 G5,14 d9,12 d14,17 F19,18 B19,7 o8,9' },
    { id: 's3', nom: 'Les deux accoudoirs', idee: 'Une défense de chaque côté, trop loin pour s’aider. Écrase d’abord la première.', salle: 1, niveau: 1, dessin: 'S12,12 d6,13 d20,13 F12,7 B12,18 V7,18 E18,7' },
    { id: 's4', nom: 'La porte ouverte', idee: 'Le mur a un trou au sud. La Flemme n’a pas fini le chantier, évidemment.', salle: 2, niveau: 2, dessin: 'S12,11 d9,10 e17,12 #7,8>20,8>20,18>16,18 #7,9>7,18>11,18 F3,10 B22,12 V12,21 D9,14 G16,15 o11,20 o16,20' },
    { id: 's5', nom: 'Le tapis glissant', idee: 'Le chemin le plus simple est semé de peaux de banane. Fais le tour.', salle: 2, niveau: 2, dessin: 'S12,8 d10,6^3 e17,7 d13,13 n12,17 n13,18 n14,17 n15,18 n11,18 n16,17 F6,8 B20,10 V6,13 D19,14 #9,15>12,15 #15,15>18,15 o12,20 o15,20' },
    { id: 's6', nom: 'Le gros fauteuil', idee: 'Tout est enfermé avec lui. Un ouvrier ouvre le mur, les autres suivent.', salle: 2, niveau: 2, dessin: 'S12,12 e10,14 d16,11 d13,9 #8,7>19,7>19,18>8,18>8,8 D9,8^1 G16,14 F3,12 B22,13 V12,21 E13,3 P9,12' },
  ] },
  { id: 'chambre', nom: 'La Chambre', dit: 'Ici, le réveil est repoussé depuis 2019.', bases: [
    { id: 'c1', nom: 'Sous la couette', idee: 'Tout est serré l’un contre l’autre : parfait pour frapper en zone.', salle: 3, niveau: 2, dessin: 'S12,12 d10,12 e16,12 d12,10 e14,16 D9,9 G16,9 c9,15 V16,16 #8,8>19,8>19,19>8,19>8,9 F3,8 B3,16 E22,12 C12,22' },
    { id: 'c2', nom: 'Encore cinq minutes', idee: 'Un labyrinthe. Chaque détour coûte du temps : casse au plus court, ou vole.', salle: 3, niveau: 3, dessin: 'S12,12 d10,12 e16,14 #9,9>19,9>19,19>9,19>9,11 #6,6>22,6>22,22>17,22 #6,7>6,22>15,22 c12,16 D16,10^2 F2,11 B24,12 V12,2 E2,18 d3,7 C18,24 n16,20 n16,23 t10,20' },
    { id: 'c3', nom: 'Le réveil lancé', idee: 'Une catapulte bien trop forte pour toi. Colle-la : de près, elle ne voit rien.', salle: 3, niveau: 2, dessin: 'c12,12^5 S12,16 d8,17 e18,16 F6,8 B18,7 D7,12 G18,12 V12,22 E12,6 P16,20 o11,11 o15,11 o11,15' },
    { id: 'c4', nom: 'Les deux oreillers', idee: 'Le canapé à gauche, les défenses à droite. Choisis ton oreiller.', salle: 3, niveau: 3, dessin: 'S6,13 #4,9>12,9>12,18>4,18>4,10 #12,9>23,9>23,18>12,18 D9,10^1 e14,11 d14,15 c18,12 e21,15 d18,16 P10,16 G13,20 F13,5 B6,20 V6,4 E19,20 C18,4' },
    { id: 'c5', nom: 'La pile de linge', idee: 'Les réserves traînent dehors, le reste est bouclé. Un paradis de coureurs.', salle: 3, niveau: 3, dessin: 'S11,12 d10,10 e16,10 e10,16 c15,14 #9,9>18,9>18,18>9,18>9,10 D3,3 G22,3 F3,22 B22,22 D12,3 G12,22 F3,12 B22,12 V7,5 E18,20' },
    { id: 'c6', nom: 'Le lit deux places', idee: 'Deux murs l’un dans l’autre. Garde des ouvriers pour le second.', salle: 3, niveau: 3, dessin: 'S12,12 e10,13 d16,13 #9,10>18,10>18,17>9,17>9,11 #5,6>22,6>22,21>5,21>5,7 d12,7 e14,18 c18,18^2 D6,7 G19,7 V6,18 P10,8 F1,12 B24,12 E12,23 C12,2 n4,14 n23,14 t13,22' },
  ] },
  { id: 'bureau', nom: 'Le Bureau', dit: '« On en reparle lundi. » On est lundi depuis longtemps.', bases: [
    { id: 'b1', nom: 'La machine à café', idee: 'Un ventilo souffle sur la seule entrée. Passe par le mur, il regarde ailleurs.', salle: 4, niveau: 3, dessin: 'S12,8 v13,14^4 #8,5>19,5>19,17>16,17 #8,6>8,17>12,17 d9,13 e17,13 c9,8 e17,8 d10,6 D3,6 G22,6 F3,12 B22,12 V3,18 E22,18 C12,22 P7,20 n13,18 n14,19 n15,18' },
    { id: 'b2', nom: 'L’open space', idee: 'Aucun mur, des défenses partout. Avance groupé, une par une.', salle: 4, niveau: 3, dessin: 'S12,12 d6,6 d20,6 d6,20 d20,20 e13,5 e5,13 e21,13 e13,21 c8,9 c17,16 v10,17 D17,9 G9,13 F1,8 B24,9 V9,2 E17,2 C2,17 F16,24 P23,18 o11,11 o16,11 o11,16 o16,16' },
    { id: 'b3', nom: 'La réunion qui dure', idee: 'Un couloir de tapis roulants : on y marche beaucoup, on n’avance pas.', salle: 4, niveau: 4, dessin: 'S4,12 #2,9>25,9 #2,18>25,18 #2,10>2,17 #9,10>9,12 #9,15>9,17 t11,13 t13,14 t15,13 t17,14 t19,13 d10,10^3 d10,16^3 e14,10 e14,16 e19,10 d19,16 c5,5 v11,5 D3,20 G8,20 F14,20 B19,20 V16,4 E21,4 C22,12 P13,2' },
    { id: 'b4', nom: 'Le placard à dossiers', idee: 'Six casiers fermés. Tu n’as pas besoin de tous les ouvrir pour gagner.', salle: 4, niveau: 4, dessin: '#5,7>23,7>23,19>5,19>5,8 #11,8>11,18 #17,8>17,18 #6,13>22,13 S12,14 d12,9 e14,11 c7,9 D18,8 e7,15 d9,17 G18,15 v21,16^3 P6,17 d21,11 F1,8 B1,14 F25,8 B25,14 V7,3 E14,3 C8,22 V16,22' },
    { id: 'b5', nom: 'La clim à fond', idee: 'Deux ventilos se relaient. Les gros gabarits tiennent mieux au vent.', salle: 4, niveau: 4, dessin: 'S12,12 v10,10^5 v16,16^5 #8,8>19,8>19,19>8,19>8,9 e16,10 e10,16 d13,9 c12,16^3 d17,13 D3,3 G22,3 F3,22 B22,22 V12,3 E12,22 C3,12 P23,13 D21,8 n7,13 n20,14 n13,20' },
    { id: 'b6', nom: 'Le patron absent', idee: 'Le canapé géant est tout seul dehors : un disque facile. Les deux autres se méritent.', salle: 4, niveau: 4, dessin: 'S2,12 #9,6>23,6>23,21>9,21>9,7 #16,7>16,20 d11,8 e13,11 c11,14 d12,18 e18,8 c19,11 v19,15 e18,18 d21,17 D13,7 G20,7 V12,24 E18,24 F12,1 B18,1 C2,5 P5,20 F24,11 n10,13 t8,14' },
  ] },
  { id: 'canapeville', nom: 'Canapéville', dit: 'La capitale. Personne n’y a fait de lacet depuis des années.', bases: [
    { id: 'v1', nom: 'La rue des plaids', idee: 'Une base tout en longueur. Entre par un bout, ou coupe-la en deux.', salle: 5, niveau: 4, dessin: '#1,10>26,10>26,17>1,17>1,11 #8,11>8,16 #19,11>19,16 S12,12 e3,12 d6,14 c3,14^3 e10,14 b17,12^3 d17,15 e21,12 c23,13 d21,15 D9,5 G14,5 F3,5 B20,5 D9,19 G14,19 F3,19 B20,19 V12,1 E17,1 C12,23 P7,2 v10,11^3 n0,13 n27,14' },
    { id: 'v2', nom: 'Le concert de ronflements', idee: 'Les enceintes frappent tout ce qui s’approche. Tire de loin.', salle: 5, niveau: 5, dessin: 'S12,12 b10,12^4 b16,14^4 b13,16^4 #9,10>18,10>18,18>9,18>9,11 d7,7 d19,7 d7,20 d19,20 e13,7 e13,20 e6,13 e21,13 D2,3 G23,3 F2,22 B23,22 V9,3 E16,3 C9,23 V15,23 P3,13 F24,12' },
    { id: 'v3', nom: 'L’îlot central', idee: 'Le canapé au milieu, un fossé vide, puis des murs. Les défenses voient tout.', salle: 5, niveau: 5, dessin: 'S12,12 #11,11>16,11>16,16>11,16>11,12 #5,5>22,5>22,22>5,22>5,6 e6,6 e20,6 e6,20 e20,20 d13,6 d13,20 c6,12^4 c19,13^4 b7,17^3 v19,10^4 D9,6 G16,6 D9,19 G16,19 F1,12 B24,12 V12,1 E12,24 C2,2 P24,2 n9,14 n18,13 t13,18' },
    { id: 'v4', nom: 'Les quatre coins', idee: 'Quatre fortins qui se couvrent mal. Rase-les un par un.', salle: 5, niveau: 5, dessin: 'S12,12 #3,3>9,3>9,9>3,9>3,4 #18,3>24,3>24,9>18,9>18,4 #3,18>9,18>9,24>3,24>3,19 #18,18>24,18>24,24>18,24>18,19 e4,4 d7,7 c4,6^4 e22,4 d19,7 c19,4^4 e4,22 d7,19 b4,19^4 e22,22 d19,19 v22,19^4 D6,21 G19,21 D12,7 G12,18 F6,12 B19,12 V12,2 E12,23 C1,12 P25,13' },
    { id: 'v5', nom: 'Le grand labyrinthe', idee: 'Trois enceintes décalées. Le détour est long, le mur est épais : prépare ton passage.', salle: 6, niveau: 5, dessin: 'S11,13 #10,10>17,10>17,17>10,17>10,12 #6,7>21,7>21,20>14,20 #6,8>6,20>12,20 #3,4>24,4>24,16 #3,5>3,14 b13,11 e15,11 d13,8 e7,9 c7,12 v7,16 e18,9 c18,12 d18,16 b14,18 d8,18 c10,1 e4,5 d21,5 D16,1 G20,1 D1,16 G1,20 F5,23 B10,23 V15,23 E20,22 C25,17 P1,2 F25,8 n13,21 n13,19 t9,11' },
    { id: 'v6', nom: 'Le canapé originel', idee: 'Celui par qui tout a commencé. Prends tout le monde, lance la musique, et bonne série.', salle: 6, niveau: 6, dessin: 'S12,12 #9,9>18,9>18,18>9,18>9,10 #4,5>23,5>23,22>4,22>4,6 b10,12 b16,14 e10,16 e16,10 v13,10 v13,16^5 d6,6 e9,7 d13,6 d17,7 d20,6 c5,9 c20,9 c12,19 e5,15 e21,15 d6,19 d19,19 D9,19 G16,19 V5,12^5 V20,12^5 E1,1 D12,1 G16,1 F1,8 B1,13 F25,8 B25,13 F6,24 B11,24 C16,24 P21,24 F24,24 n8,13 n19,13 n13,8 t15,21 t8,17' },
  ] },
]
export const TOUTES = CAMPAGNE.flatMap((q) => q.bases.map((b) => ({ ...b, quartier: q.id })))
export const butinDe = (b: BaseCampagne): number => Math.round((BUTIN[b.salle - 1]! * 1.4) / 50) * 50
