import { useNavigate } from 'react-router'
import { BATIMENTS, estPlein, MIENS } from '../catalogue/batiments.ts'
import { titre } from '../catalogue/jour.ts'
import { aPrendreAujourdhui, niveauFort } from '../domaine/jour.ts'
import { missionsAPrendre } from '../domaine/missions.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import { usePartie } from '../etat/jeu.ts'
import { changerMode } from '../etat/mode.ts'
import type { Dessin } from '../rendu/images.ts'
import { BoutonIcone, Objet, Panneau, Vignette } from '../ui/base.tsx'
import { etat } from './fiche.ts'
import { amenager } from './Pieds.tsx'

export function Menu() {
  const nav = useNavigate(), p = usePartie(), n = succesAPrendre(p) + missionsAPrendre(p), r = aPrendreAujourdhui(p)
  const l: [Dessin, string, string, () => void][] = [
    ['cadeau', 'Rendez-vous', r ? `${r} à prendre` : 'Reviens demain', () => nav('/jour')],
    ['etoile', 'Carrière', `Niveau ${niveauFort(p)}, ${titre(niveauFort(p)).toLowerCase()}`, () => nav('/jour?vue=carriere')],
    ['calepin', 'Missions et succès', n ? `${n} à prendre` : 'Quoi faire ensuite', () => nav('/missions')],
    ['habitants', 'Habitants', 'Bonheur et métiers', () => nav('/habitants')],
    ['cintre', 'Garde-robe', `${p.garde.bobines} bobines à dépenser`, () => nav('/garde-robe')],
    ['couronne', 'Équipe et héros', 'Qui part piller', () => nav('/equipe')],
    ['graphe', 'Comptes', 'Ce que le village gagne', () => nav('/comptes')],
    ['fleches', 'Aménager', 'Tout déplacer d’un coup', () => { amenager(); nav('/', { replace: true }) }],
    ['marteau', 'Mes bâtiments', 'Le village en liste', () => nav('/batiments')],
    ['journal', 'Journal', 'Revoir tes pillages', () => nav('/journal')],
    ['rouage', 'Réglages', 'Sons, thème, sauvegarde', () => nav('/reglages')],
  ]
  return (
    <Panneau plein titre={p.nom}>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-4 pb-2">{l.map(([i, nom, dit, f]) => <li key={nom}><button type="button" className="touche-carte fiche py-3!" onClick={f}><span className="socle mb-0.5"><Objet quoi={i} taille={62} /></span><span className="leading-tight font-bold">{nom}</span><span className="text-[14px] leading-snug text-encre-2">{dit}</span></button></li>)}</ul>
    </Panneau>
  )
}

/** Le village en liste : tout ce que fait le doigt sur le terrain se fait aussi d'ici, au lecteur d'écran compris. */
export function Liste() {
  const p = usePartie(), nav = useNavigate()
  return (
    <Panneau large titre="Mes bâtiments">
      <ul className="groupe">
        {MIENS.filter(estPlein).flatMap((t) => p.batiments.filter((b) => b.type === t)).map((b) => (
          <li key={b.id} className="flex items-center">
            <button type="button" className="tuile active:bg-surface-2" onClick={() => nav(`/batiment/${b.id}`)}><Vignette type={b.type} niveau={b.niveau} taille={52} /><span className="min-w-0 flex-1"><span className="block font-bold">{BATIMENTS[b.type].nom} <span className="text-encre-2">niv. {b.niveau}</span></span><span className="block text-[14px] text-encre-2">{etat(p, b)}</span></span></button>
            <BoutonIcone icone="deplacer" nom={`Déplacer ${BATIMENTS[b.type].le}, colonne ${b.x + 1}, ligne ${b.y + 1}`} className="mr-3" onClick={() => { changerMode({ m: 'pose', type: b.type, id: b.id, x: b.x, y: b.y }); nav('/', { replace: true }) }} />
          </li>
        ))}
      </ul>
    </Panneau>
  )
}
