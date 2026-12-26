import { useLocation } from 'react-router'
import { Bouton } from './base.tsx'
import { Icone } from './icones.tsx'
import { chercher, installer, repousser, useVersion, type EtatVersion } from './nouveaute.ts'

/** Bandeau quand une nouvelle version attend. Jamais pendant un raid ni une pose : seulement sur la base au repos. */
export function MiseAJour() {
  const { pathname } = useLocation(), { etat, repousse } = useVersion()
  if (etat !== 'prete' || repousse || pathname !== '/') return null
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+66px)] z-20 mx-auto flex min-h-16 max-w-[480px] items-center gap-1 rounded-l bg-encre p-2 pl-5 text-fond">
      <p className="flex-1 leading-snug font-semibold">Nouvelle version prête</p>
      <button type="button" className="min-h-12 px-3 font-semibold" onClick={repousser}>Plus tard</button>
      <Bouton variante="principal" onClick={installer}>Mettre à jour</Bouton>
    </div>
  )
}
const DIT: Record<EtatVersion, string> = {
  'a-jour': 'Tu as la dernière version', recherche: 'Recherche en cours…', telechargement: 'Nouvelle version : téléchargement…', prete: 'Une nouvelle version est prête',
  injoignable: 'Recherche impossible : vérifie ta connexion', inconnu: 'Pas encore vérifié',
}
export function CarteVersion() {
  const { etat } = useVersion()
  return (
    <div className="carte p-4!">
      <p className="font-semibold">{__VERSION__}</p>
      <p role="status" className="mt-0.5 flex items-center gap-1.5 text-[15px] text-encre-2">{etat === 'a-jour' && <Icone nom="valide" taille={18} className="shrink-0 text-accent-texte" />}{DIT[etat]}</p>
      {etat === 'prete' ? <Bouton variante="principal" className="mt-3 w-full" onClick={installer}>Mettre à jour</Bouton>
        : <Bouton className="mt-3 w-full" disabled={etat === 'recherche' || etat === 'telechargement'} onClick={() => void chercher(true)}>Vérifier les mises à jour</Bouton>}
    </div>
  )
}
