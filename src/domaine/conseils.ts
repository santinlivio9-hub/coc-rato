import { BATIMENTS, estProducteur } from '../catalogue/batiments.ts'
import { BIENS } from '../catalogue/biens.ts'
import { pretesALivrer } from './commerce.ts'
import { hasard } from './hasard.ts'
import { ouvriersLibres, peutAmeliorer } from './partie.ts'
import { conseil } from './production.ts'
import type { Partie } from './types.ts'
import { enStock, remplissage, vendu, village } from './village.ts'

/** Un conseil sur l'état du village, dit par Livio (sérieux) ou Rato (moins). `vise` : le bâtiment dont il parle. */
export interface Conseil { dit: string; vise?: number }
/** Ce que Livio et Rato disent quand on les touche : ce qui serait utile maintenant, le plus pressé d'abord. `tour` fait défiler. */
export function conseils(p: Partie): Conseil[] {
  const l: Conseil[] = [], v = village(p), de = (t: string) => p.batiments.find((b) => b.type === t && b.niveau)
  const quai = de('quai'), prets = pretesALivrer(p)
  if (quai && prets) l.push({ dit: prets > 1 ? `${prets} commandes sont prêtes à partir. Le livreur s’échauffe.` : 'Une commande est prête à partir. Le livreur s’échauffe.', vise: quai.id })
  for (const b of p.batiments) {
    if (!b.niveau || b.chantier || b.pause) continue
    const r = conseil(p, b)
    if (r && !b.file?.length) l.push({ dit: `${majuscule(BATIMENTS[b.type].le)} ne fait rien. Tu as de quoi lancer des ${BIENS[r].plusieurs}.`, vise: b.id })
    if (b.vente && !vendu(p, b).rayons.some((e) => e && e.reste >= 1)) l.push({ dit: 'Les rayons sont vides. Les clients regardent le carrelage.', vise: b.id })
    if (estProducteur(b.type) && remplissage(p, b) >= 0.99) l.push({ dit: `${majuscule(BATIMENTS[b.type].le)} déborde. Une récolte, et ça repart.`, vise: b.id })
  }
  const isole = p.batiments.find((b) => b.niveau && !v.relies.has(b.id) && ['ferme', 'atelier', 'commerce'].includes(BATIMENTS[b.type].famille))
  if (isole) l.push({ dit: `${majuscule(BATIMENTS[isole.type].le)} n’est relié à rien. Un chemin jusqu’à la Grande Salle, et tout y va 10 % plus vite.`, vise: isole.id })
  if (v.main < 0.95) l.push({ dit: `${v.habitants} habitants pour ${v.emplois} postes. Une maison de plus, et tout accélère.` })
  if (v.parts.charme < 20) l.push({ dit: 'C’est un peu nu, par ici. Des fleurs, un banc, et les gens sourient.' })
  if (!p.repas && p.compteurs.repas === 0 && enStock(p, 'shaker') >= v.habitants) l.push({ dit: 'Tu as assez de shakers pour offrir une tournée. Le village s’en souviendra huit heures.' })
  if (ouvriersLibres(p) > 0 && p.batiments.some((b) => !peutAmeliorer(p, b))) l.push({ dit: 'Un ouvrier compte ses clous depuis tout à l’heure. Donne-lui un chantier.' })
  return l
}
const majuscule = (s: string): string => s[0]!.toUpperCase() + s.slice(1)
const BLAGUES = {
  livio: ['Tout tourne. C’est louche, mais tout tourne.', 'Un village, c’est comme une séance : on avance série par série.', 'Rien à signaler. Profite, ça ne dure jamais.'],
  rato: ['Tout roule. J’ai donc le droit de m’asseoir. Debout.', 'J’ai compté les arbres. Deux fois. Il est temps de couper.', 'On va chez les voisins ? Ils dorment. Enfin, plus que d’habitude.'],
}
export function conseilDe(p: Partie, qui: 'livio' | 'rato', tour: number): Conseil {
  const l = conseils(p)
  // Une fois sur trois, une blague plutôt qu'un conseil.
  return l.length && tour % 3 !== 2 ? l[tour % l.length]! : { dit: hasard(p.naissance + tour * 17).choix(BLAGUES[qui]) }
}
