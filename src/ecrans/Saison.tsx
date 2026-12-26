import { useEffect, useRef } from 'react'
import type { Cadeau } from '../catalogue/jour.ts'
import { AVANTAGES, JETONS, PALIER, PALIERS } from '../catalogue/saison.ts'
import { avancement, cadeauPret, prendrePalierSaison, seance, seanceFaite } from '../domaine/jour.ts'
import { jetons, nomSaison, palierAtteint, resteSaison } from '../domaine/saison.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie, Resultat } from '../domaine/types.ts'
import { Jauge, Objet, Somme } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { Gains, imageDe } from './Jour.tsx'

/** La piste du mois : on gagne des jetons en jouant, chaque palier se prend d'un doigt. Avantages au-dessus, cadeaux dessous. */
export function Saison({ p, prendre }: { p: Partie; prendre: (f: (p: Partie) => Resultat, c: Cadeau, e: HTMLElement) => void }) {
  const piste = useRef<HTMLOListElement>(null), n = jetons(p), la = palierAtteint(p), fini = la >= PALIERS.length
  // On arrive sur le premier cadeau à prendre, sinon sur le palier en cours.
  useEffect(() => { const f = requestAnimationFrame(() => { const d = piste.current, e = d?.querySelector<HTMLElement>('[data-ici]'); if (d && e) d.scrollLeft = e.offsetLeft - d.clientWidth * 0.3 }); return () => cancelAnimationFrame(f) }, [])
  const ici = PALIERS.findIndex((_, i) => i >= la || !p.saison.prises.includes(i + 1))
  return (
    <>
      <div className="flex items-center gap-3">
        <p className="shrink-0 leading-tight"><b className="block text-[14.5px]">{nomSaison(p)}</b><span className="tab text-[12px] text-encre-2">Encore {duree(Math.ceil(resteSaison(p) / 3600) * 3600)}</span></p>
        <span className="flex min-w-0 flex-1 items-center gap-2"><Objet quoi="jeton" taille={26} /><Jauge nom="Vers le palier suivant" part={fini ? 1 : (n % PALIER) / PALIER} ton="vert" className="flex-1" /><span className="tab text-[12.5px] font-bold">{fini ? 'Piste finie' : `${n % PALIER}/${PALIER}`}</span></span>
        <span className="flex items-center gap-2.5 text-[13.5px] font-bold"><span data-compteur="pieces"><Somme quoi="pieces" n={p.pieces} /></span><span data-compteur="medailles"><Somme quoi="medailles" n={p.medailles} /></span><span data-compteur="bobines" className="sr-only">{nombre(p.garde.bobines)} bobines</span></span>
      </div>
      <ol ref={piste} className="piste" aria-label="Paliers de la saison">{PALIERS.map((c, i) => {
        const k = i + 1, atteint = k <= la, pris = p.saison.prises.includes(k), a = AVANTAGES.find((e) => e.palier === k), part = atteint ? 1 : k === la + 1 ? (n % PALIER) / PALIER : 0
        return (
          <li key={k} data-ici={i === ici ? '' : undefined} className="piste-palier">
            <span className={`piste-avantage ${a ? '' : 'invisible'} ${atteint ? 'piste-actif' : ''}`}>{a && <><b className="flex items-center justify-center gap-1">{!atteint && <Icone nom="cadenas" taille={11} />}{a.nom}</b><span>{a.dit}</span><span className="sr-only">{atteint ? ', actif' : `, au palier ${k}`}</span></>}</span>
            <span className="piste-ligne" aria-hidden="true"><span style={{ width: `${part * 100}%` }} /></span>
            <b className={`piste-numero ${atteint ? 'piste-atteint' : ''}`}><span className="sr-only">Palier </span>{k}</b>
            <button type="button" data-son="autre" disabled={!atteint || pris} onClick={(e) => prendre((q) => prendrePalierSaison(q, k), c, e.currentTarget)} className={`piste-cadeau ${atteint && !pris ? 'touche-accent' : ''} ${k % 5 ? '' : 'piste-gros'}`}>
              <Objet quoi={imageDe(c)} taille={k % 5 ? 28 : 31} className={pris ? 'opacity-35' : ''} /><span className="text-[11.5px] leading-tight font-bold"><Gains p={p} c={c} seul /></span>
              {pris ? <span className="piste-etat text-vert"><Icone nom="valide" taille={13} strokeWidth={4} />Pris</span> : atteint ? <span className="piste-etat">Prendre</span> : null}
            </button>
          </li>
        )
      })}</ol>
      <ul className="flex flex-wrap gap-1.5 pt-1 text-[12px]" aria-label="Jetons du jour">
        <Tache nom="Cadeau du jour" fait={!cadeauPret(p)} gain={JETONS.presence} />
        {p.jour.seances.map((s) => <Tache key={s.id} nom={seance(s.id).nom} fait={s.prise} detail={seanceFaite(p, s) ? 'à prendre' : `${nombre(avancement(p, s))}/${nombre(s.but)}`} gain={JETONS.seances} />)}
        <Tache nom="Chaque pillage gagné" gain={JETONS.victoires} /><Tache nom="Chaque commande" gain={JETONS.commandes} /><Tache nom="Chaque flemmard" gain={JETONS.reveils} />
      </ul>
    </>
  )
}
const Tache = ({ nom, fait, detail, gain }: { nom: string; fait?: boolean; detail?: string; gain: number }) => (
  <li className={`sceau shrink-0 text-[12px]! ${fait ? 'opacity-70' : ''}`}>{fait ? <Icone nom="valide" taille={14} strokeWidth={4} className="text-vert" /> : <Objet quoi="jeton" taille={18} />}<span>{nom}{fait && <span className="sr-only">, fait</span>}{!fait && detail && <span className="tab text-encre-2"> {detail}</span>}</span><b className="tab">+{gain}</b></li>
)
