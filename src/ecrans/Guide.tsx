import { useEffect } from 'react'
import { etapeGuide, GUIDE_FINI, type Etape } from '../domaine/succes.ts'
import { lire, poser, usePartie } from '../etat/jeu.ts'
import { installee } from '../etat/prefs.ts'
import { Bouton } from '../ui/base.tsx'

const DIT: Record<Exclude<Etape, null>, [string, string]> = {
  recolter: ['content', 'La Flemme a pris la ville. On commence par récolter : touche une bulle.'],
  defense: ['explique', 'Pose un lance-disques : Construire, puis Défense.'],
  attaquer: ['mechant', 'À nous. Attaquer, première base : elle dort encore.'],
  suite: ['fete', 'Premier quartier secoué. Reforme ton équipe, puis améliore la Grande Salle.'],
}
/** Rato guide les premières minutes. On peut le faire taire à tout moment. */
export function Guide() {
  const p = usePartie(), e = etapeGuide(p)
  // Le bouton utile bat doucement (styles.css, `data-etape`).
  useEffect(() => { document.documentElement.dataset.etape = e ?? ''; return () => { delete document.documentElement.dataset.etape } }, [e])
  if (!e) return null
  const [image, texte] = DIT[e], finir = () => poser({ ...lire(), guide: GUIDE_FINI })
  return (
    <div className="verre-fort flex max-w-[520px] items-center gap-3 rounded-l py-2 pr-2 pl-3" role="status">
      <img src={`${import.meta.env.BASE_URL}images/rato-${image}.webp`} alt="Rato" className="-mt-7 h-[78px] w-auto self-end" />
      <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{texte}{e === 'suite' && !installee() && ' Pour jouer hors ligne, ajoute le jeu à ton écran d’accueil.'}</p>
      <Bouton className="px-4!" onClick={finir}>{e === 'suite' ? 'Compris' : 'Passer'}</Bouton>
    </div>
  )
}
