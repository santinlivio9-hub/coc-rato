import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import type { TypeBatiment } from '../catalogue/batiments.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { DIT_ENTRER, DIT_FERMER, ETAPES, type Etape } from '../catalogue/tuto.ts'
import { importer } from '../db/base.ts'
import { etapeFaite, etapeTuto, suivreTuto } from '../domaine/tuto.ts'
import type { Partie } from '../domaine/types.ts'
import { importerPartie, lire, poser, usePartie } from '../etat/jeu.ts'
import { changerMode, LIBRE, useMode, type Mode } from '../etat/mode.ts'
import { debout } from '../rendu/ecran.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton } from '../ui/base.tsx'
import { calme } from '../ui/objets.ts'
import { jouer } from '../ui/son.ts'
import { repere } from './repere.ts'

/** Ce qu'il faut toucher maintenant : un bâtiment du terrain, un bouton (`defaut` si le premier n'est pas affiché), ou rien. `libre` : le reste de l'écran répond aussi. */
interface Cible { sol?: TypeBatiment; sel?: string; defaut?: string; dit: string; libre?: boolean }
const guide = (n: string) => `[data-guide=${n}]`, repereDe = (n: string) => `dialog[open] [data-tuto=${n}], .dessus [data-tuto=${n}]`

function cibler(p: Partie, e: Etape, chemin: string, m: Mode): Cible {
  const d = e.dit, bat = (t: TypeBatiment) => p.batiments.find((b) => b.type === t), chez = (t: TypeBatiment) => chemin === `/batiment/${bat(t)?.id}`
  // Un bâtiment du terrain : on le touche, et s'il n'est que choisi, son bouton l'ouvre.
  const entrer = (t: TypeBatiment): Cible => { const b = bat(t); return chemin !== '/' ? { sel: repereDe('fermer'), dit: DIT_FERMER } : m.m === 'libre' && b && m.choisi === b.id ? { sel: repereDe('entrer'), dit: DIT_ENTRER } : { sol: t, dit: d.ici } }
  if (e.id === 'fabriquer' && chez('bar')) {
    const f = bat('bar')!.file ?? []
    return !f.length ? { sel: repereDe('fabriquer'), dit: d.lancer! } : f.some((x) => x.fin <= p.t) ? { sel: repereDe('ramasser'), dit: d.ramasser! } : { sel: repereDe('finir'), dit: d.finir! }
  }
  if (e.id === 'fabriquer') return entrer('bar')
  if (e.id === 'vendre') return chez('boutique') ? { sel: repereDe('garnir'), dit: d.garnir! } : entrer('boutique')
  if (e.id === 'construire') {
    if (m.m === 'pose') return { sel: repereDe('poser'), dit: d.poser!, libre: true }
    if (chemin === '/construire') return { sel: 'dialog[open] [data-type=scierie]', defaut: 'dialog[open] [data-rayon=produire]', dit: d.choisir! }
  }
  if (e.id === 'cadeau' && chemin === '/jour') return { sel: repereDe('cadeau'), dit: d.prendre! }
  if (chemin !== '/') return { sel: repereDe('fermer'), dit: DIT_FERMER }
  switch (e.id) {
    case 'recolte': return { sol: 'champ', dit: d.ici }
    case 'paie': case 'paie2': case 'paie3': return { sel: repereDe('paie'), dit: d.ici }
    case 'construire': return { sel: guide('construire'), dit: d.ici }
    case 'ouvriers': return { sel: repereDe('ouvriers'), dit: d.ici }
    case 'cadeau': return { sel: guide('cadeaux'), dit: d.ici }
    case 'commerce': case 'piller': return { sel: guide(e.id), dit: d.ici }
    case 'fin': return { sel: repereDe('mission'), dit: d.ici }
    default: return { dit: d.ici }
  }
}
interface Rect { x: number; y: number; l: number; h: number }
function surTerrain(t: TypeBatiment): Rect | null {
  const T = repere.terrain, b = lire().batiments.find((e) => e.type === t), haut = b && T?.hautDe(b.id)
  if (!T || !b || !haut) return null
  const n = BATIMENTS[t].taille, [cx, cy] = T.vue.ecran(b.x + n / 2, 0, b.y + n / 2), l = Math.max(64, n * T.vue.zoom * 1.15), y = Math.min(haut[1] - 40, cy - 40)
  return { x: cx - l / 2, y, l, h: cy + n * T.vue.zoom * 0.32 - y }
}
function surBouton(sel: string, defaut?: string): (Rect & { el: HTMLElement }) | null {
  const el = document.querySelector<HTMLElement>(sel) ?? (defaut ? document.querySelector<HTMLElement>(defaut) : null), r = el?.getBoundingClientRect()
  return el && r && r.width ? { x: r.left - 5, y: r.top - 5, l: r.width + 10, h: r.height + 12, el } : null
}
const dansRect = (r: Rect | DOMRect | null, x: number, y: number) => !!r && x >= r.x && y >= r.y && x <= r.x + ('l' in r ? r.l : r.width) && y <= r.y + ('h' in r ? r.h : r.height)
/** Où mettre la phrase : à côté de ce qu'on montre, jamais dessus. */
function placer(r: Rect | null, l: number, h: number): [number, number] {
  const s = getComputedStyle(document.querySelector('.tuto-mesure')!), g = parseFloat(s.paddingLeft) + 8, d = innerWidth - parseFloat(s.paddingRight) - 8, haut = parseFloat(s.paddingTop) + 8, bas = innerHeight - parseFloat(s.paddingBottom) - 8
  if (!r) return [(innerWidth - l) / 2, (innerHeight - h) / 2]
  const x = Math.min(d - l, Math.max(g, r.x + r.l / 2 - l / 2)), y = Math.min(bas - h, Math.max(haut, r.y + r.h / 2 - h / 2))
  const choix: [number, number, boolean][] = [[x, r.y + r.h + 14, r.y + r.h + 14 + h <= bas], [x, r.y - h - 14, r.y - h - 14 >= haut], [r.x + r.l + 14, y, r.x + r.l + 14 + l <= d], [r.x - l - 14, y, r.x - l - 14 >= g]]
  const c = choix.find((e) => e[2])
  return c ? [c[0], c[1]] : [d - l, haut]
}

/** Le tutoriel du premier lancement. Tout le reste de l'écran attend : on ne peut toucher que ce qui est montré. */
export function Tuto() {
  const p = usePartie(), e = etapeTuto(p)
  return e ? <Guide key={e.id} p={p} e={e} /> : null
}
function Guide({ p, e }: { p: Partie; e: Etape }) {
  const { pathname } = useLocation(), m = useMode(), c = cibler(p, e, pathname, m), dit = pathname === '/' ? e.bouton : undefined, cle = `${c.sol ?? ''}${c.sel ?? ''}`
  const calque = useRef<HTMLDivElement>(null), trou = useRef<HTMLDivElement>(null), bulle = useRef<HTMLDivElement>(null), fichier = useRef<HTMLInputElement>(null), cible = useRef(c), rect = useRef<Rect | null>(null), [bloque, setBloque] = useState('')
  useEffect(() => { cible.current = c })
  const suivre = () => { jouer('valide'); poser(suivreTuto(lire())) }
  const fait = etapeFaite(p, e)
  // Laisse voir ce qui vient de se passer avant de demander la suite.
  useEffect(() => { if (!fait) return; const t = setTimeout(() => poser(suivreTuto(lire())), calme() ? 0 : 500); return () => clearTimeout(t) }, [fait])
  // Jamais coincé : si ce qu'il faut toucher n'existe pas ou refuse, l'étape peut se passer.
  useEffect(() => {
    setBloque('')
    if (dit) return
    const t0 = performance.now(), i = setInterval(() => { const q = cible.current, b = q.sel ? surBouton(q.sel, q.defaut) : null, mort = q.sel ? !b || (b.el as HTMLButtonElement).disabled : q.sol ? !surTerrain(q.sol) : false; if (performance.now() - t0 > (mort ? 5000 : 45_000)) { setBloque(cle); clearInterval(i) } }, 500)
    return () => clearInterval(i)
  }, [cle, dit])
  // Un bâtiment resté choisi cacherait les boutons du village.
  const choisi = m.m === 'libre' ? m.choisi : null, voulu = c.sol ?? (c.sel === repereDe('entrer') ? choisi : null)
  useEffect(() => { if (choisi && !voulu) changerMode(LIBRE) }, [choisi, voulu])
  // On amène sous les yeux le bâtiment ou la carte dont on parle.
  useEffect(() => {
    if (!c.sol) return
    const T = repere.terrain, b = lire().batiments.find((x) => x.type === c.sol)
    if (T && b) { const n = BATIMENTS[b.type].taille / 2; T.viser(b.x + n, b.y + n, Math.max(T.vue.zoom, 30)) }
  }, [cle, c.sol])

  useEffect(() => {
    let f = 0, sommet: Element | null | undefined, vu = ''
    const boucle = () => {
      f = requestAnimationFrame(boucle)
      const C = calque.current, T = trou.current, B = bulle.current
      if (!C || !T || !B) return
      // Le bilan d'une absence passe avant ; le téléphone debout aussi.
      const d = [...document.querySelectorAll('dialog[open]')].at(-1) ?? null, attend = !!d?.classList.contains('fin') || debout()
      C.style.visibility = attend ? 'hidden' : ''
      if (attend) { rect.current = null; return }
      // Toujours au-dessus de la dernière fenêtre ouverte.
      if (d !== sommet || !C.matches(':popover-open')) { sommet = d; if (C.matches(':popover-open')) C.hidePopover(); C.showPopover() }
      const q = cible.current, b = q.sel ? surBouton(q.sel, q.defaut) : null, r = q.sol ? surTerrain(q.sol) : b
      if (b && (b.y < 0 || b.y + b.h > innerHeight - 8)) b.el.scrollIntoView({ block: 'center' })
      rect.current = r
      const [x, y] = placer(r, B.offsetWidth, B.offsetHeight), k = [r?.x, r?.y, r?.l, r?.h, x, y].map((v) => Math.round(v ?? -1)).join()
      // Visible seulement une fois à sa place : sinon elle passe par le coin, et un doigt rapide tombe à côté.
      if (k === vu) { B.style.visibility = B.style.transition = ''; return }
      vu = k
      T.className = `tuto-trou ${r ? '' : 'tuto-vide'} ${q.libre ? 'tuto-libre' : ''}`
      Object.assign(T.style, r ? { transform: `translate(${r.x}px,${r.y}px)`, width: `${r.l}px`, height: `${r.h}px` } : { transform: 'translate(-20px,-20px)', width: '0px', height: '0px' })
      B.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
    }
    f = requestAnimationFrame(boucle)
    /* Une fenêtre ouverte rend tout le reste muet, ce calque compris : les doigts se trient donc ici, avant tout le monde. */
    const trier = (ev: Event) => {
      const C = calque.current, q = cible.current
      if (!C || C.style.visibility === 'hidden') return
      const t = ev as MouseEvent & Partial<TouchEvent>, d = t.touches?.[0] ?? t, x = d.clientX, y = d.clientY, clic = ev.type === 'click'
      if (clic && t.detail === 0 && !x && !y) return
      const b = [...C.querySelectorAll<HTMLElement>('button')].find((el) => dansRect(el.getBoundingClientRect(), x, y))
      if (b) { if (document.querySelector('dialog[open]')) { ev.stopPropagation(); if (clic) { ev.preventDefault(); b.click() } } return }
      // La place du bouton maintenant, pas celle de la dernière image : sur un téléphone lent, il a pu bouger depuis.
      if (q.libre || (!dit && (dansRect(rect.current, x, y) || (q.sel && dansRect(surBouton(q.sel, q.defaut), x, y))))) return
      ev.stopPropagation()
      if (clic) { ev.preventDefault(); const T = trou.current!; T.classList.remove('tuto-insiste'); void T.offsetWidth; T.classList.add('tuto-insiste') }
    }
    const l = ['pointerdown', 'mousedown', 'touchstart', 'click', 'contextmenu'] as const
    l.forEach((n) => addEventListener(n, trier, true))
    return () => { cancelAnimationFrame(f); l.forEach((n) => removeEventListener(n, trier, true)) }
  }, [dit])
  const reprendre = async (f: File | undefined) => { const q = f && importer(await f.text()); if (q) { await importerPartie(q); annoncer('Partie importée.') } else if (f) { annoncer('Ce fichier n’est pas une sauvegarde de Rato Fort.'); jouer('refus') } }
  return (
    <div ref={calque} popover="manual" className="tuto" role="dialog" aria-label={`Tutoriel, étape ${p.tuto + 1} sur ${ETAPES.length}`}>
      <div className="tuto-mesure absolute" style={{ padding: 'var(--sh) var(--sd) var(--sb) var(--sg)' }} />
      <div ref={trou} className="tuto-trou" />
      {!fait && <div ref={bulle} className="tuto-bulle" style={{ visibility: 'hidden', transition: 'none' }}>
        <img src={`${import.meta.env.BASE_URL}images/${e.qui}-tete.webp`} alt="" className="size-11 shrink-0 object-contain" />
        <div className="min-w-0"><b className="block text-[12px]">{e.qui === 'livio' ? 'Livio' : 'Rato'}<span className="tab font-semibold opacity-70"> · {p.tuto + 1}/{ETAPES.length}</span></b><p role="status">{c.dit}</p>
          {(dit || bloque === cle) && <div className="mt-1.5 flex flex-wrap gap-2">
            {dit ? <Bouton variante="principal" className="min-h-8!" onClick={suivre}>{dit}</Bouton> : <Bouton variante="principal" className="min-h-8!" onClick={suivre}>Passer cette étape</Bouton>}
            {e.id === 'bienvenue' && !p.missions.length && <><button type="button" className="cible rounded-[10px] px-2 text-[12.5px] font-semibold underline" onClick={() => fichier.current?.click()}>J’ai une sauvegarde</button><input ref={fichier} type="file" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde à reprendre" onChange={(ev) => { void reprendre(ev.target.files?.[0]); ev.target.value = '' }} /></>}
          </div>}
        </div>
      </div>}
    </div>
  )
}
