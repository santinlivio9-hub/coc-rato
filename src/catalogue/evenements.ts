/** Événement du jour : un petit plus, jamais une pénalité. Tout s'applique au moment où l'on agit. */
export interface Evenement { id: string; nom: string; dit: string; /** Prix du marché, durée des chantiers, primes des commandes, butin, prix des parcelles : facteur. */ marche?: number; chantier?: number; commande?: number; butin?: number; terrain?: number; reveil?: number }
export const EVENEMENTS: Evenement[] = [
  { id: 'marche', nom: 'Grand marché', dit: 'Le marché achète 15 % plus cher aujourd’hui.', marche: 1.15 },
  { id: 'renfort', nom: 'Coup de main', dit: 'Des voisins aident : chantiers 20 % plus courts.', chantier: 0.8 },
  { id: 'pourboires', nom: 'Jour de paie', dit: 'Les clients du quai laissent 15 % de pourboire.', commande: 1.15 },
  { id: 'sieste', nom: 'Grande sieste', dit: 'La Flemme dort encore plus que d’habitude : 25 % de butin en plus.', butin: 1.25 },
  { id: 'cadastre', nom: 'Soldes du cadastre', dit: 'Les parcelles sont à 20 % de moins.', terrain: 0.8 },
  { id: 'poches', nom: 'Poches trouées', dit: 'Les flemmards réveillés laissent deux fois plus de monnaie.', reveil: 2 },
  { id: 'calme', nom: 'Jour tranquille', dit: 'Rien de spécial. Personne n’a d’excuse.' },
]
