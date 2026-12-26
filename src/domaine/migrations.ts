import { BOBINES } from '../catalogue/garde.ts'
import { nouvelleGarde, relireGarde } from './garde.ts'
import { nouveauJour, relireJour } from './jour.ts'
import { nouvelleSaison, relireSaison } from './saison.ts'
import { BATIMENTS, estAtelier, estProducteur, type TypeBatiment } from '../catalogue/batiments.ts'
import { TOUS_BIENS } from '../catalogue/biens.ts'
import { MISSIONS, MISSIONS_GUIDE } from '../catalogue/missions.ts'
import { MISSIONS_CONNU, TUTO_FINI } from '../catalogue/tuto.ts'
import { NATURE, PARCELLES, PARCELLES_DEPART, REVETEMENTS, TAILLE } from '../catalogue/economie.ts'
import { contour, libre, occuper, placeLibre, taille } from './grille.ts'
import { nouvellePartie, placementValable, VERSION_PARTIE } from './partie.ts'
import { semer } from './terrain.ts'
import type { Batiment, Partie } from './types.ts'
import { parcelleDe } from './village.ts'

type Brut = Record<string, unknown>
const nombreValable = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0
const table = (v: unknown): v is Brut => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Version 1 (la base fortifiée) : prix d'alors, pour rendre en pièces ce qui n'existe plus. */
const V1 = { base: [150, 600, 2_500, 9_000, 28_000, 75_000], mur: [0, 30, 120, 450, 1_400, 3_700] }
/** De la base au village : murs, pièges et défenses remboursés, le reste gardé à sa place, et les bâtiments qui manquent ajoutés. */
function village(p: Brut): Brut {
  // L'ancien terrain, plus petit, se retrouve au milieu du nouveau.
  const l = (p.batiments as Batiment[]).filter((b) => table(b)).map((b) => ({ ...b, x: b.x + 7, y: b.y + 7 })), garde = new Set<string>(['salle', 'fonderie', 'bar', 'depot', 'frigo', 'vestiaire', 'entrainement', 'coach', 'podium', 'plante', 'neon', 'statue'])
  let pieces = Math.floor((Number(p.fonte) + Number(p.proteines)) / 2), suivant = Math.max(0, ...l.map((b) => b.id)) + 1
  for (const b of l) if (!garde.has(b.type)) pieces += ((b.type as string) === 'mur' ? V1.mur : V1.base).slice(0, b.niveau).reduce((s, n) => s + n, 0)
  // Bars, fonderies et réserves en trop deviennent ce qu'il manque au village : même taille, même niveau, même place.
  const manque: TypeBatiment[] = ['champ', 'etable', 'boutique', 'scierie', 'quai', 'champ'], vus: Partial<Record<string, number>> = {}
  const change = (b: Batiment): TypeBatiment => { const n = (vus[b.type] = (vus[b.type] ?? 0) + 1); return (b.type === 'bar' && n > 1) || (['fonderie', 'depot', 'frigo', 'vestiaire'].includes(b.type) && n > 2) ? manque.shift() ?? 'champ' : b.type }
  const neuf = (b: Batiment): Batiment => ({
    id: b.id, type: b.type, x: b.x, y: b.y, niveau: Math.min(b.niveau, BATIMENTS[b.type].cout.length), ...(b.chantier && { chantier: b.chantier }),
    ...(estProducteur(b.type) && b.niveau > 0 && { plein: b.plein ?? { depuis: Number(p.t), reste: 0 } }), ...(estAtelier(b.type) && { file: [] }), ...(b.type === 'boutique' && { vente: { depuis: Number(p.t), caisse: 0, rayons: [] } }),
  })
  const batiments = l.filter((b) => garde.has(b.type)).map((b) => neuf({ ...b, type: change(b) }))
  for (const type of [...manque, 'maison', 'maison'] as TypeBatiment[]) {
    const q = placeLibre(occuper(batiments), type, 21, 21)
    if (q) batiments.push(neuf({ id: suivant++, type, x: q[0], y: q[1], niveau: 1 }))
  }
  const o = occuper(batiments), chemins: Record<string, number> = {}
  for (const c of contour(batiments.find((b) => b.type === 'salle')!)) if (!o[c]) chemins[c] = 1
  const parcelles = new Set(PARCELLES_DEPART)
  for (const b of batiments) { const n = taille(b.type) - 1; for (const [x, y] of [[b.x, b.y], [b.x + n, b.y], [b.x, b.y + n], [b.x + n, b.y + n]] as const) parcelles.add(parcelleDe(x, y)) }
  const { fonte, proteines, plans: _p, guide, flemme: _f, compteurs, ...reste } = p, c = table(compteurs) ? compteurs : {}, naissance = Number(p.graine) || 1
  return {
    ...reste, naissance, pieces, stock: { fonte: Math.min(300, Math.floor(Number(fonte))), shaker: Math.min(100, Math.floor(Number(proteines) / 10)), bois: 150 }, batiments, chemins, suivant,
    parcelles: [...parcelles], nature: semer(naissance, batiments).filter((n) => !chemins[n.y * TAILLE + n.x] && libre(o, 'plante', n.x, n.y)), quai: [], dormeurs: { liste: [], prochain: Number(p.t) }, voisins: {}, trophees: [], comptes: [], repas: null, dernierPlat: null,
    missions: Number(guide) >= 99 ? MISSIONS.slice(0, MISSIONS_GUIDE).map((m) => m.id) : [],
    compteurs: Object.fromEntries(Object.entries(c).filter(([k]) => ['recoltes', 'raids', 'victoires', 'troisDisques', 'butin', 'detruits', 'pouvoirs'].includes(k))),
  }
}

/** Une fonction par version : elle amène de la version `n` à `n + 1`. On n'en modifie jamais une déjà publiée. */
export const MIGRATIONS: Record<number, (p: Brut) => Brut> = {
  // Version 0 (prototype) : ni médailles comptées, ni plans.
  0: (p) => ({ ...p, medailles: p.medailles ?? 20, plans: p.plans ?? [null, null, null] }),
  1: village,
  // Le vestiaire : ce qui a déjà été joué rapporte ses bobines.
  2: (p) => {
    const c = table(p.compteurs) ? p.compteurs : {}, disques = table(p.campagne) ? Object.values(p.campagne).reduce<number>((s, n) => s + (Number(n) || 0), 0) : 0
    const bobines = BOBINES.depart + (Number(c.ameliorations) || 0) * 2 + (Number(c.commandes) || 0) + disques * BOBINES.nouveauDisque + (Array.isArray(p.missions) ? p.missions.length * BOBINES.mission : 0)
    return { ...p, garde: { ...nouvelleGarde(), bobines } }
  },
  // Les rendez-vous : on commence au premier jour du carnet, et la carrière déjà faite se paie niveau par niveau.
  3: (p) => ({ ...p, jour: nouveauJour(), sacs: { toile: 0, cuir: 0, or: 0 }, tires: 0, rang: 1, etage: 0, etoiles: 0 }),
  // La saison s'ouvre au prochain passage, sans compter ce qui a déjà été fait.
  4: (p) => ({ ...p, saison: nouvelleSaison(), cafes: 0 }),
  // Le tutoriel : ceux qui ont à peine commencé le voient aussi.
  5: (p) => ({ ...p, tuto: Array.isArray(p.missions) && p.missions.length < MISSIONS_CONNU ? 0 : TUTO_FINI }),
}

const entierDe = (n: unknown, max: number): boolean => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max
/** Relit une partie gardée ou importée : migre, complète, et refuse ce qui n'en est pas une. */
export function relire(brut: unknown): Partie | null {
  if (!table(brut)) return null
  let p: Brut = { ...brut }
  if (!Array.isArray(p.batiments) || !nombreValable(p.t)) return null
  let v = typeof p.version === 'number' ? p.version : 0
  if (v > VERSION_PARTIE) return null
  if (v < 2 && (![p.fonte, p.proteines].every(nombreValable) || !p.batiments.some((b) => b?.type === 'salle'))) return null
  for (; v < VERSION_PARTIE; v++) p = { ...MIGRATIONS[v]!(p), version: v + 1 }
  const base = nouvellePartie(0), q = { ...base, ...p } as Partie
  q.garde = relireGarde(q.garde)
  q.jour = relireJour(q.jour)
  q.saison = relireSaison(q.saison)
  q.compteurs = { ...base.compteurs, ...(table(p.compteurs) ? (p.compteurs as object) : {}) }
  if (typeof q.nom !== 'string' || q.nom.length > 40 || typeof q.jourVictoire !== 'string') return null
  if (![q.t, q.horloge, q.suivant, q.naissance, q.graine, q.pieces, q.medailles, q.tires, q.rang, q.tuto, q.etage, q.etoiles, q.cafes, ...Object.values(q.compteurs)].every(nombreValable)) return null
  const tables = [q.stock, q.chemins, q.equipe, q.modele, q.aides, q.niveaux, q.repos, q.campagne, q.sacs]
  if (!tables.every((t) => table(t) && Object.values(t).every(nombreValable)) || !table(q.voisins) || !table(q.dormeurs)) return null
  if (![q.quai, q.succes, q.missions, q.trophees, q.nature, q.parcelles, q.comptes, q.dormeurs.liste].every(Array.isArray)) return null
  if (!Object.keys(q.stock).every((b) => (TOUS_BIENS as string[]).includes(b)) || !Object.entries(q.chemins).every(([c, r]) => entierDe(Number(c), TAILLE * TAILLE) && r in REVETEMENTS)) return null
  if (!q.parcelles.every((i) => entierDe(i, PARCELLES * PARCELLES)) || !q.nature.every((n) => table(n) && n.g in NATURE && entierDe(n.x, TAILLE) && entierDe(n.y, TAILLE))) return null
  if (!q.quai.every((c) => ('id' in c ? Array.isArray(c.lots) && [c.id, c.qui, c.mot, c.pieces, c.medailles].every(nombreValable) && c.lots.every((l) => (TOUS_BIENS as string[]).includes(l.bien) && nombreValable(l.n)) : nombreValable(c.retour)))) return null
  if (q.batiments.filter((b) => b?.type === 'salle').length !== 1) return null
  const ids = new Set<number>()
  for (const b of q.batiments) {
    if (!b || !Object.hasOwn(BATIMENTS, b.type) || ![b.id, b.x, b.y, b.niveau].every(Number.isInteger) || b.niveau < 0 || b.niveau > BATIMENTS[b.type].cout.length || ids.has(b.id)) return null
    if (b.chantier && ![b.chantier.fin, b.chantier.duree].every(nombreValable)) return null
    if (b.plein && ![b.plein.depuis, b.plein.reste].every(nombreValable)) return null
    if (b.file && !(Array.isArray(b.file) && b.file.every((f) => (TOUS_BIENS as string[]).includes(f.recette) && [f.n, f.fin, f.duree].every(nombreValable)))) return null
    if (b.vente && !([b.vente.depuis, b.vente.caisse].every(nombreValable) && Array.isArray(b.vente.rayons) && b.vente.rayons.every((r) => r === null || ((TOUS_BIENS as string[]).includes(r.bien) && nombreValable(r.reste) && [0, 1, 2].includes(r.prix))))) return null
    ids.add(b.id)
  }
  if (q.batiments.find((b) => b.type === 'salle')!.niveau < 1 || !placementValable(q, [])) return null
  q.suivant = Math.max(q.suivant, ...ids) + (ids.has(q.suivant) ? 1 : 0)
  return q
}
