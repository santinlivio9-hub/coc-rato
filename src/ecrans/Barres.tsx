import { useNavigate } from 'react-router'
import { pretesALivrer } from '../domaine/commerce.ts'
import { seuil, titre } from '../catalogue/jour.ts'
import { aPrendreAujourdhui, niveauFort, points } from '../domaine/jour.ts'
import { paliersAPrendre } from '../domaine/saison.ts'
import { missionsAPrendre } from '../domaine/missions.ts'
import { ouvriers, ouvriersLibres } from '../domaine/partie.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { village } from '../domaine/village.ts'
import type { Dessin } from '../rendu/images.ts'
import { BoutonIcone, Compteur, Jauge, Objet } from '../ui/base.tsx'
import { Icone, type NomIcone } from '../ui/icones.tsx'

export const visage = (bonheur: number): { icone: NomIcone; dit: string; ton: string } => (bonheur >= 70 ? { icone: 'joie', dit: 'content', ton: 'text-vert' } : bonheur >= 45 ? { icone: 'bof', dit: 'ça va', ton: 'text-or' } : { icone: 'triste', dit: 'grognon', ton: 'text-alerte' })
const Pastille = ({ n }: { n: number }) => (n > 0 ? <span aria-hidden="true" className="plein pointer-events-none absolute -top-1 right-1 grid min-w-6 place-items-center rounded-full px-1 text-[14px] leading-6 font-bold">{n}</span> : null)

/** Pièces, médailles, habitants : ce qu'on regarde tout le temps. */
export function Bourse({ p }: { p: Partie }) {
  const nav = useNavigate(), v = village(p), f = visage(v.bonheur)
  return (
    <div className="verre-fort flex min-h-12 items-center rounded-full pr-1 pl-1.5">
      <button type="button" className="flex min-h-12 items-center gap-3 rounded-full pr-3 pl-1" onClick={() => nav('/comptes')} aria-label={`${nombre(p.pieces)} pièces, ${nombre(p.medailles)} médailles. Voir les comptes`}>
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
/** Niveau de carrière et ouvriers : ce qui avance tout seul. */
export function Etat({ p }: { p: Partie }) {
  const nav = useNavigate(), n = niveauFort(p), x = points(p), part = (x - seuil(n)) / (seuil(n + 1) - seuil(n)), libres = ouvriersLibres(p), prochain = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin)[0]
  return (
    <div className="verre-fort flex min-h-12 items-center rounded-full pl-1">
      <button type="button" onClick={() => nav('/jour?vue=carriere')} className="flex min-h-12 items-center gap-2 rounded-full pr-3" aria-label={`Carrière : niveau ${n}, ${titre(n)}`}>
        <span className="relative grid size-11 place-items-center"><Objet quoi="etoile" taille={44} /><b className="chiffres absolute text-[15px] text-[#4a2400]">{n}</b></span>
        <span className="w-[74px] text-left"><span className="block truncate text-[14px] leading-tight font-bold">{titre(n)}</span><Jauge part={part} className="mt-1" /></span>
      </button>
      <span aria-hidden="true" className="h-7 w-px bg-trait" />
      <button type="button" onClick={() => nav('/chantiers')} className="flex min-h-12 items-center gap-2 rounded-full pr-4 pl-3" aria-label={`Ouvriers libres : ${libres} sur ${ouvriers(p)}${prochain ? `. Prochaine fin dans ${duree(prochain.chantier!.fin - p.t)}` : ''}`}>
        <Objet quoi="casque" taille={28} /><span className="chiffres text-[17px]">{libres}/{ouvriers(p)}</span>
        {prochain && <span className="tab text-[14px] font-semibold text-encre-2">{duree(prochain.chantier!.fin - p.t)}</span>}
      </button>
    </div>
  )
}
export function Coin({ p }: { p: Partie }) {
  const nav = useNavigate(), n = succesAPrendre(p) + missionsAPrendre(p)
  return <span className="relative"><BoutonIcone icone="menu" nom={n ? `Menu, ${n} récompense${n > 1 ? 's' : ''} à prendre` : 'Menu'} className="verre-fort" onClick={() => nav('/menu')} /><Pastille n={n} /></span>
}
const Petit = ({ image, nom, n = 0, guide, onClick, dit }: { image: Dessin; nom: string; n?: number; guide?: string; onClick: () => void; dit?: string }) => (
  <button type="button" data-guide={guide} {...(guide === 'stock' && { 'data-compteur': 'reserve' })} aria-label={dit ?? nom} onClick={onClick} className="touche relative grid h-[62px] w-[80px] place-items-center content-center rounded-[18px] text-[13px] leading-tight font-bold"><Objet quoi={image} taille={34} />{nom}<Pastille n={n} /></button>
)
const Gros = ({ image, nom, guide, onClick, accent }: { image: Dessin; nom: string; guide: string; onClick: () => void; accent?: boolean }) => (
  <button type="button" data-guide={guide} onClick={onClick} className={`${accent ? 'touche-accent' : 'touche'} grid h-[84px] w-[104px] place-items-center content-center rounded-[24px] text-[16px] leading-tight font-extrabold`}><Objet quoi={image} taille={50} />{nom}</button>
)
/** Les deux gros boutons tombent sous les pouces : piller à gauche, construire à droite. */
export function Barre({ p, nb, toutPrendre }: { p: Partie; nb: number; toutPrendre: () => void }) {
  const nav = useNavigate(), prets = pretesALivrer(p), quai = p.batiments.some((b) => b.type === 'quai'), saison = paliersAPrendre(p).length, jour = aPrendreAujourdhui(p) - saison
  return (
    <div className="flex items-end justify-between gap-2">
      <nav aria-label="Sortir" className="flex items-end gap-2.5">
        <Gros accent image="drapeau" nom="Piller" guide="piller" onClick={() => nav('/piller')} />
        {p.missions.length >= 3 && <><Petit image="cadeau" nom="Cadeaux" n={jour} dit={jour ? `Cadeaux, ${jour} à prendre` : 'Cadeaux'} onClick={() => nav('/jour')} /><Petit image="jeton" nom="Saison" n={saison} dit={saison ? `Saison, ${saison} à prendre` : 'Saison'} onClick={() => nav('/jour?vue=saison')} /></>}
      </nav>
      <nav aria-label="Village" className="relative flex items-end gap-2.5">
        {quai && <Petit image="calepin" nom="Commandes" n={prets} guide="commandes" onClick={() => nav('/commandes')} dit={prets ? `Commandes, ${prets} à livrer` : 'Commandes'} />}
        <Petit image="caisse" nom="Réserve" guide="stock" onClick={() => nav('/reserve')} />
        <Gros image="marteau" nom="Construire" guide="construire" onClick={() => nav('/construire')} />
        {nb > 0 && <button type="button" onClick={toutPrendre} data-son="autre" aria-label={`Tout ramasser, ${nb} bâtiment${nb > 1 ? 's' : ''}`} className="verre-fort absolute right-0 bottom-[98px] grid size-[58px] place-items-center rounded-full text-accent-texte"><Icone nom="panier" taille={30} /><Pastille n={nb} /></button>}
      </nav>
    </div>
  )
}
