import { useSyncExternalStore } from 'react'
import type { TypeBatiment } from '../catalogue/batiments.ts'
import type { Place } from '../domaine/types.ts'

/** Ce que le doigt est en train de faire sur la base. */
export type Mode =
  | { m: 'libre'; choisi: number | null }
  /** Un bâtiment au bout du doigt. `id` : absent s'il est neuf. */
  | { m: 'pose'; type: TypeBatiment; id?: number; x: number; y: number }
  | { m: 'murs'; cases: [number, number][] }
  | { m: 'amenager'; places: Place[]; passe: Place[][]; futur: Place[][]; tenu: number[]; rangee: boolean }

export const LIBRE: Mode = { m: 'libre', choisi: null }
let mode: Mode = LIBRE
const suivis = new Set<() => void>()
export const lireMode = (): Mode => mode
export const changerMode = (m: Mode): void => { mode = m; suivis.forEach((f) => f()) }
export const useMode = (): Mode => useSyncExternalStore((f) => { suivis.add(f); return () => void suivis.delete(f) }, lireMode)
/** Bâtiment neuf choisi dans la liste, à poser au milieu de l'écran dès que la base est là. */
export const aPlacer: { type: TypeBatiment | null } = { type: null }
