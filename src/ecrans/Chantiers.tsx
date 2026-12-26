import { useNavigate } from 'react-router'
import { BATIMENTS } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { aPlacer } from '../etat/mode.ts'
import { Bouton, Jauge, Panneau, Prix, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

/** Ce que font les ouvriers, et ce qu'on peut leur donner. */
export function Chantiers() {
  const p = usePartie(), nav = useNavigate(), en = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin), libres = J.ouvriersLibres(p)
  const idees = J.achatsPossibles(p).sort((a, b) => Number(p[a.paie] < a.cout) - Number(p[b.paie] < b.cout) || a.duree - b.duree).slice(0, 12)
  return (
    <Panneau titre="Ouvriers">
      {en.map((b) => (
        <div key={b.id} className="carte mb-2.5 flex items-center gap-3 p-3!">
          <Vignette type={b.type} niveau={b.niveau + 1} taille={52} />
          <div className="min-w-0 flex-1"><p className="font-bold">{BATIMENTS[b.type].nom}{b.niveau > 0 && <span className="text-encre-2"> → niv. {b.niveau + 1}</span>}</p><p className="tab mb-1 text-[15px] text-encre-2">{duree(b.chantier!.fin - p.t)}</p><Jauge part={1 - (b.chantier!.fin - p.t) / b.chantier!.duree} /></div>
          <Bouton className="px-3!" onClick={() => agir((q) => J.terminer(q, b.id), 'fini')}>Finir <Prix r="medailles" n={J.medaillesPour(b.chantier!.fin - p.t)} /></Bouton>
        </div>
      ))}
      {p.cours && <p className="mb-2.5 flex items-center gap-2 px-1 text-[15px] text-encre-2"><Icone nom="horloge" taille={18} />Cours du coach : {duree(p.cours.fin - p.t)}</p>}
      <p className="px-1 font-semibold">{libres ? `${libres} ouvrier${libres > 1 ? 's' : ''} sans rien faire. La Flemme adore ça.` : 'Tout le monde bosse.'}</p>
      {idees.length > 0 && <><h3 className="mt-4 mb-2 px-1">À leur donner</h3>
        <ul className="groupe">{idees.map((a) => (
          <li key={`${a.type}${a.id}`}>
            <button type="button" className="tuile active:bg-surface-2" onClick={() => { if (a.id) nav(`/batiment/${a.id}`); else { aPlacer.type = a.type; nav('/', { replace: true }) } }}>
              <Vignette type={a.type} niveau={a.niveau} taille={44} /><span className="min-w-0 flex-1"><span className="block font-semibold">{BATIMENTS[a.type].nom}</span><span className="tab block text-[14px] text-encre-2">{a.id ? `Niveau ${a.niveau}` : 'Nouveau'} · {duree(a.duree)}</span></span><Prix r={a.paie} n={a.cout} manque={p[a.paie] < a.cout} />
            </button>
          </li>
        ))}</ul></>}
    </Panneau>
  )
}
