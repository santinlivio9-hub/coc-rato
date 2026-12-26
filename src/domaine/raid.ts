import { BUTIN, FLEMME, MEDAILLES_VICTOIRE_DU_JOUR, REPOS_HEROS } from '../catalogue/economie.ts'
import { TYPES_EQUIPIERS, type TypeAide, type TypeEquipier } from '../catalogue/equipiers.ts'
import { jouerAuto } from './combat/automatique.ts'
import { troupeFlemme } from './combat/equipes.ts'
import { generer } from './combat/generateur.ts'
import { VERSION_COMBAT } from './combat/moteur.ts'
import type { Action, Attaquant, BaseCombat, Bilan, Config } from './combat/types.ts'
import { capacite, herosPrets, niveauDe, niveauEquipier, niveauSalle } from './partie.ts'
import { jourDeJeu } from './temps.ts'
import type { Partie } from './types.ts'

/** Ce que j'emmène au combat, là, maintenant. */
export const attaquantDe = (p: Partie): Attaquant => ({
  troupes: TYPES_EQUIPIERS.filter((t) => p.equipe[t]).map((type) => ({ type, niveau: niveauEquipier(p, type), nombre: p.equipe[type]! })),
  heros: herosPrets(p).map((type) => ({ type, niveau: niveauDe(p, 'podium') })), aides: { ...p.aides },
})
const config = (p: Partie, base: BaseCombat): Config => ({ version: VERSION_COMBAT, graine: p.graine, base, attaquant: attaquantDe(p) })
/** Raid libre : une base inventée, à la force du joueur. `essai` : combien il en a passé avant celle-ci. */
export const raidLibre = (p: Partie, essai = 0): Config => config(p, generer(p.graine * 31 + essai, niveauSalle(p)))
/** Base de campagne. Une fois les trois disques gagnés, il n'y reste qu'un quart du butin. */
export function raidCampagne(p: Partie, id: string, base: BaseCombat): Config {
  const k = p.campagne[id] === 3 ? 0.25 : 1
  return config(p, { ...base, butin: { fonte: Math.floor(base.butin.fonte * k), proteines: Math.floor(base.butin.proteines * k) } })
}

export interface Gains { fonte: number; proteines: number; medailles: number; /** Butin resté sur place, faute de réserve. */ perdu: number; record: boolean }
/** Range le résultat d'un raid : butin, équipiers partis, héros au repos, disques. */
export function finirRaid(p: Partie, b: Bilan, jour: string, campagne?: string): { partie: Partie; gains: Gains } {
  const pose = Object.values(b.poses).some((n) => n! > 0), victoire = b.disques > 0
  if (!pose && !victoire) return { partie: p, gains: { fonte: 0, proteines: 0, medailles: 0, perdu: 0, record: false } }
  const equipe = { ...p.equipe }, aides = { ...p.aides }
  for (const t of Object.keys(equipe) as TypeEquipier[]) { const n = equipe[t]! - (b.poses[t] ?? 0); if (n > 0) equipe[t] = n; else delete equipe[t] }
  for (const a of Object.keys(aides) as TypeAide[]) { const n = aides[a]! - (b.aides[a] ?? 0); if (n > 0) aides[a] = n; else delete aides[a] }
  const entre = (r: 'fonte' | 'proteines') => Math.max(0, Math.min(b.butin[r], Math.floor(capacite(p, r) - p[r])))
  const fonte = entre('fonte'), proteines = entre('proteines'), duJour = victoire && p.jourVictoire !== jour, medailles = duJour ? MEDAILLES_VICTOIRE_DU_JOUR : 0
  const avant = campagne ? p.campagne[campagne] ?? 0 : 0, record = !!campagne && b.disques > avant, c = p.compteurs
  return {
    gains: { fonte, proteines, medailles, perdu: b.butin.fonte + b.butin.proteines - fonte - proteines, record },
    partie: {
      ...p, equipe, aides, fonte: p.fonte + fonte, proteines: p.proteines + proteines, medailles: p.medailles + medailles, graine: (p.graine * 48271 + 11) % 2147483647,
      repos: { ...p.repos, ...Object.fromEntries(b.battus.map((h) => [h, p.t + REPOS_HEROS])) },
      campagne: record ? { ...p.campagne, [campagne]: b.disques } : p.campagne, jourVictoire: duJour ? jour : p.jourVictoire,
      compteurs: { ...c, raids: c.raids + 1, victoires: c.victoires + (victoire ? 1 : 0), troisDisques: c.troisDisques + (b.disques === 3 ? 1 : 0), butin: c.butin + b.butin.fonte + b.butin.proteines, detruits: c.detruits + b.detruits, pouvoirs: c.pouvoirs + b.pouvoirs },
    },
  }
}

/** Ma base, telle que La Flemme la trouve. Ce qui est en chantier tient encore debout ; ce qui n'est pas fini n'y est pas. */
export const maBase = (p: Partie): BaseCombat => ({
  batiments: p.batiments.filter((b) => b.niveau > 0).map(({ type, niveau, x, y }) => ({ type, niveau, x, y })),
  butin: { fonte: Math.floor(p.fonte * FLEMME.perteMax), proteines: Math.floor(p.proteines * FLEMME.perteMax) },
})
export interface Attaque { quand: number; config: Config; actions: Action[]; bilan: Bilan }
/** Attaques reçues pendant une absence : aucune les trois premiers jours, deux par jour au plus, jamais sous les yeux du joueur. */
export function attaquesSubies(p: Partie, absence: number, horloge: number): { partie: Partie; attaques: Attaque[] } {
  const jour = jourDeJeu(p.t), h = absence / 3600, deja = p.flemme.jour === jour ? p.flemme.nombre : 0
  if (p.t < FLEMME.joursDeCalme * 86_400 || h < FLEMME.absence) return { partie: p, attaques: [] }
  const n = Math.min(FLEMME.parJour - deja, h >= 10 ? 2 : 1), attaques: Attaque[] = []
  let q = p
  for (let i = 0; i < n; i++) {
    // Les deux attaques ne prennent jamais plus de 10 % à elles deux.
    const base = maBase(p), part = 1 / n
    base.butin = { fonte: Math.floor(base.butin.fonte * part), proteines: Math.floor(base.butin.proteines * part) }
    const c: Config = { version: VERSION_COMBAT, graine: q.graine, base, attaquant: troupeFlemme(niveauSalle(p)) }, r = jouerAuto(c), b = r.bilan()
    attaques.push({ quand: Math.round(horloge - (absence * 1000 * (n - i)) / (n + 1)), config: c, actions: r.actions, bilan: b })
    q = { ...q, graine: (q.graine * 48271 + 11) % 2147483647, fonte: q.fonte - b.butin.fonte, proteines: q.proteines - b.butin.proteines, compteurs: { ...q.compteurs, repoussees: q.compteurs.repoussees + (b.disques === 0 ? 1 : 0) } }
  }
  return { partie: { ...q, flemme: { jour, nombre: deja + n } }, attaques }
}
export const butinLibre = (salle: number): number => BUTIN[salle - 1]!
