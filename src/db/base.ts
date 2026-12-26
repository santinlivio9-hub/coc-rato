import Dexie, { type Table } from 'dexie'
import type { Rapport } from '../domaine/combat/types.ts'
import { relire } from '../domaine/migrations.ts'
import type { Partie } from '../domaine/types.ts'

/** Nom figé : l'adresse est partagée avec Rato Track, dont la base s'appelle autrement. */
export const NOM_BASE = 'rato-fort'
export interface Garde { id: string; quand: number; partie: Partie }

/** Personnage refait dans la tenue choisie : se refait tout seul s'il manque. */
export interface AllureGardee { nom: string; cle: string; corps: ArrayBuffer; portrait: ArrayBuffer }

export class BaseFort extends Dexie {
  parties!: Table<Garde, string>
  combats!: Table<Rapport, number>
  allures!: Table<AllureGardee, string>
  constructor(nom = NOM_BASE) {
    super(nom)
    // Ne jamais modifier une version publiée : en ajouter une.
    this.version(1).stores({ parties: 'id', combats: '++id, quand' })
    // Le village : les anciens combats, avec leurs murs et leur butin d'alors, ne se lisent plus.
    this.version(2).stores({}).upgrade((t) => t.table<Rapport>('combats').filter((r) => typeof r.bilan?.butin?.pieces !== 'number').delete())
    this.version(3).stores({ allures: 'nom' })
  }
}
export const db = new BaseFort()
const COMBATS_GARDES = 20

export async function charger(b = db): Promise<{ partie: Partie | null; abimee: boolean }> {
  const g = await b.parties.get('actuelle')
  if (g) { const p = relire(g.partie); if (p) return { partie: p, abimee: false } }
  // Dernier recours : la copie de la veille.
  const v = await b.parties.get('veille'), q = v ? relire(v.partie) : null
  return { partie: q, abimee: !!g }
}
/** Enregistre la partie. Une copie est gardée au premier enregistrement de chaque jour. */
export async function enregistrer(partie: Partie, b = db): Promise<void> {
  await b.transaction('rw', b.parties, async () => {
    const a = await b.parties.get('actuelle')
    if (a && new Date(a.quand).toDateString() !== new Date(partie.horloge).toDateString() && relire(a.partie)) await b.parties.put({ ...a, id: 'veille' })
    await b.parties.put({ id: 'actuelle', quand: partie.horloge, partie })
  })
}
export async function garderCombat(r: Omit<Rapport, 'id'>, b = db): Promise<number> {
  const id = await b.combats.add(r as Rapport)
  const trop = (await b.combats.count()) - COMBATS_GARDES
  if (trop > 0) await b.combats.orderBy('quand').limit(trop).delete()
  return id
}
export const lireCombats = (b = db): Promise<Rapport[]> => b.combats.orderBy('quand').reverse().toArray()

export const lireAllures = (b = db): Promise<AllureGardee[]> => b.allures.toArray()
export const garderAllure = async (a: AllureGardee, b = db): Promise<void> => { await b.allures.put(a) }
export const oublierAllure = (nom: string, b = db): Promise<void> => b.allures.delete(nom)

/** Sauvegarde dans un fichier. `format` est figé. */
export const exporter = (p: Partie): string => JSON.stringify({ format: 'rato-fort', version: 1, partie: p })
export function importer(texte: string): Partie | null {
  try { const o = JSON.parse(texte) as { format?: string; partie?: unknown }; return o.format === 'rato-fort' ? relire(o.partie) : null } catch { return null }
}
export async function remplacer(p: Partie, b = db): Promise<void> {
  await b.transaction('rw', b.parties, async () => {
    const a = await b.parties.get('actuelle')
    if (a) await b.parties.put({ ...a, id: 'avant-import' })
    await b.parties.put({ id: 'actuelle', quand: Date.now(), partie: p })
  })
}
export async function toutEffacer(b = db): Promise<void> { await Promise.all([b.parties.clear(), b.combats.clear(), b.allures.clear()]) }
