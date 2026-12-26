import { useNavigate } from 'react-router'
import { BATIMENTS, estPlein, MIENS } from '../catalogue/batiments.ts'
import { usePartie } from '../etat/jeu.ts'
import { changerMode } from '../etat/mode.ts'
import { BoutonIcone, Vignette } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { etat } from './fiche.ts'

/** Le village en liste : tout ce que fait le doigt sur le terrain se fait aussi d'ici, au lecteur d'écran compris. */
export function Liste() {
  const p = usePartie(), nav = useNavigate()
  return (
    <Panneau titre="Mes bâtiments">
      <ul className="deux">
        {MIENS.filter(estPlein).flatMap((t) => p.batiments.filter((b) => b.type === t)).map((b) => (
          <li key={b.id} className="touche-carte flex items-center rounded-[13px]">
            <button type="button" className="tuile" onClick={() => nav(`/batiment/${b.id}`)}><Vignette type={b.type} niveau={b.niveau} taille={36} /><span className="min-w-0 flex-1"><span className="block truncate leading-tight font-bold">{BATIMENTS[b.type].nom} <span className="text-encre-2">niv. {b.niveau}</span></span><span className="block text-[12px] leading-tight text-encre-2">{etat(p, b)}</span></span></button>
            <BoutonIcone icone="deplacer" nom={`Déplacer ${BATIMENTS[b.type].le}, colonne ${b.x + 1}, ligne ${b.y + 1}`} className="mr-2" onClick={() => { changerMode({ m: 'pose', type: b.type, id: b.id, x: b.x, y: b.y }); nav('/', { replace: true }) }} />
          </li>
        ))}
      </ul>
    </Panneau>
  )
}
