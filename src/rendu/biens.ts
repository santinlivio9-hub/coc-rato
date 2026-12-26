import type { BufferGeometry } from 'three'
import { Forge } from './formes.ts'
import type { Image } from './images.ts'

/* Un petit modèle par bien : la même image sert dans les panneaux, les bulles et les coffres. Environ 1 de côté, posé à l'origine. */
const BLANC = '#fbf7ef', NOIR = '#37343f', BOIS = '#b98050', BOIS2 = '#d9a868', OR = '#ffc93c', ROUGE = '#e2483a', ACIER = '#cfd8e0'
const assiette = (f: Forge) => f.cyl([0, 0, 0], 0.36, 0.52, 0.09, '#eef3f6', { seg: 18, r: 0.02 }).cyl([0, 0.07, 0], 0.4, 0.4, 0.03, '#d8e2e8', { seg: 18, r: 0.005 })
const bol = (f: Forge, c: string) => f.cyl([0, 0, 0], 0.22, 0.22, 0.06, c, { seg: 14, r: 0.01 }).cyl([0, 0.05, 0], 0.26, 0.48, 0.36, c, { seg: 18, r: 0.03 })
const verre = (f: Forge, dedans: string, haut = 0.78) => f.cyl([0, 0, 0], 0.24, 0.32, haut, '#dff0f5', { seg: 14, r: 0.02 }).cyl([0, 0.05, 0], 0.245, 0.33, haut - 0.12, dedans, { seg: 14, r: 0.01 })

const FAIRE: Record<Image, (f: Forge) => unknown> = {
  avoine: (f) => {
    // Une gerbe en éventail, nouée de rouge
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.2, z = k % 2 ? 0.07 : -0.04, x = Math.sin(a), y = Math.cos(a)
      f.bloc([x * 0.12, 0.3, z], 0.035, 0.42, 0.035, '#cfa640', { r: 0.01, rz: -a }).bloc([-x * 0.12, 0, z], 0.035, 0.34, 0.035, '#cfa640', { r: 0.01, rz: a * 0.7 })
      for (let i = 0; i < 4; i++) { const h = 0.72 + i * 0.1; for (const s of i < 3 ? [-1, 1] : [0]) f.boule([x * h * 0.95 + s * 0.055 * y, 0.02 + y * h, z - s * x * 0.02], 0.068, (i + k) % 2 ? '#f7d264' : '#e8b83f', { seg: 6, sy: 1.35, rz: -a - s * 0.5 }) }
    }
    f.cyl([0, 0.27, 0], 0.17, 0.17, 0.1, ROUGE, { seg: 10, r: 0.03 })
  },
  lait: (f) => f.cyl([0, 0, 0], 0.27, 0.27, 0.58, BLANC, { seg: 16, r: 0.05 }).cyl([0, 0.55, 0], 0.26, 0.13, 0.22, BLANC, { seg: 16, r: 0.02 }).cyl([0, 0.75, 0], 0.13, 0.13, 0.12, BLANC, { seg: 12, r: 0.01 }).cyl([0, 0.85, 0], 0.17, 0.17, 0.1, '#3b7fd0', { seg: 12, r: 0.03 }).cyl([0, 0.2, 0], 0.276, 0.276, 0.2, '#5a97e0', { seg: 16, r: 0.005 }).boule([0.15, 0.3, 0.22], 0.08, BLANC, { seg: 7 }),
  oeufs: (f) => {
    f.cyl([0, 0, 0], 0.38, 0.5, 0.26, '#c98f55', { seg: 14, r: 0.05 }).tore([0, 0.25, 0], 0.49, 0.045, '#a9713f', { rx: Math.PI / 2, seg: 16 }).cyl([0, 0.2, 0], 0.44, 0.44, 0.06, '#e6c05a', { seg: 12, r: 0.01 })
    for (const [x, z, c] of [[-0.2, 0.1, '#fff3e0'], [0.16, 0.18, '#f0cfa4'], [0.02, -0.18, '#fff8ec'], [0.26, -0.1, '#fff3e0'], [-0.02, 0.02, '#f6dcb8']] as const) f.boule([x, 0.36 + (Math.abs(x) < 0.03 ? 0.08 : 0), z], 0.155, c, { seg: 9, sy: 1.28 })
  },
  bois: (f) => { for (const [x, y] of [[-0.25, 0.2], [0.25, 0.2], [0, 0.6]] as const) { f.cyl([x, y, -0.5], 0.23, 0.23, 1, '#8a5c36', { rx: Math.PI / 2, seg: 12, r: 0.01 }).cyl([x, y, 0.49], 0.2, 0.2, 0.03, '#eec48a', { rx: Math.PI / 2, seg: 12, r: 0.005 }).cyl([x, y, 0.51], 0.1, 0.1, 0.02, '#c99a5e', { rx: Math.PI / 2, seg: 10, r: 0.004 }) } },
  fonte: (f) => { for (const [x, y, z, r] of [[-0.24, 0, 0.12, 0], [0.24, 0, 0.12, 0], [0, 0.27, 0.05, 0]] as const) f.bloc([x, y, z], 0.44, 0.27, 0.86, '#747188', { r: 0.05, haut: 0.78, ry: r }).bloc([x, y + 0.255, z], 0.24, 0.03, 0.56, '#9a97ac', { r: 0.01 }); f.bloc([0, 0.545, 0.05], 0.12, 0.02, 0.3, '#ff8a3d', { r: 0.005, lueur: 0.9 }) },
  coton: (f) => {
    f.bloc([0, 0, 0], 0.05, 0.46, 0.05, '#7a5a3a', { r: 0.01 })
    for (let k = 0; k < 5; k++) { const t = (k / 5) * Math.PI * 2; f.boule([Math.cos(t) * 0.22, 0.56, Math.sin(t) * 0.22], 0.23, BLANC, { seg: 9 }) }
    f.boule([0, 0.74, 0], 0.25, '#ffffff', { seg: 9 }); for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI * 2 + 0.4; f.bloc([Math.cos(t) * 0.24, 0.36, Math.sin(t) * 0.24], 0.34, 0.04, 0.17, '#5f9a48', { r: 0.01, ry: -t, rz: 0.5 }) }
  },
  bananes: (f) => {
    // Un régime de trois : des arcs ronds, bout sombre
    for (const [z, d, c] of [[-0.2, 0.06, '#f0b92a'], [0, 0, '#ffd23f'], [0.2, 0.06, '#ffdf66']] as const) {
      f.tore([0.42 - d, 0.86, z], 0.62, 0.115, c, { arc: 1.75, seg: 12, rz: 2.75, ry: z * 1.1 }).boule([0.42 - d + Math.cos(4.5) * 0.62 * Math.cos(z * 1.1), 0.86 + Math.sin(4.5) * 0.62, z - Math.cos(4.5) * 0.62 * Math.sin(z * 1.1)], 0.1, c, { seg: 8 })
      f.boule([0.42 - d + Math.cos(4.62) * 0.66 * Math.cos(z * 1.1), 0.85 + Math.sin(4.62) * 0.62, z], 0.05, '#5a4420', { seg: 6 })
    }
    f.bloc([-0.18, 1.0, 0], 0.17, 0.24, 0.42, '#7a6428', { r: 0.05, rz: -0.35 })
  },
  shaker: (f) => f.cyl([0, 0, 0], 0.25, 0.32, 0.66, '#e8fff5', { seg: 16, r: 0.03 }).cyl([0, 0.08, 0], 0.26, 0.31, 0.4, '#e8b98a', { seg: 16, r: 0.01 }).cyl([0, 0.64, 0], 0.35, 0.33, 0.2, '#2fbf88', { seg: 16, r: 0.05 }).cyl([0.1, 0.82, 0.05], 0.11, 0.1, 0.14, '#1d8f63', { seg: 10, r: 0.02 }).tore([-0.05, 0.86, 0], 0.13, 0.03, '#2fbf88', { arc: Math.PI, seg: 8 }).bloc([0.17, 0.2, 0.21], 0.05, 0.34, 0.05, '#1d8f63', { r: 0.01, ry: 0.6 }),
  porridge: (f) => { bol(f, '#4f8fd0'); f.cyl([0, 0.36, 0], 0.43, 0.43, 0.04, '#eed9ae', { seg: 16, r: 0.01 }).boule([-0.12, 0.4, 0.1], 0.09, ROUGE, { seg: 7 }).boule([0.06, 0.4, 0.2], 0.08, '#c23a4a', { seg: 7 }).cyl([0.16, 0.39, -0.02], 0.1, 0.1, 0.04, '#ffe68a', { seg: 9, r: 0.01 }).cyl([0.0, 0.39, -0.16], 0.1, 0.1, 0.04, '#ffe68a', { seg: 9, r: 0.01 }).bloc([0.36, 0.42, -0.24], 0.62, 0.05, 0.1, ACIER, { r: 0.02, ry: 0.6, rz: 0.5 }) },
  smoothie: (f) => { verre(f, '#ffb04a'); f.cyl([0, 0.7, 0], 0.31, 0.3, 0.06, '#ffd08a', { seg: 14, r: 0.02 }).cyl([0.1, 0.35, 0], 0.035, 0.035, 0.75, ROUGE, { seg: 7, rz: -0.18 }).cyl([-0.24, 0.72, 0.16], 0.17, 0.17, 0.05, '#ffe27a', { seg: 11, rx: Math.PI / 2, ry: 0.7 }).cyl([-0.24, 0.72, 0.17], 0.12, 0.12, 0.055, '#fff3c0', { seg: 11, rx: Math.PI / 2, ry: 0.7 }) },
  omelette: (f) => { assiette(f); f.boule([0, 0.08, 0.02], 0.38, '#ffcf4a', { seg: 13, sy: 0.42, moitie: true }).bloc([0, 0.18, 0.05], 0.62, 0.07, 0.12, '#f0a830', { r: 0.03, ry: 0.3 }); for (const [x, z] of [[-0.16, 0.12], [0.1, 0.2], [0.2, -0.06], [-0.05, -0.12]] as const) f.bloc([x, 0.21, z], 0.07, 0.03, 0.05, '#4f9a48', { r: 0.01, ry: x * 9 }); f.boule([0.34, 0.12, 0.24], 0.09, ROUGE, { seg: 7 }) },
  barre: (f) => { f.bloc([0, 0.12, 0], 1, 0.26, 0.42, '#b9803f', { r: 0.08, ry: 0.35 }).bloc([-0.24, 0.09, 0.09], 0.52, 0.33, 0.49, '#d8492f', { r: 0.05, ry: 0.35 }).bloc([-0.24, 0.2, 0.09], 0.54, 0.09, 0.5, BLANC, { r: 0.01, ry: 0.35 }); for (const [x, z] of [[0.2, -0.05], [0.34, -0.18], [0.3, 0.02], [0.42, -0.08]] as const) f.boule([x, 0.38, z], 0.055, x > 0.3 ? '#5a3420' : '#f2d48a', { seg: 6 }) },
  serviette: (f) => { for (const [y, c, d] of [[0, '#4f8fd0', 0], [0.17, BLANC, 0.03], [0.34, '#e2647a', -0.02]] as const) f.bloc([d, y, 0], 0.82, 0.17, 0.6, c, { r: 0.075 }); f.bloc([-0.02, 0.36, 0], 0.1, 0.16, 0.61, '#f6b6c0', { r: 0.02 }).bloc([0, 0.02, 0], 0.1, 0.16, 0.61, '#8ab8e8', { r: 0.02 }) },
  haltere: (f) => { f.cyl([-0.5, 0.3, 0], 0.065, 0.065, 1, ACIER, { rz: -Math.PI / 2, seg: 9, ry: 0.4 }); const g = (k: number, r: number, e: number, c: string) => f.cyl([Math.cos(0.4) * k, 0.3, -Math.sin(0.4) * k], r, r, e, c, { rz: -Math.PI / 2, seg: 8, r: 0.03, ry: 0.4 }); g(-0.52, 0.27, 0.17, '#575466'); g(-0.35, 0.3, 0.15, '#747188'); g(0.2, 0.3, 0.15, '#747188'); g(0.35, 0.27, 0.17, '#575466') },
  box: (f) => { f.bloc([0, 0, 0], 0.86, 0.72, 0.76, BOIS2, { r: 0.03 }).bloc([0, 0.7, 0], 0.9, 0.05, 0.8, '#e6bd80', { r: 0.02 }).bloc([0, 0.34, 0.375], 0.34, 0.13, 0.03, '#7a5030', { r: 0.03 }).bloc([0.43, 0.34, 0], 0.03, 0.13, 0.3, '#7a5030', { r: 0.03 }); for (const x of [-0.36, 0.36]) f.bloc([x, 0, 0.385], 0.05, 0.7, 0.02, BOIS, { r: 0.005 }) },
  pancakes: (f) => { assiette(f); for (let k = 0; k < 4; k++) f.cyl([(k % 2) * 0.04 - 0.02, 0.09 + k * 0.105, 0], 0.35, 0.36, 0.11, k % 2 ? '#e6a64f' : '#d8923c', { seg: 15, r: 0.045 }); f.cyl([0, 0.5, 0], 0.26, 0.27, 0.03, '#9a4a18', { seg: 11, r: 0.01 }).bloc([0.2, 0.3, 0.27], 0.09, 0.24, 0.05, '#9a4a18', { r: 0.02, ry: 0.7 }).bloc([0, 0.52, 0], 0.17, 0.09, 0.17, '#fff0a0', { r: 0.03, ry: 0.5 }) },
  debardeur: (f) => { f.bloc([0, 0.02, 0], 0.68, 0.6, 0.24, '#e2483a', { r: 0.09, haut: 0.94 }).bloc([0, 0.5, 0], 0.5, 0.22, 0.22, '#e2483a', { r: 0.07 }); for (const s of [-1, 1]) f.bloc([s * 0.18, 0.66, 0], 0.13, 0.24, 0.2, '#e2483a', { r: 0.04 }); f.cyl([0, 0.72, 0.09], 0.14, 0.14, 0.05, '#8f2418', { seg: 10, rx: Math.PI / 2 }).barre([0, 0.34, 0.14], 0.42, 0.09, BLANC, 1, {}, BLANC) },
  kettlebell: (f) => f.boule([0, 0.36, 0], 0.37, '#66637a', { seg: 14 }).cyl([0, 0, 0], 0.24, 0.2, 0.08, '#4b4856', { seg: 12 }).tore([0, 0.68, 0], 0.23, 0.07, '#7d7a92', { arc: Math.PI, seg: 11 }).cyl([0, 0.36, 0.33], 0.17, 0.17, 0.05, '#ff8a3d', { rx: Math.PI / 2, seg: 12, r: 0.01 }),
  banc: (f) => { f.bloc([-0.12, 0.4, 0], 0.76, 0.13, 0.32, ROUGE, { r: 0.05 }).bloc([0.4, 0.46, 0], 0.44, 0.13, 0.32, ROUGE, { r: 0.05, rz: 0.75 }).bloc([0, 0.3, 0], 0.9, 0.08, 0.1, NOIR, { r: 0.02 }); for (const x of [-0.38, 0.32]) f.bloc([x, 0.04, 0], 0.08, 0.32, 0.1, NOIR, { r: 0.02 }).bloc([x, 0, 0], 0.12, 0.07, 0.5, NOIR, { r: 0.02 }) },
  sac: (f) => f.cyl([0, 0, 0], 0.27, 0.29, 0.84, '#c23a2a', { seg: 15, r: 0.08 }).cyl([0, 0.6, 0], 0.296, 0.296, 0.09, BLANC, { seg: 15, r: 0.01 }).cyl([0, 0.16, 0], 0.285, 0.288, 0.05, '#7d2016', { seg: 15, r: 0.01 }).pointe([0, 0.82, 0], 0.2, 0.22, '#8a8792', { seg: 4 }).tore([0, 1.05, 0], 0.07, 0.025, ACIER, { seg: 9 }),
  pieces: (f) => { for (const [x, y, z, n] of [[-0.24, 0, -0.1, 4], [0.24, 0, -0.16, 3], [0.04, 0, 0.26, 2]] as const) for (let k = 0; k < n; k++) f.cyl([x + (k % 2) * 0.02, y + k * 0.105, z], 0.25, 0.25, 0.1, k % 2 ? '#f0ac22' : OR, { seg: 16, r: 0.025 }); f.cyl([0.3, 0.42, 0.16], 0.26, 0.26, 0.09, OR, { rx: Math.PI / 2, seg: 18, r: 0.02, ry: 0.5 }).cyl([0.34, 0.42, 0.22], 0.17, 0.17, 0.05, '#ffe28a', { rx: Math.PI / 2, seg: 14, r: 0.01, ry: 0.5 }) },
  medailles: (f) => { for (const s of [-1, 1]) f.bloc([s * 0.13, 0.5, 0], 0.17, 0.5, 0.05, s > 0 ? '#3b7fd0' : ROUGE, { r: 0.01, rz: -s * 0.35 }); f.cyl([0, 0.32, 0], 0.32, 0.32, 0.09, '#e6ab2e', { rx: Math.PI / 2, seg: 20, r: 0.03 }).cyl([0, 0.32, 0.07], 0.23, 0.23, 0.05, '#ffe08a', { rx: Math.PI / 2, seg: 18, r: 0.01 }).bloc([0, 0.2, 0.12], 0.07, 0.24, 0.03, '#b97f16', { r: 0.01 }) },
  habitants: (f) => { for (const [x, z, c, k, p] of [[-0.24, -0.12, '#4f8fd0', 0.85, '#8a8f9a'], [0.16, 0.08, '#ff8a3d', 1, '#f0c39a']] as const) f.cyl([x, 0, z], 0.24 * k, 0.17 * k, 0.5 * k, c, { seg: 12, r: 0.09 }).boule([x, 0.68 * k, z], 0.2 * k, p, { seg: 11 }).boule([x, 0.76 * k, z - 0.03], 0.195 * k, k < 1 ? '#6b707c' : '#5a3a24', { seg: 10, sy: 0.75 }) },
  caisse: (f) => { f.bloc([0, 0, 0], 0.86, 0.58, 0.66, BOIS2, { r: 0.03 }).bloc([0, 0.56, 0], 0.92, 0.14, 0.72, '#e6bd80', { r: 0.03 }); for (const x of [-0.3, 0.3]) f.bloc([x, 0, 0], 0.1, 0.71, 0.74, '#8a5c36', { r: 0.02 }); f.bloc([0, 0.36, 0.34], 0.2, 0.2, 0.06, OR, { r: 0.03 }).cyl([0, 0.46, 0.37], 0.03, 0.03, 0.03, NOIR, { rx: Math.PI / 2, seg: 7 }) },
  bobines: (f) => { const b = (x: number, y: number, z: number, c: string, k: string) => { f.cyl([x, y, z], 0.27, 0.27, 0.09, BOIS2, { seg: 16, r: 0.02 }).cyl([x, y + 0.5, z], 0.27, 0.27, 0.09, BOIS2, { seg: 16, r: 0.02 }); for (let i = 0; i < 5; i++) f.cyl([x, y + 0.09 + i * 0.082, z], 0.22, 0.22, 0.082, i % 2 ? c : k, { seg: 16, r: 0.03 }); f.cyl([x, y + 0.58, z], 0.08, 0.08, 0.02, NOIR, { seg: 9 }) }; b(-0.26, 0, -0.08, '#ff8a3d', '#e8641a'); b(0.27, 0, 0.12, '#4fb8f0', '#2f8fd0') },
}
export function sculpterBien(b: Image): { g: BufferGeometry; triangles: number } { const f = new Forge(); FAIRE[b](f); return { g: f.finir(), triangles: f.triangles } }
