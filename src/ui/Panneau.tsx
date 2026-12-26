import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { usePartie } from '../etat/jeu.ts'
import { BoutonIcone, Objet, Onglets } from './base.tsx'
import { aPrendre, entree, RUBRIQUES, situer } from './rubriques.ts'

export const Pastille = ({ n, className = '' }: { n: number; className?: string }) => (n > 0 ? <span aria-hidden="true" className={`plein pastille ${className}`}>{n > 99 ? '99' : n}</span> : null)
/** Quand la dernière fenêtre s'est fermée : on passe d'une page à l'autre sans que tout clignote. */
let ferme = -1e9

/**
 * La fenêtre des menus. L'adresse dit où l'on est : la colonne de gauche montre les rubriques, les onglets du haut leurs pages.
 * Une fiche ouverte depuis le village (un bâtiment) s'affiche seule, avec son titre.
 */
export function Panneau({ titre, children, pied, droite, rayons, onFermer }: { titre: string; children: ReactNode; pied?: ReactNode; /** À côté de la croix. */ droite?: ReactNode; /** Choix propres à la page, sous les onglets. */ rayons?: ReactNode; onFermer?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), nav = useNavigate(), p = usePartie(), { pathname, search } = useLocation(), la = onFermer ? null : situer(pathname, search)
  const fermer = onFermer ?? (() => nav('/', { replace: true })), aller = (v: string) => nav(v, { replace: v !== '/garde-robe' })
  useEffect(() => { const d = ref.current; if (d && !d.open) { if (performance.now() - ferme > 120) d.classList.add('panneau-arrive'); d.showModal(); d.focus() } return () => { ferme = performance.now(); d?.close() } }, [])
  const pages = la?.r.pages.filter((e) => e.si?.(p) ?? true)
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fermer() }} className={`panneau ${la ? '' : 'panneau-seul'}`}>
      {la && <nav className="rail" aria-label="Rubriques">{RUBRIQUES.map((r) => { const n = aPrendre(p, r); return (
        <button key={r.id} type="button" aria-current={r === la.r || undefined} aria-label={n ? `${r.nom}, ${n} à prendre` : r.nom} onClick={() => aller(entree(p, r))}><Objet quoi={r.image} taille={24} />{r.nom}<Pastille n={n} className="top-0.5 right-2" /></button>
      ) })}</nav>}
      <div className="panneau-tete">
        <h2 id={id} className={pages && pages.length > 1 ? 'sr-only' : 'min-w-0 truncate text-[17px]'}>{titre}</h2>
        <div className="panneau-pages">{la && pages!.length > 1 && <Onglets nom={la.r.nom} valeur={la.page.vers} onChange={(v) => { const e = pages!.find((q) => q.vers === v)!; if (e.faire) { e.faire(); nav('/', { replace: true }) } else aller(v) }}
          options={pages!.map((e) => { const n = e.n?.(p) ?? 0; return { v: e.vers, nom: <>{e.nom}{n > 0 && <span className="ml-1.5 inline-grid min-w-[18px] place-items-center rounded-full bg-encre px-1 text-[11px] leading-[18px] text-fond">{n}<span className="sr-only"> à prendre</span></span>}</> } })} />}</div>
        {droite}
        <BoutonIcone icone="croix" nom="Fermer" data-tuto="fermer" onClick={fermer} />
      </div>
      {rayons && <div className="panneau-rayons">{rayons}</div>}
      <div className="panneau-corps">{children}</div>
      {pied && <div className="panneau-pied">{pied}</div>}
    </dialog>
  )
}
