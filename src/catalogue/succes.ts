import { totalDisques } from '../domaine/campagne.ts'
import type { Partie } from '../domaine/types.ts'
import { niveauSalle, village } from '../domaine/village.ts'

export interface Succes { id: string; nom: string; dit: string; but: number; medailles: number; mesure: (p: Partie) => number }
const c = (k: keyof Partie['compteurs']) => (p: Partie) => p.compteurs[k]
export const SUCCES: Succes[] = [
  { id: 'recolte', nom: 'Rien ne se perd', dit: 'Récolter 10 000 matières', but: 10_000, medailles: 5, mesure: c('recoltes') },
  { id: 'moisson', nom: 'Moisson', dit: 'Récolter 500 000 matières', but: 500_000, medailles: 20, mesure: c('recoltes') },
  { id: 'artisan', nom: 'Artisan', dit: 'Fabriquer 2 000 produits', but: 2_000, medailles: 8, mesure: c('fabriques') },
  { id: 'usine', nom: 'Fait main, à la chaîne', dit: 'Fabriquer 30 000 produits', but: 30_000, medailles: 20, mesure: c('fabriques') },
  { id: 'commercant', nom: 'Bonjour, ce sera tout ?', dit: 'Encaisser 50 000 pièces en boutique', but: 50_000, medailles: 8, mesure: c('ventes') },
  { id: 'magnat', nom: 'Magnat du shaker', dit: 'Gagner 2 000 000 de pièces', but: 2_000_000, medailles: 30, mesure: c('gagne') },
  { id: 'livreur', nom: 'Toujours à l’heure', dit: 'Livrer 25 commandes', but: 25, medailles: 8, mesure: c('commandes') },
  { id: 'livreur200', nom: 'Sans adresse inconnue', dit: 'Livrer 200 commandes', but: 200, medailles: 25, mesure: c('commandes') },
  { id: 'reveil', nom: 'Réveil humain', dit: 'Réveiller 40 flemmards', but: 40, medailles: 10, mesure: c('reveils') },
  { id: 'jardin', nom: 'Jardinier', dit: 'Dégager 60 arbres, souches et rochers', but: 60, medailles: 8, mesure: c('degages') },
  { id: 'traiteur', nom: 'La table est mise', dit: 'Offrir 20 repas', but: 20, medailles: 12, mesure: c('repas') },
  { id: 'heureux', nom: 'Personne ne râle', dit: 'Atteindre 90 de bonheur', but: 90, medailles: 12, mesure: (p) => village(p).bonheur },
  { id: 'net', nom: 'Série propre', dit: 'Prendre 3 disques d’un coup', but: 1, medailles: 5, mesure: c('troisDisques') },
  { id: 'net10', nom: 'Sans repos', dit: 'Prendre 3 disques dix fois', but: 10, medailles: 15, mesure: c('troisDisques') },
  { id: 'casse', nom: 'Déménageur', dit: 'Démolir 300 bâtiments de La Flemme', but: 300, medailles: 15, mesure: c('detruits') },
  { id: 'butin', nom: 'Remboursé', dit: 'Rapporter 200 000 pièces de pillage', but: 200_000, medailles: 15, mesure: c('butin') },
  { id: 'pouvoirs', nom: 'Encore une', dit: 'Lancer 20 pouvoirs de héros', but: 20, medailles: 10, mesure: c('pouvoirs') },
  { id: 'trophees', nom: 'Collectionneur', dit: 'Gagner les 4 trophées de La Flemme', but: 4, medailles: 25, mesure: (p) => p.trophees.length },
  { id: 'disques72', nom: 'Plus aucune excuse', dit: 'Réunir les 72 disques', but: 72, medailles: 50, mesure: (p) => totalDisques(p.campagne) },
  { id: 'salle6', nom: 'Le grand jeu', dit: 'Atteindre la Grande Salle 6', but: 6, medailles: 30, mesure: niveauSalle },
  { id: 'salle10', nom: 'Au sommet', dit: 'Atteindre la Grande Salle 10', but: 10, medailles: 100, mesure: niveauSalle },
  { id: 'moisson2', nom: 'Grenier de la région', dit: 'Récolter 20 000 000 de matières', but: 20_000_000, medailles: 40, mesure: c('recoltes') },
  { id: 'magnat2', nom: 'Fortune du muscle', dit: 'Gagner 100 000 000 de pièces', but: 100_000_000, medailles: 60, mesure: c('gagne') },
  { id: 'livreur800', nom: 'Le camion connaît la route', dit: 'Livrer 800 commandes', but: 800, medailles: 50, mesure: c('commandes') },
  { id: 'seances30', nom: 'Une bonne habitude', dit: 'Finir 30 séances du jour', but: 30, medailles: 15, mesure: c('seances') },
  { id: 'seances300', nom: 'Même le dimanche', dit: 'Finir 300 séances du jour', but: 300, medailles: 60, mesure: c('seances') },
  { id: 'etage30', nom: 'Grand voyageur', dit: 'Gagner 30 étages de la Tournée', but: 30, medailles: 30, mesure: (p) => p.etage },
  { id: 'etage100', nom: 'Sans ascenseur', dit: 'Gagner 100 étages de la Tournée', but: 100, medailles: 100, mesure: (p) => p.etage },
  { id: 'presence28', nom: 'Carnet rempli', dit: 'Pointer 28 fois', but: 28, medailles: 28, mesure: (p) => p.jour.presence },
  { id: 'style40', nom: 'Dressing ouvert', dit: 'Posséder 40 vêtements gagnés', but: 40, medailles: 20, mesure: (p) => p.garde.articles.length },
  { id: 'style150', nom: 'Plus un cintre de libre', dit: 'Posséder 150 vêtements gagnés', but: 150, medailles: 60, mesure: (p) => p.garde.articles.length },
  { id: 'etoiles5', nom: 'Constellation', dit: 'Offrir 5 étoiles au village', but: 5, medailles: 60, mesure: (p) => p.etoiles },
]
