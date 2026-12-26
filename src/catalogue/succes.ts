import type { Partie } from '../domaine/types.ts'
import { niveauSalle } from '../domaine/partie.ts'
import { totalDisques } from '../domaine/campagne.ts'

export interface Succes { id: string; nom: string; dit: string; but: number; medailles: number; mesure: (p: Partie) => number }
const c = (k: keyof Partie['compteurs']) => (p: Partie) => p.compteurs[k]
export const SUCCES: Succes[] = [
  { id: 'debout', nom: 'Debout', dit: 'Gagner un premier raid', but: 1, medailles: 5, mesure: c('victoires') },
  { id: 'recolte', nom: 'Rien ne se perd', dit: 'Récolter 20 000 ressources', but: 20_000, medailles: 5, mesure: c('recoltes') },
  { id: 'moisson', nom: 'Moisson', dit: 'Récolter 1 000 000 de ressources', but: 1_000_000, medailles: 20, mesure: c('recoltes') },
  { id: 'net', nom: 'Série propre', dit: 'Prendre 3 disques d’un coup', but: 1, medailles: 5, mesure: c('troisDisques') },
  { id: 'net10', nom: 'Sans repos', dit: 'Prendre 3 disques dix fois', but: 10, medailles: 15, mesure: c('troisDisques') },
  { id: 'murs', nom: 'Maçon du dimanche', dit: 'Poser ou améliorer 50 murs', but: 50, medailles: 5, mesure: c('murs') },
  { id: 'casse', nom: 'Déménageur', dit: 'Démolir 300 bâtiments de La Flemme', but: 300, medailles: 15, mesure: c('detruits') },
  { id: 'butin', nom: 'Remboursé', dit: 'Rapporter 200 000 ressources de raid', but: 200_000, medailles: 15, mesure: c('butin') },
  { id: 'tenu', nom: 'Repassez demain', dit: 'Repousser La Flemme cinq fois', but: 5, medailles: 10, mesure: c('repoussees') },
  { id: 'pouvoirs', nom: 'Encore une', dit: 'Lancer 20 pouvoirs de héros', but: 20, medailles: 10, mesure: c('pouvoirs') },
  { id: 'salle3', nom: 'Ça prend forme', dit: 'Atteindre la Grande Salle 3', but: 3, medailles: 10, mesure: niveauSalle },
  { id: 'salle6', nom: 'Le grand jeu', dit: 'Atteindre la Grande Salle 6', but: 6, medailles: 30, mesure: niveauSalle },
  { id: 'disques18', nom: 'Le Salon est libre', dit: 'Réunir 18 disques en campagne', but: 18, medailles: 10, mesure: (p) => totalDisques(p.campagne) },
  { id: 'disques72', nom: 'Plus aucune excuse', dit: 'Réunir les 72 disques', but: 72, medailles: 50, mesure: (p) => totalDisques(p.campagne) },
]
