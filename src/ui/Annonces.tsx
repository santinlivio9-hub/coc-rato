import { useEffect, useSyncExternalStore } from 'react'

interface Annonce { id: number; texte: string }
let annonce: Annonce | null = null
const suivis = new Set<() => void>()
const poser = (a: Annonce | null) => { annonce = a; suivis.forEach((f) => f()) }

/** Dit ce qui vient de se passer, ou pourquoi ça n'a pas marché, quelques secondes. */
export const annoncer = (texte: string): void => poser({ id: (annonce?.id ?? 0) + 1, texte })

export function Annonces() {
  const a = useSyncExternalStore((f) => { suivis.add(f); return () => suivis.delete(f) }, () => annonce)
  useEffect(() => {
    if (!a) return
    const t = setTimeout(() => { if (annonce === a) poser(null) }, 3600)
    return () => clearTimeout(t)
  }, [a])
  return (
    // Un dialogue ouvert passe devant tout le reste : l'annonce se place donc dans la couche du dessus.
    <div role="status" popover="manual" ref={(e) => { if (e?.isConnected) { if (e.matches(':popover-open')) e.hidePopover(); if (a) e.showPopover() } }} className="annonce">
      {a && <p key={a.id} className="annonce-texte">{a.texte}</p>}
    </div>
  )
}
