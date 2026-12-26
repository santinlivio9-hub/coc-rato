import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { cadeauPret } from '../domaine/jour.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { ramasser } from '../domaine/production.ts'
import { duree, nombre } from '../domaine/temps.ts'
import { lire, oublierAbsence, poser, useAbsence, usePartie } from '../etat/jeu.ts'
import { Bouton, Objet, Somme, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { nomSaison, resteSaison } from '../domaine/saison.ts'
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
        <h2 id="retour" className="text-[19px]">Te revoilà !</h2>
        <p className="mt-1 text-encre-2">{duree(Math.floor(a.duree / 60) * 60)} d’absence. Le village a continué sans toi.</p>
        {!rien && <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[14px]">{g.pieces > 0 && <li><Somme quoi="pieces" n={g.pieces} plus taille={21} /></li>}{lots.sort((x, y) => y[1] - x[1]).slice(0, 4).map(([b, n]) => <li key={b} className="inline-flex items-center gap-1"><Objet quoi={b} taille={21} /><span className="chiffres">+{nombre(Math.floor(n))}</span></li>)}{lots.length > 4 && <li className="text-encre-2">et {lots.length - 4} autre{lots.length > 5 ? 's' : ''} bien{lots.length > 5 ? 's' : ''}</li>}</ul>}
        {a.finis.length > 0 && <><p className="mt-2 text-[12px] font-semibold text-encre-2">Travaux finis</p><ul className="mt-1 flex gap-2">{a.finis.slice(0, 5).map((f, i) => <li key={i} className="relative grid w-[82px] justify-items-center rounded-[12px] bg-surface-2 px-1 pt-1 pb-1.5 text-center text-[11px] leading-tight font-bold"><Vignette type={f.type} niveau={f.niveau} taille={32} /><span className="w-full truncate">{BATIMENTS[f.type].nom}</span><span className="tab text-encre-2">niv. {f.niveau}</span><Icone nom="valide" taille={16} strokeWidth={4} className="absolute top-1 right-1 text-vert" /></li>)}{a.finis.length > 5 && <li className="grid place-items-center px-1 font-bold">+{a.finis.length - 5}</li>}</ul></>}
        {p.missions.length >= 3 && <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-encre-2"><Objet quoi="jeton" taille={19} />Saison « {nomSaison(p)} » : encore {duree(Math.ceil(resteSaison(p) / 3600) * 3600)}.</p>}
        <div className="mt-2 flex flex-wrap gap-2.5"><Bouton variante="principal" className="px-4.5!" onClick={() => { if (!rien) { poser(ramasser(lire()).partie); jouer('pieces') } oublierAbsence() }}>{rien ? 'Au travail' : 'Tout ramasser'}</Bouton>{cadeau && <Bouton icone="cadeau" className="px-3!" onClick={() => { if (!rien) { poser(ramasser(lire()).partie); jouer('pieces') } oublierAbsence(); nav('/jour') }}>Voir mon cadeau</Bouton>}</div>
      </div>
    </dialog>
  )
}
