import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BATIMENTS, estPlein, MIENS, type Famille, type TypeBatiment } from '../catalogue/batiments.ts'
import { tempsChantier, manque, ouvriersLibres, permis, prix, prochaineSalle } from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import { relierTout } from '../domaine/terrain.ts'
import type { Partie } from '../domaine/types.ts'
import { compte, village } from '../domaine/village.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { changerMode, demande } from '../etat/mode.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, Cout, Onglets, Panneau, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

type Rayon = 'produire' | 'fabriquer' | 'vivre' | 'equipe' | 'decor' | 'trophee' | 'chemin'
const RAYONS: Record<Exclude<Rayon, 'chemin'>, { nom: string; familles: Famille[] }> = {
  produire: { nom: 'Produire', familles: ['ferme'] }, fabriquer: { nom: 'Fabriquer et vendre', familles: ['atelier', 'commerce', 'reserve'] }, vivre: { nom: 'Vivre', familles: ['vie', 'service'] },
  equipe: { nom: 'Équipe', familles: ['equipe'] }, decor: { nom: 'Décor', familles: ['decor'] }, trophee: { nom: 'Trophées', familles: ['trophee'] },
}
let dernier: Rayon = 'produire'
const de = (r: Exclude<Rayon, 'chemin'>): TypeBatiment[] => MIENS.filter((t) => t !== 'salle' && RAYONS[r].familles.includes(BATIMENTS[t].famille))
const aPoser = (p: Partie, r: Exclude<Rayon, 'chemin'>): number => (r === 'decor' ? 0 : de(r).reduce((s, t) => s + Math.max(0, permis(p, t) - compte(p, t)), 0))

export function Construire() {
  const p = usePartie(), [rayon, setRayon] = useState<Rayon>(dernier), libres = ouvriersLibres(p)
  const changer = (v: Rayon) => { dernier = v; setRayon(v) }
  return (
    <Panneau plein titre="Construire" droite={<span className="sceau"><Icone nom="casque" taille={20} className="text-or" />{libres ? `${libres} ouvrier${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}` : 'Ouvriers pris'}</span>}
      onglets={<Onglets nom="Rayon" valeur={rayon} onChange={changer} options={[...(Object.keys(RAYONS) as Exclude<Rayon, 'chemin'>[]).map((v) => { const n = aPoser(p, v); return { v: v as Rayon, nom: <>{RAYONS[v].nom}{n > 0 && <span className="tab ml-1.5 opacity-75">{n}</span>}</> } }), { v: 'chemin' as Rayon, nom: 'Chemins' }]} />}>
      {rayon === 'chemin' ? <Chemins p={p} /> : <Etal p={p} rayon={rayon} />}
    </Panneau>
  )
}

function Etal({ p, rayon }: { p: Partie; rayon: Exclude<Rayon, 'chemin'> }) {
  const nav = useNavigate()
  const l = de(rayon).map((t) => ({ t, n: compte(p, t), max: permis(p, t), salle: prochaineSalle(p, t) })), rang = (e: (typeof l)[number]) => (e.n < e.max ? 0 : e.salle ?? 99)
  l.sort((a, b) => rang(a) - rang(b))
  return (
    <ul className="etagere">
      {l.map(({ t, n, max, salle }) => {
        const f = BATIMENTS[t], c = prix(t, 1), libre = n < max, court = manque(p, c)
        const attend = f.famille === 'trophee' ? (p.trophees.includes(t as never) ? 'Déjà posé' : 'À gagner en pillant') : salle ? `Grande Salle ${salle}` : 'Tous posés'
        return (
          <li key={t}>
            <button type="button" data-type={t} disabled={!libre} onClick={() => { demande.poser = t; nav('/', { replace: true }) }} className="touche-carte fiche">
              {estPlein(t) || f.famille === 'decor' ? <span className="tab absolute top-3 right-4 text-[14px] font-bold text-encre-2">{n}/{max}</span> : null}
              <span className={`socle w-full ${libre ? '' : 'terne'}`}><Vignette type={t} taille={112} /></span>
              <span className="text-[17px] leading-tight font-bold">{f.nom}</span>
              {libre ? <>
                {estPlein(t) && <span className="tab text-[14px] text-encre-2">{duree(tempsChantier(p, t, 1))}</span>}
                <span className={`mt-auto flex justify-center pt-1.5 text-[16px] font-bold ${court ? '' : 'text-vert'}`}><Cout c={c} p={p} taille={22} /></span>
              </> : <span className="mt-auto inline-flex items-center gap-1.5 pt-1.5 text-[14px] font-semibold text-encre-2"><Icone nom={salle ? 'cadenas' : f.famille === 'trophee' ? 'couronne' : 'valide'} taille={16} />{attend}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
function Chemins({ p }: { p: Partie }) {
  const nav = useNavigate(), n = village(p).relies.size, tout = p.batiments.filter((b) => estPlein(b.type)).length
  return (
    <div className="carte mt-2 grid max-w-[620px] gap-4 p-6!">
      <p className="text-[18px]"><b>{Math.min(n, tout)} bâtiments sur {tout}</b> touchent un chemin qui mène à la Grande Salle. Ceux-là vont <b>10 % plus vite</b>.</p>
      <div className="flex flex-wrap gap-3">
        <Bouton variante="principal" icone="lien" onClick={() => { if (agir((q) => relierTout(q, 1), 'pas')) { nav('/', { replace: true }); annoncer('Tout est relié : 10 % de vitesse en plus.') } }}>Tout relier, gratuit</Bouton>
        <Bouton icone="chemin" onClick={() => { changerMode({ m: 'chemin', r: 1, cases: [] }); nav('/', { replace: true }) }}>Tracer au doigt</Bouton>
      </div>
    </div>
  )
}
