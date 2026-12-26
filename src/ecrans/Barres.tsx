import { useNavigate } from 'react-router'
import { seuil, titre } from '../catalogue/jour.ts'
import { niveauFort, points } from '../domaine/jour.ts'
import { ouvriers, ouvriersLibres } from '../domaine/partie.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { village } from '../domaine/village.ts'
import { BoutonIcone, Compteur, Jauge, Objet } from '../ui/base.tsx'
import { Icone, type NomIcone } from '../ui/icones.tsx'
import { Pastille } from '../ui/Panneau.tsx'
import { aPrendre, entree, RUBRIQUES } from '../ui/rubriques.ts'

export const visage = (bonheur: number): { icone: NomIcone; dit: string; ton: string } => (bonheur >= 70 ? { icone: 'joie', dit: 'content', ton: 'text-vert' } : bonheur >= 45 ? { icone: 'bof', dit: 'ça va', ton: 'text-or' } : { icone: 'triste', dit: 'grognon', ton: 'text-alerte' })
const PILULE = 'verre-fort flex h-[34px] items-center rounded-full', DEDANS = 'cible flex h-[34px] items-center rounded-full', Trait = () => <span aria-hidden="true" className="h-5 w-px bg-trait" />

/** En haut à droite : ce qu'on possède, et les réglages. */
export function Bourse({ p }: { p: Partie }) {
  const nav = useNavigate(), v = village(p), f = visage(v.bonheur)
  return (
    <div className={`${PILULE} px-1`}>
      <button type="button" className={`${DEDANS} gap-2.5 pr-2.5 pl-1.5`} onClick={() => nav('/comptes')} aria-label={`${nombre(p.pieces)} pièces, ${nombre(p.medailles)} médailles. Voir les comptes`}>
        <span data-compteur="pieces" className="flex items-center gap-1"><Objet quoi="pieces" taille={19} /><Compteur n={p.pieces} /></span>
        <span data-compteur="medailles" className="flex items-center gap-0.5"><Objet quoi="medailles" taille={19} /><Compteur n={p.medailles} /></span>
      </button>
      <Trait />
      <button type="button" className={`${DEDANS} gap-1 px-2`} onClick={() => nav('/habitants')} aria-label={`${v.habitants} habitants, humeur : ${f.dit}, bonheur ${v.bonheur} sur 100`}>
        <Icone nom={f.icone} taille={18} className={f.ton} /><span className="chiffres">{v.habitants}</span>
      </button>
    </div>
  )
}
export const Reglage = () => { const nav = useNavigate(); return <BoutonIcone icone="roue" nom="Réglages" className="verre-fort size-[34px]! rounded-full!" onClick={() => nav('/reglages')} /> }
/** En haut à gauche : ton niveau, et qui travaille. */
export function Etat({ p }: { p: Partie }) {
  const nav = useNavigate(), n = niveauFort(p), x = points(p), part = (x - seuil(n)) / (seuil(n + 1) - seuil(n)), libres = ouvriersLibres(p), prochain = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin)[0]
  return (
    <div className={`${PILULE} pr-1 pl-0.5`}>
      <button type="button" onClick={() => nav('/jour?vue=carriere')} className={`${DEDANS} gap-1.5 pr-2.5`} aria-label={`Carrière : niveau ${n}, ${titre(n)}`}>
        <span className="relative grid size-[30px] place-items-center"><Objet quoi="etoile" taille={28} /><b className="chiffres absolute text-[11px] text-[#4a2400]">{n}</b></span>
        <span className="w-[66px] text-left"><span className="block truncate text-[11.5px] leading-tight font-bold">{titre(n)}</span><Jauge part={part} className="mt-0.5 h-[5px]!" /></span>
      </button>
      <Trait />
      <button type="button" data-tuto="ouvriers" onClick={() => nav('/chantiers')} className={`${DEDANS} gap-1.5 px-2`} aria-label={`Ouvriers libres : ${libres} sur ${ouvriers(p)}${prochain ? `. Prochaine fin dans ${duree(prochain.chantier!.fin - p.t)}` : ''}`}>
        <Objet quoi="casque" taille={19} /><span className="chiffres">{libres}/{ouvriers(p)}</span>
        {prochain && <span className="tab text-[11.5px] font-semibold text-encre-2">{duree(prochain.chantier!.fin - p.t)}</span>}
      </button>
    </div>
  )
}
/** Les rubriques du jeu, dans le même ordre que la colonne des menus. Piller tombe sous le pouce gauche, construire sous le droit. */
export function Barre({ p, nb, toutPrendre }: { p: Partie; nb: number; toutPrendre: () => void }) {
  const nav = useNavigate()
  const bout = (id: string) => {
    const r = RUBRIQUES.find((e) => e.id === id)!, n = aPrendre(p, r), gros = id === 'piller' || id === 'construire'
    return (
      <button key={id} type="button" data-guide={id} {...(id === 'commerce' && { 'data-compteur': 'reserve' })} aria-label={n ? `${r.nom}, ${n} à prendre` : r.nom} onClick={() => nav(entree(p, r))}
        className={`${id === 'piller' ? 'touche-accent' : 'touche'} relative grid place-items-center content-center gap-px rounded-[13px] leading-tight font-bold ${gros ? 'h-[54px] w-[74px] text-[12px]' : 'h-[48px] w-[62px] text-[11px]'}`}>
        <Objet quoi={r.image} taille={gros ? 26 : 23} />{r.nom}<Pastille n={n} className="-top-1.5 -right-1" />
      </button>
    )
  }
  return (
    <div className="flex items-end justify-between gap-2">
      <nav aria-label="Dehors" className="flex items-end gap-2">{bout('piller')}{bout('cadeaux')}</nav>
      <nav aria-label="Village" className="relative flex items-end gap-2">
        {bout('habitants')}{bout('commerce')}{bout('construire')}
        {nb > 0 && <button type="button" onClick={toutPrendre} data-son="autre" aria-label={`Tout ramasser, ${nb} bâtiment${nb > 1 ? 's' : ''}`} className="verre-fort absolute right-0 bottom-[66px] flex h-[40px] items-center gap-1.5 rounded-full px-3 text-[12px] font-bold text-accent-texte"><Icone nom="panier" taille={18} />Tout ramasser</button>}
      </nav>
    </div>
  )
}
