import { ALLURES } from '../catalogue/allures.ts'
import { A_GAGNER, BOBINES, habitsDe, OUVERTS, PERSO_DE, prixArticle, REMISE_TENUE, TENUES_MAX, TEXTE_MAX } from '../catalogue/garde.ts'
import { accepteTexte, article, RAYONS, teintesDe, type Habits, type Look, type Rayon, type Retouche, type Retouches } from '../mascotte/garderobe.ts'
import { non, oui } from './caisse.ts'
import type { Partie, Resultat } from './types.ts'

/** Une tenue portée ou gardée. */
export interface Portee { habits: Habits; retouches: Retouches }
export interface Gardee extends Portee { id: number; nom: string }
/** `articles` : ce qui a été gagné. `portees` : seulement ceux qui ont changé de tenue. */
export interface Garde { bobines: number; articles: string[]; portees: Record<string, Portee>; gardees: Gardee[]; decor: string }
export const nouvelleGarde = (): Garde => ({ bobines: BOBINES.depart, articles: [], portees: {}, gardees: [], decor: 'braise' })

export const possede = (p: Partie, id: string): boolean => !A_GAGNER.has(id) || p.garde.articles.includes(id)
export const porteeDe = (p: Partie, qui: string): Portee => p.garde.portees[qui] ?? { habits: habitsDe(qui), retouches: {} }
export const lookDe = (p: Partie, qui: string): Look => { const { habits, retouches } = porteeDe(p, qui); return { perso: PERSO_DE(qui), habits, retouches, fond: p.garde.decor } }
/** Tout ce qui dessine la silhouette : si elle change, le personnage du village est à refaire. */
export const cleDe = (q: Portee): string => JSON.stringify((Object.keys(RAYONS) as Rayon[]).map((r) => [q.habits[r], q.retouches[r] ?? 0]))
export const articlesDe = (h: Partial<Habits>): string[] => (Object.keys(h) as Rayon[]).map((r) => `${r}/${h[r]}`)
export const manquants = (p: Partie, ids: readonly string[]): string[] => ids.filter((id) => !possede(p, id))
export function prixDe(ids: readonly string[]): number { const n = ids.reduce((s, id) => s + prixArticle(id), 0); return ids.length > 1 ? Math.ceil(n * REMISE_TENUE) : n }

export const filer = (p: Partie, n: number): Partie => (n ? { ...p, garde: { ...p.garde, bobines: p.garde.bobines + n } } : p)
export function acheter(p: Partie, ids: readonly string[]): Resultat {
  const l = [...new Set(manquants(p, ids))], n = prixDe(l)
  if (!l.length) return non('Déjà dans ton vestiaire.')
  if (p.garde.bobines < n) return non(`Il manque ${n - p.garde.bobines} bobine${n - p.garde.bobines > 1 ? 's' : ''}.`)
  return oui({ ...p, garde: { ...p.garde, bobines: p.garde.bobines - n, articles: [...p.garde.articles, ...l] } })
}
/** Change de tenue. Une retouche ne survit pas au vêtement qu'elle changeait. */
export function habiller(p: Partie, qui: string, q: Portee): Resultat {
  const m = manquants(p, articlesDe(q.habits)).filter((id) => { const [r, a] = id.split('/') as [Rayon, string]; return porteeDe(p, qui).habits[r] !== a })
  if (m.length) return non('Ce n’est pas encore dans ton vestiaire.')
  const n: Portee = { habits: q.habits, retouches: nettoyer(q) }, { [qui]: _, ...autres } = p.garde.portees
  // Revenu à la tenue de départ : il n'y a plus rien à garder.
  return oui({ ...p, garde: { ...p.garde, portees: cleDe(n) === cleDe({ habits: habitsDe(qui), retouches: {} }) ? autres : { ...autres, [qui]: n } } })
}
export function choisirDecor(p: Partie, decor: string): Resultat { return possede(p, `decor/${decor}`) ? oui({ ...p, garde: { ...p.garde, decor } }) : non('Ce décor se gagne.') }
export function garderTenue(p: Partie, nom: string, q: Portee): Resultat {
  if (p.garde.gardees.length >= TENUES_MAX) return non(`${TENUES_MAX} tenues gardées, c’est le maximum.`)
  if (manquants(p, articlesDe(q.habits)).length) return non('Ce n’est pas encore dans ton vestiaire.')
  return oui({ ...p, suivant: p.suivant + 1, garde: { ...p.garde, gardees: [{ id: p.suivant, nom: nom.trim().slice(0, 24) || 'Ma tenue', habits: q.habits, retouches: nettoyer(q) }, ...p.garde.gardees] } })
}
export const jeterTenue = (p: Partie, id: number): Resultat => oui({ ...p, garde: { ...p.garde, gardees: p.garde.gardees.filter((g) => g.id !== id) } })

const COULEUR = /^#[0-9a-f]{6}$/i
/** Texte sur deux lignes au plus, court pour tenir sur le torse. */
export const texteValable = (t: string): string => t.split('\n').slice(0, 2).map((l) => l.slice(0, TEXTE_MAX)).join('\n')
/** Ne garde que les retouches qui changent vraiment quelque chose. */
export function nettoyer(q: Portee): Retouches {
  const r: Retouches = {}
  for (const k of Object.keys(RAYONS) as Rayon[]) {
    const e = q.retouches[k]
    if (!e || typeof e !== 'object') continue
    const a = article(k, q.habits[k]), T = new Set(teintesDe(a)), c = Object.fromEntries(Object.entries(e.c ?? {}).filter(([de, vers]) => T.has(de) && typeof vers === 'string' && COULEUR.test(vers) && de !== vers)), n: Retouche = {}
    if (Object.keys(c).length) n.c = c
    if (k === 'hauts' && accepteTexte(a)) { const t = texteValable(String(e.texte ?? '')).trim(), num = String(e.numero ?? '').replace(/\D/g, '').slice(0, 2); if (t) n.texte = t; if (num) n.numero = num }
    if (n.c || n.texte || n.numero) r[k] = n
  }
  return r
}
const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
/** Un article disparu ou abîmé laisse sa place à celui de départ : une tenue ne fait jamais perdre une partie. */
function relirePortee(v: unknown, qui: string): Portee {
  const b = habitsDe(qui), h = table(v) && table(v.habits) ? v.habits : {}
  const habits = Object.fromEntries((Object.keys(RAYONS) as Rayon[]).map((r) => [r, RAYONS[r].some((a) => a.id === h[r]) ? h[r] : b[r]])) as Habits
  return { habits, retouches: nettoyer({ habits, retouches: table(v) && table(v.retouches) ? v.retouches as Retouches : {} }) }
}
export function relireGarde(v: unknown): Garde {
  const n = nouvelleGarde()
  if (!table(v)) return n
  return {
    bobines: typeof v.bobines === 'number' && Number.isFinite(v.bobines) && v.bobines >= 0 ? Math.floor(v.bobines) : n.bobines,
    articles: Array.isArray(v.articles) ? [...new Set(v.articles.filter((a) => A_GAGNER.has(a)))] : [],
    portees: table(v.portees) ? Object.fromEntries(Object.entries(v.portees).filter(([q]) => Object.hasOwn(ALLURES, q)).map(([q, e]) => [q, relirePortee(e, q)])) : {},
    gardees: Array.isArray(v.gardees) ? v.gardees.filter((g) => table(g) && Number.isInteger(g.id) && typeof g.nom === 'string').slice(0, TENUES_MAX).map((g) => ({ id: g.id, nom: g.nom.slice(0, 24), ...relirePortee(g, 'livio') })) : [],
    decor: typeof v.decor === 'string' ? v.decor : n.decor,
  }
}
/** Au hasard, dans ce qu'on a déjà. Coiffure et barbe ne bougent pas. */
export function auHasard(p: Partie, qui: string, tirer: () => number): Portee {
  const { habits } = porteeDe(p, qui), h = { ...habits }
  for (const r of Object.keys(RAYONS) as Rayon[]) {
    if (OUVERTS.includes(r)) continue
    const l = RAYONS[r].filter((a) => possede(p, `${r}/${a.id}`))
    h[r] = ['chapeaux', 'lunettes', 'accessoires', 'mains'].includes(r) && tirer() < 0.5 ? 'rien' : l[Math.floor(tirer() * l.length)]!.id
  }
  return { habits: h, retouches: {} }
}
