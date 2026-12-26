/** Le premier jour : on fait une fois chaque geste, pour de vrai. Une phrase par moment, et une seule chose à toucher à la fois. */
export interface Etape {
  id: 'bienvenue' | 'recolte' | 'paie' | 'fabriquer' | 'paie2' | 'vendre' | 'paie3' | 'construire' | 'ouvriers' | 'cadeau' | 'commerce' | 'piller' | 'fin'
  qui: 'livio' | 'rato'
  /** `ici` : la phrase de départ. Les autres suivent ce que fait le joueur (voir ecrans/Tuto.tsx). */
  dit: { ici: string } & Record<string, string>
  /** Une étape qui explique seulement : elle se passe avec ce bouton. */
  bouton?: string
}
export const ETAPES: Etape[] = [
  { id: 'bienvenue', qui: 'livio', dit: { ici: 'Bienvenue ! Ce village est à toi, et il lui fallait quelqu’un de réveillé. Je te montre tout en deux minutes.' }, bouton: 'On y va' },
  { id: 'recolte', qui: 'livio', dit: { ici: 'Le champ est mûr. Touche-le pour récolter.' } },
  { id: 'paie', qui: 'livio', dit: { ici: 'Mission faite. Chaque mission te paie : prends.' } },
  { id: 'fabriquer', qui: 'rato', dit: { ici: 'À mon tour. Touche le Bar à shakers.', lancer: 'Deux laits, un shaker. Lance une fournée.', finir: 'Elle se fait toute seule, même jeu fermé. Cette fois, finis-la avec une médaille.', ramasser: 'C’est prêt. Ramasse.' } },
  { id: 'paie2', qui: 'rato', dit: { ici: 'Encore une mission de faite. Prends.' } },
  { id: 'vendre', qui: 'livio', dit: { ici: 'Des shakers, il faut les vendre. Touche la Boutique.', garnir: 'Remplis tous les rayons d’un coup.' } },
  { id: 'paie3', qui: 'livio', dit: { ici: 'Les clients arrivent. Prends ta paie.' } },
  { id: 'construire', qui: 'livio', dit: { ici: 'Tout se construit avec du bois. Ouvre Construire.', choisir: 'Choisis la Scierie.', poser: 'Fais-la glisser où tu veux, puis touche « Poser ici ».' } },
  { id: 'ouvriers', qui: 'livio', dit: { ici: 'Un ouvrier s’en occupe. Ici, tu vois combien sont libres.' }, bouton: 'Compris' },
  { id: 'cadeau', qui: 'rato', dit: { ici: 'Il y a un cadeau par jour. Ouvre Cadeaux.', prendre: 'Prends-le. Si tu sautes un jour, rien n’est perdu.' } },
  { id: 'commerce', qui: 'livio', dit: { ici: 'Commerce : ta réserve, les commandes à livrer, puis le marché.' }, bouton: 'Compris' },
  { id: 'piller', qui: 'rato', dit: { ici: 'Piller : La Flemme a tout volé dans la vallée, on ira le reprendre. D’abord, un vestiaire et des volontaires.' }, bouton: 'Compris' },
  { id: 'fin', qui: 'livio', dit: { ici: 'Tu ne sais pas quoi faire ? La mission est toujours ici. À toi de jouer.' }, bouton: 'C’est parti' },
]
export const DIT_ENTRER = 'Bien visé. Maintenant, entre.'
export const DIT_FERMER = 'Ferme la fenêtre pour revenir au village.'
/** Moins de missions que ça : on n'a pas encore vraiment commencé, le tutoriel se propose aussi aux parties d'avant. */
export const MISSIONS_CONNU = 3
export const TUTO_FINI = 99
