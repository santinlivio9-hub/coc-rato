import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { BIENS } from '../catalogue/biens.ts'
import { NIVEAU_MAX } from '../catalogue/economie.ts'
import { nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { usePortrait } from '../etat/garde.ts'
import { enStock } from '../domaine/village.ts'
import type { Dessin, Image } from '../rendu/images.ts'
import { Icone, type NomIcone } from './icones.tsx'
import { calme, styleObjet } from './objets.ts'

type Variante = 'principal' | 'second' | 'discret' | 'danger'
const STYLES: Record<Variante, string> = {
  principal: 'touche-accent font-bold', second: 'touche text-encre font-semibold', discret: 'text-encre font-semibold active:bg-surface', danger: 'touche text-alerte font-semibold',
}
export function Bouton({ variante = 'second', icone, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icone?: NomIcone }) {
  return (
    <button type="button" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[18px] px-5 text-center leading-tight ${STYLES[variante]} ${className}`} {...p}>
      {icone && <Icone nom={icone} taille={22} />}
      {children}
    </button>
  )
}
export function BoutonIcone({ icone, nom, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icone: NomIcone; nom: string }) {
  return <button type="button" aria-label={nom} className={`touche grid size-12 shrink-0 place-items-center rounded-[16px] ${className}`} {...p}><Icone nom={icone} /></button>
}

/** Panneau posé sur le terrain : à droite, ou à gauche. On le referme d'un appui à côté, par la croix ou par Retour. */
export function Panneau({ titre, children, pied, large, gauche, plein, droite, onglets, onFermer }: { /** Glisse depuis la gauche. */ gauche?: boolean; titre: string; children: ReactNode; pied?: ReactNode; large?: boolean; /** Toute la page. */ plein?: boolean; /** Rayons, à côté du titre en paysage et dessous en portrait. */ onglets?: ReactNode; droite?: ReactNode; onFermer?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), nav = useNavigate()
  const fermer = onFermer ?? (() => nav('/', { replace: true }))
  useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.focus() } return () => d?.close() }, [])
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fermer() }} onClick={(e) => { if (e.target === ref.current) fermer() }} className={`panneau ${large ? 'panneau-large' : ''} ${plein ? 'panneau-plein' : ''} ${gauche ? 'panneau-gauche' : ''}`}>
      <div className="panneau-tete flex items-center gap-3 pt-4 pr-4 pb-3 pl-6">
        <h2 id={id} className="min-w-0 text-[25px]">{titre}</h2>
        <div className="panneau-onglets">{onglets}</div>
        {droite}
        <BoutonIcone icone="croix" nom="Fermer" onClick={fermer} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-6 panneau-corps">{children}</div>
      {pied && <div className="panneau-pied flex gap-3 border-t border-trait px-5 pt-3 pb-4">{pied}</div>}
    </dialog>
  )
}

/** Image d'un bien, des pièces ou des médailles. */
export const Objet = ({ quoi, taille = 28, className = '' }: { quoi: Dessin; taille?: number; className?: string }) => <span aria-hidden="true" className={`inline-block shrink-0 bg-no-repeat ${className}`} style={styleObjet(quoi, taille)} />
export const nomDe = (q: Image, n = 2): string => (q === 'pieces' ? (n > 1 ? 'pièces' : 'pièce') : q === 'medailles' ? (n > 1 ? 'médailles' : 'médaille') : q === 'habitants' ? 'habitants' : q === 'caisse' ? (n > 1 ? 'caisses' : 'caisse') : q === 'bobines' ? (n > 1 ? 'bobines' : 'bobine') : q === 'sac1' || q === 'sac2' || q === 'sac3' ? (n > 1 ? 'sacs' : 'sac') : n > 1 ? BIENS[q].plusieurs : BIENS[q].nom.toLowerCase())
/** Une quantité, avec son image. `a` : ce qu'on a ; s'il n'y en a pas assez, les deux nombres se lisent. */
export function Somme({ quoi, n, a, plus, taille = 22, className = '' }: { quoi: Image; n: number; a?: number; plus?: boolean; taille?: number; className?: string }) {
  const court = a !== undefined && a < n
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap ${court ? 'text-alerte' : ''} ${className}`}>
      <Objet quoi={quoi} taille={taille} />
      <span className="chiffres">{court && <>{nombre(a)}/</>}{plus && '+'}{nombre(Math.ceil(n))}</span>
      <span className="sr-only"> {nomDe(quoi, n)}{court ? ', pas assez' : ''}</span>
    </span>
  )
}
/** Prix d'un bâtiment. Ce qui manque se lit en clair. */
export function Cout({ c, p, taille }: { c: { pieces: number; medailles: number; bois: number; fonte: number }; p: Partie; taille?: number }) {
  const l = ([['pieces', c.pieces, p.pieces], ['medailles', c.medailles, p.medailles], ['bois', c.bois, enStock(p, 'bois')], ['fonte', c.fonte, enStock(p, 'fonte')]] as const).filter(([, n]) => n > 0)
  return <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-0.5">{l.length ? l.map(([q, n, a]) => <Somme key={q} quoi={q} n={n} a={a} {...(taille && { taille })} />) : 'Gratuit'}</span>
}
/** Un nombre qui monte ou descend jusqu'à sa nouvelle valeur. */
export function Compteur({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null), vu = useRef(n), [debut] = useState(() => nombre(n))
  useLayoutEffect(() => {
    const e = ref.current!, de = vu.current, t0 = performance.now()
    let f = 0
    vu.current = n
    if (Math.abs(n - de) < 2 || calme()) { e.textContent = nombre(n); return }
    const pas = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 480)); e.textContent = nombre(de + (n - de) * (1 - (1 - k) ** 3)); if (k < 1) f = requestAnimationFrame(pas) }
    f = requestAnimationFrame(pas)
    return () => { cancelAnimationFrame(f); e.textContent = nombre(n) }
  }, [n])
  return <span ref={ref} className="chiffres">{debut}</span>
}

/** Image d'un bâtiment à un niveau. */
export function Vignette({ type, niveau = 1, taille = 64, className = '' }: { type: string; niveau?: number; taille?: number; className?: string }) {
  const n = type in BATIMENTS ? BATIMENTS[type as keyof typeof BATIMENTS].cout.length : type === 'canape-geant' ? NIVEAU_MAX : 1, k = Math.min(n, Math.max(1, niveau)) - 1
  return <span aria-hidden="true" className={`block shrink-0 ${className}`} style={{ width: taille, height: taille, backgroundImage: `url(${import.meta.env.BASE_URL}vignettes/${type}.webp)`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${n > 1 ? (k * 100) / (n - 1) : 0}% 0` }} />
}
/** Portrait d'un équipier, d'un héros ou d'un habitant ; les troupes de La Flemme ont leur image. */
export function Portrait({ type, taille = 64, className = '' }: { type: string; taille?: number; className?: string }) {
  if (['canape', 'couette', 'reveil'].includes(type)) return <Vignette type={type} taille={taille} className={className} />
  return <ImagePortrait type={type} taille={taille} className={className} />
}
function ImagePortrait({ type, taille, className }: { type: string; taille: number; className: string }) {
  const habille = usePortrait(type)
  return <img src={habille ?? `${import.meta.env.BASE_URL}portraits/${type}.webp`} alt="" width={taille} height={taille} className={`block shrink-0 ${className}`} />
}
/** Choix de rayon en haut d'une page. */
export function Onglets<V extends string>({ valeur, options, onChange, nom }: { valeur: V; options: { v: V; nom: ReactNode }[]; onChange: (v: V) => void; nom: string }) {
  const ref = useRef<HTMLDivElement>(null)
  // L'onglet choisi reste à l'écran.
  useEffect(() => { const f = requestAnimationFrame(() => { const d = ref.current, e = d?.querySelector<HTMLElement>('[aria-checked=true]'); if (d && e) d.scrollTo({ left: e.offsetLeft - (d.clientWidth - e.offsetWidth) / 2 }) }); return () => cancelAnimationFrame(f) }, [valeur])
  return <div ref={ref} role="radiogroup" aria-label={nom} className="onglets">{options.map((o) => <button key={o.v} type="button" role="radio" aria-checked={o.v === valeur} onClick={() => onChange(o.v)} className={o.v === valeur ? 'plein' : 'touche'}>{o.nom}</button>)}</div>
}
export const Jauge = ({ part, ton = 'accent', nom, className = '' }: { part: number; ton?: 'accent' | 'vert' | 'alerte'; nom?: string; className?: string }) => (
  <span role={nom ? 'progressbar' : undefined} aria-label={nom} aria-valuenow={nom ? Math.round(part * 100) : undefined} aria-hidden={nom ? undefined : true} className={`jauge ${className}`}>
    <span style={{ width: `${Math.min(1, Math.max(0, part)) * 100}%`, background: ton === 'vert' ? '#38d68d' : ton === 'alerte' ? 'var(--alerte)' : 'linear-gradient(90deg, var(--accent-clair), var(--accent))' }} />
  </span>
)
export const Niveau = ({ n, className = '' }: { n: number; className?: string }) => <span className={`rounded-full bg-surface-3 px-2 py-0.5 text-[13px] font-bold ${className}`}>Niv. {n}</span>
/** Trois disques de fonte : gagnés pleins, manqués vides. */
export const Disques = ({ n, taille = 20 }: { n: number; taille?: number }) => (
  <span role="img" aria-label={`${n} disque${n > 1 ? 's' : ''} sur 3`} className="inline-flex gap-0.5">
    {[1, 2, 3].map((k) => <Icone key={k} nom="disque" taille={taille} className={k <= n ? 'text-or' : 'text-encre-2 opacity-35'} />)}
  </span>
)
export function Segments<V extends string>({ valeur, options, onChange, nom }: { valeur: V; options: { v: V; nom: string }[]; onChange: (v: V) => void; nom: string }) {
  return (
    <div role="radiogroup" aria-label={nom} className="creux flex gap-1 rounded-full bg-surface p-1">
      {options.map((o) => <button key={o.v} type="button" role="radio" aria-checked={o.v === valeur} onClick={() => onChange(o.v)} className={`min-h-12 min-w-0 flex-1 rounded-full px-3 text-[15px] font-semibold ${o.v === valeur ? 'plein' : 'text-encre-2'}`}>{o.nom}</button>)}
    </div>
  )
}
export function Interrupteur({ actif, onChange, titre, detail }: { actif: boolean; onChange: (v: boolean) => void; titre: string; detail?: string }) {
  return (
    <button type="button" role="switch" aria-checked={actif} onClick={() => onChange(!actif)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left">
      <span className="min-w-0 flex-1"><span className="block font-semibold">{titre}</span>{detail && <span className="block text-[15px] text-encre-2">{detail}</span>}</span>
      <span className={`flex h-8 w-[54px] shrink-0 items-center rounded-full px-1 ${actif ? 'plein' : 'creux bg-surface-3'}`}><span className={`grid size-6 place-items-center rounded-full transition-transform duration-200 ${actif ? 'translate-x-[22px] bg-sur-accent text-accent' : 'bg-encre-2'}`}>{actif && <Icone nom="valide" taille={14} strokeWidth={3.4} />}</span></span>
    </button>
  )
}
