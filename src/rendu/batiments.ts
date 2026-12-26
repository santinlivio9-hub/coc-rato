import type { BufferGeometry } from 'three'
import { BATIMENTS, type TypeBatiment } from '../catalogue/batiments.ts'
import type { TypeNature } from '../catalogue/economie.ts'
import { Forge, type Matiere } from './formes.ts'
import * as V from './village.ts'

export type Modele = TypeBatiment | 'canape-geant' | 'tete-disques' | 'tete-elastiques' | 'tete-catapulte' | 'tete-ventilo' | 'chantier' | 'ruine' | 'canape' | 'couette' | 'reveil' | 'oreiller' | 'boulet' | 'plaque' | 'ballon'
  | TypeNature | 'buisson' | 'epi' | 'avendre' | 'palissade' | 'chariot' | 'pont' | 'poule' | 'caillou'

/** Cinq âges : bois et tôle, acier, bleu nuit et or, émeraude, violet royal. */
interface Age { corps: string; clair: string; fonce: string; metal: string; trait: string; braise: boolean }
const AGES: Age[] = [
  { corps: '#b57a45', clair: '#d9a066', fonce: '#7d5230', metal: '#9aa3ab', trait: '#e9d2ae', braise: false },
  { corps: '#8b98a8', clair: '#c3ced9', fonce: '#566272', metal: '#d5dce4', trait: '#f0f4f8', braise: false },
  { corps: '#4a6a99', clair: '#f0e3c8', fonce: '#304a70', metal: '#e6bf57', trait: '#ff9a3a', braise: true },
  { corps: '#2f7d68', clair: '#f3e7cd', fonce: '#1e5647', metal: '#e6bf57', trait: '#ffc24a', braise: true },
  { corps: '#7a4aa8', clair: '#fbf3e4', fonce: '#54307a', metal: '#ffd25a', trait: '#ff9ad2', braise: true },
]
const age = (n: number): Age => AGES[Math.min(4, Math.floor((Math.max(1, n) - 1) / 2))]!
const BRAISE = '#ff7a1c', FEU = '#ffb347', NOIR = '#302d37', BLANC = '#f6f1ea', VERRE = '#bfe6f5'
const feu: Matiere = { lueur: 1 }

/** Dalle commune : le liseré donne la famille, et l'âge se lit déjà au sol. */
function dalle(f: Forge, n: number, niveau: number, couleur: string) {
  const a = age(niveau), l = n - 0.24
  f.bloc([0, 0, 0], l, 0.13, l, a.fonce, { r: 0.1 }).bloc([0, 0.12, 0], l - 0.2, 0.05, l - 0.2, a.braise ? '#3d5a86' : a.corps, { r: 0.04 })
  const d = l / 2 - 0.13
  for (const [x, z] of [[d, d], [-d, d], [d, -d], [-d, -d]] as const) f.cyl([x, 0.1, z], 0.09, 0.09, niveau % 2 ? 0.09 : 0.2, niveau % 2 ? a.metal : couleur, { seg: 8, r: 0.03, ...(a.braise && niveau % 2 === 0 ? feu : {}) })
}
/** Fanions du niveau pair : de loin, on distingue le 1 du 2, le 3 du 4, le 5 du 6. */
function fanion(f: Forge, x: number, y: number, z: number, couleur: string, a: Age) {
  f.cyl([x, y, z], 0.03, 0.025, 0.75, a.metal, { seg: 6, r: 0.01 }).bloc([x + 0.2, y + 0.42, z], 0.38, 0.26, 0.04, couleur, { r: 0.02, ...(a.braise ? feu : {}) }).boule([x, y + 0.77, z], 0.05, FEU, { seg: 6 })
}

function salle(f: Forge, n: number) {
  const a = age(n), pair = n % 2 === 0
  dalle(f, 4, n, BRAISE)
  const h = 1.35 + n * 0.09
  f.bloc([0, 0.15, -0.1], 3, h, 2.7, a.corps, { r: 0.16 })
  f.bloc([0, 0.15, -0.1], 3.12, 0.28, 2.82, a.fonce, { r: 0.1 }).bloc([0, 0.1 + h * 0.72, -0.1], 3.08, 0.12, 2.78, a.trait, { r: 0.05, ...(a.braise ? feu : {}) })
  // Toit en voûte, de salle de sport
  f.cyl([-1.55, h + 0.12, -0.1], 1.22, 1.22, 3.1, a.fonce, { rz: -Math.PI / 2, seg: 14, r: 0.1 })
  f.bloc([0, h + 0.08, -0.1], 3.24, 0.16, 2.86, a.clair, { r: 0.06 })
  for (const x of [-1.05, 1.05]) f.tore([x, h + 0.1, -0.1], 1.24, 0.07, a.clair, { ry: Math.PI / 2, arc: Math.PI, seg: 6 })
  // Porte, lumière chaude à l'intérieur
  f.bloc([0, 0.15, 1.26], 1.36, 1.12, 0.22, a.clair, { r: 0.1 }).bloc([0, 0.17, 1.33], 1.05, 0.93, 0.2, '#ffc06a', { r: 0.08, ...feu }).bloc([0, 0.17, 1.4], 0.06, 0.93, 0.16, a.fonce, { r: 0.02 })
  for (const z of [-0.85, 0, 0.85]) f.bloc([1.47, 0.62, z - 0.1], 0.1, 0.5, 0.5, '#ffcf8a', { r: 0.03, ...feu })
  // La barre géante : la signature de la salle
  const y = h + 1.62
  for (const x of [-0.7, 0.7]) f.bloc([x, h + 0.95, -0.1], 0.2, 0.62, 0.26, a.metal, { r: 0.05 })
  f.barre([0, y, -0.1], 3.5, 0.5 + n * 0.035, a.braise ? NOIR : n > 2 ? '#2f343c' : '#d8492f', 2, {}, a.braise ? BRAISE : '#dfe4ea')
  if (pair || n > 3) for (const x of [-1.62, 1.62]) f.bloc([x, 0.14, 1.32], 0.5, 1.15 + n * 0.09, 0.5, a.fonce, { r: 0.1 }).bloc([x, 1.27 + n * 0.09, 1.32], 0.62, 0.16, 0.62, a.clair, { r: 0.06 }).boule([x, 1.55 + n * 0.09, 1.32], 0.17, a.braise ? BRAISE : FEU, { seg: 6, ...feu })
  if (pair) fanion(f, -1.35, h + 0.2, -1.25, BRAISE, a)
}
/** La Grande Salle de La Flemme : un canapé géant sous un plaid. */
function canapeGeant(f: Forge, n: number) {
  const c = ['#8f6fb3', '#7f63ab', '#6a5fae', '#5a58a6', '#4b4f98', '#3f4488', '#2f6a5c', '#26574b', '#6a3f94', '#54307a'][n - 1]!, s = '#c9b3e6'
  dalle(f, 4, n, '#a88bd0')
  f.bloc([0, 0.14, 0.1], 3.3, 0.72, 2.5, c, { r: 0.22 }).bloc([0, 0.3, -1.1], 3.4, 2, 0.8, c, { r: 0.3 })
  for (const x of [-1.5, 1.5]) f.bloc([x, 0.14, 0.15], 0.72, 1.35, 2.6, c, { r: 0.3 })
  for (const x of [-0.62, 0.62]) f.bloc([x, 0.8, 0.25], 1.18, 0.4, 2.05, s, { r: 0.18 }).bloc([x, 1.05, -0.62], 1.15, 1.02, 0.4, s, { r: 0.18, rx: -0.12 })
  f.bloc([0.55, 1.16, 0.3], 1.5, 0.12, 2, '#ffb347', { r: 0.05, ry: 0.15 }).bloc([0.62, 0.3, 1.43], 1.4, 0.95, 0.12, '#ffb347', { r: 0.05, ry: 0.06 })
  f.bloc([-0.8, 1.14, 0.35], 0.9, 0.3, 0.62, BLANC, { r: 0.14, ry: 0.4 })
  f.cyl([-1.5, 1.45, 0.75], 0.24, 0.24, 0.2, '#d8492f', { seg: 12 }).boule([-1.5, 1.72, 0.75], 0.1, FEU, { seg: 6, ...feu })
  if (n > 2) f.bloc([0, 2.2, -1.1], 1.3, 0.85, 0.12, NOIR, { r: 0.06 }).bloc([0, 2.27, -1.03], 1.14, 0.7, 0.1, '#7fb6ff', { r: 0.03, ...feu })
  if (n > 4) for (const x of [-1.5, 1.5]) f.cyl([x, 2.2, -1.1], 0.05, 0.05, 0.6, NOIR, { seg: 6 }).cyl([x, 2.65, -1.1], 0.34, 0.16, 0.36, '#ffd9a0', { seg: 10, ...feu })
}
function fonderie(f: Forge, n: number, plein: number) {
  const a = age(n)
  dalle(f, 3, n, BRAISE)
  f.cyl([-0.35, 0.15, -0.3], 0.92, 0.66, 1.2 + n * 0.07, n < 3 ? '#b4552f' : a.corps, { seg: 14, r: 0.12 }).cyl([-0.35, 0.36, -0.3], 0.95, 0.92, 0.16, a.metal, { seg: 14 })
  const h = 1.35 + n * 0.07
  f.cyl([-0.35, h - 0.04, -0.3], 0.56, 0.5, 0.14, FEU, { seg: 12, ...feu }).cyl([-0.35, h - 0.5, -0.3], 0.79, 0.74, 0.14, a.metal, { seg: 14 })
  f.bloc([-0.05, 0.2, 0.42], 0.62, 0.56, 0.36, a.fonce, { r: 0.1 }).bloc([-0.05, 0.24, 0.52], 0.42, 0.4, 0.3, BRAISE, { r: 0.08, ...feu })
  f.fumees.push([0.72, 2.1 + n * 0.1, -0.78])
  // Rigole et lingots
  f.bloc([0.2, 0.15, 0.92], 0.3, 0.1, 0.62, a.fonce, { r: 0.03 }).bloc([0.2, 0.19, 0.92], 0.17, 0.08, 0.58, FEU, { r: 0.02, ...feu })
  f.cyl([0.72, 0.15, -0.78], 0.24, 0.17, 1.9 + n * 0.1, a.fonce, { seg: 10 }).cyl([0.72, 1.9 + n * 0.1, -0.78], 0.24, 0.24, 0.16, n > 4 ? BRAISE : a.metal, { seg: 10, ...(n > 4 ? feu : {}) })
  for (let k = 0; k < plein * 2; k++) f.bloc([0.86 - (k % 2) * 0.04, 0.16 + Math.floor(k / 3) * 0.17, 0.2 + (k % 3) * 0.3 - Math.floor(k / 3) * 0.02], 0.5, 0.15, 0.22, k === 0 ? BRAISE : '#4a4850', { r: 0.04, ...(k === 0 ? { lueur: 0.7 } : {}) })
  if (n % 2 === 0) fanion(f, -1.15, 0.15, 1.1, BRAISE, a)
}
function bar(f: Forge, n: number) {
  const a = age(n), menthe = '#3fcf95', clair = '#d9fff0'
  dalle(f, 3, n, menthe)
  f.bloc([-0.05, 0.15, -0.45], 2.3, 1.15 + n * 0.04, 1.35, a.corps, { r: 0.12 }).bloc([-0.05, 0.15, 0.42], 2.3, 0.66, 0.5, a.fonce, { r: 0.08 }).bloc([-0.05, 0.78, 0.44], 2.46, 0.1, 0.64, a.clair, { r: 0.04 })
  f.bloc([-0.05, 0.85, 0.22], 1.9, 0.42, 0.1, '#ffd79a', { r: 0.03, ...feu })
  // Auvent rayé
  for (let k = 0; k < 6; k++) f.bloc([-1.02 + k * 0.39, 1.2 + n * 0.04, 0.42], 0.39, 0.1, 0.86, k % 2 ? BLANC : menthe, { r: 0.03, rx: 0.3 })
  for (const x of [-0.75, -0.1, 0.55]) f.cyl([x, 0.15, 0.98], 0.13, 0.16, 0.42, a.metal, { seg: 8 }).cyl([x, 0.55, 0.98], 0.19, 0.19, 0.08, menthe, { seg: 10 })
  // Shaker géant sur le toit
  const y = 1.3 + n * 0.04, k = 0.9 + n * 0.05
  f.cyl([-0.05, y, -0.5], 0.36 * k, 0.46 * k, 0.86 * k, clair, { seg: 14, r: 0.03 }).cyl([-0.05, y + 0.12, -0.5], 0.385 * k, 0.45 * k, 0.5 * k, '#f3c9a0', { seg: 14 }).cyl([-0.05, y + 0.84 * k, -0.5], 0.5 * k, 0.46 * k, 0.24 * k, menthe, { seg: 14, r: 0.07, ...(n > 4 ? { lueur: 0.6 } : {}) }).cyl([0.13, y + 1.05 * k, -0.42], 0.13, 0.11, 0.2, '#1f8f63', { seg: 8 })
  f.tore([-0.05, y + 1.2 * k, -0.5], 0.17, 0.04, menthe, { arc: Math.PI, seg: 8 })
  if (n % 2 === 0) fanion(f, 1.1, 0.15, -1.1, menthe, a)
}
/** `plein`, de 0 à 4 : ce qu'il y a dans la réserve. */
function depot(f: Forge, n: number, plein: number) {
  const a = age(n), h = 1.5 + n * 0.07
  dalle(f, 3, n, '#ffcb45')
  for (const [x, z] of [[-1.1, -0.95], [1.1, -0.95], [-1.1, 0.95], [1.1, 0.95]] as const) f.bloc([x, 0.14, z], 0.22, h, 0.22, a.corps, { r: 0.06 })
  for (const z of [-0.95, 0.95]) f.bloc([0, h * 0.5, z], 2.2, 0.12, 0.13, a.clair, { r: 0.03 })
  f.bloc([0, h + 0.1, 0], 2.5, 0.14, 2.2, a.fonce, { r: 0.06 }).bloc([0, h + 0.22, 0], 1.7, 0.12, 1.5, a.clair, { r: 0.05 }).bloc([0, 0.14, 0], 2.1, 0.1, 1.7, a.fonce, { r: 0.04 })
  for (let k = 0; k < plein * 3; k++) { const c = k % 3, e = Math.floor(k / 3); f.cyl([-0.68 + c * 0.68, 0.23 + e * 0.28, (e % 2) * 0.1], 0.33, 0.33, 0.24, ['#4a4752', '#d8492f', '#3b7fd0', '#e6ab2e'][(c + e) % 4]!, { seg: 11, r: 0.06 }) }
  f.disque([0, h + 0.62, 0], 0.4, 0.2, a.braise ? NOIR : '#ffcb45', 'x', a.braise ? BRAISE : '#7a5400', a.braise ? { lueur: 0 } : {})
  if (n % 2 === 0) { fanion(f, -1, h + 0.2, -0.85, '#ffcb45', a) }
}
function frigo(f: Forge, n: number, plein: number) {
  const a = age(n), h = 1.95 + n * 0.09, corps = n > 4 ? '#3d5a86' : n > 2 ? '#c9dbe8' : '#e8eef0'
  dalle(f, 3, n, '#6fb0ff')
  f.bloc([-0.1, 0.15, -0.35], 2.1, h, 1.5, corps, { r: 0.2 }).bloc([-0.1, 0.15 + h * 0.86, -0.32], 2.14, 0.1, 1.54, n > 4 ? BRAISE : '#6fb0ff', { r: 0.04, ...(n > 4 ? feu : {}) })
  // Vitrine : les bouteilles montent avec la réserve
  f.bloc([-0.32, 0.32, 0.4], 1.36, h * 0.72, 0.1, '#20364a', { r: 0.05 })
  for (let e = 0; e < 4; e++) { const y = 0.36 + e * h * 0.17; f.bloc([-0.32, y, 0.47], 1.28, 0.05, 0.12, '#e6f6ff', { r: 0.01, lueur: 0.5 }); if (e < plein) for (let k = 0; k < 4; k++) f.cyl([-0.8 + k * 0.32, y + 0.05, 0.5], 0.1, 0.085, 0.22, ['#3fcf95', '#f3a9c4', '#fff3df', '#c98f55'][(k + e) % 4]!, { seg: 7, lueur: 0.25 }) }
  f.bloc([0.62, h * 0.35, 0.46], 0.09, h * 0.42, 0.12, a.metal, { r: 0.03 })
  f.bloc([1.02, 0.15, 0.72], 0.5, 0.42, 0.5, '#8fd3ff', { r: 0.08 }).bloc([0.62, 0.15, 0.98], 0.36, 0.28, 0.36, VERRE, { r: 0.06, ry: 0.4 })
  f.boule([-0.7, h + 0.16, -0.35], 0.24, BLANC, { sy: 0.5, seg: 8 }).boule([-0.35, h + 0.16, -0.5], 0.3, BLANC, { sy: 0.45, seg: 8 })
  if (n % 2 === 0) fanion(f, 0.7, h + 0.12, -0.8, '#6fb0ff', a)
}
function vestiaire(f: Forge, n: number) {
  const a = age(n), bleu = '#3f82ea', c = [bleu, '#5a97f0', bleu, '#5a97f0', bleu]
  dalle(f, 3, n, bleu)
  const h = 1.45 + n * 0.06
  for (let k = 0; k < 5; k++) { const x = -1 + k * 0.5; f.bloc([x, 0.16, -0.6], 0.47, h, 0.75, a.braise ? (k % 2 ? '#35548a' : '#406299') : c[k]!, { r: 0.05 }).bloc([x, 0.16 + h * 0.76, -0.24], 0.26, 0.05, 0.08, a.braise ? BRAISE : '#cfe2ff', { r: 0.01, ...(a.braise ? feu : {}) }).bloc([x, 0.16 + h * 0.66, -0.24], 0.26, 0.05, 0.08, a.braise ? BRAISE : '#cfe2ff', { r: 0.01 }).bloc([x + 0.14, 0.16 + h * 0.4, -0.22], 0.05, 0.16, 0.07, FEU, { r: 0.01 }) }
  f.bloc([0, h + 0.13, -0.6], 2.66, 0.13, 0.95, a.fonce, { r: 0.05 }).bloc([0, 0.15, -1.1], 2.6, h * 0.9, 0.2, a.corps, { r: 0.05 })
  f.bloc([-0.1, 0.42, 0.55], 1.9, 0.12, 0.44, a.clair, { r: 0.05 })
  for (const x of [-0.85, 0.65]) f.bloc([x, 0.15, 0.55], 0.12, 0.3, 0.36, a.fonce, { r: 0.03 })
  f.bloc([-0.55, 0.53, 0.55], 0.44, 0.26, 0.3, '#d8492f', { r: 0.1 }).bloc([0.35, 0.53, 0.55], 0.5, 0.07, 0.36, BLANC, { r: 0.03 }).cyl([1.05, 0.15, 0.9], 0.13, 0.11, 0.38, '#3fcf95', { seg: 8 })
  if (n > 2) f.bloc([0, h + 0.24, -0.6], 1.5, 0.4, 0.14, a.braise ? NOIR : BLANC, { r: 0.05 }).barre([0, h + 0.44, -0.5], 1.1, 0.13, a.braise ? BRAISE : bleu, 1, a.braise ? feu : {})
  if (n % 2 === 0) fanion(f, 1.15, h + 0.2, -0.85, bleu, a)
}
function entrainement(f: Forge, n: number) {
  const a = age(n), rouge = '#d8492f', h = 1.7 + n * 0.07
  dalle(f, 3, n, rouge)
  f.bloc([0, 0.15, 0], 2.4, 0.08, 2.3, '#3b3840', { r: 0.03 })
  for (const [x, z] of [[-0.8, -0.85], [0.55, -0.85], [-0.8, 0.1], [0.55, 0.1]] as const) f.bloc([x, 0.2, z], 0.16, h, 0.16, a.corps, { r: 0.04 })
  for (const z of [-0.85, 0.1]) f.bloc([-0.12, h + 0.1, z], 1.55, 0.15, 0.17, a.clair, { r: 0.04 })
  for (const x of [-0.8, 0.55]) f.bloc([x, h + 0.1, -0.38], 0.17, 0.15, 1, a.clair, { r: 0.04 })
  f.barre([-0.12, 0.98, -0.32], 2.35, 0.36, a.braise ? NOIR : rouge, n > 2 ? 3 : 2, { vie: { mode: 2, pivot: [0, 0, 0] } }, a.braise ? BRAISE : '#dfe4ea')
  f.bloc([-0.12, 0.36, -0.3], 0.44, 0.12, 1.1, NOIR, { r: 0.05 }).bloc([-0.12, 0.2, -0.3], 0.14, 0.2, 0.8, a.metal, { r: 0.03 })
  // Sac de frappe et râtelier
  f.bloc([0.98, 0.2, 0.95], 0.13, 1.5, 0.13, a.fonce, { r: 0.03 }).bloc([0.72, 1.62, 0.95], 0.66, 0.1, 0.12, a.fonce, { r: 0.03 }).cyl([0.5, 0.72, 0.95], 0.17, 0.19, 0.78, rouge, { seg: 10, r: 0.08 }).cyl([0.5, 1.48, 0.95], 0.02, 0.02, 0.18, a.metal, { seg: 5 })
  for (let k = 0; k < 3; k++) f.disque([-0.95 + k * 0.28, 0.46, 0.9], 0.24, 0.13, ['#3b7fd0', '#e6ab2e', '#3fa56f'][k]!, 'x')
  if (n > 4) f.bloc([-0.12, h + 0.24, -0.85], 1.4, 0.1, 0.1, BRAISE, { ...feu })
  if (n % 2 === 0) fanion(f, -1.1, 0.15, -1.1, rouge, a)
}
function coach(f: Forge, n: number) {
  const a = age(n), violet = '#8d5cf0'
  dalle(f, 3, n, violet)
  const h = 1.25 + n * 0.06
  f.bloc([-0.3, 0.15, -0.4], 1.75, h, 1.55, a.corps, { r: 0.12 }).bloc([-0.3, h + 0.12, -0.4], 2.02, 0.16, 1.82, violet, { r: 0.07 }).bloc([-0.3, h + 0.27, -0.4], 1.4, 0.18, 1.2, a.fonce, { r: 0.07 })
  f.bloc([-0.65, 0.16, 0.36], 0.5, 0.86, 0.12, a.fonce, { r: 0.05 }).bloc([0.12, 0.6, 0.36], 0.56, 0.42, 0.1, '#ffd79a', { r: 0.04, ...feu }).bloc([0.57, 0.6, -0.4], 0.1, 0.42, 0.7, '#ffd79a', { r: 0.04, ...feu })
  // Tableau de coach et son plan de jeu
  f.bloc([0.9, 0.15, 0.55], 0.08, 1.05, 0.08, a.metal).bloc([0.9, 0.6, 0.62], 0.86, 0.66, 0.08, a.fonce, { r: 0.04 }).bloc([0.9, 0.65, 0.66], 0.74, 0.54, 0.07, BLANC, { r: 0.02 })
  f.tore([0.72, 0.92, 0.72], 0.08, 0.022, '#d8492f', { seg: 8 }).bloc([1.02, 0.84, 0.71], 0.2, 0.05, 0.03, violet, { rz: 0.7 }).bloc([1.02, 0.84, 0.71], 0.05, 0.2, 0.03, violet, { rz: 0.7 })
  // Sifflet géant sur le toit
  f.cyl([-0.3, h + 0.72, -0.62], 0.3, 0.3, 0.34, n > 4 ? BRAISE : '#ffcb45', { rx: Math.PI / 2, seg: 14, r: 0.06, ...(n > 4 ? { lueur: 0.6 } : {}) }).bloc([0.1, h + 0.8, -0.45], 0.62, 0.2, 0.3, n > 4 ? BRAISE : '#ffcb45', { r: 0.05, ...(n > 4 ? { lueur: 0.6 } : {}) }).tore([-0.68, h + 0.78, -0.45], 0.1, 0.03, a.metal, { seg: 8 })
  if (n % 2 === 0) fanion(f, -1.1, 0.15, 1.1, violet, a)
}
function podium(f: Forge, n: number) {
  const a = age(n), or = '#ffcb45'
  dalle(f, 2, n, or)
  const h = 0.5 + n * 0.05
  f.bloc([0, 0.15, -0.1], 0.6, h + 0.25, 0.95, a.clair, { r: 0.07 }).bloc([-0.55, 0.15, -0.1], 0.52, h, 0.95, a.corps, { r: 0.07 }).bloc([0.55, 0.15, -0.1], 0.52, h - 0.14, 0.95, a.corps, { r: 0.07 })
  for (const [x, y] of [[0, h + 0.38], [-0.55, h + 0.13], [0.55, h - 0.01]] as const) f.bloc([x, y, -0.1], 0.5, 0.06, 0.9, or, { r: 0.03, ...(n > 4 ? feu : {}) })
  f.bloc([0, 0.32, 0.36], 0.09, 0.3, 0.06, or, { r: 0.02 })
  for (const x of [-0.8, 0.8]) f.cyl([x, 0.15, -0.75], 0.05, 0.04, 1.5 + n * 0.06, a.metal, { seg: 7 }).boule([x, 1.72 + n * 0.06, -0.75], 0.11, FEU, { seg: 8, ...feu })
  f.bloc([0, 1.2 + n * 0.06, -0.75], 1.56, 0.4, 0.06, n > 4 ? '#7a2600' : '#d8492f', { r: 0.03 })
}
function disques(f: Forge, n: number) {
  const a = age(n)
  dalle(f, 2, n, '#ff5a48')
  f.cyl([0, 0.15, 0], 0.72, 0.6, 0.42 + n * 0.05, a.corps, { seg: 12, r: 0.08 }).cyl([0, 0.52 + n * 0.05, 0], 0.5, 0.5, 0.12, a.metal, { seg: 12 })
  for (let k = 0; k < Math.min(5, n + 1); k++) f.disque([-0.62, 0.22 + k * 0.1, 0.62], 0.21, 0.09, k % 2 ? '#d8492f' : '#4a4752', 'y')
}
function teteDisques(f: Forge, n: number) {
  const a = age(n), y = 0.62 + n * 0.05
  f.bloc([0, y, -0.05], 0.62, 0.34, 0.85, a.fonce, { r: 0.08 })
  for (const x of [-0.24, 0.24]) f.bloc([x, y + 0.2, 0.22], 0.1, 0.24, 1.15, a.clair, { r: 0.03 })
  f.disque([0, y + 0.36, 0.45], 0.27, 0.13, n > 4 ? BRAISE : '#d8492f', 'x', '#e8ebef', n > 4 ? { lueur: 0.7 } : {})
  for (let k = 0; k < Math.min(3, 1 + Math.floor(n / 2)); k++) f.disque([0, y + 0.52, -0.05 - k * 0.17], 0.24, 0.1, '#4a4752', 'z')
  if (n > 2) for (const x of [-0.38, 0.38]) f.cyl([x - 0.06 * Math.sign(x), y + 0.16, -0.1], 0.16, 0.16, 0.12, a.metal, { rz: -Math.PI / 2, seg: 9 })
}
function elastiques(f: Forge, n: number) {
  const a = age(n), h = 1.7 + n * 0.13
  dalle(f, 2, n, '#ff5a48')
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]] as const) f.bloc([x * 0.86, 0.14, z * 0.86], 0.18, h, 0.18, a.corps, { r: 0.05, rx: -z * 0.09, rz: x * 0.09 })
  for (const y of [0.6, 1.25]) { for (const s of [-1, 1]) f.bloc([0, y, s * 0.46], 0.9, 0.1, 0.09, a.clair, { r: 0.03 }).bloc([s * 0.46, y, 0], 0.09, 0.1, 0.9, a.clair, { r: 0.03 }) }
  f.bloc([0, h + 0.05, 0], 1.25, 0.14, 1.25, a.fonce, { r: 0.06 }).bloc([0, h + 0.18, 0], 1.32, 0.1, 1.32, n > 4 ? BRAISE : a.clair, { r: 0.04, ...(n > 4 ? { lueur: 0.8 } : {}) })
}
function teteElastiques(f: Forge, n: number) {
  const a = age(n), h = 1.98 + n * 0.13
  f.cyl([0, h, -0.1], 0.3, 0.24, 0.16, a.metal, { seg: 10 }).bloc([0, h + 0.1, 0], 0.18, 0.4, 0.2, a.corps, { r: 0.05 })
  for (const s of [-1, 1]) f.bloc([s * 0.05, h + 0.42, 0], 0.16, 0.66, 0.17, a.corps, { r: 0.05, rz: -s * 0.55 }).boule([s * 0.41, h + 1.0, 0], 0.11, a.metal, { seg: 7 }).bloc([s * 0.21, h + 0.92, -0.32], 0.05, 0.07, 0.76, '#ff5a48', { r: 0.02, ry: s * 0.6 })
  f.bloc([0, h + 0.88, -0.66], 0.26, 0.16, 0.1, NOIR, { r: 0.03 }).boule([0, h + 0.96, -0.58], 0.13, n > 4 ? BRAISE : '#3fcf95', { seg: 8, ...(n > 4 ? feu : {}) })
}
function catapulte(f: Forge, n: number) {
  const a = age(n)
  dalle(f, 3, n, '#ff5a48')
  f.cyl([0, 0.15, 0], 1.02, 0.92, 0.3 + n * 0.03, a.fonce, { seg: 14, r: 0.07 })
  for (const [x, z] of [[-1.08, 0.95], [-0.78, 1.12], [1.05, -1]] as const) kettlebell(f, [x, 0.15, z], 0.2, n > 4 ? '#4b2a1c' : '#4a4752')
}
function kettlebell(f: Forge, o: [number, number, number], r: number, c: string, q: Matiere = {}) {
  f.boule([o[0], o[1] + r * 0.92, o[2]], r, c, { seg: 10, ...q }).tore([o[0], o[1] + r * 1.85, o[2]], r * 0.62, r * 0.2, c, { arc: Math.PI, seg: 8, ...q })
}
function teteCatapulte(f: Forge, n: number) {
  const a = age(n), y = 0.45 + n * 0.03
  for (const s of [-1, 1]) f.bloc([s * 0.46, y, 0.05], 0.2, 0.95, 0.42, a.corps, { r: 0.06 }).bloc([s * 0.46, y, 0.1], 0.24, 0.2, 1.7, a.clair, { r: 0.06 })
  f.cyl([-0.62, y + 0.78, 0.05], 0.1, 0.1, 1.24, a.metal, { rz: -Math.PI / 2, seg: 9 })
  f.bloc([0, y + 0.72, 0.02], 0.2, 1.4, 0.18, n > 4 ? NOIR : a.clair, { r: 0.05, rx: -0.85 }).bloc([0, y + 0.5, 0.28], 0.5, 0.42, 0.4, a.fonce, { r: 0.08 })
  f.cyl([0, y + 1.58, -1.02], 0.24, 0.32, 0.16, a.metal, { seg: 10 })
  kettlebell(f, [0, y + 1.68, -1.02], 0.27, n > 4 ? BRAISE : '#38353e', n > 4 ? { lueur: 0.75 } : {})
}
function ventilo(f: Forge, n: number) {
  const a = age(n)
  dalle(f, 2, n, '#ff5a48')
  f.cyl([0, 0.15, 0], 0.62, 0.34, 0.4, a.fonce, { seg: 12, r: 0.06 }).cyl([0, 0.5, 0], 0.17, 0.15, 0.45, a.metal, { seg: 9 })
}
function teteVentilo(f: Forge, n: number) {
  const a = age(n), y = 1.42
  f.cyl([0, y, -0.32], 0.24, 0.2, 0.4, a.corps, { rx: Math.PI / 2, seg: 12 })
  f.tore([0, y, 0.12], 0.74, 0.065, n > 4 ? BRAISE : a.clair, { seg: 20, ...(n > 4 ? feu : {}) }).tore([0, y, -0.1], 0.74, 0.05, a.clair, { seg: 16 })
  const vie = { mode: 1 as const, pivot: [0, y, 0] as [number, number, number] }
  for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 2; f.bloc([0, y, 0], 0.3, 0.68, 0.05, '#8fd3ff', { r: 0.02, rz: t, vie }) }
  f.boule([0, y, 0.1], 0.13, a.metal, { seg: 8 })
}
function enceinte(f: Forge, n: number) {
  const a = age(n), c = n > 4 ? NOIR : '#33313a'
  dalle(f, 2, n, '#ff5a48')
  f.bloc([0, 0.15, 0], 1.25, 1.15, 1.2, c, { r: 0.1 }).bloc([0, 1.28, 0], 1.05, 0.85, 1.02, c, { r: 0.1 }).bloc([0, 1.24, 0], 1.3, 0.08, 1.25, a.metal, { r: 0.03 })
  for (const [axe, p] of [['z', 0.62], ['x', 0.62]] as const) for (const [y, r, d] of [[0.72, 0.43, 0], [1.72, 0.3, -0.09]] as const) {
    const o = (k: number): [number, number, number] => (axe === 'z' ? [0, y, p + d + k] : [p + d + 0.02 + k, y, 0])
    f.cyl(o(-0.04), r, r * 0.95, 0.08, a.metal, { ...(axe === 'z' ? { rx: Math.PI / 2 } : { rz: -Math.PI / 2 }), seg: 14 })
    f.cyl(o(0.02), r * 0.8, r * 0.36, 0.07, BRAISE, { ...(axe === 'z' ? { rx: Math.PI / 2 } : { rz: -Math.PI / 2 }), seg: 14, lueur: 0.75, vie: { mode: 3, pivot: o(0) } })
  }
  f.boule([0.34, 2.2, 0.34], 0.09, FEU, { seg: 6, ...feu })
}
function banane(f: Forge) {
  for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 2 + 0.4; f.bloc([Math.cos(t) * 0.2, 0.05, Math.sin(t) * 0.2], 0.36, 0.05, 0.15, '#ffd23f', { r: 0.02, ry: -t, rz: -0.2 }) }
  f.cyl([0, 0.06, 0], 0.13, 0.06, 0.26, '#ffdf6b', { seg: 7 }).cyl([0, 0.3, 0], 0.045, 0.035, 0.09, '#7d5230', { seg: 6 })
}
function tapis(f: Forge) {
  f.bloc([0, 0, 0.05], 0.66, 0.13, 0.86, '#566272', { r: 0.05 }).bloc([0, 0.11, 0.05], 0.46, 0.04, 0.8, '#1f1e22', { r: 0.02 })
  for (const x of [-0.29, 0.29]) f.bloc([x, 0.1, -0.33], 0.06, 0.55, 0.07, '#c3ced9', { r: 0.02 })
  f.bloc([0, 0.6, -0.33], 0.66, 0.16, 0.1, NOIR, { r: 0.03 }).bloc([0, 0.63, -0.28], 0.4, 0.09, 0.05, '#38d68d', { r: 0.01, ...feu })
}
function plante(f: Forge) {
  f.cyl([0, 0, 0], 0.2, 0.27, 0.34, '#c26a3d', { seg: 10, r: 0.05 }).cyl([0, 0.3, 0], 0.23, 0.23, 0.05, '#4a3222', { seg: 10 })
  for (let k = 0; k < 7; k++) { const t = k * 0.9, i = 0.35 + (k % 3) * 0.22; f.boule([Math.cos(t) * i * 0.42, 0.55 + (k % 3) * 0.17, Math.sin(t) * i * 0.42], 0.19, k % 2 ? '#4f9a58' : '#3c8049', { sy: 1.25, seg: 6 }) }
}
function neon(f: Forge) {
  f.cyl([0, 0, 0], 0.24, 0.2, 0.1, NOIR, { seg: 10 }).cyl([0, 0.08, 0], 0.045, 0.04, 1, '#8a8792', { seg: 6 }).bloc([0, 0.98, 0], 0.82, 0.62, 0.08, NOIR, { r: 0.04, ry: Math.PI / 4 })
  const q = { ry: Math.PI / 4, ...feu }, d = 0.05
  f.bloc([d, 1.26, d], 0.44, 0.06, 0.05, '#ff5ab4', q)
  for (const s of [-0.22, 0.22]) f.bloc([d + s * 0.707, 1.13, d - s * 0.707], 0.08, 0.32, 0.06, '#5ad8ff', q)
}
function statue(f: Forge) {
  f.bloc([0, 0, 0], 1.5, 0.3, 1.5, '#a39a90', { r: 0.1 }).bloc([0, 0.28, 0], 1.15, 0.55, 1.15, '#c9c0b4', { r: 0.08 }).bloc([0, 0.44, 0.56], 0.6, 0.2, 0.08, '#ffcb45', { r: 0.02 })
  f.cyl([0, 0.8, 0], 0.3, 0.14, 0.5, '#e6ab2e', { seg: 10 }).cyl([0, 1.25, 0], 0.13, 0.17, 0.42, '#ffcb45', { seg: 8 })
  for (let k = 0; k < 3; k++) f.cyl([0, 1.6 + k * 0.055, 0], 0.2, 0.2, 0.06, '#ffcb45', { seg: 8 })
  f.barre([0, 1.88, 0], 1.45, 0.34, '#e6ab2e', 2, {}, '#ffe49a')
}
function chantier(f: Forge, n: number) {
  const d = n / 2 - 0.16, h = 0.9 + n * 0.35
  for (const [x, z] of [[d, d], [-d, d], [d, -d], [-d, -d]] as const) f.bloc([x, 0, z], 0.12, h, 0.12, '#e9b13c', { r: 0.03 })
  for (const y of [0.45, h - 0.1]) for (const s of [-d, d]) f.bloc([0, y, s], n - 0.3, 0.09, 0.08, '#d9a066', { r: 0.02 }).bloc([s, y, 0], 0.08, 0.09, n - 0.3, '#d9a066', { r: 0.02 })
  f.bloc([0, h - 0.04, d], n - 0.2, 0.06, 0.34, '#b57a45', { r: 0.02 }).bloc([d * 0.4, 0, d + 0.02], 0.5, 0.34, 0.08, '#ff7a14', { r: 0.02 }).bloc([d * 0.4, 0.12, d + 0.05], 0.5, 0.09, 0.06, BLANC, { r: 0.01 })
}
function ruine(f: Forge, n: number) {
  f.bloc([0, 0, 0], n - 0.4, 0.07, n - 0.4, '#8a736a', { r: 0.03 })
  for (let k = 0; k < 3 + n * 3; k++) { const t = k * 2.4, d = ((k * 7) % 10) / 10 * (n / 2 - 0.4), s = 0.16 + ((k * 3) % 5) * 0.05; f.bloc([Math.cos(t) * d, 0.04, Math.sin(t) * d], s * 1.5, s, s, ['#a08d84', '#b57a45', '#8d8790'][k % 3]!, { r: 0.03, ry: t, rz: (k % 3) * 0.2 }) }
}
/* Troupes et désordre de La Flemme */
function canape(f: Forge) {
  const c = '#7f63ab', s = '#b79fdc'
  f.bloc([0, 0.1, 0.03], 1.15, 0.3, 0.7, c, { r: 0.1 }).bloc([0, 0.12, -0.32], 1.2, 0.82, 0.26, c, { r: 0.12 })
  for (const x of [-0.55, 0.55]) f.bloc([x, 0.1, 0.04], 0.25, 0.54, 0.76, c, { r: 0.12 })
  for (const x of [-0.22, 0.22]) f.bloc([x, 0.38, 0.06], 0.42, 0.14, 0.58, s, { r: 0.06 })
  for (const x of [-0.19, 0.19]) f.boule([x, 0.68, -0.17], 0.09, BLANC, { seg: 7 }).boule([x, 0.67, -0.09], 0.045, NOIR, { seg: 6 }).bloc([x, 0.73, -0.12], 0.22, 0.05, 0.1, '#5e4690', { r: 0.02 })
  for (const [x, z] of [[-0.45, 0.3], [0.45, 0.3], [-0.45, -0.3], [0.45, -0.3]] as const) f.cyl([x, 0, z], 0.05, 0.06, 0.13, '#7d5230', { seg: 6 })
}
function couette(f: Forge) {
  f.boule([0, 0, 0], 0.4, '#8fb9e8', { sy: 1.55, moitie: true, seg: 11 }).cyl([0, 0, 0], 0.47, 0.4, 0.12, '#cfe2ff', { seg: 11, r: 0.05 })
  f.boule([0, 0.36, 0.2], 0.2, NOIR, { seg: 8 })
  for (const x of [-0.08, 0.08]) f.boule([x, 0.4, 0.37], 0.045, FEU, { seg: 6, ...feu })
  f.boule([0, 0.62, 0], 0.13, '#cfe2ff', { seg: 7 })
}
function reveil(f: Forge) {
  f.cyl([0, 0.36, -0.13], 0.31, 0.31, 0.24, '#ff5a48', { rx: Math.PI / 2, seg: 14, r: 0.05 }).cyl([0, 0.36, 0.1], 0.25, 0.24, 0.05, BLANC, { rx: Math.PI / 2, seg: 14, r: 0.01 })
  f.bloc([0, 0.36, 0.15], 0.035, 0.17, 0.03, NOIR, { r: 0.01 }).bloc([0.05, 0.345, 0.15], 0.12, 0.035, 0.03, NOIR, { r: 0.01 })
  for (const s of [-1, 1]) f.boule([s * 0.17, 0.68, -0.02], 0.13, '#ffcb45', { seg: 8, sy: 0.8 }).cyl([s * 0.16, 0, 0], 0.05, 0.05, 0.12, NOIR, { seg: 6 }).bloc([s * 0.1, 0.47, 0.15], 0.12, 0.035, 0.03, NOIR, { r: 0.01, rz: -s * 0.4 })
}
/* Paysage */
const buisson = (f: Forge, n: number) => { const c = [['#8fae5c', '#a5c06a'], ['#5c8a45', '#6d9347'], ['#b9803a', '#c99a4a'], ['#7f8a6a', '#8f9878']][(n - 1) % 4]!; return f.boule([0, 0.12, 0], 0.4, c[0]!, { seg: 7, sy: 0.75 }).boule([0.34, 0.08, 0.1], 0.27, c[1]!, { seg: 6, sy: 0.8 }).boule([-0.26, 0.08, 0.2], 0.24, c[1]!, { seg: 6 }) }
const rocher = (f: Forge) => f.bloc([0, 0, 0], 0.7, 0.42, 0.55, '#8c8078', { r: 0.14, ry: 0.4, haut: 0.75 }).bloc([0.3, 0, 0.24], 0.34, 0.22, 0.3, '#a0948a', { r: 0.08, ry: 1 }).bloc([-0.26, 0, 0.26], 0.22, 0.13, 0.2, '#978a80', { r: 0.05, ry: 0.3 })
const caillou = (f: Forge) => f.bloc([0, 0, 0], 0.26, 0.13, 0.2, '#9a8f84', { r: 0.05, ry: 0.5, haut: 0.7 }).bloc([0.18, 0, 0.1], 0.14, 0.08, 0.12, '#aea398', { r: 0.03, ry: 1.2 })
const oreiller = (f: Forge) => f.bloc([0, 0, 0], 0.8, 0.26, 0.55, BLANC, { r: 0.12, ry: 0.5 }).bloc([0.1, 0.2, 0.05], 0.7, 0.24, 0.5, '#c9b3e6', { r: 0.11, ry: -0.3 })

const FAIRE: Record<Modele, (f: Forge, n: number, plein: number, variante: number) => unknown> = {
  salle, 'canape-geant': canapeGeant, fonderie, bar, depot, frigo, vestiaire, entrainement, coach, podium, disques, elastiques, catapulte, ventilo, enceinte, banane, tapis, plante, neon, statue,
  champ: V.champ, etable: V.etable, scierie: V.scierie, poulailler: V.poulailler, serre: V.serre, coton: V.coton, cuisine: V.cuisine, forge: V.forge, menuiserie: V.menuiserie, couture: V.couture,
  boutique: V.boutique, quai: V.quai, marche: V.marche, maison: V.maison, fontaine: V.fontaine, sauna: V.sauna, kiosque: V.kiosque, parc: V.parc,
  piscine: V.piscine, stade: V.stade, fleurs: V.fleurs, bancpublic: V.bancpublic, lampadaire: V.lampadaire, haie: V.haie, sapinfete: V.sapinfete, arche: V.arche, canapedor: V.canapedor, reveilgeant: V.reveilgeant, cafetiere: V.cafetiere, couronne: V.couronne,
  'tete-disques': teteDisques, 'tete-elastiques': teteElastiques, 'tete-catapulte': teteCatapulte, 'tete-ventilo': teteVentilo, chantier, ruine, canape, couette, reveil, oreiller, buisson, rocher, caillou,
  // Niveau : la saison (1 printemps à 4 hiver) ; variante : la teinte.
  arbre: (f, n, _p, v) => V.arbre(f, [0, 0, 0], 1, v, (n - 1) % 4), sapin: (f, _n, _p, v) => V.sapin(f, [0, 0, 0], 1, v % 2 ? '#3f7a50' : '#4a8258', v % 2 ? '#4f8f5e' : '#5c9468'),
  ...V.NATURELS, avendre: V.avendre, palissade: V.palissade, chariot: V.chariot, pont: V.pont, poule: (f, n) => V.poule(f, 0, 0, 0, ['#f6f1ea', '#c97a45', '#5a4a44'][n - 1]),
  boulet: (f, n) => kettlebell(f, [0, -0.3, 0], 0.3, n > 4 ? BRAISE : '#38353e', n > 4 ? { lueur: 0.7 } : {}),
  plaque: (f, n) => f.disque([0, 0, 0], 0.26, 0.11, n > 4 ? BRAISE : '#d8492f', 'y', '#e8ebef', n > 4 ? { lueur: 0.6 } : {}),
  ballon: (f) => f.boule([0, 0, 0], 0.17, '#e8792e', { seg: 9 }).tore([0, 0, 0], 0.17, 0.014, '#3a1c0c', { seg: 12 }),
}
/** Hauteur approximative, pour savoir ce que le doigt touche et où poser les bulles. */
export const HAUTEUR: Partial<Record<Modele, number>> = {
  salle: 3.4, 'canape-geant': 2.6, fonderie: 2.2, bar: 2.5, depot: 2.3, frigo: 2.4, vestiaire: 1.9, entrainement: 2.1, coach: 2.2, podium: 1.8, disques: 1.3, elastiques: 3, catapulte: 2.2, ventilo: 2.2, enceinte: 2.2, banane: 0.35, tapis: 0.75, plante: 1.1, neon: 1.6, statue: 2.3,
  champ: 1, etable: 2, scierie: 1.9, poulailler: 1.8, serre: 1.9, coton: 1, cuisine: 2.2, forge: 2.1, menuiserie: 2.2, couture: 2.3, boutique: 2.1, quai: 2, marche: 1.6, maison: 1.7, fontaine: 1.5, sauna: 1.8, piscine: 1.6, stade: 2.2, kiosque: 2.6, parc: 1.4,
  fleurs: 0.45, bancpublic: 0.6, lampadaire: 1.9, haie: 0.6, sapinfete: 2.1, arche: 2.4, canapedor: 1.4, reveilgeant: 1.9, cafetiere: 1.8, couronne: 1.4, arbre: 2.2, sapin: 2, souche: 0.4, rocher: 0.5, cartons: 0.7, avendre: 1.1, canape: 0.9, couette: 0.7, reveil: 0.8,
}
export const TETES: Partial<Record<TypeBatiment, Modele>> = { disques: 'tete-disques', elastiques: 'tete-elastiques', catapulte: 'tete-catapulte', ventilo: 'tete-ventilo' }
/** Modèles dont le contenu se voit. */
export const REMPLIS: ReadonlySet<Modele> = new Set<Modele>(['depot', 'frigo', 'champ', 'etable', 'scierie', 'fonderie', 'poulailler', 'serre', 'coton'])
export const MODELES = Object.keys(FAIRE) as Modele[]

const TEINTURES: Record<string, string>[] = [
  { '#456392': '#2f7d68', '#2c4468': '#1e5647', '#35507a': '#27695a', '#b9c2cb': '#e6bf57', '#8f2f24': '#2f7d68', '#b0553f': '#2f7d68', '#c9571a': '#e6b84a' },
  { '#456392': '#7a4aa8', '#2c4468': '#54307a', '#35507a': '#653b8f', '#b9c2cb': '#ffd25a', '#8f2f24': '#7a4aa8', '#b0553f': '#7a4aa8', '#c9571a': '#ff7ac0' },
]
/** L'or des quatre derniers niveaux : des bornes lumineuses aux coins, puis des lignes de lumière au sol. S'arrête avant 1 500 triangles. */
function parure(f: Forge, taille: number, n: number) {
  const d = taille / 2 - 0.14, c = n > 8 ? '#ff9ad2' : FEU, tient = () => f.triangles <= 1500 - 24
  if (n > 8) for (const s of [-1, 1]) if (tient()) f.bloc([s * d, 0.08, 0], 0.05, 0.05, taille - 0.6, c, { r: 0.01, lueur: 1.4 })
  if (n > 9 && tient()) f.bloc([0, 0.08, d], taille - 0.6, 0.05, 0.05, c, { r: 0.01, lueur: 1.4 })
  for (const [x, z] of ([[d, d], [-d, d], [d, -d], [-d, -d]] as const).slice(0, n > 8 ? 4 : (n - 6) * 2)) if (tient()) f.bloc([x, 0.05, z], 0.13, 0.42, 0.13, '#e6b84a', { r: 0.01 }).bloc([x, 0.47, z], 0.17, 0.15, 0.17, c, { r: 0.01, lueur: 2 })
}

export interface Sculpture { g: BufferGeometry; triangles: number; fumees: Forge['fumees']; lampes: Forge['lampes'] }
export function sculpter(m: Modele, niveau = 1, plein = 0, variante = 0): Sculpture {
  const f = new Forge()
  // Au-delà du niveau 6, les bleus des grands bâtiments passent à l'émeraude, puis au violet royal, et l'or arrive.
  if (niveau > 6 && m in BATIMENTS && BATIMENTS[m as TypeBatiment].cout.length > 6) f.teintes = TEINTURES[niveau > 8 ? 1 : 0]
  FAIRE[m](f, Math.max(1, niveau), plein, variante)
  if (f.teintes) { f.teintes = undefined; parure(f, BATIMENTS[m as TypeBatiment].taille, niveau) }
  return { g: f.finir(), triangles: f.triangles, fumees: f.fumees, lampes: f.lampes }
}
