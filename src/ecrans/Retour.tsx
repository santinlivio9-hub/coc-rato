import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { prevoir } from '../etat/combat.ts'
import { oublierAbsence, useAbsence } from '../etat/jeu.ts'
import { duree } from '../domaine/temps.ts'
import { Bouton, Prix } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

/** Au retour : ce que La Flemme a tenté, et ce que les ouvriers ont fini. */
export function Retour() {
  const a = useAbsence(), nav = useNavigate(), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (a && ref.current && !ref.current.open) { ref.current.showModal(); ref.current.focus() } }, [a])
  if (!a) return null
  const tenu = a.attaques.every((x) => x.bilan.disques === 0)
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby="retour" className="fin" onCancel={(e) => { e.preventDefault(); oublierAbsence() }}>
      <img src={`${import.meta.env.BASE_URL}images/rato-${!a.attaques.length ? 'coucou' : tenu ? 'fete' : 'surpris'}.webp`} alt="" className="fin-image" />
      <div className="min-w-0">
        <h2 id="retour" className="text-[25px]">{!a.attaques.length ? 'Te revoilà' : tenu ? 'La base a tenu' : 'La Flemme est passée'}</h2>
        <p className="mt-1 text-encre-2">Parti {duree(Math.floor(a.duree / 60) * 60)}.{a.finis > 0 && ` ${a.finis} chantier${a.finis > 1 ? 's' : ''} fini${a.finis > 1 ? 's' : ''}.`}</p>
        <ul className="mt-3 grid gap-2">{a.attaques.map((x) => (
          <li key={x.quand} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-m bg-surface-2 py-1.5 pr-1.5 pl-3 text-left">
            <Icone nom="bouclier" className="text-violet" /><span className="min-w-0 flex-1"><span className="block leading-tight font-semibold">{x.bilan.disques ? `${x.bilan.pourcent} % détruits` : 'Repoussée'}</span><span className="flex flex-wrap gap-x-2.5 text-[15px]">{x.bilan.butin.fonte + x.bilan.butin.proteines ? <><span className="text-encre-2">perdu</span><Prix r="fonte" n={x.bilan.butin.fonte} taille={16} /><Prix r="proteines" n={x.bilan.butin.proteines} taille={16} /></> : <span className="text-encre-2">Rien perdu</span>}</span></span>
            <Bouton icone="lecture" className="px-4!" onClick={() => { prevoir({ genre: 'defense', nom: 'La Flemme', config: x.config, quartier: 'maison', revoir: { id: 0, quand: x.quand, genre: 'defense', nom: 'La Flemme', config: x.config, actions: x.actions, bilan: x.bilan } }); oublierAbsence(); nav('/combat') }}>Revoir</Bouton>
          </li>
        ))}</ul>
        {a.attaques.length > 0 && <p className="mt-2 text-[14px] text-encre-2">Ta base est déjà réparée.</p>}
        <Bouton variante="principal" className="mt-3 min-w-40" onClick={oublierAbsence}>C’est noté</Bouton>
      </div>
    </dialog>
  )
}
