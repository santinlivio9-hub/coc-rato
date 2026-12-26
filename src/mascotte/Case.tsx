import type { Perso } from './garderobe.ts'

/** Une case de planche : toutes les images d'un rayon tiennent dans un seul fichier, six par ligne. */
export function Case({ perso, planche, i, n }: { perso: Perso; planche: string; i: number; n: number }) {
  const lignes = Math.ceil(n / 6)
  return <span aria-hidden="true" className="block w-full" style={{ aspectRatio: planche === 'tenues' ? '180 / 262' : '180 / 190', backgroundImage: `url(${import.meta.env.BASE_URL}mascottes/images/garde-${perso}-${planche}.webp)`, backgroundSize: `600% ${lignes * 100}%`, backgroundPosition: `${(i % 6) * 20}% ${lignes > 1 ? (Math.floor(i / 6) * 100) / (lignes - 1) : 0}%` }} />
}
