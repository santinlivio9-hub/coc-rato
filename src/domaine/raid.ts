import { BOBINES } from '../catalogue/garde.ts'
import { filer } from './garde.ts'
import type { TypeTrophee } from '../catalogue/batiments.ts'
import { BIENS, type Bien } from '../catalogue/biens.ts'
import { TOUTES } from '../catalogue/campagne.ts'
import * as E from '../catalogue/economie.ts'
import { TROPHEE_DE, VOISINS, type Voisin } from '../catalogue/ennemis.ts'
import { TYPES_EQUIPIERS, type TypeAide, type TypeEquipier } from '../catalogue/equipiers.ts'
import { generer } from './combat/generateur.ts'
import { VERSION_COMBAT } from './combat/moteur.ts'
import type { Attaquant, BaseCombat, Bilan, Config } from './combat/types.ts'
import { evenement } from './commerce.ts'
import { bonus } from './saison.ts'
import { gainEtage, TOURNEE, type Sac } from '../catalogue/jour.ts'
import { donner } from './jour.ts'
import { gagner } from './comptes.ts'
import { herosPrets, niveauEquipier } from './equipe.ts'
import type { Lot, Partie } from './types.ts'
import { niveauDe, niveauSalle, ranger, solder } from './village.ts'

/** Ce que j'emmène piller, là, maintenant. */
export const attaquantDe = (p: Partie): Attaquant => ({
  troupes: TYPES_EQUIPIERS.filter((t) => p.equipe[t]).map((type) => ({ type, niveau: niveauEquipier(p, type), nombre: p.equipe[type]! })),
  heros: herosPrets(p).map((type) => ({ type, niveau: niveauDe(p, 'podium') })), aides: { ...p.aides },
})
/** Butin d'un village, avec l'événement du jour. `part` : ce qu'il lui reste. */
const butin = (p: Partie, b: BaseCombat, part: number): BaseCombat['butin'] => ({ pieces: Math.floor(b.butin.pieces * part * (evenement(p).butin ?? 1) * bonus(p, 'butin')), caisses: Math.round(b.butin.caisses * part) })
const config = (p: Partie, base: BaseCombat, part: number): Config => ({ version: VERSION_COMBAT, graine: p.graine, base: { ...base, butin: butin(p, base, part) }, attaquant: attaquantDe(p) })

/** Village de La Flemme. Une fois les trois disques gagnés, il n'y reste qu'un quart du butin. */
export const partCampagne = (p: Partie, id: string): number => (p.campagne[id] === 3 ? 0.25 : 1)
export const raidCampagne = (p: Partie, id: string, base: BaseCombat): Config => config(p, base, partCampagne(p, id))

/** Villages voisins : la part de réserve refaite depuis le dernier pillage. */
export const connus = (p: Partie): Voisin[] => VOISINS.filter((v) => v.salle <= niveauSalle(p))
export function partVoisin(p: Partie, id: string): number {
  const v = p.voisins[id]
  return v ? Math.min(1, v.part + (p.t - v.quand) / 3600 / E.HEURES_VOISIN) : 1
}
export const niveauVoisin = (p: Partie, v: Voisin): number => Math.min(E.NIVEAU_MAX, niveauSalle(p) + v.ecart)
/** Le village se rebâtit autrement après chaque pillage. */
export const villageVoisin = (p: Partie, v: Voisin): BaseCombat => generer(p.naissance * 31 + VOISINS.indexOf(v) * 1009 + (p.voisins[v.id]?.fois ?? 0) * 7, niveauVoisin(p, v), 0.5, { type: v.special, bien: v.bien })
export const raidVoisin = (p: Partie, v: Voisin): Config => config(p, villageVoisin(p, v), partVoisin(p, v.id))

/** La Tournée : l'étage suivant, un village un peu plus dur que le précédent. */
export const etageSuivant = (p: Partie): number => p.etage + 1
export const salleEtage = (n: number): number => Math.min(E.NIVEAU_MAX, 1 + Math.floor((n - 1) / TOURNEE.parNiveau))
export const villageEtage = (p: Partie, n: number): BaseCombat => { const k = n % 3; return generer(p.naissance * 13 + n * 613, salleEtage(n), n > TOURNEE.parNiveau * E.NIVEAU_MAX ? 1 : ((n - 1) % TOURNEE.parNiveau) / (TOURNEE.parNiveau - 1), k ? undefined : { type: 'depot', bien: 'fonte' }) }
export const raidEtage = (p: Partie): Config => config(p, villageEtage(p, etageSuivant(p)), 1)

/** Contenu des caisses : la spécialité du village pour l'essentiel, et une surprise de temps en temps. */
export function ouvrir(p: Partie, bien: Bien, caisses: number): Lot[] {
  const valeur = E.VALEUR_CAISSE[niveauSalle(p) - 1]!, n = (b: Bien, k: number) => Math.max(1, Math.round((valeur * k) / BIENS[b].valeur)), surprise: Bien = bien === 'fonte' ? 'bois' : 'fonte', autres = Math.floor(caisses / 3)
  return [...(caisses - autres > 0 ? [{ bien, n: n(bien, caisses - autres) }] : []), ...(autres ? [{ bien: surprise, n: n(surprise, autres) }] : [])]
}
export interface Gains { pieces: number; lots: Lot[]; /** Laissé sur place, faute de réserve. */ perdu: Bien[]; medailles: number; bobines: number; record: boolean; trophee: TypeTrophee | null; sac: Sac | null }
export type Lieu = { genre: 'campagne' | 'voisin' | 'tournee'; id: string }
/** Range le résultat d'un pillage : butin, équipiers partis, héros au repos, disques, trophée. */
export function finirRaid(p0: Partie, b: Bilan, jour: string, lieu: Lieu, bien: Bien): { partie: Partie; gains: Gains } {
  const pose = Object.values(b.poses).some((n) => n! > 0), victoire = b.disques > 0
  if (!pose && !victoire) return { partie: p0, gains: { pieces: 0, lots: [], perdu: [], medailles: 0, bobines: 0, record: false, trophee: null, sac: null } }
  const p = solder(p0), equipe = { ...p.equipe }, aides = { ...p.aides }
  for (const t of Object.keys(equipe) as TypeEquipier[]) { const n = equipe[t]! - (b.poses[t] ?? 0); if (n > 0) equipe[t] = n; else delete equipe[t] }
  for (const a of Object.keys(aides) as TypeAide[]) { const n = aides[a]! - (b.aides[a] ?? 0); if (n > 0) aides[a] = n; else delete aides[a] }
  const duJour = victoire && p.jourVictoire !== jour, medailles = duJour ? E.MEDAILLES_VICTOIRE_DU_JOUR : 0
  const avant = lieu.genre === 'campagne' ? p.campagne[lieu.id] ?? 0 : 0, record = lieu.genre === 'campagne' && b.disques > avant, c = p.compteurs
  const campagne = record ? { ...p.campagne, [lieu.id]: b.disques } : p.campagne
  // Le sixième village libéré d'un quartier donne son trophée.
  const quartier = TOUTES.find((e) => e.id === lieu.id)?.quartier, trophee = record && quartier && TOUTES.every((e) => e.quartier !== quartier || (campagne[e.id] ?? 0) > 0) ? TROPHEE_DE[quartier as keyof typeof TROPHEE_DE] : null
  const nouveau = trophee && !p.trophees.includes(trophee) ? trophee : null
  let q: Partie = {
    ...p, equipe, aides, medailles: p.medailles + medailles, graine: (p.graine * 48271 + 11) % 2147483647, campagne, trophees: nouveau ? [...p.trophees, nouveau] : p.trophees, jourVictoire: duJour ? jour : p.jourVictoire,
    repos: { ...p.repos, ...Object.fromEntries(b.battus.map((h) => [h, p.t + E.REPOS_HEROS])) },
    voisins: lieu.genre === 'voisin' ? { ...p.voisins, [lieu.id]: { quand: p.t, part: partVoisin(p, lieu.id) * (1 - b.pourcent / 100), fois: (p.voisins[lieu.id]?.fois ?? 0) + 1 } } : p.voisins,
    compteurs: { ...c, raids: c.raids + 1, victoires: c.victoires + (victoire ? 1 : 0), troisDisques: c.troisDisques + (b.disques === 3 ? 1 : 0), butin: c.butin + b.butin.pieces, detruits: c.detruits + b.detruits, pouvoirs: c.pouvoirs + b.pouvoirs },
  }
  const lots: Lot[] = [], perdu: Bien[] = []
  for (const l of ouvrir(p, bien, b.butin.caisses)) { const r = ranger(q, l.bien, l.n); q = r.partie; if (r.entre) lots.push({ bien: l.bien, n: r.entre }); if (r.entre < l.n) perdu.push(l.bien) }
  const bobines = b.disques * BOBINES.disque + (record ? (b.disques - avant) * BOBINES.nouveauDisque : 0)
  q = filer(gagner(q, 'pillage', b.butin.pieces), bobines)
  // Un étage gagné paie son cadeau et ouvre le suivant.
  const etage = lieu.genre === 'tournee' && victoire ? gainEtage(etageSuivant(p)) : null
  if (etage) q = donner({ ...q, etage: q.etage + 1 }, etage)
  return { partie: q, gains: { pieces: b.butin.pieces, lots, perdu, medailles: medailles + (etage?.medailles ?? 0), bobines: bobines + (etage?.bobines ?? 0), record, trophee: nouveau, sac: etage?.sac ?? null } }
}
export const phrasePerdu = (l: readonly Bien[]): string => `Réserves pleines : une partie du butin est restée sur place (${l.map((b) => BIENS[b].plusieurs).join(', ')}).`
