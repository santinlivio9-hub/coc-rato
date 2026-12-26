import { useNavigate } from 'react-router'
import * as J from '../domaine/partie.ts'
import { attaquantDe, butinLibre, raidLibre } from '../domaine/raid.ts'
import { lire, usePartie } from '../etat/jeu.ts'
import { prevoir } from '../etat/combat.ts'
import { Bouton, Panneau, Prix } from '../ui/base.tsx'

export function Attaquer() {
  const p = usePartie(), nav = useNavigate(), pret = attaquantDe(p).troupes.length + attaquantDe(p).heros.length > 0, s = J.niveauSalle(p)
  return (
    <Panneau titre="Attaquer">
      <div className="carte"><h3>Raid libre</h3><p className="mt-1 text-encre-2">Une base inconnue, à ta force.</p><p className="mt-2 flex gap-4">Autour de <Prix r="fonte" n={butinLibre(s)} /><Prix r="proteines" n={butinLibre(s)} /></p>
        <Bouton variante="principal" className="mt-3 w-full" disabled={!pret} onClick={() => { prevoir({ genre: 'libre', nom: 'Raid libre', config: raidLibre(lire()), quartier: 'salon', essai: 0 }); nav('/combat', { replace: true }) }}>{pret ? 'Chercher une base' : 'Forme d’abord une équipe'}</Bouton></div>
    </Panneau>
  )
}
