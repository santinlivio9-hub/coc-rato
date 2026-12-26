import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { TOUTES } from '../catalogue/campagne.ts'
import { lireCombats } from '../db/base.ts'
import { VERSION_COMBAT } from '../domaine/combat/moteur.ts'
import type { Rapport } from '../domaine/combat/types.ts'
import { duree } from '../domaine/temps.ts'
import { prevoir } from '../etat/combat.ts'
import { Bouton, Disques, Panneau, Prix } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

const ilYa = (t: number) => { const s = (Date.now() - t) / 1000; return s < 90 ? 'à l’instant' : `il y a ${duree(Math.floor(s / 60) * 60)}` }
/** Les vingt derniers combats, à revoir coup par coup. */
export function Journal() {
  const nav = useNavigate(), [l, setL] = useState<Rapport[] | null>(null)
  useEffect(() => { void lireCombats().then(setL, () => setL([])) }, [])
  return (
    <Panneau titre="Journal">
      {l?.length === 0 && <div className="px-1 py-6"><img src={`${import.meta.env.BASE_URL}images/rato-dort.webp`} alt="" className="mb-3 h-32" /><p className="font-bold">Rien à raconter pour l’instant.</p><p className="text-encre-2">Lance un raid : il s’écrira ici, et tu pourras le revoir.</p></div>}
      <ul className="grid gap-2.5">{l?.map((r) => {
        const d = r.genre === 'defense', bien = d ? r.bilan.disques === 0 : r.bilan.disques > 0
        return (
          <li key={r.id} className="carte flex items-center gap-3 p-3.5!" data-univers={d ? 'amis' : 'muscu'}>
            <Icone nom={d ? 'bouclier' : 'drapeau'} className="shrink-0 text-accent-texte" />
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-bold">{d ? (bien ? 'La Flemme repoussée' : 'La Flemme est passée') : r.nom}</p>
              <p className="text-[14px] text-encre-2">{ilYa(r.quand)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[15px]">{!d && <Disques n={r.bilan.disques} taille={17} />}<span className="tab font-bold">{r.bilan.pourcent} %</span>{r.bilan.butin.fonte + r.bilan.butin.proteines > 0 && <>{d && <span className="text-encre-2">perdu</span>}<Prix r="fonte" n={r.bilan.butin.fonte} taille={16} /><Prix r="proteines" n={r.bilan.butin.proteines} taille={16} /></>}</p>
            </div>
            {r.config.version === VERSION_COMBAT ? <Bouton icone="lecture" className="px-4!" aria-label={`Revoir : ${r.nom}`} onClick={() => { prevoir({ genre: r.genre, nom: r.nom, config: r.config, quartier: d ? 'maison' : TOUTES.find((b) => b.nom === r.nom)?.quartier ?? 'salon', revoir: r }); nav('/combat') }}>Revoir</Bouton> : <span className="max-w-24 text-right text-[13px] text-encre-2">D’une ancienne version</span>}
          </li>
        )
      })}</ul>
    </Panneau>
  )
}
