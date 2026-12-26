import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { BIENS } from '../catalogue/biens.ts'
import { BONHEUR } from '../catalogue/economie.ts'
import { habitants, pensee, type Habitant } from '../domaine/habitants.ts'
import { septJours, totalJour } from '../domaine/comptes.ts'
import { nombre } from '../domaine/temps.ts'
import type { Source } from '../domaine/types.ts'
import { village } from '../domaine/village.ts'
import { usePartie } from '../etat/jeu.ts'
import { METIERS, SANS } from '../rendu/vie.ts'
import { Jauge, Portrait, Somme } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone, type NomIcone } from '../ui/icones.tsx'
import { visage } from './Barres.tsx'
import { Repas } from './Reserve.tsx'

/** Les gens du village, et ce qui les rend heureux. */
export function Habitants() {
  const p = usePartie(), nav = useNavigate(), v = village(p), f = visage(v.bonheur), vue = useSearchParams()[0].get('vue')
  const pct = Math.round((v.humeur - 1) * 100), lignes: { nom: string; icone: NomIcone; a: number; max: number; idee: string; vers: string }[] = [
    { nom: 'Charme', icone: 'etincelle', a: v.parts.charme, max: BONHEUR.charme, idee: `Il en faut ${nombre(v.charmeVoulu)}, tu en as ${nombre(v.charme)}. Plante, pave, décore.`, vers: '/construire' },
    { nom: 'Services', icone: 'coeur', a: v.parts.services, max: BONHEUR.services, idee: 'Fontaine, sauna, kiosque, aire de jeux.', vers: '/construire' },
    { nom: 'Repas', icone: 'manger', a: v.parts.repas, max: BONHEUR.repas, idee: 'Offre un plat à tout le village.', vers: '/habitants?vue=repas' },
  ]
  return (
    <Panneau titre="Habitants" droite={<span className="sceau"><Icone nom="amis" taille={16} />{v.habitants}</span>}>
      {vue === 'repas' ? <Repas p={p} /> : vue !== 'gens' ? (
        <div className="grid grid-cols-1 gap-4 grid-cols-[0.8fr_1.2fr]">
          <div className="text-center">
            <Icone nom={f.icone} taille={60} className={`mx-auto ${f.ton}`} />
            <p className="chiffres text-[28px] leading-none">{v.bonheur}<span className="text-[14.5px] text-encre-2"> / 100</span></p>
            <p className="mt-2 font-semibold">{pct > 0 ? `Tout va ${pct} % plus vite.` : pct < 0 ? `Tout va ${-pct} % moins vite.` : 'Le village va à son rythme.'}</p>
            {v.main < 1 && <p className="mt-2 text-[12.5px] text-encre-2">{v.habitants} habitants pour {v.emplois} postes : il manque du monde. Construis une maison.</p>}
          </div>
          <ul className="grid content-start gap-2.5">{lignes.map((l) => (
            <li key={l.nom}><button type="button" className="touche-carte flex w-full items-center gap-3 rounded-m px-3 py-2 text-left" onClick={() => nav(l.vers)}>
              <Icone nom={l.icone} taille={24} className="shrink-0 text-or" /><span className="min-w-0 flex-1"><span className="flex justify-between gap-2 text-[14px] font-bold">{l.nom}<span className="tab">{l.a}/{l.max}</span></span><Jauge part={l.a / l.max} ton="vert" className="my-1.5" /><span className="block text-[12px] text-encre-2">{l.idee}</span></span>
            </button></li>
          ))}</ul>
        </div>
      ) : (
        <ul className="etagere">{melanges(habitants(p)).map((h) => (
          <li key={h.rang}><div className="carte fiche p-3!"><Portrait type={(h.metier && METIERS[h.metier]) ?? SANS[h.rang % SANS.length]!} taille={64} /><span className="text-[14px] font-bold">{h.nom}</span><span className="text-[12px] text-encre-2">{h.metier ? BATIMENTS[h.metier].nom : 'Cherche un travail'}</span><span className="text-[12px] leading-snug">« {pensee(p, h.rang, Math.floor(p.t / 3600))} »</span><span className="mt-auto text-[11.5px] text-encre-2">Plat préféré : {BIENS[h.plat].nom.toLowerCase()}</span></div></li>
        ))}</ul>
      )}
    </Panneau>
  )
}

const SOURCES: { s: Source; nom: string; icone: NomIcone }[] = [{ s: 'boutique', nom: 'Boutique', icone: 'etal' }, { s: 'commandes', nom: 'Commandes', icone: 'bon' }, { s: 'marche', nom: 'Marché', icone: 'echange' }, { s: 'pillage', nom: 'Pillage', icone: 'drapeau' }, { s: 'divers', nom: 'Missions et trouvailles', icone: 'cadeau' }]
/** Ce que le village a gagné ces sept derniers jours. Une barre par jour ; on touche un jour pour son détail. */
export function Comptes() {
  const p = usePartie(), l = septJours(p), [vu, setVu] = useState(6), max = Math.max(1, ...l.map(totalJour)), j = l[vu]!, nom = (i: number) => (i === 6 ? 'Aujourd’hui' : i === 5 ? 'Hier' : `Il y a ${6 - i} j`)
  return (
    <Panneau titre="Comptes">
      <div className="grid grid-cols-1 gap-4 grid-cols-[1.2fr_0.8fr]">
        <div role="radiogroup" aria-label="Pièces gagnées par jour" className="flex h-[min(240px,calc(var(--h)*0.58))] items-stretch gap-2">{l.map((c, i) => {
          const n = totalJour(c)
          return (
            <button key={c.jour} type="button" role="radio" aria-checked={i === vu} aria-label={`${nom(i)} : ${nombre(n)} pièces`} onClick={() => setVu(i)} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`tab text-[11.5px] font-bold ${i === vu || n === max ? '' : 'invisible'}`}>{nombre(n)}</span>
              <span className={`w-full max-w-9 rounded-t-[4px] ${i === vu ? 'bg-accent' : 'bg-surface-3'}`} style={{ height: `${Math.max(1.5, (n / max) * 74)}%` }} />
              <span className={`text-[11.5px] whitespace-nowrap ${i === vu ? 'font-bold' : 'text-encre-2'}`}>{i === 6 ? 'Auj.' : i === 5 ? 'Hier' : `−${6 - i} j`}</span>
            </button>
          )
        })}</div>
        <div><h3 className="mb-2 flex items-baseline justify-between gap-2.5 text-[15px]">{nom(vu)}<Somme quoi="pieces" n={totalJour(j)} plus /></h3>
          <dl className="groupe">{SOURCES.map((s) => <div key={s.s} className="flex items-center gap-2.5 px-3 py-1.5"><dt className="flex flex-1 items-center gap-2.5"><Icone nom={s.icone} taille={16} className="text-encre-2" />{s.nom}</dt><dd className="chiffres">{nombre(j[s.s])}</dd></div>)}</dl></div>
      </div>
    </Panneau>
  )
}
/** Un de chaque métier d'abord : on ne commence pas par quatre fermiers d'affilée. */
function melanges(l: Habitant[]): Habitant[] {
  const vus = new Map<string, number>(), tour = l.map((h) => { const c = (h.metier && METIERS[h.metier]) ?? '', n = vus.get(c) ?? 0; vus.set(c, n + 1); return [n, h] as const })
  return tour.sort((a, b) => a[0] - b[0]).map(([, h]) => h)
}
