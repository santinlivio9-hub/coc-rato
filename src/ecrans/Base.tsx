import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { BATIMENTS, estPlein, type TypeBatiment } from '../catalogue/batiments.ts'
import { DEFENSES } from '../catalogue/defenses.ts'
import { TAILLE } from '../catalogue/economie.ts'
import { borner, ligne, libre, occuper, placeLibre, rangee } from '../domaine/grille.ts'
import * as J from '../domaine/partie.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie, Place } from '../domaine/types.ts'
import { agir, lire, poser, usePartie } from '../etat/jeu.ts'
import { aPlacer, changerMode, LIBRE, lireMode, useMode, type Mode } from '../etat/mode.ts'
import { Terrain, type Dessin, type Lieu } from '../rendu/scene.ts'
import { CHOISI, NON, OUI } from '../rendu/sol.ts'
import { Vie } from '../rendu/vie.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, BoutonIcone, ICONE_RESSOURCE, Prix, TON_RESSOURCE } from '../ui/base.tsx'
import { envoler } from '../ui/envol.ts'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'
import { Guide } from './Guide.tsx'

const NEUF = -1
/** Bulle au-dessus d'un producteur dès qu'il y a un quart d'heure à prendre. */
const aPrendre = (p: Partie) => p.batiments.filter((b) => J.producteur(b.type) && J.remplissage(b, p.t) >= 0.025)

/** Ce que le terrain doit montrer, selon la partie et ce que fait le doigt. */
function dessiner(p: Partie, m: Mode): Dessin[] {
  const o = m.m === 'amenager' ? new Map(m.places.map((q) => [q.id, q])) : null
  const l = p.batiments.map((b): Dessin => {
    const q = o?.get(b.id) ?? (m.m === 'pose' && m.id === b.id ? m : b)
    const part = b.chantier ? Math.max(0, 1 - (b.chantier.fin - p.t) / Math.max(1, b.chantier.duree)) : undefined
    const r = b.type === 'depot' ? 'fonte' : b.type === 'frigo' ? 'proteines' : null
    return { id: b.id, type: b.type, niveau: b.niveau, x: q.x, y: q.y, ...(part !== undefined && { part: Math.floor(part * 20) / 20 }), ...(r && { plein: Math.round((Math.min(1, p[r] / J.capacite(p, r))) * 4) }) }
  })
  if (m.m === 'pose' && m.id === undefined) l.push({ id: NEUF, type: m.type, niveau: 1, x: m.x, y: m.y })
  return l
}
const cases = (type: TypeBatiment, x: number, y: number, v: number): [number, number, number][] => { const n = BATIMENTS[type].taille; return Array.from({ length: n * n }, (_, k) => [x + (k % n), y + Math.floor(k / n), v]) }
const autres = (p: Partie, m: Mode, sauf: number[]) => occuper(m.m === 'amenager' ? p.batiments.map((b) => ({ ...b, ...m.places.find((q) => q.id === b.id)! })) : p.batiments, new Set(sauf))
export const placeBonne = (p: Partie, m: Mode): boolean => {
  if (m.m === 'pose') return libre(autres(p, m, m.id === undefined ? [] : [m.id]), m.type, m.x, m.y)
  if (m.m !== 'amenager') return true
  const o = autres(p, m, m.tenu)
  return m.tenu.every((id) => { const q = m.places.find((e) => e.id === id)!; return libre(o, p.batiments.find((b) => b.id === id)!.type, q.x, q.y) })
}

export function Base() {
  const p = usePartie(), mode = useMode(), nav = useNavigate(), { pathname } = useLocation()
  const boite = useRef<HTMLDivElement>(null), terrain = useRef<Terrain | null>(null), vie = useRef<Vie | null>(null), cle = useRef('')
  const aller = useRef(nav)
  useEffect(() => { aller.current = nav })

  useEffect(() => {
    let prise: { dx: number; dy: number } | null = null, murs: { x: number; y: number; avant: [number, number][] } | null = null, depart: Place[] | null = null
    const bat = (id: number | null) => lire().batiments.find((b) => b.id === id)
    const cueillir = (id: number, px: number, py: number) => {
      const b = bat(id)!, r = J.producteur(b.type)!, g = J.recolter(lire(), id)
      if (g.partie === lire()) { annoncer(`Réserve de ${r === 'fonte' ? 'fonte' : 'protéines'} pleine. Dépense, ou agrandis.`); jouer('refus'); return }
      const c = boite.current!.getBoundingClientRect()
      envoler(r, px + c.left, py + c.top); jouer('recolte'); T.animer(id, 'rebond'); poser(g.partie)
    }
    const T = new Terrain(boite.current!, {
      toucher(l) {
        const m = lireMode(), b = bat(l.id)
        if (m.m === 'libre') {
          const u = T.bulleSous(l.px, l.py) ?? (b && aPrendre(lire()).some((e) => e.id === b.id) && m.choisi !== b.id ? b.id : null)
          if (u !== null) { cueillir(u, l.px, l.py); return }
          if (b && m.choisi !== b.id) { jouer('leve'); T.animer(b.id, 'rebond'); changerMode({ m: 'libre', choisi: b.id }) } else if (m.choisi !== null) changerMode(LIBRE)
        } else if (m.m === 'pose') {
          const n = BATIMENTS[m.type].taille, [x, y] = borner(m.type, l.x - n / 2, l.y - n / 2)
          changerMode({ ...m, x, y }); jouer('leve')
        } else if (m.m === 'amenager') changerMode({ ...m, tenu: b ? groupe(m, b.id) : [] })
      },
      long(l) {
        const m = lireMode(), b = bat(l.id)
        if (m.m !== 'libre' || !b) return false
        const q = T.vue.sol(l.px, l.py)
        jouer('leve')
        prise = { dx: q[0] - b.x, dy: q[1] - b.y }
        changerMode({ m: 'pose', type: b.type, id: b.id, x: b.x, y: b.y })
        return true
      },
      saisir(l) {
        const m = lireMode()
        if (m.m === 'pose') {
          const n = BATIMENTS[m.type].taille
          if (l.id !== (m.id ?? NEUF) && (l.x < m.x - 0.5 || l.y < m.y - 0.5 || l.x > m.x + n + 0.5 || l.y > m.y + n + 0.5)) return false
          prise = { dx: l.x - m.x, dy: l.y - m.y }
          return true
        }
        if (m.m === 'murs') {
          const x = Math.floor(l.x), y = Math.floor(l.y)
          if (x < 0 || y < 0 || x >= TAILLE || y >= TAILLE) return false
          murs = { x, y, avant: m.cases }; tracer(l)
          return true
        }
        if (m.m === 'amenager' && l.id !== null) {
          const b = m.places.find((q) => q.id === l.id)!
          prise = { dx: l.x - b.x, dy: l.y - b.y }; depart = m.places
          changerMode({ ...m, tenu: m.tenu.includes(l.id) ? m.tenu : groupe(m, l.id) })
          return true
        }
        return false
      },
      tirer(l) {
        const m = lireMode()
        if (murs) { tracer(l); return }
        if (!prise) return
        if (m.m === 'pose') { const [x, y] = borner(m.type, l.x - prise.dx, l.y - prise.dy); if (x !== m.x || y !== m.y) changerMode({ ...m, x, y }) }
        if (m.m === 'amenager' && depart && l.id !== undefined) {
          const chef = depart.find((q) => q.id === m.tenu[0])!, dx0 = Math.round(l.x - prise.dx - chef.x), dy0 = Math.round(l.y - prise.dy - chef.y), tenus = depart.filter((q) => m.tenu.includes(q.id))
          // Le groupe reste entier au bord du terrain.
          const taille = (id: number) => BATIMENTS[bat(id)!.type].taille
          const dx = Math.min(...tenus.map((q) => TAILLE - taille(q.id) - q.x), Math.max(...tenus.map((q) => -q.x), dx0)), dy = Math.min(...tenus.map((q) => TAILLE - taille(q.id) - q.y), Math.max(...tenus.map((q) => -q.y), dy0))
          changerMode({ ...m, places: depart.map((q) => (m.tenu.includes(q.id) ? { ...q, x: q.x + dx, y: q.y + dy } : q)) })
        }
      },
      lacher(_l, annule) {
        const m = lireMode()
        if (murs && annule && m.m === 'murs') changerMode({ ...m, cases: murs.avant })
        murs = null; prise = null
        if (m.m === 'amenager' && depart) {
          const avant = depart
          depart = null
          if (avant === m.places) return
          if (annule || !placeBonne(lire(), m)) { if (!annule) { annoncer('Place prise : il retourne où il était.'); jouer('refus') } changerMode({ ...m, places: avant }); return }
          jouer('pose')
          for (const id of m.tenu) T.animer(id, 'pose')
          changerMode({ ...m, passe: [...m.passe, avant].slice(-60), futur: [], tenu: [] })
        }
      },
    })
    const groupe = (m: Extract<Mode, { m: 'amenager' }>, id: number): number[] => { const b = bat(id)!; return b.type === 'mur' && m.rangee ? rangee(m.places.map((q) => ({ ...q, type: bat(q.id)!.type })), id).map((q) => q.id) : [id] }
    const tracer = (l: Lieu) => {
      const m = lireMode()
      if (!murs || m.m !== 'murs') return
      const q = lire(), o = occuper(q.batiments), bx = Math.min(TAILLE - 1, Math.max(0, Math.floor(l.x))), by = Math.min(TAILLE - 1, Math.max(0, Math.floor(l.y)))
      const vu = new Set(murs.avant.map(([x, y]) => y * TAILLE + x)), l2 = [...murs.avant], reste = J.permis(q, 'mur') - J.compte(q, 'mur')
      for (const [x, y] of ligne(murs.x, murs.y, bx, by)) if (!vu.has(y * TAILLE + x) && libre(o, 'mur', x, y) && l2.length < reste) l2.push([x, y])
      if (l2.length !== m.cases.length || l2.at(-1)?.join() !== m.cases.at(-1)?.join()) { if (l2.length > m.cases.length) jouer('leve'); changerMode({ ...m, cases: l2 }) }
    }
    terrain.current = T
    vie.current = new Vie(T)
    T.avant = (dt) => { const m = lireMode(); vie.current!.avancer(dt, new Set(m.m === 'pose' && m.id !== undefined ? [m.id] : m.m === 'amenager' ? m.tenu : [])) }
    cle.current = ''
    // Repère pour les essais automatiques : où est un bâtiment à l'écran, et ce que coûte une image.
    ;(window as unknown as { fort?: unknown }).fort = { terrain: T, partie: lire, poser, mode: changerMode }
    return () => { T.liberer(); terrain.current = null; vie.current = null }
  }, [])

  /* Partie et mode, vers le terrain */
  useEffect(() => {
    const T = terrain.current
    if (!T) return
    const l = dessiner(p, mode), k = JSON.stringify(l)
    if (k !== cle.current) { cle.current = k; T.montrer(l) }
    vie.current!.base(p)
    const calme = mode.m === 'libre'
    T.bullesDe(calme ? aPrendre(p).map((b) => ({ id: b.id, genre: J.remplissage(b, p.t) >= 0.995 ? (b.type === 'bar' ? 'plein-proteines' : 'plein') : J.producteur(b.type)! })) : [])
    T.barresDe(p.batiments.filter((b) => b.chantier && b.chantier.duree > 2).map((b) => ({ id: b.id, part: 1 - (b.chantier!.fin - p.t) / b.chantier!.duree, genre: 2 })))
    T.grille(!calme)
    T.reperes.devant(mode.m === 'pose' || mode.m === 'amenager')
    if (mode.m === 'libre') {
      const b = p.batiments.find((e) => e.id === mode.choisi), d = b && DEFENSES[b.type]
      T.soulever(b?.id ?? null)
      T.reperes.montrer(b ? cases(b.type, b.x, b.y, CHOISI) : [])
      T.reperes.cercles(b && d ? [[b.x + 0.5 * BATIMENTS[b.type].taille, b.y + 0.5 * BATIMENTS[b.type].taille, d.portee, 0], ...(d.aveugle ? [[b.x + 0.5 * BATIMENTS[b.type].taille, b.y + 0.5 * BATIMENTS[b.type].taille, d.aveugle, 3] as [number, number, number, number]] : [])] : [])
    } else if (mode.m === 'pose') {
      const d = DEFENSES[mode.type], n = BATIMENTS[mode.type].taille / 2
      T.soulever(mode.id ?? NEUF)
      T.reperes.montrer(cases(mode.type, mode.x, mode.y, placeBonne(p, mode) ? OUI : NON))
      T.reperes.cercles(d ? [[mode.x + n, mode.y + n, d.portee, 0]] : [])
    } else if (mode.m === 'murs') { T.soulever(null); T.reperes.cercles([]); T.reperes.montrer(mode.cases.map(([x, y]) => [x, y, OUI])) }
    else {
      const bon = placeBonne(p, mode) ? OUI : NON
      T.soulever(mode.tenu[0] ?? null); T.reperes.cercles([])
      T.reperes.montrer(mode.tenu.flatMap((id) => { const q = mode.places.find((e) => e.id === id)!; return cases(p.batiments.find((b) => b.id === id)!.type, q.x, q.y, bon) }))
    }
    T.salir()
  }, [p, mode])

  /* Bâtiment choisi dans la liste : il attend au milieu de l'écran, sur une place libre. */
  useEffect(() => {
    const T = terrain.current, type = aPlacer.type
    if (!T || !type || pathname !== '/') return
    aPlacer.type = null
    if (type === 'mur') { changerMode({ m: 'murs', cases: [] }); return }
    const n = BATIMENTS[type].taille, l = placeLibre(occuper(lire().batiments), type, T.vue.cible.x - n / 2, T.vue.cible.z - n / 2)
    if (!l) { annoncer('Plus de place : déplace un bâtiment.'); return }
    changerMode({ m: 'pose', type, x: l[0], y: l[1] })
    if (T.vue.zoom < 24) T.viser(l[0] + n / 2, l[1] + n / 2, 30)
  }, [pathname])
  useEffect(() => () => changerMode(LIBRE), [])

  const toutPrendre = () => {
    const q = lire(), g = J.recolter(q)
    if (g.partie === q) { annoncer('Tes réserves sont pleines. Dépense, ou agrandis.'); jouer('refus'); return }
    const c = boite.current!.getBoundingClientRect()
    for (const b of aPrendre(q)) { const h = terrain.current?.hautDe(b.id); if (h) envoler(J.producteur(b.type)!, h[0] + c.left, h[1] + c.top, 5); terrain.current?.animer(b.id, 'rebond') }
    jouer('recolte'); poser(g.partie)
    annoncer([g.fonte && `+${nombre(g.fonte)} fonte`, g.proteines && `+${nombre(g.proteines)} protéines`].filter(Boolean).join(', '))
  }
  const fait = (id: number | undefined) => { const i = id ?? lire().batiments.at(-1)!.id; requestAnimationFrame(() => { const T = terrain.current, b = lire().batiments.find((e) => e.id === i); if (!T || !b) return; const n = BATIMENTS[b.type].taille / 2; T.animer(i, 'pose'); T.fumee(b.x + n, 0.1, b.y + n, 8 * n, '#cdbfb2', 0.6 * n) }) }

  return (
    <div className="ecran">
      <h1 className="sr-only">Ta base</h1>
      <div ref={boite} className="absolute inset-0" />
      <div className="dessus">
        <div className="flex flex-wrap items-start justify-between gap-2"><Ressources p={p} />{mode.m === 'libre' && <Coin p={p} />}</div>
        <div />
        {mode.m === 'libre' ? (mode.choisi === null
          ? <div className="grid justify-items-center gap-2"><Guide /><div className="flex items-end gap-2">{aPrendre(p).length > 1 && <BoutonIcone icone="panier" nom="Tout récolter" className="verre-fort size-14! text-accent-texte" onClick={toutPrendre} />}<Barre p={p} /></div></div>
          : <Actions p={p} id={mode.choisi} />)
          : mode.m === 'pose' ? <PiedPose p={p} mode={mode} fait={fait} /> : mode.m === 'murs' ? <PiedMurs p={p} mode={mode} /> : <PiedAmenager p={p} mode={mode} />}
      </div>
    </div>
  )
}

function Ressources({ p }: { p: Partie }) {
  return (
    <div className="verre-fort flex min-h-12 items-center gap-2 rounded-full py-1.5 pr-3 pl-2.5 sm:gap-3 sm:pr-4 sm:pl-3" data-guide="ressources">
      {(['fonte', 'proteines'] as const).map((r) => {
        const max = J.capacite(p, r), part = Math.min(1, p[r] / max)
        return (
          <div key={r} data-compteur={r} className="flex items-center gap-1.5" role="group" aria-label={`${r === 'fonte' ? 'Fonte' : 'Protéines'} : ${nombre(p[r])} sur ${nombre(max)}`}>
            <Icone nom={ICONE_RESSOURCE[r]} taille={22} className={TON_RESSOURCE[r]} />
            <span className="min-w-[42px] sm:min-w-[52px]"><span className="chiffres block text-[17px] leading-none">{nombre(p[r])}</span><span className="jauge mt-1 h-1.5!"><span style={{ width: `${part * 100}%`, background: r === 'fonte' ? 'linear-gradient(90deg,#ffb238,#ff7a14)' : 'linear-gradient(90deg,#7df5bf,#38d68d)' }} /></span></span>
          </div>
        )
      })}
      <div data-compteur="medailles" className="flex items-center gap-1" role="group" aria-label={`Médailles : ${p.medailles}`}><Icone nom="medaille" taille={22} className="text-or" /><span className="chiffres text-[17px]">{nombre(p.medailles)}</span></div>
    </div>
  )
}
function Coin({ p }: { p: Partie }) {
  const nav = useNavigate(), succes = succesAPrendre(p), libres = J.ouvriersLibres(p), prochain = p.batiments.filter((b) => b.chantier).sort((a, b) => a.chantier!.fin - b.chantier!.fin)[0]
  return (
    <div className="ml-auto flex gap-2">
      <button type="button" onClick={() => nav('/chantiers')} className="verre-fort flex min-h-12 items-center gap-1.5 rounded-full px-3 sm:gap-2 sm:px-4" aria-label={`Ouvriers libres : ${libres} sur ${J.ouvriers(p)}${prochain ? `. Prochaine fin dans ${duree(prochain.chantier!.fin - p.t)}` : ''}`}>
        <Icone nom="casque" taille={22} className="text-or" /><span className="chiffres text-[17px]">{libres}/{J.ouvriers(p)}</span>
        {prochain && <span className="tab text-[14px] font-semibold text-encre-2">{duree(prochain.chantier!.fin - p.t)}</span>}
      </button>
      <span className="relative"><BoutonIcone icone="menu" nom={succes ? `Menu, ${succes} succès à prendre` : 'Menu'} className="verre-fort" onClick={() => nav('/menu')} />{succes > 0 && <span aria-hidden="true" className="plein pointer-events-none absolute -top-1 -right-1 grid size-6 place-items-center rounded-full text-[14px] font-bold">{succes}</span>}</span>
    </div>
  )
}
function Barre({ p }: { p: Partie }) {
  const nav = useNavigate(), places = J.places(p), pris = J.placesPrises(p.equipe)
  return (
    <nav aria-label="Actions" className="verre flex items-center gap-1.5 rounded-full p-1.5">
      <button type="button" data-guide="construire" onClick={() => nav('/construire')} className="flex min-h-[52px] min-w-[76px] flex-col items-center justify-center rounded-full px-1.5 sm:min-w-[92px] sm:px-3 text-[14px] font-semibold active:bg-surface-2"><Icone nom="marteau" taille={23} />Construire</button>
      <Bouton variante="principal" icone="drapeau" data-guide="attaquer" className="min-h-[56px]! px-4! text-[17px] sm:px-6! sm:text-[18px]" onClick={() => nav('/attaquer')}>Attaquer</Bouton>
      <button type="button" data-guide="equipe" onClick={() => nav('/equipe')} aria-label={`Équipe, ${pris} places sur ${places}`} className="flex min-h-[52px] min-w-[76px] flex-col items-center justify-center rounded-full px-1.5 sm:min-w-[92px] sm:px-3 text-[14px] font-semibold active:bg-surface-2"><Icone nom="amis" taille={23} /><span className="tab whitespace-nowrap">Équipe <span className="max-sm:hidden">{pris}/{places}</span></span></button>
    </nav>
  )
}
const Pied = ({ titre, detail, children }: { titre: ReactNode; detail?: ReactNode; children: ReactNode }) => (
  <div className="flex justify-center">
    <div className="verre-fort flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-l px-4 py-2.5">
      <div className="min-w-0"><p className="leading-tight font-bold">{titre}</p>{detail && <p role="status" className="text-[15px] leading-tight text-encre-2">{detail}</p>}</div>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  </div>
)

function Actions({ p, id }: { p: Partie; id: number }) {
  const nav = useNavigate(), b = p.batiments.find((e) => e.id === id)
  if (!b) return <div />
  const f = BATIMENTS[b.type], bloque = J.peutAmeliorer(p, b), cout = J.prix(b.type, b.niveau + 1), evolue = f.cout.length > 1
  const detail = b.chantier ? `${b.niveau ? `Vers le niveau ${b.niveau + 1}` : 'En construction'} : ${duree(b.chantier.fin - p.t)}` : J.producteur(b.type) ? `Contient ${nombre(J.contenu(b, p.t))}` : bloque && evolue ? bloque : null
  const lie: Partial<Record<TypeBatiment, [string, string]>> = { vestiaire: ['/equipe', 'Équipe'], entrainement: ['/equipe', 'Équipe'], coach: ['/coach', 'Cours'], podium: ['/heros/livio', 'Héros'] }
  const vers = lie[b.type]
  return (
    <Pied titre={<>{f.nom}{evolue && b.niveau > 0 && <span className="text-encre-2"> · niv. {b.niveau}</span>}</>} detail={detail}>
      {b.chantier ? <Bouton variante="principal" onClick={() => { if (agir((q) => J.terminer(q, id), 'fini')) changerMode(LIBRE) }}>Finir <Prix r="medailles" n={J.medaillesPour(b.chantier.fin - p.t)} neutre /></Bouton>
        : !bloque && evolue && b.type !== 'mur' && <Bouton variante="principal" onClick={() => nav(`/batiment/${id}`)}>Améliorer <Prix r={f.paie} n={cout} neutre /></Bouton>}
      {b.type === 'mur' && <Bouton variante="principal" onClick={() => nav(`/murs/${id}`)}>Améliorer la rangée</Bouton>}
      {vers && <Bouton onClick={() => nav(vers[0])}>{vers[1]}</Bouton>}
      <BoutonIcone icone="info" nom={`Fiche : ${f.nom}`} onClick={() => nav(`/batiment/${id}`)} />
      <BoutonIcone icone="deplacer" nom="Déplacer" onClick={() => changerMode({ m: 'pose', type: b.type, id, x: b.x, y: b.y })} />
      <BoutonIcone icone="croix" nom="Désélectionner" onClick={() => changerMode(LIBRE)} />
    </Pied>
  )
}
function PiedPose({ p, mode, fait }: { p: Partie; mode: Extract<Mode, { m: 'pose' }>; fait: (id?: number) => void }) {
  const f = BATIMENTS[mode.type], bon = placeBonne(p, mode), neuf = mode.id === undefined, cout = J.prix(mode.type, 1)
  const valider = () => {
    const encore = neuf && !estPlein(mode.type) && J.compte(p, mode.type) + 1 < J.permis(p, mode.type)
    if (!agir((q) => (neuf ? J.construire(q, mode.type, mode.x, mode.y) : J.deplacer(q, [{ id: mode.id!, x: mode.x, y: mode.y }])), 'pose')) return
    changerMode(LIBRE); fait(mode.id)
    if (encore) { const l = placeLibre(occuper(lire().batiments), mode.type, mode.x + 1, mode.y); if (l) changerMode({ m: 'pose', type: mode.type, x: l[0], y: l[1] }) }
  }
  return (
    <Pied titre={neuf ? f.nom : `Déplacer ${f.le}`} detail={bon ? 'Fais-le glisser, puis valide.' : 'Place prise : cherche une case verte.'}>
      <Bouton onClick={() => changerMode(LIBRE)}>Annuler</Bouton>
      <Bouton variante="principal" icone="valide" disabled={!bon} onClick={valider}>Poser ici {neuf && <Prix r={f.paie} n={cout} neutre gratuit />}</Bouton>
    </Pied>
  )
}
function PiedMurs({ p, mode }: { p: Partie; mode: Extract<Mode, { m: 'murs' }> }) {
  const n = mode.cases.length, reste = J.permis(p, 'mur') - J.compte(p, 'mur') - n
  return (
    <Pied titre={n ? `${n} mur${n > 1 ? 's' : ''}` : 'Trace tes murs'} detail={n ? `Encore ${reste} en réserve` : 'Glisse un doigt. Deux doigts : bouger la vue.'}>
      <Bouton onClick={() => changerMode(LIBRE)}>Annuler</Bouton>
      {n > 0 && <Bouton onClick={() => changerMode({ m: 'murs', cases: [] })}>Effacer</Bouton>}
      <Bouton variante="principal" icone="valide" disabled={!n} onClick={() => { if (agir((q) => J.construireMurs(q, mode.cases), 'pose')) changerMode(LIBRE) }}>Poser</Bouton>
    </Pied>
  )
}
function PiedAmenager({ p, mode }: { p: Partie; mode: Extract<Mode, { m: 'amenager' }> }) {
  const nav = useNavigate(), tenu = mode.tenu.length === 1 ? p.batiments.find((b) => b.id === mode.tenu[0]) : null
  return (
    <Pied titre="Aménager" detail={mode.tenu.length > 1 ? `Rangée de ${mode.tenu.length} murs` : tenu ? BATIMENTS[tenu.type].nom : 'Fais glisser.'}>
      <BoutonIcone icone="retablir" nom="Annuler le dernier déplacement" disabled={!mode.passe.length} onClick={() => changerMode({ ...mode, places: mode.passe.at(-1)!, passe: mode.passe.slice(0, -1), futur: [mode.places, ...mode.futur], tenu: [] })} />
      <BoutonIcone icone="retablir" nom="Refaire" className="-scale-x-100" disabled={!mode.futur.length} onClick={() => changerMode({ ...mode, places: mode.futur[0]!, passe: [...mode.passe, mode.places], futur: mode.futur.slice(1), tenu: [] })} />
      <button type="button" aria-pressed={mode.rangee} onClick={() => changerMode({ ...mode, rangee: !mode.rangee, tenu: [] })} className={`flex min-h-12 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold touche ${mode.rangee ? 'text-accent-texte' : 'text-encre-2'}`}><Icone nom={mode.rangee ? 'valide' : 'croix'} taille={16} strokeWidth={3} />Murs par rangée</button>
      <Bouton onClick={() => nav('/plans')}>Plans</Bouton>
      <BoutonIcone icone="croix" nom="Abandonner les changements" onClick={() => changerMode(LIBRE)} />
      <Bouton variante="principal" icone="valide" onClick={() => { if (!mode.passe.length || agir((q) => J.deplacer(q, mode.places), 'pose')) changerMode(LIBRE) }}>Garder</Bouton>
    </Pied>
  )
}
