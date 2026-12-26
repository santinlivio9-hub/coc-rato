import { estPlein } from '../catalogue/batiments.ts'
import { pretesALivrer } from '../domaine/commerce.ts'
import { cadeauPret, niveauFort, nombreSacs, palierPret, seanceFaite } from '../domaine/jour.ts'
import { missionsAPrendre } from '../domaine/missions.ts'
import { paliersAPrendre } from '../domaine/saison.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import type { Partie } from '../domaine/types.ts'
import { niveauDe } from '../domaine/village.ts'
import { lire } from '../etat/jeu.ts'
import { changerMode } from '../etat/mode.ts'
import type { Dessin } from '../rendu/images.ts'

/** Une page : son adresse, et ce qui y attend. `si` : elle n'existe pas encore sans cela. `faire` : une action au lieu d'une page. */
export interface Page { vers: string; nom: string; n?: (p: Partie) => number; si?: (p: Partie) => boolean; faire?: () => void }
export interface Rubrique { id: string; nom: string; image: Dessin; pages: Page[] }

const amenager = (): void => changerMode({ m: 'amenager', places: lire().batiments.map((b) => ({ id: b.id, x: b.x, y: b.y })), passe: [], futur: [], tenu: null })

/** Tout le jeu, rangé une seule fois : les boutons du village, la colonne des menus et leurs onglets viennent d'ici. */
export const RUBRIQUES: Rubrique[] = [
  { id: 'piller', nom: 'Piller', image: 'drapeau', pages: [
    { vers: '/piller', nom: 'Où aller' }, { vers: '/equipe', nom: 'Équipiers' }, { vers: '/equipe?vue=heros', nom: 'Héros' }, { vers: '/equipe?vue=aides', nom: 'Aides' },
    { vers: '/coach', nom: 'Coach', si: (p) => niveauDe(p, 'coach') > 0 }, { vers: '/journal', nom: 'Journal' },
  ] },
  { id: 'cadeaux', nom: 'Cadeaux', image: 'cadeau', pages: [
    { vers: '/jour', nom: 'Aujourd’hui', n: (p) => p.jour.seances.filter((e) => !e.prise && seanceFaite(p, e)).length + (palierPret(p) ? 1 : 0) + (cadeauPret(p) ? 1 : 0) },
    { vers: '/missions', nom: 'Missions', n: missionsAPrendre }, { vers: '/succes', nom: 'Succès', n: succesAPrendre }, { vers: '/jour?vue=saison', nom: 'Saison', n: (p) => paliersAPrendre(p).length },
    { vers: '/jour?vue=sacs', nom: 'Sacs', n: nombreSacs }, { vers: '/jour?vue=carriere', nom: 'Carrière', n: (p) => niveauFort(p) - p.rang },
  ] },
  { id: 'habitants', nom: 'Habitants', image: 'habitants', pages: [
    { vers: '/habitants', nom: 'Bonheur' }, { vers: '/habitants?vue=repas', nom: 'Repas' }, { vers: '/habitants?vue=gens', nom: 'Qui fait quoi' }, { vers: '/garde-robe', nom: 'Garde-robe' }, { vers: '/jour?vue=promos', nom: 'Promos' },
  ] },
  { id: 'commerce', nom: 'Commerce', image: 'caisse', pages: [
    { vers: '/reserve', nom: 'Réserve' }, { vers: '/commandes', nom: 'Commandes', n: pretesALivrer }, { vers: '/marche', nom: 'Marché', si: (p) => niveauDe(p, 'marche') > 0 }, { vers: '/comptes', nom: 'Comptes' },
  ] },
  { id: 'construire', nom: 'Construire', image: 'marteau', pages: [
    { vers: '/construire', nom: 'Nouveau' }, { vers: '/chantiers', nom: 'Ouvriers' }, { vers: '/batiments', nom: 'Mes bâtiments', si: (p) => p.batiments.some((b) => estPlein(b.type)) }, { vers: '/', nom: 'Aménager', faire: amenager },
  ] },
  { id: 'reglages', nom: 'Réglages', image: 'rouage', pages: [{ vers: '/reglages', nom: 'Réglages' }] },
]
/** La rubrique et la page d'une adresse, ou rien si elle s'ouvre seule. */
export function situer(chemin: string, recherche: string): { r: Rubrique; page: Page } | null {
  const vue = new URLSearchParams(recherche).get('vue'), voulu = vue ? `${chemin}?vue=${vue}` : chemin
  for (const v of [voulu, chemin]) for (const r of RUBRIQUES) { const page = r.pages.find((e) => e.vers === v && !e.faire); if (page) return { r, page } }
  return null
}
export const aPrendre = (p: Partie, r: Rubrique): number => r.pages.reduce((s, e) => s + (e.n?.(p) ?? 0), 0)
/** On entre là où quelque chose attend, sinon par la première page. */
export const entree = (p: Partie, r: Rubrique): string => (r.pages.find((e) => (e.n?.(p) ?? 0) > 0) ?? r.pages[0]!).vers
