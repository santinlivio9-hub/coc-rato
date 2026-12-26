import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BATIMENTS, estPlein, TYPES, type Famille } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import { usePartie } from '../etat/jeu.ts'
import { aPlacer } from '../etat/mode.ts'
import { Panneau, Prix, Segments, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

type Rayon = 'economie' | 'defense' | 'decor'
const RAYONS: Record<Rayon, Famille[]> = { economie: ['ressources', 'equipe'], defense: ['defense', 'mur', 'piege'], decor: ['decor'] }
let dernier: Rayon = 'defense'

export function Construire() {
  const p = usePartie(), nav = useNavigate(), [rayon, setRayon] = useState<Rayon>(dernier)
  const l = TYPES.filter((t) => RAYONS[rayon].includes(BATIMENTS[t].famille)).map((t) => ({ t, n: J.compte(p, t), max: J.permis(p, t), salle: J.prochaineSalle(p, t) }))
  // D'abord ce qu'on peut poser, puis ce qui attend la Grande Salle, puis ce qui est complet.
  const rang = (e: (typeof l)[number]) => (e.n < e.max ? 0 : e.salle ? e.salle : 9)
  l.sort((a, b) => rang(a) - rang(b))
  return (
    <Panneau titre="Construire" large droite={<span className="flex items-center gap-1.5 text-[15px] font-semibold text-encre-2"><Icone nom="casque" taille={20} className="text-or" />{J.ouvriersLibres(p)} libre{J.ouvriersLibres(p) > 1 ? 's' : ''}</span>}>
      <Segments nom="Rayon" valeur={rayon} onChange={(v) => { dernier = v; setRayon(v) }} options={[{ v: 'defense', nom: 'Défense' }, { v: 'economie', nom: 'Salle' }, { v: 'decor', nom: 'Décor' }]} />
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {l.map(({ t, n, max, salle }) => {
          const f = BATIMENTS[t], prix = J.prix(t, 1), manque = p[f.paie] < prix, libre = n < max
          return (
            <li key={t}>
              <button type="button" data-type={t} disabled={!libre} onClick={() => { aPlacer.type = t; nav('/', { replace: true }) }} className="touche-carte tuile h-full rounded-m disabled:opacity-60">
                <span className="rounded-[14px] bg-surface-3 p-1"><Vignette type={t} niveau={Math.max(1, Math.min(J.niveauSalle(p), 6))} taille={56} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2"><span className="font-bold">{f.nom}</span><span className="tab text-[14px] text-encre-2">{n}/{max}</span></span>
                  <span className="block text-[14px] leading-snug text-encre-2">{f.role}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[15px]">
                    {libre ? <><Prix r={f.paie} n={prix} manque={manque} gratuit />{estPlein(t) && <span className="tab inline-flex items-center gap-1 text-encre-2"><Icone nom="horloge" taille={16} />{duree(J.tempsChantier(t, 1))}</span>}</>
                      : <span className="inline-flex items-center gap-1 font-semibold text-encre-2"><Icone nom={salle ? 'cadenas' : 'valide'} taille={16} />{salle ? `Grande Salle ${salle}` : 'Tous posés'}</span>}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panneau>
  )
}
