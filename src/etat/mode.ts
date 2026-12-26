import { useSyncExternalStore } from 'react'
import type { TypeBatiment } from '../catalogue/batiments.ts'
import type { Revetement } from '../catalogue/economie.ts'
import type { Place } from '../domaine/types.ts'

/** Ce que le doigt est en train de faire sur le village. */
export type Mode =
  /** On regarde. `choisi` : ce qui est touché, avec les numéros du terrain (voir rendu/dessins.ts). */
  | { m: 'libre'; choisi: number | null }
  /** Un bâtiment au bout du doigt. `id` : absent s'il est neuf. */
  | { m: 'pose'; type: TypeBatiment; id?: number; x: number; y: number }
  /** Un chemin qu'on trace. `r` : 0 pour la gomme. */
  | { m: 'chemin'; r: Revetement | 0; cases: [number, number][] }
  | { m: 'amenager'; places: Place[]; passe: Place[][]; futur: Place[][]; tenu: number | null }

export const LIBRE: Mode = { m: 'libre', choisi: null }
let mode: Mode = LIBRE
const suivis = new Set<() => void>()
export const lireMode = (): Mode => mode
export const changerMode = (m: Mode): void => { mode = m; suivis.forEach((f) => f()) }
export const useMode = (): Mode => useSyncExternalStore((f) => { suivis.add(f); return () => void suivis.delete(f) }, lireMode)

/** Demandes faites au terrain depuis un panneau : poser un bâtiment neuf, ou aller voir quelque chose. */
export const demande: { poser: TypeBatiment | null; voir: number | null } = { poser: null, voir: null }
