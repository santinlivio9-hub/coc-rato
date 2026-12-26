import { useState } from 'react'
import { useNavigate } from 'react-router'
import { butinDe, CAMPAGNE, TOUTES } from '../catalogue/campagne.ts'
import { lireDessin, ouverte, prochaine, totalDisques } from '../domaine/campagne.ts'
import * as J from '../domaine/partie.ts'
import { attaquantDe, butinLibre, raidCampagne, raidLibre } from '../domaine/raid.ts'
import { prevoir } from '../etat/combat.ts'
import { lire, usePartie } from '../etat/jeu.ts'
import { Bouton, Disques, Panneau, Prix } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { Mini } from './Menu.tsx'

export function Attaquer() {
  const p = usePartie(), nav = useNavigate(), a = attaquantDe(p), pret = a.troupes.length + a.heros.length > 0, s = J.niveauSalle(p)
  const [id, setId] = useState((prochaine(p.campagne) ?? TOUTES.at(-1)!).id), b = TOUTES.find((e) => e.id === id)!, base = lireDessin(b), gagne = p.campagne[id] ?? 0, ici = ouverte(p.campagne, id)
  const partir = (libre: boolean) => {
    const q = lire()
    prevoir(libre ? { genre: 'libre', nom: 'Raid libre', config: raidLibre(q), quartier: 'salon', essai: 0 } : { genre: 'campagne', nom: b.nom, config: raidCampagne(q, id, base), quartier: b.quartier, base: id, idee: b.idee })
    nav('/combat', { replace: true })
  }
  const n = gagne === 3 ? butinDe(b) / 4 : butinDe(b)
  return (
    <Panneau titre="Attaquer" large droite={<span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5" role="img" aria-label={`${totalDisques(p.campagne)} disques sur 72`}><Icone nom="disque" taille={20} className="text-or" /><span className="chiffres">{totalDisques(p.campagne)}/72</span></span>}
      pied={pret ? <><Bouton className="flex-1 px-3!" onClick={() => partir(true)}>Raid libre</Bouton><Bouton variante="principal" className="flex-[1.6] px-3!" disabled={!ici} onClick={() => partir(false)}>{ici ? `Attaquer « ${b.nom} »` : 'Gagne la base d’avant'}</Bouton></>
        : <Bouton variante="principal" className="flex-1" onClick={() => nav('/equipe', { replace: true })}>Forme d’abord une équipe</Bouton>}>
      <div className="carte flex gap-4 p-3.5!">
        <Mini places={base.batiments.map((q, i) => ({ id: i, x: q.x, y: q.y }))} types={base.batiments.map((q, i) => ({ id: i, type: q.type }))} taille={112} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[19px]">{b.nom}</h3>
          <p className="mt-1 text-[15px] leading-snug">{b.idee}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]"><Disques n={gagne} /><Prix r="fonte" n={n} /><Prix r="proteines" n={n} /></p>
          {b.salle > s && <p className="mt-1 text-[14px] text-encre-2">Conseillé avec la Grande Salle {b.salle}. Tu es au niveau {s}.</p>}
        </div>
      </div>
      {CAMPAGNE.map((q) => (
        <section key={q.id} className="mt-4">
          <h3>{q.nom}</h3>
          <p className="mb-2 text-[14px] text-encre-2">{q.dit}</p>
          <ul className="grid grid-cols-6 gap-1.5">{q.bases.map((e, i) => {
            const o = ouverte(p.campagne, e.id)
            return <li key={e.id}><button type="button" aria-pressed={e.id === id} aria-label={`${e.nom}, ${o ? `${p.campagne[e.id] ?? 0} disques sur 3` : 'fermée'}`} onClick={() => setId(e.id)} className={`grid h-[58px] w-full place-items-center content-center gap-1 rounded-s touche ${e.id === id ? 'outline-3 -outline-offset-1 outline-accent' : ''}`}>{o ? <span className="chiffres text-[18px] leading-none">{i + 1}</span> : <Icone nom="cadenas" taille={18} className="text-encre-2" />}<span className="flex" aria-hidden="true">{[1, 2, 3].map((k) => <Icone key={k} nom="disque" taille={12} className={k <= (p.campagne[e.id] ?? 0) ? 'text-or' : 'text-encre-2 opacity-35'} />)}</span></button></li>
          })}</ul>
        </section>
      ))}
      <p className="mt-4 flex flex-wrap items-center gap-x-3 text-[15px] text-encre-2">Raid libre : une base inventée, à ta force. Autour de <Prix r="fonte" n={butinLibre(s)} /><Prix r="proteines" n={butinLibre(s)} /></p>
    </Panneau>
  )
}
