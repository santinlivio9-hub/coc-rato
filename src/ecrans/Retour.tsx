import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { cadeauPret } from '../domaine/jour.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { ramasser } from '../domaine/production.ts'
import { duree, nombre } from '../domaine/temps.ts'
import { lire, oublierAbsence, poser, useAbsence, usePartie } from '../etat/jeu.ts'
import { Bouton, Objet, Somme, Vignette } from '../ui/base.tsx'
import { jouer } from '../ui/son.ts'
import type { Bien } from '../catalogue/biens.ts'

/** Au retour : ce que le village a produit et bâti tout seul. */
export function Retour() {
  const a = useAbsence(), p = usePartie(), ref = useRef<HTMLDialogElement>(null), nav = useNavigate()
  useEffect(() => { if (a && ref.current && !ref.current.open) { ref.current.showModal(); ref.current.focus() } }, [a])
  if (!a) return null
  const g = ramasser(p), lots = Object.entries(g.lots) as [Bien, number][], rien = g.partie === p, cadeau = cadeauPret(p)
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby="retour" className="fin" onCancel={(e) => { e.preventDefault(); oublierAbsence() }}>
      <img src={`${import.meta.env.BASE_URL}images/rato-coucou.webp`} alt="" className="fin-image" />
      <div className="min-w-0">
        <h2 id="retour" className="text-[27px]">Te revoilà !</h2>
        <p className="mt-1 text-encre-2">{duree(Math.floor(a.duree / 60) * 60)} d’absence. Le village a continué sans toi.</p>
        {!rien && <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[17px]">{g.pieces > 0 && <li><Somme quoi="pieces" n={g.pieces} plus taille={26} /></li>}{lots.map(([b, n]) => <li key={b} className="inline-flex items-center gap-1"><Objet quoi={b} taille={26} /><span className="chiffres">+{nombre(Math.floor(n))}</span></li>)}</ul>}
        {a.finis.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{a.finis.slice(0, 5).map((f, i) => <li key={i} className="sceau"><Vignette type={f.type} niveau={f.niveau} taille={30} />{BATIMENTS[f.type].nom} niv. {f.niveau}</li>)}</ul>}
        <div className="mt-4 flex flex-wrap gap-3"><Bouton variante="principal" className="px-6!" onClick={() => { if (!rien) { poser(ramasser(lire()).partie); jouer('pieces') } oublierAbsence() }}>{rien ? 'Au travail' : 'Tout ramasser'}</Bouton>{cadeau && <Bouton icone="cadeau" className="px-4!" onClick={() => { if (!rien) { poser(ramasser(lire()).partie); jouer('pieces') } oublierAbsence(); nav('/jour') }}>Voir mon cadeau</Bouton>}</div>
      </div>
    </dialog>
  )
}
