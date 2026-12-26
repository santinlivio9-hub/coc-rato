import { useNavigate, useParams } from 'react-router'
import { BATIMENTS, estPlein, niveauMaxDe, TYPES, type TypeBatiment } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { rangee } from '../domaine/grille.ts'
import { duree } from '../domaine/temps.ts'
import { agir, lire, usePartie } from '../etat/jeu.ts'
import { changerMode, LIBRE } from '../etat/mode.ts'
import { Bouton, Jauge, Panneau, Prix, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { effets } from './fiche.ts'

export function Batiment() {
  const { id } = useParams(), p = usePartie(), nav = useNavigate(), b = p.batiments.find((e) => e.id === Number(id))
  if (!b) return null
  const f = BATIMENTS[b.type], max = niveauMaxDe(b.type), evolue = max > 1, suite = evolue && b.niveau < max && b.niveau > 0, bloque = J.peutAmeliorer(p, b)
  const rang = b.type === 'vestiaire' ? p.batiments.filter((e) => e.type === 'vestiaire' && (e.niveau > b.niveau || (e.niveau === b.niveau && e.id < b.id))).length : 0
  const ici = effets(b.type, b.niveau, rang), apres = suite ? new Map(effets(b.type, b.niveau + 1, rang)) : null, cout = J.prix(b.type, b.niveau + 1), manque = p[f.paie] < cout
  const nouveau = b.type === 'salle' && suite ? TYPES.map((t): [TypeBatiment, number] => [t, BATIMENTS[t].nombre[b.niveau]! - BATIMENTS[t].nombre[b.niveau - 1]!]).filter(([, n]) => n > 0) : []
  return (
    <Panneau titre={f.nom} pied={evolue && b.niveau < max && b.type !== 'mur' ? (b.chantier
      ? <Bouton variante="principal" className="flex-1" onClick={() => agir((q) => J.terminer(q, b.id), 'fini')}>Finir maintenant <Prix r="medailles" n={J.medaillesPour(b.chantier.fin - p.t)} neutre /></Bouton>
      : <Bouton variante="principal" className="flex-1" disabled={!!bloque} onClick={() => { if (agir((q) => J.ameliorer(q, b.id), 'pose')) { changerMode(LIBRE); nav('/', { replace: true }) } }}>{bloque ?? <>Niveau {b.niveau + 1}<Prix r={f.paie} n={cout} neutre /></>}</Bouton>) : undefined}>
      <div className="flex items-center gap-4">
        <span className="rounded-m bg-surface-3 p-1.5"><Vignette type={b.type} niveau={b.niveau} taille={92} /></span>
        {suite && <><Icone nom="suivant" className="text-encre-2" /><span className="rounded-m bg-surface-3 p-1.5"><Vignette type={b.type} niveau={b.niveau + 1} taille={92} /></span></>}
      </div>
      <p className="mt-3 text-encre-2">{f.role}</p>
      {b.chantier && <div className="mt-3"><p className="mb-1.5 font-semibold">{b.niveau ? `Passe au niveau ${b.niveau + 1}` : 'En construction'} : encore {duree(b.chantier.fin - p.t)}</p><Jauge nom="Avancement du chantier" part={1 - (b.chantier.fin - p.t) / b.chantier.duree} /></div>}
      {ici.length > 0 && (
        <table className="groupe mt-4 w-full text-[15px]">
          {suite && <thead className="sr-only"><tr><th>Effet</th><th>Niveau {b.niveau}</th><th>Niveau {b.niveau + 1}</th></tr></thead>}
          <tbody>{ici.map(([nom, v]) => { const w = apres?.get(nom); return <tr key={nom} className="border-t border-trait first:border-0"><th scope="row" className="py-2.5 pl-4 text-left font-normal text-encre-2">{nom}</th><td className={`tab py-2.5 pl-3 text-right font-bold whitespace-nowrap ${apres ? '' : 'pr-4'}`}>{v}</td>{apres && <td className="tab py-2.5 pr-4 pl-3 text-right font-bold whitespace-nowrap text-vert">{w && w !== v ? <><span aria-hidden="true">→ </span>{w}</> : ''}</td>}</tr> })}</tbody>
        </table>
      )}
      {suite && !b.chantier && b.type !== 'mur' && <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]"><span className="inline-flex items-center gap-1.5"><Icone nom="horloge" taille={18} className="text-encre-2" />{duree(J.tempsChantier(b.type, b.niveau + 1))}</span><Prix r={f.paie} n={cout} manque={manque} />{manque && !bloque && <span className="text-encre-2">pas encore assez</span>}</p>}
      {nouveau.length > 0 && <><h3 className="mt-5 mb-2">Débloque</h3><ul className="flex flex-wrap gap-2">{nouveau.map(([t, n]) => <li key={t} className="flex items-center gap-1.5 rounded-s bg-surface-2 py-1 pr-3 pl-1 text-[15px]"><Vignette type={t} niveau={b.niveau + 1} taille={36} />{BATIMENTS[t].nom} +{n}</li>)}</ul></>}
      {estPlein(b.type) && b.niveau >= max && <p className="mt-4 font-semibold text-or">Niveau maximum. Respect.</p>}
    </Panneau>
  )
}

/** Un mur, sa rangée, ou tous ceux du même niveau. */
export function Murs() {
  const { id } = useParams(), p = usePartie(), nav = useNavigate(), b = p.batiments.find((e) => e.id === Number(id))
  if (!b || b.type !== 'mur') return null
  const bas = Math.min(...p.batiments.filter((e) => e.type === 'mur').map((e) => e.niveau))
  const choix = [{ nom: 'Ce mur', ids: [b.id] }, { nom: 'Sa rangée', ids: rangee(p.batiments, b.id).map((e) => e.id) }, { nom: `Tous les murs de niveau ${bas}`, ids: p.batiments.filter((e) => e.type === 'mur' && e.niveau === bas).map((e) => e.id) }]
  return (
    <Panneau titre="Améliorer les murs">
      <div className="flex items-center gap-4"><span className="rounded-m bg-surface-3 p-1.5"><Vignette type="mur" niveau={b.niveau} taille={84} /></span><p className="text-encre-2">Mur de niveau {b.niveau}. L’amélioration est immédiate, sans ouvrier. Dans une rangée, les plus bas montent d’abord.</p></div>
      <div className="mt-4 grid gap-2.5">
        {choix.map((c) => {
          const m = J.prixMurs(p, c.ids)
          return <Bouton key={c.nom} className="w-full justify-between! rounded-m!" disabled={!m.ids.length} onClick={() => { if (agir((q) => J.ameliorerMurs(q, c.ids), 'pose')) nav('/', { replace: true }) }}><span>{c.nom}{m.ids.length > 1 && ` (${m.ids.length})`}</span>{m.ids.length ? <Prix r="fonte" n={m.cout} manque={p.fonte < m.cout} /> : <span className="text-encre-2">Maximum</span>}</Bouton>
        })}
      </div>
      {!J.prixMurs(p, choix[1]!.ids).ids.length && <p className="mt-3 text-[15px] text-encre-2">La suite demande la Grande Salle {Math.min(6, J.niveauSalle(lire()) + 1)}.</p>}
    </Panneau>
  )
}
