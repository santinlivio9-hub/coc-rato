import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { pretesALivrer } from '../domaine/commerce.ts'
import { aPrendreAujourdhui } from '../domaine/jour.ts'
import { missionsAPrendre } from '../domaine/missions.ts'
import { ouvriers, ouvriersLibres } from '../domaine/partie.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { village } from '../domaine/village.ts'
import type { Dessin } from '../rendu/images.ts'
import { Bouton, BoutonIcone, Compteur, Objet } from '../ui/base.tsx'
import { Icone, type NomIcone } from '../ui/icones.tsx'

export const visage = (bonheur: number): { icone: NomIcone; dit: string; ton: string } => (bonheur >= 70 ? { icone: 'joie', dit: 'content', ton: 'text-vert' } : bonheur >= 45 ? { icone: 'bof', dit: 'ça va', ton: 'text-or' } : { icone: 'triste', dit: 'grognon', ton: 'text-alerte' })
const Pastille = ({ n }: { n: number }) => (n > 0 ? <span aria-hidden="true" className="plein pointer-events-none absolute -top-1 right-1 grid min-w-6 place-items-center rounded-full px-1 text-[14px] leading-6 font-bold">{n}</span> : null)

/** Pièces, médailles, habitants : ce qu'on regarde tout le temps. */
export function Bourse({ p }: { p: Partie }) {
  const nav = useNavigate(), v = village(p), f = visage(v.bonheur)
  return (
    <div className="verre-fort flex min-h-12 items-center rounded-full pr-1 pl-1.5">
      <button type="button" className="flex min-h-12 items-center gap-2 rounded-full pr-2 pl-1 sm:gap-3 sm:pr-3" onClick={() => nav('/comptes')} aria-label={`${nombre(p.pieces)} pièces, ${nombre(p.medailles)} médailles. Voir les comptes`}>
        <span data-compteur="pieces" className="flex items-center gap-1 text-[18px]"><Objet quoi="pieces" taille={28} /><Compteur n={p.pieces} /></span>
        <span data-compteur="medailles" className="flex items-center gap-0.5 text-[18px]"><Objet quoi="medailles" taille={26} /><Compteur n={p.medailles} /></span>
      </button>
      <span aria-hidden="true" className="h-7 w-px bg-trait" />
      <button type="button" className="flex min-h-12 items-center gap-1 rounded-full px-2 text-[18px]" onClick={() => nav('/habitants')} aria-label={`${v.habitants} habitants, humeur : ${f.dit}, bonheur ${v.bonheur} sur 100`}>
        <Icone nom={f.icone} taille={26} className={f.ton} /><span className="chiffres">{v.habitants}</span>
      </button>
    </div>
  )
}
export function Coin({ p }: { p: Partie }) {
  const nav = useNavigate(), n = succesAPrendre(p) + missionsAPrendre(p), libres = ouvriersLibres(p), jour = aPrendreAujourdhui(p), prochain = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin)[0]
  return (
    <div className="ml-auto flex gap-2">
      <div className="verre-fort flex min-h-12 items-center rounded-full">
      <button type="button" onClick={() => nav('/chantiers')} className="flex min-h-12 items-center gap-1.5 rounded-full px-3 sm:gap-2 sm:px-4" aria-label={`Ouvriers libres : ${libres} sur ${ouvriers(p)}${prochain ? `. Prochaine fin dans ${duree(prochain.chantier!.fin - p.t)}` : ''}`}>
        <Objet quoi="casque" taille={28} /><span className="chiffres text-[17px]">{libres}/{ouvriers(p)}</span>
        {prochain && <span className="tab text-[14px] font-semibold text-encre-2 max-sm:hidden">{duree(prochain.chantier!.fin - p.t)}</span>}
      </button>
      {p.missions.length >= 3 && <><span aria-hidden="true" className="h-7 w-px bg-trait" /><button type="button" onClick={() => nav('/jour')} className="relative grid size-12 place-items-center rounded-full" aria-label={jour ? `Rendez-vous, ${jour} à prendre` : 'Rendez-vous'}><Objet quoi="cadeau" taille={31} /><Pastille n={jour} /></button></>}
      </div>
      <span className="relative"><BoutonIcone icone="menu" nom={n ? `Menu, ${n} récompense${n > 1 ? 's' : ''} à prendre` : 'Menu'} className="verre-fort" onClick={() => nav('/menu')} /><Pastille n={n} /></span>
    </div>
  )
}
const Onglet = ({ image, nom, n = 0, guide, onClick, dit }: { image: Dessin; nom: ReactNode; n?: number; guide: string; onClick: () => void; dit?: string }) => (
  <button type="button" data-guide={guide} {...(guide === 'stock' && { 'data-compteur': 'reserve' })} aria-label={dit} onClick={onClick} className="relative flex min-h-[54px] min-w-[70px] flex-col items-center justify-center rounded-full px-1 text-[14px] font-semibold active:bg-surface-2 sm:min-w-[92px] sm:px-3">
    <Objet quoi={image} taille={33} className="-mt-0.5" />{nom}<Pastille n={n} />
  </button>
)
export function Barre({ p, nb, toutPrendre }: { p: Partie; nb: number; toutPrendre: () => void }) {
  const nav = useNavigate(), prets = pretesALivrer(p), quai = p.batiments.some((b) => b.type === 'quai')
  return (
    <div className="flex flex-wrap items-end justify-center gap-2">
      <nav aria-label="Actions" className="verre flex items-center gap-0.5 rounded-full p-1.5 sm:gap-1.5">
        <Onglet image="marteau" nom="Construire" guide="construire" onClick={() => nav('/construire')} />
        <Onglet image="caisse" nom="Réserve" guide="stock" onClick={() => nav('/reserve')} />
        {quai && <Onglet image="calepin" nom="Commandes" n={prets} guide="commandes" onClick={() => nav('/commandes')} dit={prets ? `Commandes, ${prets} à livrer` : 'Commandes'} />}
        <Bouton variante="principal" icone="drapeau" data-guide="piller" className="min-h-[54px]! px-3.5! text-[16px] sm:px-6! sm:text-[18px]" onClick={() => nav('/piller')}>Piller</Bouton>
      </nav>
      {nb > 0 && <button type="button" onClick={toutPrendre} data-son="autre" aria-label={`Tout ramasser, ${nb} bâtiment${nb > 1 ? 's' : ''}`} className="verre-fort relative grid size-[66px] place-items-center rounded-full text-accent-texte max-sm:order-first max-sm:ml-auto sm:absolute sm:right-0 sm:bottom-0"><Icone nom="panier" taille={32} /><Pastille n={nb} /></button>}
    </div>
  )
}
