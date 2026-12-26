import type { CSSProperties } from 'react'
import { COLONNES_BIENS, IMAGES, rangImage, type Dessin } from '../rendu/images.ts'

/** Découpe d'une image dans la planche des biens. */
export function styleObjet(quoi: Dessin, taille: number): CSSProperties {
  const r = rangImage(quoi), lignes = Math.ceil(IMAGES.length / COLONNES_BIENS)
  return {
    width: taille, height: taille, backgroundImage: `url(${import.meta.env.BASE_URL}biens.webp)`, backgroundSize: `${COLONNES_BIENS * 100}% ${lignes * 100}%`,
    backgroundPosition: `${((r % COLONNES_BIENS) * 100) / (COLONNES_BIENS - 1)}% ${(Math.floor(r / COLONNES_BIENS) * 100) / (lignes - 1)}%`,
  }
}
export const calme = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
