import type { TypeBatiment } from '../../catalogue/batiments.ts'
import type { Bien } from '../../catalogue/biens.ts'
import { nouvellePartie } from '../partie.ts'
import { placeChezMoi } from '../terrain.ts'
import type { Batiment, Partie, Resultat } from '../types.ts'

/** Raccourcis des tests. */
export const H = 3_600_000
export const ok = (r: Resultat): Partie => { if (!r.ok) throw new Error(r.raison); return r.partie }
export const raison = (r: Resultat): string => (r.ok ? 'accepté' : r.raison)
export const depart = (): Partie => nouvellePartie(1_000_000)
export const de = (p: Partie, t: TypeBatiment): Batiment => p.batiments.find((b) => b.type === t)!
/** Village riche, à la Grande Salle voulue, avec tout le terrain. */
export function riche(niveau = 1, stock = 200): Partie {
  const p = depart(), biens: Bien[] = ['avoine', 'lait', 'oeufs', 'bois', 'fonte', 'coton', 'bananes', 'shaker']
  return { ...p, pieces: 1e7, medailles: 1000, nature: [], parcelles: Array.from({ length: 16 }, (_, i) => i), stock: Object.fromEntries(biens.map((b) => [b, stock])), batiments: p.batiments.map((b) => (b.type === 'salle' ? { ...b, niveau } : b)) }
}
/** Ajoute un bâtiment déjà bâti, sans rien payer. */
export function avec(p: Partie, type: TypeBatiment, niveau = 1): Partie {
  const [x, y] = placeChezMoi(p, type, 13, 13)!, b: Batiment = { id: p.suivant, type, x, y, niveau }
  if (['champ', 'etable', 'scierie', 'fonderie', 'poulailler', 'serre', 'coton'].includes(type)) b.plein = { depuis: p.t, reste: 0 }
  if (['bar', 'cuisine', 'forge', 'menuiserie', 'couture'].includes(type)) b.file = []
  if (type === 'boutique') b.vente = { depuis: p.t, caisse: 0, rayons: [] }
  return { ...p, suivant: p.suivant + 1, batiments: [...p.batiments, b] }
}
