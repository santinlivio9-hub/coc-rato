import { placesPrises } from '../domaine/equipe.ts'
import type { Partie } from '../domaine/types.ts'
import { niveauSalle, village } from '../domaine/village.ts'
import { totalDisques } from '../domaine/campagne.ts'
import { estPlein, type TypeBatiment } from './batiments.ts'
import type { Bien } from './biens.ts'

/** Fil conducteur. Une mission à la fois sur le terrain, trois au plus dans le carnet. Aucune n'expire. */
export interface Mission {
  id: string
  qui: 'livio' | 'rato'
  titre: string
  dit: string
  but: number
  mesure: (p: Partie) => number
  pieces: number
  medailles?: number
  biens?: Partial<Record<Bien, number>>
  /** Grande Salle à partir de laquelle elle se propose. */
  salle?: number
  /** Bâtiment à montrer du doigt sur le terrain, ou bouton à éclairer. */
  vise?: TypeBatiment | 'dormeur'
  bouton?: 'construire' | 'stock' | 'commandes' | 'piller'
}
const c = (k: keyof Partie['compteurs']) => (p: Partie) => p.compteurs[k]
/** Bâtis pour de bon : un chantier ne compte pas encore. */
const bati = (t: TypeBatiment) => (p: Partie) => p.batiments.filter((b) => b.type === t && b.niveau > 0).length
const batir = (id: string, t: TypeBatiment, titre: string, dit: string, pieces: number, plus: Partial<Mission> = {}): Mission => ({ id, qui: 'livio', titre, dit, but: 1, mesure: bati(t), pieces, bouton: 'construire', ...plus })

export const MISSIONS: Mission[] = [
  { id: 'recolte', qui: 'livio', titre: 'Première récolte', dit: 'Le champ est mûr. Touche sa bulle, il ne va pas se vider tout seul.', but: 1, mesure: c('recoltes'), pieces: 30, vise: 'champ' },
  { id: 'shakers', qui: 'rato', titre: 'Secoue-moi ça', dit: 'Deux laits, un shaker. Lance une fournée au Bar, puis ramasse-la.', but: 5, mesure: c('fabriques'), pieces: 40, vise: 'bar' },
  { id: 'rayon', qui: 'livio', titre: 'Ouverture de la boutique', dit: 'Mets tes shakers en rayon. Les clients viennent à pied, eux.', but: 1, mesure: c('garnis'), pieces: 50, biens: { bois: 20 }, vise: 'boutique' },
  batir('scierie', 'scierie', 'Du bois d’abord', 'Tout se construit avec du bois. Bâtis une scierie, on ne va pas démonter les bancs.', 60),
  { id: 'reveil', qui: 'rato', titre: 'Debout là-dedans', dit: 'Quelqu’un dort au milieu du village. Touche-le pour le réveiller.', but: 1, mesure: c('reveils'), pieces: 40, medailles: 1, vise: 'dormeur' },
  { id: 'maison', qui: 'livio', titre: 'Des voisins', dit: 'Plus d’habitants, plus de bras. Bâtis une deuxième maison.', but: 2, mesure: bati('maison'), pieces: 60, biens: { bois: 20 }, bouton: 'construire' },
  batir('quai', 'quai', 'Un quai, des commandes', 'Des gens veulent acheter en gros. Il leur faut un quai.', 60, { biens: { lait: 20 } }),
  { id: 'commande', qui: 'rato', titre: 'Livré à l’heure', dit: 'Prépare une commande et livre-la. Ça paie moitié plus que la boutique.', but: 1, mesure: c('commandes'), pieces: 80, medailles: 1, bouton: 'commandes' },
  { id: 'champ2', qui: 'livio', titre: 'Deux champs valent mieux', dit: 'Plante un deuxième champ d’avoine. Il poussera pendant ta sieste.', but: 2, mesure: bati('champ'), pieces: 60, bouton: 'construire' },
  batir('vestiaire', 'vestiaire', 'Le vestiaire', 'La Flemme a tout pris au village d’à côté. On va le reprendre. Il faut un vestiaire.', 80, { qui: 'rato' }),
  batir('entrainement', 'entrainement', 'On s’échauffe', 'Une salle d’entraînement, et les volontaires arriveront.', 80, { biens: { shaker: 12 } }),
  { id: 'equipe', qui: 'rato', titre: 'Dix volontaires', dit: 'Forme une équipe d’au moins dix. Ils se paient en shakers.', but: 10, mesure: (p) => (p.compteurs.raids ? 10 : placesPrises(p.equipe)), pieces: 60, bouton: 'piller' },
  { id: 'raid', qui: 'rato', titre: 'Premier pillage', dit: 'Le premier village du Salon dort à poings fermés. On y va.', but: 1, mesure: c('victoires'), pieces: 120, medailles: 3, bouton: 'piller' },
  batir('fonderie', 'fonderie', 'Couler la fonte', 'Sans fonte, pas d’améliorations. Bâtis une fonderie.', 80),
  { id: 'reserve', qui: 'livio', titre: 'Faire de la place', dit: 'Tes réserves débordent. Bâtis un Frigo géant ou un Dépôt.', but: 1, mesure: (p) => bati('frigo')(p) + bati('depot')(p), pieces: 80, bouton: 'construire' },
  { id: 'salle2', qui: 'livio', titre: 'Voir plus grand', dit: 'Agrandis la Grande Salle au niveau 2. Touche-la pour voir ce qu’il lui faut.', but: 2, mesure: niveauSalle, pieces: 200, medailles: 5, vise: 'salle' },

  batir('cuisine', 'cuisine', 'Aux fourneaux', 'On ne tient pas une journée sur du lait. Ouvre une cuisine.', 300, { salle: 2 }),
  batir('poulailler', 'poulailler', 'Le réveil à plumes', 'Des œufs frais, et un coq qui ne connaît pas la fonction « rappel ».', 300, { salle: 2, qui: 'rato' }),
  { id: 'repas', qui: 'livio', titre: 'C’est ma tournée', dit: 'Offre un repas au village : tout le monde travaille mieux le ventre plein.', but: 1, mesure: c('repas'), pieces: 300, medailles: 2, salle: 2, bouton: 'stock' },
  batir('marche', 'marche', 'Jour de marché', 'Un marché pour vendre le surplus et acheter ce qui manque.', 300, { salle: 2 }),
  { id: 'charme', qui: 'rato', titre: 'Un peu de couleur', dit: 'Des fleurs, un banc, un lampadaire. Atteins 20 points de charme.', but: 20, mesure: (p) => Math.floor(village(p).charme), pieces: 300, medailles: 2, salle: 2, bouton: 'construire' },
  { id: 'parcelle', qui: 'livio', titre: 'Le terrain d’à côté', dit: 'Achète une parcelle voisine. Touche l’herbe au-delà de la clôture.', but: 5, mesure: (p) => p.parcelles.length, pieces: 300, salle: 2 },
  batir('podium', 'podium', 'Une place au soleil', 'Construis un podium. Je viendrai piller avec vous.', 400, { salle: 2 }),
  { id: 'reliees', qui: 'rato', titre: 'Tous les chemins', dit: 'Relie dix bâtiments à la Grande Salle : ils iront 10 % plus vite.', but: 10, mesure: (p) => p.batiments.filter((b) => b.type !== 'salle' && estPlein(b.type) && village(p).relies.has(b.id)).length, pieces: 300, medailles: 1, salle: 2, bouton: 'construire' },
  { id: 'commandes8', qui: 'livio', titre: 'Carnet plein', dit: 'Livre huit commandes. Les clients se passent le mot.', but: 8, mesure: c('commandes'), pieces: 500, medailles: 2, salle: 2, bouton: 'commandes' },
  { id: 'disques6', qui: 'rato', titre: 'Le Salon se vide', dit: 'Réunis six disques dans les villages de La Flemme.', but: 6, mesure: (p) => totalDisques(p.campagne), pieces: 600, medailles: 3, salle: 2, bouton: 'piller' },
  { id: 'salle3', qui: 'livio', titre: 'Un vrai village', dit: 'La Grande Salle au niveau 3. On va manquer de casiers.', but: 3, mesure: niveauSalle, pieces: 1_500, medailles: 8, salle: 2, vise: 'salle' },

  batir('forge', 'forge', 'Fait maison', 'Une forge, et tes haltères porteront le nom du village.', 1_500, { salle: 3 }),
  batir('serre', 'serre', 'Bananes d’hiver', 'Une serre à bananes. Et on jette les peaux à la poubelle.', 1_500, { salle: 3, qui: 'rato' }),
  batir('coach', 'coach', 'Un coach à l’heure', 'Un bureau pour le coach. Il est déjà devant la porte.', 1_500, { salle: 3 }),
  { id: 'bonheur70', qui: 'rato', titre: 'Le sourire du lundi', dit: 'Amène le bonheur du village à 70.', but: 70, mesure: (p) => village(p).bonheur, pieces: 2_000, medailles: 3, salle: 3 },
  { id: 'fabriques500', qui: 'livio', titre: 'À la chaîne', dit: 'Fabrique 1 000 produits dans tes ateliers.', but: 1_000, mesure: c('fabriques'), pieces: 2_500, medailles: 3, salle: 3 },
  { id: 'reveils10', qui: 'rato', titre: 'Service réveil', dit: 'Réveille dix flemmards. Avec le sourire.', but: 10, mesure: c('reveils'), pieces: 1_500, medailles: 3, salle: 3 },
  { id: 'disques18', qui: 'rato', titre: 'Le Salon est libre', dit: 'Réunis dix-huit disques.', but: 18, mesure: (p) => totalDisques(p.campagne), pieces: 4_000, medailles: 5, salle: 3, bouton: 'piller' },
  { id: 'salle4', qui: 'livio', titre: 'On ne s’arrête plus', dit: 'La Grande Salle au niveau 4. Rato demande déjà sa place sur le podium.', but: 4, mesure: niveauSalle, pieces: 6_000, medailles: 10, salle: 3, vise: 'salle' },

  batir('menuiserie', 'menuiserie', 'Du bois qui sert', 'Une menuiserie pour les box de saut, puis les bancs.', 6_000, { salle: 4 }),
  batir('coton', 'coton', 'Doux mais utile', 'Un champ de coton. Interdiction de s’y allonger.', 6_000, { salle: 4, qui: 'rato' }),
  batir('kiosque', 'kiosque', 'Musique', 'Un kiosque à musique. La playlist est négociable, pas le volume.', 6_000, { salle: 4 }),
  { id: 'parcelles10', qui: 'livio', titre: 'Propriétaire', dit: 'Possède dix parcelles.', but: 10, mesure: (p) => p.parcelles.length, pieces: 8_000, medailles: 4, salle: 4 },
  { id: 'coffre', qui: 'livio', titre: 'De quoi voir venir', dit: 'Gagne 300 000 pièces au total.', but: 300_000, mesure: c('gagne'), pieces: 10_000, medailles: 5, salle: 4 },
  { id: 'disques36', qui: 'rato', titre: 'Réveil général', dit: 'Réunis trente-six disques.', but: 36, mesure: (p) => totalDisques(p.campagne), pieces: 15_000, medailles: 6, salle: 4, bouton: 'piller' },
  { id: 'salle5', qui: 'livio', titre: 'Ça se voit de loin', dit: 'La Grande Salle au niveau 5.', but: 5, mesure: niveauSalle, pieces: 20_000, medailles: 15, salle: 4, vise: 'salle' },

  batir('couture', 'couture', 'Sur mesure', 'Un atelier de couture. Le débardeur du village sera collector.', 20_000, { salle: 5 }),
  batir('parc', 'parc', 'Pour les petits', 'Une aire de jeux. Les barres parallèles sont pour les grands, normalement.', 20_000, { salle: 5, qui: 'rato' }),
  { id: 'habitants60', qui: 'livio', titre: 'Heure de pointe', dit: 'Loge soixante habitants.', but: 60, mesure: (p) => village(p).habitants, pieces: 25_000, medailles: 6, salle: 5 },
  { id: 'commandes80', qui: 'rato', titre: 'Réputation', dit: 'Livre quatre-vingts commandes.', but: 80, mesure: c('commandes'), pieces: 30_000, medailles: 8, salle: 5, bouton: 'commandes' },
  { id: 'salle6', qui: 'livio', titre: 'Le grand jeu', dit: 'La Grande Salle au niveau 6. On commence à la voir depuis la nationale.', but: 6, mesure: niveauSalle, pieces: 60_000, medailles: 25, salle: 5, vise: 'salle' },
  { id: 'bonheur95', qui: 'rato', titre: 'Le village parfait', dit: 'Amène le bonheur à 95. Même La Flemme voudra s’installer.', but: 95, mesure: (p) => village(p).bonheur, pieces: 60_000, medailles: 15, salle: 6 },
  { id: 'disques72', qui: 'rato', titre: 'Plus aucune excuse', dit: 'Réunis les soixante-douze disques.', but: 72, mesure: (p) => totalDisques(p.campagne), pieces: 100_000, medailles: 40, salle: 6, bouton: 'piller' },
  { id: 'etage10', qui: 'rato', titre: 'La Tournée commence', dit: 'Gagne dix étages de la Tournée. Le onzième t’attend déjà.', but: 10, mesure: (p) => p.etage, pieces: 80_000, medailles: 8, salle: 6, bouton: 'piller' },
  { id: 'salle7', qui: 'livio', titre: 'Changement de décor', dit: 'La Grande Salle au niveau 7. L’émeraude lui va bien.', but: 7, mesure: niveauSalle, pieces: 120_000, medailles: 30, salle: 6, vise: 'salle' },

  batir('piscine', 'piscine', 'Tout le monde à l’eau', 'Une piscine de vingt-cinq mètres. Bonnet obligatoire, même pour moi.', 120_000, { salle: 7, qui: 'rato' }),
  { id: 'habitants120', qui: 'livio', titre: 'Complet', dit: 'Loge cent vingt habitants.', but: 120, mesure: (p) => village(p).habitants, pieces: 150_000, medailles: 10, salle: 7 },
  { id: 'commandes250', qui: 'rato', titre: 'Fournisseur officiel', dit: 'Livre deux cent cinquante commandes.', but: 250, mesure: c('commandes'), pieces: 180_000, medailles: 12, salle: 7, bouton: 'commandes' },
  { id: 'parcelles24', qui: 'livio', titre: 'Grand propriétaire', dit: 'Possède vingt-quatre parcelles.', but: 24, mesure: (p) => p.parcelles.length, pieces: 200_000, medailles: 12, salle: 7 },
  { id: 'salle8', qui: 'livio', titre: 'Encore une marche', dit: 'La Grande Salle au niveau 8.', but: 8, mesure: niveauSalle, pieces: 250_000, medailles: 35, salle: 7, vise: 'salle' },

  { id: 'fabriques50k', qui: 'livio', titre: 'Zone industrielle', dit: 'Fabrique cinquante mille produits. À la main, évidemment.', but: 50_000, mesure: c('fabriques'), pieces: 300_000, medailles: 15, salle: 8 },
  { id: 'reveils150', qui: 'rato', titre: 'Plus personne ne dort', dit: 'Réveille cent cinquante flemmards.', but: 150, mesure: c('reveils'), pieces: 300_000, medailles: 15, salle: 8 },
  { id: 'salle9', qui: 'livio', titre: 'Violet royal', dit: 'La Grande Salle au niveau 9. On la voit de la vallée d’à côté.', but: 9, mesure: niveauSalle, pieces: 500_000, medailles: 40, salle: 8, vise: 'salle' },

  batir('stade', 'stade', 'Le grand stade', 'Quatre cents mètres de piste et des gradins. Reste à trouver des coureurs.', 500_000, { salle: 9 }),
  { id: 'coffre100m', qui: 'livio', titre: 'De quoi voir très loin', dit: 'Gagne cinquante millions de pièces au total.', but: 50_000_000, mesure: c('gagne'), pieces: 600_000, medailles: 20, salle: 9 },
  { id: 'salle10', qui: 'livio', titre: 'Le sommet', dit: 'La Grande Salle au niveau 10. Il ne reste que les étoiles.', but: 10, mesure: niveauSalle, pieces: 1_000_000, medailles: 60, salle: 9, vise: 'salle' },
  { id: 'etoile', qui: 'rato', titre: 'Première étoile', dit: 'Offre une étoile au village. Regarde du côté de ta carrière.', but: 1, mesure: (p) => p.etoiles, pieces: 1_000_000, medailles: 50, salle: 10 },
]
/** Les premières missions apprennent le jeu : tant qu'elles durent, une seule à la fois. */
export const MISSIONS_GUIDE = 16
