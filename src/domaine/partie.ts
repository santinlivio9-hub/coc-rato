import { BATIMENTS, estPlein, niveauMaxDe, TYPES, type TypeBatiment } from '../catalogue/batiments.ts'
import * as E from '../catalogue/economie.ts'
import { AIDES, AIDES_MAX, COURS_COUT, COURS_DUREE, COUT_NIVEAU, DEBLOQUE, EQUIPIERS, HEROS, TYPES_EQUIPIERS, TYPES_HEROS, type TypeAide, type TypeEquipier, type TypeHeros } from '../catalogue/equipiers.ts'
import { dedans, libre, occuper, placeLibre } from './grille.ts'
import { avancer } from './temps.ts'
import type { Batiment, Equipe, Partie, Place, Resultat } from './types.ts'

export const VERSION_PARTIE = 1
const non = (raison: string): { ok: false; raison: string } => ({ ok: false, raison })
const oui = (partie: Partie): Resultat => ({ ok: true, partie })
const somme = (l: number[]) => l.reduce((a, b) => a + b, 0)

export function nouvellePartie(horloge: number, graine = 1): Partie {
  let id = 0
  const b = (type: TypeBatiment, x: number, y: number, plein?: number): Batiment => ({ id: ++id, type, x, y, niveau: 1, ...(plein !== undefined && { plein: { depuis: 0, reste: plein } }) })
  // Les producteurs démarrent garnis : il y a tout de suite quelque chose à récolter.
  const batiments = [b('salle', 12, 12), b('fonderie', 8, 11, 120), b('bar', 17, 12, 120), b('vestiaire', 12, 17), b('entrainement', 16, 17)]
  return {
    version: VERSION_PARTIE, t: 0, horloge, suivant: id + 1, graine, ...E.DEPART, batiments, plans: [null, null, null],
    equipe: { debutant: 12, basketteur: 6 }, modele: { debutant: 12, basketteur: 6 }, aides: {}, niveaux: {}, cours: null, repos: {}, campagne: {}, guide: 0, succes: [],
    compteurs: { recoltes: 0, raids: 0, victoires: 0, troisDisques: 0, butin: 0, detruits: 0, murs: 0, repoussees: 0, pouvoirs: 0 }, jourVictoire: '', flemme: { jour: -1, nombre: 0 },
  }
}

/* Lecture */
export const niveauSalle = (p: Partie): number => p.batiments.find((b) => b.type === 'salle')!.niveau
export const compte = (p: Partie, t: TypeBatiment): number => p.batiments.filter((b) => b.type === t).length
export const permis = (p: Partie, t: TypeBatiment): number => BATIMENTS[t].nombre[niveauSalle(p) - 1]!
/** Grande Salle qu'il faut pour en poser un de plus, ou `null` si c'est le maximum. */
export const prochaineSalle = (p: Partie, t: TypeBatiment): number | null => { const n = compte(p, t), i = BATIMENTS[t].nombre.findIndex((k) => k > n); return i < 0 ? null : i + 1 }
export const ouvriers = (p: Partie): number => E.OUVRIERS[niveauSalle(p) - 1]!
export const ouvriersLibres = (p: Partie): number => ouvriers(p) - p.batiments.filter((b) => b.chantier).length
export const producteur = (t: TypeBatiment): E.Ressource | null => (t === 'fonderie' ? 'fonte' : t === 'bar' ? 'proteines' : null)

export function capacite(p: Partie, r: E.Ressource): number {
  const type = r === 'fonte' ? 'depot' : 'frigo'
  return E.RESERVE_SALLE[niveauSalle(p) - 1]! + somme(p.batiments.filter((b) => b.type === type && b.niveau).map((b) => E.RESERVE_DEPOT[b.niveau - 1]!))
}
/** Ce qu'un producteur contient à l'instant `t`. Plein au bout de 10 h. */
export function contenu(b: Batiment, t: number): number {
  if (!b.plein || !b.niveau) return 0
  const h = E.PRODUCTION[b.niveau - 1]!
  return Math.min(h * E.HEURES_PLEIN, b.plein.reste + (Math.max(0, t - b.plein.depuis) * h) / 3600)
}
export const remplissage = (b: Batiment, t: number): number => (b.plein && b.niveau ? contenu(b, t) / (E.PRODUCTION[b.niveau - 1]! * E.HEURES_PLEIN) : 0)

export const niveauMax = (p: Partie, b: Batiment): number => (b.type === 'salle' ? E.NIVEAU_MAX : Math.min(niveauMaxDe(b.type), niveauSalle(p)))
export const prix = (t: TypeBatiment, niveau: number): number => BATIMENTS[t].cout[niveau - 1] ?? 0
export const tempsChantier = (t: TypeBatiment, niveau: number): number => BATIMENTS[t].duree[niveau - 1] ?? 0
export const medaillesPour = (secondes: number): number => Math.max(1, Math.ceil(secondes / 60 / E.MINUTES_PAR_MEDAILLE))

/** Places dans l'équipe : les vestiaires du plus haut au plus bas, chacun sur sa ligne du barème. */
export const places = (p: Partie): number => somme(p.batiments.filter((b) => b.type === 'vestiaire' && b.niveau).map((b) => b.niveau).sort((a, b) => b - a).map((n, i) => E.PLACES_VESTIAIRE[i]![n - 1]!))
export const placesPrises = (e: Equipe): number => somme(TYPES_EQUIPIERS.map((t) => (e[t] ?? 0) * EQUIPIERS[t].places))
export const niveauDe = (p: Partie, t: TypeBatiment): number => Math.max(0, ...p.batiments.filter((b) => b.type === t).map((b) => b.niveau))
export const debloque = (p: Partie, t: TypeEquipier): boolean => niveauDe(p, 'entrainement') >= DEBLOQUE[t]
export const niveauEquipier = (p: Partie, t: TypeEquipier): number => p.niveaux[t] ?? 1
export const coutEquipier = (p: Partie, t: TypeEquipier): number => Math.round(EQUIPIERS[t].cout * COUT_NIVEAU[niveauEquipier(p, t) - 1]!)
export const heros = (p: Partie): TypeHeros[] => (niveauDe(p, 'podium') ? TYPES_HEROS.filter((h) => niveauSalle(p) >= HEROS[h].salle) : [])
export const herosPrets = (p: Partie): TypeHeros[] => heros(p).filter((h) => (p.repos[h] ?? 0) <= p.t)
export const aidesMax = (p: Partie): number => AIDES_MAX[niveauSalle(p) - 1]!
export const coutAide = (p: Partie, a: TypeAide): number => AIDES[a].cout * niveauSalle(p)

/** Temps */
export function regler(p: Partie): Partie {
  let change = false
  const batiments = p.batiments.map((b) => {
    if (!b.chantier || b.chantier.fin > p.t) return b
    change = true
    const { chantier, ...reste } = b
    const n: Batiment = { ...reste, niveau: b.niveau + 1 }
    // La réserve se compte à l'ancien rythme jusqu'à la fin du chantier, puis au nouveau.
    if (producteur(b.type)) n.plein = { depuis: chantier.fin, reste: contenu(b, chantier.fin) }
    return n
  })
  const q = change ? { ...p, batiments } : p
  if (q.cours && q.cours.fin <= q.t) return { ...q, niveaux: { ...q.niveaux, [q.cours.type]: niveauEquipier(q, q.cours.type) + 1 }, cours: null }
  return q
}
/** Amène la partie à l'heure donnée : production, chantiers et cours compris. */
export const mettreAJour = (p: Partie, horloge: number): Partie => regler(avancer(p, horloge))

/** Achats */
function payer(p: Partie, r: E.Ressource | 'medailles', n: number): Partie | null {
  return p[r] < n ? null : { ...p, [r]: p[r] - n }
}
const manque = (p: Partie, r: E.Ressource | 'medailles', n: number) => non(`Il manque ${Math.ceil(n - p[r]).toLocaleString('fr-FR')} ${{ fonte: 'de fonte', proteines: 'de protéines', medailles: 'médaille(s)' }[r]}.`)

export function construire(p: Partie, type: TypeBatiment, x: number, y: number): Resultat {
  const f = BATIMENTS[type]
  if (compte(p, type) >= permis(p, type)) return non(prochaineSalle(p, type) ? `Il faut la Grande Salle ${prochaineSalle(p, type)}.` : 'Tu les as déjà tous.')
  if (!libre(occuper(p.batiments), type, x, y)) return non('La place est prise.')
  if (estPlein(type) && ouvriersLibres(p) < 1) return non('Tous les ouvriers sont occupés.')
  const q = payer(p, f.paie, prix(type, 1))
  if (!q) return manque(p, f.paie, prix(type, 1))
  const duree = tempsChantier(type, 1)
  const b: Batiment = estPlein(type) ? { id: p.suivant, type, x, y, niveau: 0, chantier: { fin: p.t + duree, duree } } : { id: p.suivant, type, x, y, niveau: 1 }
  return oui({ ...q, suivant: p.suivant + 1, batiments: [...p.batiments, b], compteurs: type === 'mur' ? { ...p.compteurs, murs: p.compteurs.murs + 1 } : p.compteurs })
}
/** Pose une rangée de murs d'un geste. Les cases prises sont sautées, et on s'arrête au nombre permis. */
export function construireMurs(p: Partie, cases: readonly [number, number][]): Resultat {
  let q = p, n = 0
  for (const [x, y] of cases) { const r = construire(q, 'mur', x, y); if (r.ok) { q = r.partie; n++ } }
  return n ? oui(q) : non(compte(p, 'mur') >= permis(p, 'mur') ? 'Plus de mur disponible à ce niveau.' : 'Ces cases sont prises.')
}

export function peutAmeliorer(p: Partie, b: Batiment): string | null {
  if (b.chantier) return 'Déjà en chantier.'
  if (b.niveau >= niveauMaxDe(b.type)) return 'Niveau maximum.'
  if (b.niveau >= niveauMax(p, b)) return `Il faut la Grande Salle ${b.niveau + 1}.`
  return null
}
export function ameliorer(p: Partie, id: number): Resultat {
  const b = p.batiments.find((e) => e.id === id)
  if (!b) return non('Bâtiment introuvable.')
  const bloque = peutAmeliorer(p, b)
  if (bloque) return non(bloque)
  if (b.type === 'mur') return ameliorerMurs(p, [id])
  if (ouvriersLibres(p) < 1) return non('Tous les ouvriers sont occupés.')
  const c = prix(b.type, b.niveau + 1), r = BATIMENTS[b.type].paie, q = payer(p, r, c)
  if (!q) return manque(p, r, c)
  const duree = tempsChantier(b.type, b.niveau + 1)
  return oui({ ...q, batiments: q.batiments.map((e) => (e.id === id ? { ...e, chantier: { fin: p.t + duree, duree } } : e)) })
}
/** Prix pour monter d'un niveau tous ces murs, au plus au niveau permis. */
export const prixMurs = (p: Partie, ids: readonly number[]): { ids: number[]; cout: number } => {
  const l = p.batiments.filter((b) => ids.includes(b.id) && b.type === 'mur')
  // Les plus bas d'abord : une rangée se remet à niveau avant de monter.
  const bas = Math.min(...l.map((b) => b.niveau)), v = l.filter((b) => b.niveau === bas && b.niveau < niveauMax(p, b))
  return { ids: v.map((b) => b.id), cout: v.length * prix('mur', bas + 1) }
}
export function ameliorerMurs(p: Partie, ids: readonly number[]): Resultat {
  const m = prixMurs(p, ids)
  if (!m.ids.length) return non('Ces murs sont au maximum pour ta Grande Salle.')
  const q = payer(p, 'fonte', m.cout)
  if (!q) return manque(p, 'fonte', m.cout)
  const s = new Set(m.ids)
  return oui({ ...q, batiments: q.batiments.map((b) => (s.has(b.id) ? { ...b, niveau: b.niveau + 1 } : b)) })
}
export function terminer(p: Partie, id: number): Resultat {
  const b = p.batiments.find((e) => e.id === id)
  if (!b?.chantier) return non('Aucun chantier ici.')
  const c = medaillesPour(b.chantier.fin - p.t), q = payer(p, 'medailles', c)
  if (!q) return manque(p, 'medailles', c)
  return oui(regler({ ...q, batiments: q.batiments.map((e) => (e.id === id ? { ...e, chantier: { ...e.chantier!, fin: p.t } } : e)) }))
}

/** Récolte un producteur, ou tous sans `id`. Ce qui ne rentre pas dans la réserve reste sur place. */
export function recolter(p: Partie, id?: number): { partie: Partie; fonte: number; proteines: number } {
  const gain = { fonte: 0, proteines: 0 }
  const batiments = p.batiments.map((b) => {
    const r = producteur(b.type)
    if (!r || (id !== undefined && b.id !== id)) return b
    const c = contenu(b, p.t), pris = Math.min(Math.floor(c), Math.max(0, Math.floor(capacite(p, r) - p[r] - gain[r])))
    if (pris < 1) return b
    gain[r] += pris
    return { ...b, plein: { depuis: p.t, reste: c - pris } }
  })
  const total = gain.fonte + gain.proteines
  return { ...gain, partie: total ? { ...p, batiments, fonte: p.fonte + gain.fonte, proteines: p.proteines + gain.proteines, compteurs: { ...p.compteurs, recoltes: p.compteurs.recoltes + total } } : p }
}
export const crediter = (p: Partie, r: E.Ressource, n: number): Partie => ({ ...p, [r]: Math.max(0, Math.max(p[r], Math.min(capacite(p, r), p[r] + n))) })

/** Aménagement */
export function placementValable(p: Partie, places: readonly Place[]): boolean {
  const m = new Map(places.map((q) => [q.id, q])), o = occuper([])
  for (const b of p.batiments) {
    const q = m.get(b.id) ?? b
    if (!libre(o, b.type, q.x, q.y)) return false
    const n = BATIMENTS[b.type].taille
    for (let y = q.y; y < q.y + n; y++) for (let x = q.x; x < q.x + n; x++) o[y * E.TAILLE + x] = b.id
  }
  return true
}
export function deplacer(p: Partie, places: readonly Place[]): Resultat {
  if (!placementValable(p, places)) return non('La place est prise.')
  const m = new Map(places.map((q) => [q.id, q]))
  return oui({ ...p, batiments: p.batiments.map((b) => { const q = m.get(b.id); return q ? { ...b, x: q.x, y: q.y } : b }) })
}
export const lireBase = (p: Partie): Place[] => p.batiments.map(({ id, x, y }) => ({ id, x, y }))
export function garderPlan(p: Partie, i: number, nom: string, places = lireBase(p)): Partie {
  return { ...p, plans: p.plans.map((q, k) => (k === i ? { nom, places: [...places] } : q)) }
}
/** Places d'un plan. Un bâtiment posé depuis garde la sienne si elle est libre, sinon va à la plus proche. */
export function placesDuPlan(p: Partie, i: number): Place[] | null {
  const plan = p.plans[i]
  if (!plan) return null
  const m = new Map(plan.places.map((q) => [q.id, q])), poses: Batiment[] = p.batiments.filter((b) => m.has(b.id)).map((b) => ({ ...b, ...m.get(b.id)! }))
  for (const b of p.batiments.filter((e) => !m.has(e.id)).sort((a, c) => BATIMENTS[c.type].taille - BATIMENTS[a.type].taille)) {
    const l = placeLibre(occuper(poses), b.type, b.x, b.y)
    if (!l || !dedans(...l)) return null
    poses.push({ ...b, x: l[0], y: l[1] })
  }
  return poses.map(({ id, x, y }) => ({ id, x, y }))
}

/** Équipe */
export function entrainer(p: Partie, type: TypeEquipier, n = 1): Resultat {
  if (!debloque(p, type)) return non(`Il faut la Salle d’entraînement ${DEBLOQUE[type]}.`)
  const libres = Math.floor((places(p) - placesPrises(p.equipe)) / EQUIPIERS[type].places)
  if (libres < 1) return non('L’équipe est complète.')
  const c = coutEquipier(p, type), k = Math.min(n, libres, Math.floor(p.proteines / c))
  if (k < 1) return manque(p, 'proteines', c)
  const equipe = { ...p.equipe, [type]: (p.equipe[type] ?? 0) + k }
  return oui({ ...p, proteines: p.proteines - k * c, equipe, modele: equipe })
}
export function renvoyer(p: Partie, type: TypeEquipier, n = 1): Resultat {
  const k = Math.min(n, p.equipe[type] ?? 0)
  if (k < 1) return non('Personne à renvoyer.')
  const equipe = { ...p.equipe, [type]: p.equipe[type]! - k }
  if (!equipe[type]) delete equipe[type]
  return oui({ ...crediter(p, 'proteines', k * coutEquipier(p, type)), equipe, modele: equipe })
}
/** Reforme la dernière équipe choisie, autant que la place et les protéines le permettent. */
export function reformer(p: Partie): Resultat {
  let q = p
  for (const t of TYPES_EQUIPIERS) { const m = (p.modele[t] ?? 0) - (q.equipe[t] ?? 0); if (m > 0) { const r = entrainer(q, t, m); if (r.ok) q = r.partie } }
  return q === p ? non('Rien à reformer, ou pas assez de protéines.') : oui({ ...q, modele: p.modele })
}
export const prixReformer = (p: Partie): number => somme(TYPES_EQUIPIERS.map((t) => Math.max(0, (p.modele[t] ?? 0) - (p.equipe[t] ?? 0)) * coutEquipier(p, t)))

export function preparerAide(p: Partie, a: TypeAide): Resultat {
  if (niveauSalle(p) < AIDES[a].salle) return non(`Il faut la Grande Salle ${AIDES[a].salle}.`)
  if (somme(Object.values(p.aides)) >= aidesMax(p)) return non('Le sac est plein.')
  const c = coutAide(p, a), q = payer(p, 'proteines', c)
  return q ? oui({ ...q, aides: { ...p.aides, [a]: (p.aides[a] ?? 0) + 1 } }) : manque(p, 'proteines', c)
}
export function prendreCours(p: Partie, type: TypeEquipier): Resultat {
  const n = niveauEquipier(p, type), b = niveauDe(p, 'coach')
  if (!b) return non('Il faut un Bureau du coach.')
  if (p.cours) return non('Le coach est déjà occupé.')
  if (!debloque(p, type)) return non('Équipier pas encore débloqué.')
  if (n >= E.NIVEAU_MAX) return non('Niveau maximum.')
  if (n >= b) return non(`Il faut le Bureau du coach ${n + 1}.`)
  const c = COURS_COUT[n]!, q = payer(p, 'proteines', c)
  return q ? oui({ ...q, cours: { type, fin: p.t + COURS_DUREE[n]!, duree: COURS_DUREE[n]! } }) : manque(p, 'proteines', c)
}
export function finirCours(p: Partie): Resultat {
  if (!p.cours) return non('Aucun cours.')
  const c = medaillesPour(p.cours.fin - p.t), q = payer(p, 'medailles', c)
  return q ? oui(regler({ ...q, cours: { ...p.cours, fin: p.t } })) : manque(p, 'medailles', c)
}

/** Reste-t-il quelque chose à acheter à ce niveau de Grande Salle ? Sert aux conseils et à la simulation. */
export function achatsPossibles(p: Partie): { type: TypeBatiment; id?: number; niveau: number; cout: number; paie: E.Ressource; duree: number }[] {
  const r: ReturnType<typeof achatsPossibles> = []
  for (const t of TYPES) {
    if (!estPlein(t)) continue
    const f = BATIMENTS[t], paie = f.paie as E.Ressource
    if (compte(p, t) < permis(p, t)) r.push({ type: t, niveau: 1, cout: prix(t, 1), paie, duree: tempsChantier(t, 1) })
    for (const b of p.batiments) if (b.type === t && !peutAmeliorer(p, b)) r.push({ type: t, id: b.id, niveau: b.niveau + 1, cout: prix(t, b.niveau + 1), paie, duree: tempsChantier(t, b.niveau + 1) })
  }
  return r
}
/** Tous les bâtiments, chacun au niveau 6, murs compris. */
export const toutFini = (p: Partie): boolean => TYPES.every((t) => ['piege', 'decor'].includes(BATIMENTS[t].famille) || (compte(p, t) >= BATIMENTS[t].nombre[5]! && p.batiments.every((b) => b.type !== t || (b.niveau >= E.NIVEAU_MAX && !b.chantier))))
