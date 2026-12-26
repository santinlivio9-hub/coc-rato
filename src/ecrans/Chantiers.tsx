import { useNavigate } from 'react-router'
import { BATIMENTS } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { demande } from '../etat/mode.ts'
import { Bouton, Cout, Jauge, Objet, Somme, Vignette } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone } from '../ui/icones.tsx'

type Ligne = J.Achat & { fois: number }
/** Les mêmes travaux ne font qu'une ligne : « Maison × 3 ». */
function regrouper(l: J.Achat[]): Ligne[] {
  const m = new Map<string, Ligne>()
  for (const a of l) { const k = `${a.type}${a.niveau}`, e = m.get(k); if (e) e.fois++; else m.set(k, { ...a, fois: 1 }) }
  return [...m.values()]
}

/** Ce que font les ouvriers et ce qu'on peut leur donner, avec le village à côté. Un appui y emmène. */
export function Chantiers() {
  const p = usePartie(), en = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin), libres = J.ouvriersLibres(p)
  const l = regrouper(J.achatsPossibles(p).sort((a, b) => Number(!!J.manque(p, a.cout)) - Number(!!J.manque(p, b.cout)) || a.niveau - b.niveau || a.duree - b.duree)), conseils = l.filter((a) => !J.manque(p, a.cout)).slice(0, 3), autres = l.filter((a) => !conseils.includes(a)).slice(0, 14)
  return (
    <Panneau titre="Ouvriers" droite={<span className="sceau"><Objet quoi="casque" taille={19} />{libres}/{J.ouvriers(p)} libre{libres > 1 ? 's' : ''}</span>}
      pied={p.cafes > 0 && en.length > 0 ? <Bouton className="flex-1" onClick={() => agir(J.boireCafe, 'fini')}><Objet quoi="cafe" taille={24} />Café : −1 h partout <span className="tab text-encre-2">× {p.cafes}</span></Bouton> : undefined}>
      {en.length > 0 && <ul className="deux mb-2.5">{en.map((b) => (
        <li key={b.id} className="carte flex items-center gap-2.5 p-2.5!">
          <Vignette type={b.type} niveau={b.niveau + 1} taille={45} />
          <div className="grid min-w-0 flex-1 gap-1"><p className="leading-tight font-bold">{BATIMENTS[b.type].nom}</p><p className="tab text-[12px] leading-tight text-encre-2">{b.niveau ? `Niveau ${b.niveau + 1}` : 'Nouveau'} · {duree(b.chantier!.fin - p.t)}</p><Jauge nom="Avancement" part={1 - (b.chantier!.fin - p.t) / b.chantier!.duree} /></div>
          <Bouton className="px-3!" onClick={() => agir((q) => J.terminer(q, b.id), 'fini')}>Finir <Somme quoi="medailles" n={J.medaillesPour(b.chantier!.fin - p.t)} a={p.medailles} /></Bouton>
        </li>
      ))}</ul>}
      {libres > 0 && !en.length && <p className="mb-2 text-encre-2">Personne ne travaille. La Flemme adore ça.</p>}
      {conseils.length > 0 && <Travaux p={p} titre={libres ? 'Conseillé maintenant' : 'À lancer ensuite'} l={conseils} />}
      {autres.length > 0 && <Travaux p={p} titre="Autres travaux" l={autres} />}
      {!l.length && <p className="text-encre-2">Plus rien à bâtir pour l’instant. Agrandis la Grande Salle.</p>}
    </Panneau>
  )
}
function Travaux({ p, titre, l }: { p: Partie; titre: string; l: Ligne[] }) {
  const nav = useNavigate()
  return (
    <section className="mb-2.5">
      <h3 className="mb-1.5 text-[13px] text-encre-2">{titre}</h3>
      <ul className="deux">{l.map((a) => (
        <li key={`${a.type}${a.niveau}`}><button type="button" className="touche-carte flex min-h-12 w-full items-center gap-2.5 rounded-[15px] py-1.5 pr-3 pl-2 text-left" onClick={() => { if (a.id) demande.voir = a.id; else demande.poser = a.type; nav('/', { replace: true }) }}>
          <Vignette type={a.type} niveau={a.niveau} taille={38} />
          <span className="min-w-0 flex-1"><span className="block leading-tight font-bold">{BATIMENTS[a.type].nom}{a.fois > 1 && <span className="tab text-encre-2"> × {a.fois}</span>}</span><span className="tab block text-[12px] text-encre-2">{a.id ? `Niveau ${a.niveau}` : 'Nouveau'} · {duree(a.duree)}</span><span className="flex flex-wrap text-[12.5px] font-bold"><Cout c={a.cout} p={p} taille={16} /></span></span>
          <Icone nom="suivant" taille={14} className="shrink-0 text-encre-2" />
        </button></li>
      ))}</ul>
    </section>
  )
}
