import { BATIMENTS, emplois, estAtelier, estProducteur, PRODUCTION, type TypeBatiment } from '../catalogue/batiments.ts'
import { BIENS, RECETTES, recettesDe, TOUS_BIENS } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { DEBLOQUE, EQUIPIERS, FORCE, TYPES_EQUIPIERS } from '../catalogue/equipiers.ts'
import { commandes, cours, pretesALivrer } from '../domaine/commerce.ts'
import { ouvriersLibres } from '../domaine/partie.ts'
import { pretes } from '../domaine/production.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Batiment, Partie } from '../domaine/types.ts'
import { cadence, contenance, contenu, vendu } from '../domaine/village.ts'
import type { NomIcone } from '../ui/icones.tsx'

export const un = (n: number): string => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
export const pl = (n: number, mot: string, x = 's'): string => `${nombre(n)} ${mot}${n > 1 ? x : ''}`

/** Ce qu'un bâtiment fait en ce moment, en une ligne. */
export function etat(p: Partie, b: Batiment): string {
  const t = b.type
  if (b.chantier) return `${b.niveau ? `Vers le niveau ${b.niveau + 1}` : 'En construction'} : ${duree(b.chantier.fin - p.t)}`
  if (b.pause) return 'À l’arrêt : personne n’y travaille.'
  if (estProducteur(t)) { const c = contenu(p, b), m = contenance(b), bien = BIENS[PRODUCTION[t].bien].plusieurs; return c >= m * 0.99 ? `Plein : ${nombre(m)} ${bien}. Ramasse, et ça repart.` : `${nombre(c)} ${bien} sur ${nombre(m)} · ${nombre(cadence(p, b))} par heure` }
  if (estAtelier(t)) {
    const f = pretes(p, b)[0], c = (b.file ?? []).find((e) => e.fin > p.t)
    if (f) return `${pl(f.n, 'prêt')} : ${BIENS[f.recette].plusieurs}. Touche la bulle.`
    return c ? `${nombre(c.n)} ${BIENS[c.recette].plusieurs} dans ${duree(c.fin - p.t)}` : 'Rien en cours. Lance une fournée.'
  }
  if (t === 'boutique') { const v = vendu(p, b), n = v.rayons.filter((r) => r && r.reste >= 1).length; return n ? `${n > 1 ? `${n} rayons garnis` : 'Un rayon garni'} · caisse : ${pl(Math.floor(v.caisse), 'pièce')}` : 'Rayons vides : les clients repartent.' }
  if (t === 'quai') { const n = commandes(p).length, k = pretesALivrer(p); return k ? `${pl(k, 'commande')} à livrer tout de suite` : n ? `${pl(n, 'commande')} en attente` : 'Le livreur regarde la route.' }
  if (t === 'marche') { const l = TOUS_BIENS.toSorted((x, y) => cours(p, y) - cours(p, x))[0]!; return `Bon prix aujourd’hui : ${BIENS[l].plusieurs}.` }
  if (t === 'maison') return pl(E.HABITANTS[b.niveau - 1]!, 'habitant')
  if (t === 'salle') { const n = ouvriersLibres(p); return n ? (n > 1 ? `${n} ouvriers libres` : 'Un ouvrier libre') : 'Tous les ouvriers sont pris.' }
  if (BATIMENTS[t].famille === 'service') return `+${E.SERVICE[b.niveau - 1]} de bonheur pour tout le village`
  if (BATIMENTS[t].famille === 'reserve') return `+${nombre(E.RESERVE_DEPOT[b.niveau - 1]!)} places pour chaque bien`
  if (BATIMENTS[t].charme && BATIMENTS[t].famille === 'decor') return `+${un(BATIMENTS[t].charme!)} de charme`
  return BATIMENTS[t].role
}

/** Où mène le bouton principal d'un bâtiment. */
export function action(b: Batiment): { nom: string; icone: NomIcone; vers: string } | null {
  if (!b.niveau) return null
  const t = b.type
  if (estAtelier(t)) return { nom: 'Fabriquer', icone: 'marteau', vers: `/batiment/${b.id}` }
  switch (t) {
    case 'boutique': return { nom: 'Rayons', icone: 'etal', vers: `/batiment/${b.id}` }
    case 'quai': return { nom: 'Commandes', icone: 'bon', vers: '/commandes' }
    case 'marche': return { nom: 'Acheter, vendre', icone: 'echange', vers: '/marche' }
    case 'maison': return { nom: 'Habitants', icone: 'amis', vers: '/habitants' }
    case 'frigo': case 'depot': return { nom: 'Réserve', icone: 'cube', vers: '/reserve' }
    case 'vestiaire': case 'entrainement': return { nom: 'Équipe', icone: 'amis', vers: '/equipe' }
    case 'coach': return { nom: 'Cours', icone: 'haut', vers: '/coach' }
    case 'podium': return { nom: 'Héros', icone: 'couronne', vers: '/heros/livio' }
    default: return null
  }
}

/** Ce qu'un bâtiment donne à un niveau : lignes comparables d'un niveau à l'autre. `rang` : le combientième vestiaire. */
export function effets(type: TypeBatiment, niveau: number, rang = 0): [string, string][] {
  const i = Math.max(1, niveau) - 1, f = BATIMENTS[type], r: [string, string][] = [], n = (l: readonly number[]) => nombre(l[i]!)
  if (type === 'salle') r.push(['Réserve de chaque bien', n(E.RESERVE_SALLE)], ['Ouvriers', n(E.OUVRIERS)], ['Parcelles permises', n(E.PARCELLES_MAX)], ['Maisons permises', n(BATIMENTS.maison.nombre)])
  if (estProducteur(type)) { const h = PRODUCTION[type].heure * E.ELAN[i]!; r.push(['Par heure', nombre(h)], [`Plein en ${E.HEURES_PLEIN} h`, nombre(h * E.HEURES_PLEIN)]) }
  if (estAtelier(type)) {
    r.push(['Vitesse', `× ${un(E.RYTHME_ATELIER[i]! / E.RYTHME_ATELIER[0]!)}`], ['Par fournée', n(E.FOURNEE)], ['Fournées d’avance', n(E.PLACES_ATELIER)])
    const l = recettesDe(type).filter((k) => RECETTES[k].niveau === i + 1)
    if (l.length) r.push(['Recette', l.map((k) => BIENS[k].nom).join(', ')])
  }
  if (type === 'boutique') r.push(['Rayons', n(E.RAYONS)], ['Ventes par heure et par rayon', `${n(E.DEBIT)} pièces`])
  if (type === 'quai') r.push(['Commandes à la fois', n(E.PLACES_QUAI)])
  if (type === 'maison') r.push(['Habitants', n(E.HABITANTS)])
  if (f.famille === 'service') r.push(['Bonheur', `+${E.SERVICE[i]}`])
  if (f.famille === 'reserve') r.push(['Réserve en plus', n(E.RESERVE_DEPOT)])
  if (type === 'vestiaire') r.push(['Places dans l’équipe', String(E.PLACES_VESTIAIRE[Math.min(E.PLACES_VESTIAIRE.length - 1, rang)]![i]!)])
  if (type === 'entrainement') { const l = TYPES_EQUIPIERS.filter((t) => DEBLOQUE[t] === i + 1).map((t) => EQUIPIERS[t].nom); r.push(['Débloque', l.length ? l.join(', ') : 'Rien de plus']) }
  if (type === 'coach') r.push(['Niveau maximum des équipiers', String(i + 1)])
  if (type === 'podium') r.push(['Niveau des héros', String(i + 1)], ['Force des héros', `× ${un(FORCE[i]!)}`])
  if (emplois(type, i + 1)) r.push(['Personnes au travail', String(emplois(type, i + 1))])
  if (f.charme) r.push(['Charme', `+${un(f.charme)}`])
  return r
}
