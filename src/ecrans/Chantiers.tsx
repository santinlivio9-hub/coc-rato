import { useNavigate } from 'react-router'
import { BATIMENTS } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { demande } from '../etat/mode.ts'
import { Bouton, Cout, Jauge, Panneau, Somme, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

/** Ce que font les ouvriers, et ce qu'on peut leur donner. */
export function Chantiers() {
  const p = usePartie(), nav = useNavigate(), en = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin), libres = J.ouvriersLibres(p)
  const idees = J.achatsPossibles(p).sort((a, b) => Number(!!J.manque(p, a.cout)) - Number(!!J.manque(p, b.cout)) || a.duree - b.duree).slice(0, 14)
  return (
    <Panneau plein titre="Ouvriers" droite={<span className="sceau"><Icone nom="casque" taille={20} className="text-or" />{libres}/{J.ouvriers(p)} libre{libres > 1 ? 's' : ''}</span>}>
      {en.length > 0 && <ul className="etagere etagere-large">{en.map((b) => (
        <li key={b.id}><div className="carte flex items-center gap-3 p-4!">
          <Vignette type={b.type} niveau={b.niveau + 1} taille={84} />
          <div className="grid min-w-0 flex-1 gap-1.5"><p className="leading-tight font-bold">{BATIMENTS[b.type].nom}<span className="block text-[14px] text-encre-2">{b.niveau ? `Vers le niveau ${b.niveau + 1}` : 'Nouveau'} · <span className="tab">{duree(b.chantier!.fin - p.t)}</span></span></p><Jauge part={1 - (b.chantier!.fin - p.t) / b.chantier!.duree} />
            <Bouton className="px-3!" onClick={() => agir((q) => J.terminer(q, b.id), 'fini')}>Finir <Somme quoi="medailles" n={J.medaillesPour(b.chantier!.fin - p.t)} a={p.medailles} /></Bouton></div>
        </div></li>
      ))}</ul>}
      <h3 className="mb-1 text-[19px]">{libres ? 'À leur donner' : 'Ensuite'}</h3>
      {libres > 0 && !en.length && <p className="text-encre-2">Personne ne travaille. La Flemme adore ça.</p>}
      <ul className="etagere">{idees.map((a) => (
        <li key={`${a.type}${a.id}`}><button type="button" className="touche-carte fiche" onClick={() => { if (a.id) nav(`/batiment/${a.id}`); else { demande.poser = a.type; nav('/', { replace: true }) } }}>
          <span className="socle w-full"><Vignette type={a.type} niveau={a.niveau} taille={96} /></span><span className="leading-tight font-bold">{BATIMENTS[a.type].nom}</span><span className="tab text-[14px] text-encre-2">{a.id ? `Niveau ${a.niveau}` : 'Nouveau'} · {duree(a.duree)}</span><span className="mt-auto flex justify-center pt-1 font-bold"><Cout c={a.cout} p={p} taille={20} /></span>
        </button></li>
      ))}</ul>
      {!idees.length && <p className="text-encre-2">Plus rien à bâtir pour l’instant. Agrandis la Grande Salle.</p>}
    </Panneau>
  )
}
