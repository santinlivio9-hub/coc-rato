import { BOBINES } from '../catalogue/garde.ts'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import type { Bien } from '../catalogue/biens.ts'
import { MISSIONS, MISSIONS_GUIDE, type Mission } from '../catalogue/missions.ts'
import { SUCCES } from '../catalogue/succes.ts'
import { evenement } from '../domaine/commerce.ts'
import { finie, missionsEnCours, passerGuide, prendreMission } from '../domaine/missions.ts'
import { prendreSucces } from '../domaine/succes.ts'
import { nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { agir, lire, poser, usePartie } from '../etat/jeu.ts'
import { demande } from '../etat/mode.ts'
import { idDormeur } from '../rendu/dessins.ts'
import { Bouton, Jauge, Panneau, Somme } from '../ui/base.tsx'
import { envoler } from '../ui/envol.ts'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'

const LIEU = { construire: '/construire', stock: '/reserve', commandes: '/commandes', piller: '/piller' } as const
const Gains = ({ m }: { m: Mission }) => <span className="inline-flex flex-wrap items-center gap-x-2.5"><Somme quoi="pieces" n={m.pieces} plus /><Somme quoi="bobines" n={BOBINES.mission} plus />{m.medailles && <Somme quoi="medailles" n={m.medailles} plus />}{(Object.entries(m.biens ?? {}) as [Bien, number][]).map(([b, n]) => <Somme key={b} quoi={b} n={n} plus />)}</span>
function prendre(m: Mission, e: HTMLElement) {
  const c = e.getBoundingClientRect()
  if (!agir((q) => prendreMission(q, m.id), 'fini')) return
  envoler('pieces', c.left + c.width / 2, c.top); if (m.medailles) envoler('medailles', c.left + c.width / 2, c.top, 3)
}
const enGuide = (m: Mission): boolean => MISSIONS.indexOf(m) < MISSIONS_GUIDE

/** La mission du moment, posée sur le terrain. Pendant l'apprentissage, elle dit quoi faire ; ensuite elle se fait petite. */
export function CarteMission({ p }: { p: Partie }) {
  const nav = useNavigate(), l = missionsEnCours(p), m = l.find((e) => finie(p, e)) ?? l[0], fini = m ? finie(p, m) : false, bouton = fini ? '' : m?.bouton ?? ''
  // Le bouton utile bat doucement (styles.css, `data-etape`).
  useEffect(() => { document.documentElement.dataset.etape = bouton; return () => { delete document.documentElement.dataset.etape } }, [bouton])
  if (!m) return null
  const a = Math.min(m.but, m.mesure(p)), guide = enGuide(m)
  return (
    <div className={`verre-fort flex items-center gap-2 rounded-l py-1.5 pr-2 pl-1.5 ${guide || fini ? 'max-w-[330px]' : 'max-w-[250px]'}`}>
      <button type="button" className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => nav('/missions')} aria-label={`Mission : ${m.titre}, ${nombre(a)} sur ${nombre(m.but)}. Voir les missions`}>
        <img src={`${import.meta.env.BASE_URL}images/${m.qui}-tete.webp`} alt="" className="size-11 shrink-0 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block truncate leading-tight font-bold">{m.titre}</span>
          {guide && !fini ? <span className="mt-0.5 block text-[14px] leading-snug text-encre-2">{m.dit}</span> : null}
          <span className="mt-1 flex items-center gap-2"><Jauge part={a / m.but} ton={fini ? 'vert' : 'accent'} className="min-w-16 flex-1" /><span className="tab text-[13px] font-semibold">{nombre(a)}/{nombre(m.but)}</span></span>
        </span>
      </button>
      {fini && <Bouton variante="principal" icone="cadeau" className="px-4!" data-son="autre" onClick={(e) => prendre(m, e.currentTarget)}>Prendre</Bouton>}
    </div>
  )
}

/** Le carnet : missions, événement du jour et succès. */
export function Missions() {
  const p = usePartie(), nav = useNavigate(), l = missionsEnCours(p), e = evenement(p), reste = MISSIONS.length - p.missions.length
  const voir = (m: Mission) => {
    if (m.bouton) { nav(LIEU[m.bouton]); return }
    demande.voir = m.vise === 'dormeur' ? (p.dormeurs.liste[0] ? idDormeur(p.dormeurs.liste[0].id) : null) : p.batiments.find((b) => b.type === m.vise)?.id ?? null
    nav('/', { replace: true })
  }
  const succes = [...SUCCES].sort((a, b) => rang(p, a) - rang(p, b))
  return (
    <Panneau titre="Missions">
      <div className="carte mb-3 flex items-center gap-3 p-3!"><Icone nom="etincelle" taille={28} className="text-or" /><p className="min-w-0 flex-1 text-[15px] leading-snug"><b className="block text-[17px]">{e.nom}</b><span className="text-encre-2">{e.dit}</span></p></div>
      {l.length === 0 && <p className="carte text-[15px]">Plus une seule mission. Le village tourne, et toi aussi.</p>}
      <ul className="grid gap-2.5">{l.map((m) => {
        const a = Math.min(m.but, m.mesure(p)), fini = finie(p, m)
        return (
          <li key={m.id} className="carte p-3!">
            <div className="flex items-start gap-3">
              <img src={`${import.meta.env.BASE_URL}images/${m.qui}-tete.webp`} alt={m.qui === 'livio' ? 'Livio' : 'Rato'} className="size-12 shrink-0 object-contain" />
              <div className="min-w-0 flex-1"><p className="leading-tight font-bold">{m.titre}</p><p className="mt-0.5 text-[15px] leading-snug text-encre-2">{m.dit}</p><p className="mt-1.5 text-[15px] font-semibold"><Gains m={m} /></p></div>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Jauge nom={`Avancement : ${m.titre}`} part={a / m.but} ton={fini ? 'vert' : 'accent'} className="flex-1" /><span className="tab text-[14px] font-semibold">{nombre(a)}/{nombre(m.but)}</span>
              {fini ? <Bouton variante="principal" icone="cadeau" className="px-4!" onClick={(ev) => prendre(m, ev.currentTarget)}>Prendre</Bouton> : (m.bouton || m.vise) && <Bouton className="px-4!" onClick={() => voir(m)}>Y aller</Bouton>}
            </div>
          </li>
        )
      })}</ul>
      {l[0] && enGuide(l[0]) && <Bouton variante="discret" className="mt-2 w-full text-encre-2" onClick={() => { poser(passerGuide(lire())); jouer('valide') }}>Je connais, passer l’apprentissage</Bouton>}
      {reste > l.length && <p className="mt-2 px-1 text-[14px] text-encre-2">Encore {reste - l.length} mission{reste - l.length > 1 ? 's' : ''} après. Aucune n’expire.</p>}
      <h3 className="mt-5 mb-2 px-1">Succès <span className="text-encre-2">{p.succes.length}/{SUCCES.length}</span></h3>
      <ul className="groupe">{succes.map((s) => {
        const pris = p.succes.includes(s.id), a = Math.min(s.but, s.mesure(p)), fini = a >= s.but
        return (
          <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
            <Icone nom={pris ? 'valide' : 'record'} strokeWidth={3} className={pris ? 'text-vert' : 'text-or'} />
            <div className="min-w-0 flex-1"><p className="leading-tight font-semibold">{s.nom}{pris && <span className="sr-only"> (obtenu)</span>}</p><p className="text-[14px] text-encre-2">{s.dit}</p>{!pris && <span className="mt-1 flex items-center gap-2"><Jauge part={a / s.but} className="flex-1" ton={fini ? 'vert' : 'accent'} /><span className="tab text-[13px] text-encre-2">{nombre(a)}/{nombre(s.but)}</span></span>}</div>
            {!pris && (fini ? <Bouton variante="principal" className="px-3.5!" aria-label={`Prendre ${s.medailles} médailles : ${s.nom}`} onClick={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); if (agir((q) => prendreSucces(q, s.id), 'fini')) envoler('medailles', r.left + 30, r.top, 6) }}><Somme quoi="medailles" n={s.medailles} plus /></Bouton> : <Somme quoi="medailles" n={s.medailles} className="text-[15px]" />)}
          </li>
        )
      })}</ul>
    </Panneau>
  )
}
/** À prendre d'abord, puis les plus avancés, puis ceux déjà obtenus. */
const rang = (p: Partie, s: (typeof SUCCES)[number]): number => (p.succes.includes(s.id) ? 2 : 1 - Math.min(1, s.mesure(p) / s.but))
