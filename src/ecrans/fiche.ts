import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import { DEFENSES } from '../catalogue/defenses.ts'
import { HEURES_PLEIN, OUVRIERS, PLACES_VESTIAIRE, PRODUCTION, RESERVE_DEPOT, RESERVE_SALLE } from '../catalogue/economie.ts'
import { DEBLOQUE, EQUIPIERS, FORCE, TYPES_EQUIPIERS } from '../catalogue/equipiers.ts'
import { nombre } from '../domaine/temps.ts'

const un = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
/** Ce qu'un bâtiment donne à un niveau : lignes comparables d'un niveau à l'autre. `rang` : le combientième vestiaire. */
export function effets(type: TypeBatiment, niveau: number, rang = 0): [string, string][] {
  const i = Math.max(1, niveau) - 1, f = BATIMENTS[type], d = DEFENSES[type], r: [string, string][] = []
  if (type === 'salle') r.push(['Réserve de chaque ressource', nombre(RESERVE_SALLE[i]!)], ['Ouvriers', String(OUVRIERS[i]!)], ['Murs permis', String(BATIMENTS.mur.nombre[i]!)])
  if (type === 'fonderie' || type === 'bar') r.push(['Production par heure', nombre(PRODUCTION[i]!)], ['Plein en 10 h', nombre(PRODUCTION[i]! * HEURES_PLEIN)])
  if (type === 'depot' || type === 'frigo') r.push(['Réserve en plus', nombre(RESERVE_DEPOT[i]!)])
  if (type === 'vestiaire') r.push(['Places dans l’équipe', String(PLACES_VESTIAIRE[Math.min(2, rang)]![i]!)])
  if (type === 'entrainement') { const l = TYPES_EQUIPIERS.filter((t) => DEBLOQUE[t] === i + 1).map((t) => EQUIPIERS[t].nom); r.push(['Débloque', l.length ? l.join(', ') : 'Rien de plus']) }
  if (type === 'coach') r.push(['Niveau maximum des équipiers', String(i + 1)])
  if (type === 'podium') r.push(['Niveau des héros', String(i + 1)], ['Force des héros', `× ${un(FORCE[i]!)}`])
  if (d) r.push(['Dégâts par seconde', un(d.degats[i]! / d.cadence)], ['Portée', `${un(d.portee)} cases`], ['Vise', d.sol && d.air ? 'Au sol et en l’air' : 'Au sol'])
  if (f.famille !== 'decor' && f.famille !== 'piege') r.push(['Solidité', nombre(f.pv[i]!)])
  return r
}
