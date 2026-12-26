import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Bien } from '../catalogue/biens.ts'
import { TOUTES } from '../catalogue/campagne.ts'
import { VOISINS } from '../catalogue/ennemis.ts'
import { lireCombats } from '../db/base.ts'
import { VERSION_COMBAT } from '../domaine/combat/moteur.ts'
import type { Rapport } from '../domaine/combat/types.ts'
import { duree } from '../domaine/temps.ts'
import { prevoir } from '../etat/combat.ts'
import { Bouton, Disques, Objet, Somme } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone } from '../ui/icones.tsx'

const ilYa = (t: number) => { const s = (Date.now() - t) / 1000; return s < 90 ? 'à l’instant' : `il y a ${duree(Math.floor(s / 60) * 60)}` }
/** Les vingt derniers combats, à revoir coup par coup. */
export function Journal() {
  const nav = useNavigate(), [l, setL] = useState<Rapport[] | null>(null)
  useEffect(() => { void lireCombats().then(setL, () => setL([])) }, [])
  return (
    <Panneau titre="Journal">
      {l?.length === 0 && <div className="px-1 py-6"><img src={`${import.meta.env.BASE_URL}images/rato-dort.webp`} alt="" className="mb-2 h-32" /><p className="font-bold">Rien à raconter pour l’instant.</p><p className="text-encre-2">Va piller un voisin : tout s’écrira ici, et tu pourras le revoir.</p></div>}
      <ul className="deux">{l?.map((r) => {
        const c = TOUTES.find((b) => b.nom === r.nom), id = (c ?? VOISINS.find((v) => v.nom === r.nom))?.id ?? ''
        return (
          <li key={r.id} className="carte flex items-center gap-2.5 p-2.5!" data-univers="muscu">
            <Icone nom="drapeau" className="shrink-0 text-accent-texte" />
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-bold">{r.nom}</p>
              <p className="text-[12px] text-encre-2">{ilYa(r.quand)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[12.5px]"><Disques n={r.bilan.disques} taille={14} /><span className="tab font-bold">{r.bilan.pourcent} %</span><Somme quoi="pieces" n={r.gains?.pieces ?? r.bilan.butin.pieces} plus />{r.gains?.lots.map(([b, n]) => <span key={b} className="tab inline-flex items-center gap-0.5 font-bold"><Objet quoi={b as Bien} taille={18} />{n}</span>)}</p>
            </div>
            {r.config.version === VERSION_COMBAT ? <Bouton icone="lecture" className="px-3!" aria-label={`Revoir : ${r.nom}`} onClick={() => { prevoir({ lieu: { genre: r.genre, id }, nom: r.nom, config: r.config, quartier: c?.quartier ?? 'maison', bien: r.config.base.bien ?? 'bois', revoir: r }); nav('/combat') }}>Revoir</Bouton> : <span className="max-w-24 text-right text-[11.5px] text-encre-2">D’une ancienne version</span>}
          </li>
        )
      })}</ul>
    </Panneau>
  )
}
