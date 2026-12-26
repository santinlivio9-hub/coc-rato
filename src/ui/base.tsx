import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { COLONNES, PLANCHE } from '../rendu/images.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import type { Ressource } from '../catalogue/economie.ts'
import { nombre } from '../domaine/temps.ts'
import { Icone, type NomIcone } from './icones.tsx'

type Variante = 'principal' | 'second' | 'discret' | 'danger'
const STYLES: Record<Variante, string> = {
  principal: 'touche-accent font-bold', second: 'touche text-encre font-semibold', discret: 'text-encre font-semibold active:bg-surface', danger: 'touche text-alerte font-semibold',
}
export function Bouton({ variante = 'second', icone, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icone?: NomIcone }) {
  return (
    <button type="button" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-center leading-tight ${STYLES[variante]} ${className}`} {...p}>
      {icone && <Icone nom={icone} taille={22} />}
      {children}
    </button>
  )
}
export function BoutonIcone({ icone, nom, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icone: NomIcone; nom: string }) {
  return <button type="button" aria-label={nom} className={`touche grid size-12 shrink-0 place-items-center rounded-full ${className}`} {...p}><Icone nom={icone} /></button>
}

/** Panneau posé sur le terrain : à droite en paysage, en bas en portrait. On le referme d'un appui à côté, par la croix ou par Retour. */
export function Panneau({ titre, children, pied, large, droite, onFermer }: { titre: string; children: ReactNode; pied?: ReactNode; large?: boolean; droite?: ReactNode; onFermer?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), nav = useNavigate()
  const fermer = onFermer ?? (() => nav('/', { replace: true }))
  useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.focus() } return () => d?.close() }, [])
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fermer() }} onClick={(e) => { if (e.target === ref.current) fermer() }} className={`panneau ${large ? 'panneau-large' : ''}`}>
      <div className="flex items-center gap-2 pt-3 pr-3 pb-2 pl-5">
        <h2 id={id} className="min-w-0 flex-1 text-[22px]">{titre}</h2>
        {droite}
        <BoutonIcone icone="croix" nom="Fermer" onClick={fermer} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {pied && <div className="flex gap-2 border-t border-trait px-4 py-3">{pied}</div>}
    </dialog>
  )
}

export const ICONE_RESSOURCE: Record<Ressource | 'medailles', NomIcone> = { fonte: 'disque', proteines: 'shaker', medailles: 'medaille' }
export const TON_RESSOURCE: Record<Ressource | 'medailles', string> = { fonte: 'text-orange', proteines: 'text-vert', medailles: 'text-or' }
export const NOM_RESSOURCE: Record<Ressource | 'medailles', string> = { fonte: 'fonte', proteines: 'protéines', medailles: 'médailles' }
/** Prix, avec son icône. `manque` : il n'y en a pas assez, dit aussi par le texte. */
export function Prix({ r, n, manque, neutre, gratuit, taille = 18 }: { gratuit?: boolean; r: Ressource | 'medailles'; n: number; manque?: boolean; neutre?: boolean; taille?: number }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap ${manque && !neutre ? 'text-alerte' : ''}`}>
      <Icone nom={ICONE_RESSOURCE[r]} taille={taille} className={`shrink-0 ${neutre ? '' : TON_RESSOURCE[r]}`} />
      <span className="chiffres">{n || !gratuit ? nombre(n) : 'Gratuit'}</span>
      <span className="sr-only">{n || !gratuit ? NOM_RESSOURCE[r] : ''}{manque ? ', pas assez' : ''}</span>
    </span>
  )
}

/** Image d'un bâtiment à un niveau. */
export function Vignette({ type, niveau = 1, taille = 64, className = '' }: { type: string; niveau?: number; taille?: number; className?: string }) {
  const n = type in BATIMENTS ? BATIMENTS[type as keyof typeof BATIMENTS].cout.length : type === 'canape-geant' ? 6 : 1, k = Math.min(n, Math.max(1, niveau)) - 1
  return <span aria-hidden="true" className={`block shrink-0 ${className}`} style={{ width: taille, height: taille, backgroundImage: `url(${import.meta.env.BASE_URL}vignettes/${type}.webp)`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${n > 1 ? (k * 100) / (n - 1) : 0}% 0` }} />
}
/** Portrait d'un équipier ou d'un héros, pris dans sa planche ; les troupes de La Flemme ont leur image. */
export function Portrait({ type, taille = 64, buste, className = '' }: { type: string; taille?: number; buste?: boolean; className?: string }) {
  if (['canape', 'couette', 'reveil'].includes(type)) return <Vignette type={type} taille={taille} className={className} />
  const h = buste ? taille * 1.75 : taille, l = (h * PLANCHE.l) / PLANCHE.h, c = PLANCHE.marche + PLANCHE.coup
  return (
    <span aria-hidden="true" className={`block shrink-0 overflow-hidden ${className}`} style={{ width: taille, height: taille }}>
      <span className="block" style={{ width: l, height: h, marginLeft: (taille - l) / 2, marginTop: buste ? -h * 0.1 : 0, backgroundImage: `url(${import.meta.env.BASE_URL}planches/${type}.webp)`, backgroundSize: `${COLONNES * l}px ${PLANCHE.directions * h}px`, backgroundPosition: `${-c * l}px 0` }} />
    </span>
  )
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
