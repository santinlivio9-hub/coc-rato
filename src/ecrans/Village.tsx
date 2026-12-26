import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { BATIMENTS, estPlein, type TypeBatiment } from '../catalogue/batiments.ts'
import { PASSAGE } from '../catalogue/clients.ts'
import { NATURE, TAILLE } from '../catalogue/economie.ts'
import { pretesALivrer } from '../domaine/commerce.ts'
import { conseilDe } from '../domaine/conseils.ts'
import { borner, dedans, ligne } from '../domaine/grille.ts'
import { habitants, pensee } from '../domaine/habitants.ts'
import { finie, missionsEnCours } from '../domaine/missions.ts'
import { gainReveil, placementValable, reveiller } from '../domaine/partie.ts'
import { aRamasser, conseil, ramasser } from '../domaine/production.ts'
import { nombre } from '../domaine/temps.ts'
import { obstacle, occupation, placeChezMoi } from '../domaine/terrain.ts'
import type { Batiment, Partie, Place } from '../domaine/types.ts'
import { parcelleDe, vendu } from '../domaine/village.ts'
import { agir, lire, poser, usePartie } from '../etat/jeu.ts'
import { changerMode, demande, LIBRE, lireMode, useMode, type Mode } from '../etat/mode.ts'
import { usePrefs } from '../etat/prefs.ts'
import { ambiance } from '../rendu/ambiance.ts'
import { casesParcelle, dessinNeuf, dessinsVillage, idDormeur, idNature, idParcelle, lireId, NEUF } from '../rendu/dessins.ts'
import { mettreAuPropre, surRhabille } from '../etat/garde.ts'
import { Terrain, type Bulle, type Dessin, type Lieu, type Personnage } from '../rendu/scene.ts'
import { surEcran } from '../rendu/ecran.ts'
import { CHOISI, NON, OUI } from '../rendu/sol.ts'
import { Vie, type Passant } from '../rendu/vie.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { nomDe } from '../ui/base.tsx'
import { avancer } from '../ui/chargement.ts'
import { envoler, monter } from '../ui/envol.ts'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'
import { Barre, Bourse, Etat, Reglage } from './Barres.tsx'
import { repere } from './repere.ts'
import { CarteMission } from './Missions.tsx'
import { Pied } from './Pieds.tsx'

export const aCueillir = (p: Partie): Batiment[] => p.batiments.filter((b) => aRamasser(p, b))
const cases = (type: TypeBatiment, x: number, y: number, v: number): [number, number, number][] => { const n = BATIMENTS[type].taille; return Array.from({ length: n * n }, (_, k) => [x + (k % n), y + Math.floor(k / n), v]) }
/** Pourquoi on ne peut pas lâcher ici ce qu'on tient, ou `null`. */
export function genant(p: Partie, m: Mode): string | null {
  if (m.m === 'pose') return obstacle(p, m.type, m.x, m.y, m.id === undefined ? undefined : new Set([m.id]))
  return m.m === 'amenager' && m.tenu !== null && !placementValable(p, m.places) ? 'La place est prise.' : null
}
/** Bulles : ce qui se ramasse, les commandes prêtes, les dormeurs, et ce qui tourne à vide alors qu'il y aurait de quoi faire. */
function bulles(p: Partie): Bulle[] {
  const l: Bulle[] = p.dormeurs.liste.map((d) => ({ id: idDormeur(d.id), genre: 'dodo' })), prets = pretesALivrer(p)
  for (const b of p.batiments) {
    const r = aRamasser(p, b)
    if (r) l.push({ id: b.id, genre: r.bien, plein: r.plein })
    else if (b.type === 'quai' && b.niveau && prets) l.push({ id: b.id, genre: 'commande', plein: true })
    else if (b.niveau && !b.chantier && !b.pause && ((!b.file?.length && conseil(p, b)) || (b.vente && !vendu(p, b).rayons.some((e) => e && e.reste >= 1)))) l.push({ id: b.id, genre: 'vide' })
  }
  return l
}
interface Parole { g: Passant; nom: string; dit: string }

export function Village() {
  const p = usePartie(), mode = useMode(), prefs = usePrefs(), nav = useNavigate(), { pathname } = useLocation()
  const boite = useRef<HTMLDivElement>(null), terrain = useRef<Terrain | null>(null), vie = useRef<Vie | null>(null), cle = useRef(''), avant = useRef<Partie | null>(null), tour = useRef(0)
  const [parole, setParole] = useState<Parole | null>(null), bulle = useRef<HTMLDivElement>(null), fleche = useRef<HTMLDivElement>(null), suivi = useRef<{ g: Passant | null; but: number | null }>({ g: null, but: null })
  const aller = useRef(nav), reglages = useRef(prefs)
  useEffect(() => { aller.current = nav; reglages.current = prefs })
  const maintenant = () => { const d = new Date(), q = reglages.current; if (!q.nuit) d.setHours(15, 0); if (!q.saisons) d.setMonth(5, 21); return ambiance(d) }
  const lumiere = useRef('')

  useEffect(() => {
    let prise: { dx: number; dy: number } | null = null, trait: { x: number; y: number; avant: [number, number][] } | null = null, depart: Place[] | null = null
    const bat = (id: number | null) => lire().batiments.find((b) => b.id === id)
    const cueillir = (b: Batiment, px: number, py: number) => {
      // Un doigt sur l'un, et tous ses pareils se vident aussi.
      const q = lire(), bien = aRamasser(q, b)?.bien, pareils = q.batiments.filter((e) => e.id === b.id || (bien && aRamasser(q, e)?.bien === bien)), quoi = new Set(pareils.map((e) => e.id)), g = ramasser(q, (e) => quoi.has(e.id))
      if (g.partie === q) { annoncer(g.bloque.length ? `Réserve pleine : plus de place pour ${g.bloque.map((e) => nomDe(e)).join(' et ')}.` : 'Rien à ramasser pour l’instant.'); jouer('refus'); return }
      const biens = Object.keys(g.lots) as (keyof typeof g.lots)[]
      for (const e of pareils) {
        const h = e.id === b.id ? [px, py] : T.hautDe(e.id), n = aRamasser(q, e)?.n ?? 0, reste = aRamasser(g.partie, g.partie.batiments.find((k) => k.id === e.id)!)?.n ?? 0
        if (!h || h[0]! < 0 || h[1]! < 0 || h[0]! > T.vue.largeur || h[1]! > T.vue.hauteur) continue
        const l = surEcran(boite.current!, h[0]!, h[1]!)
        if (n > reste) monter(`+${nombre(n - reste)}`, l.x, l.y)
        if (e.id !== b.id) { envoler(bien!, l.x, l.y, 3); T.animer(e.id, 'rebond') }
      }
      const l = surEcran(boite.current!, px, py)
      if (g.pieces) envoler('pieces', l.x, l.y)
      for (const e of biens) envoler(e, l.x, l.y, Math.min(6, 2 + Math.ceil(g.lots[e]! / 12)))
      jouer(g.pieces ? 'pieces' : 'recolte'); T.animer(b.id, 'rebond'); poser(g.partie)
      annoncer([g.pieces ? `+${nombre(g.pieces)} pièces` : '', ...biens.map((e) => `+${nombre(g.lots[e]!)} ${nomDe(e, g.lots[e]!)}`)].filter(Boolean).join(', ') + (g.bloque.length ? '. Le reste ne rentre pas.' : ''))
    }
    const parler = (g: Passant) => {
      const q = lire(), h = g.rang >= 0 ? habitants(q)[g.rang] : null, n = ++tour.current
      vie.current!.arreter(g, 4.5); jouer('bonjour')
      const c = g.qui === 'livio' || g.qui === 'rato' ? conseilDe(q, g.qui, n) : null
      if (c?.vise !== undefined) T.animer(c.vise, 'rebond')
      suivi.current.g = g
      setParole({ g, nom: g.qui === 'livio' ? 'Livio' : g.qui === 'rato' ? 'Rato' : h?.nom ?? 'Quelqu’un de passage', dit: c?.dit ?? (h ? pensee(q, h.rang, n) : PASSAGE[n % PASSAGE.length]!) })
    }
    const T = new Terrain(boite.current!, {
      toucher(l) {
        const m = lireMode()
        if (m.m === 'libre') {
          const u = T.bulleSous(l.px, l.py), q = lire()
          setParole(null)
          const t = u !== null ? lireId(u) : l.id !== null ? lireId(l.id) : null
          if (t?.genre === 'dormeur') {
            const d = q.dormeurs.liste.find((e) => e.id === t.id), c = surEcran(boite.current!, l.px, l.py), n = gainReveil(q)
            if (d && agir((e) => reveiller(e, t.id), 'reveil')) { envoler('pieces', c.x, c.y); monter(`+${nombre(n)}`, c.x, c.y); T.fumee(d.x + 0.5, 0.2, d.y + 0.5, 9, '#e8dfd4', 0.6); annoncer(`Debout ! Il s’enfuit et laisse tomber ${nombre(n)} pièces.`) }
            return
          }
          const b = t?.genre === 'batiment' ? bat(t.id) : undefined
          if (b && u !== null) {
            if (aRamasser(q, b)) cueillir(b, l.px, l.py)
            else if (b.type === 'quai') aller.current('/commandes')
            else aller.current(`/batiment/${b.id}`)
            return
          }
          const g = u === null ? vie.current!.sous(l.px, l.py) : null
          if (g && m.choisi === null) { parler(g); return }
          if (b) {
            if (m.choisi === b.id) { aller.current(`/batiment/${b.id}`); return }
            if (aRamasser(q, b)) { cueillir(b, l.px, l.py); return }
            jouer('leve'); T.animer(b.id, 'rebond'); changerMode({ m: 'libre', choisi: b.id })
            return
          }
          // Un arbre chez soi se dégage ; tout ce qui est au-delà de la clôture montre sa parcelle.
          const x = Math.floor(l.x), y = Math.floor(l.y), n = t?.genre === 'nature' ? t : null, i = t?.genre === 'parcelle' ? t.i : n ? parcelleDe(n.x, n.y) : dedans(x, y) ? parcelleDe(x, y) : -1
          const vise = n && q.parcelles.includes(i) ? idNature(n.x, n.y) : i >= 0 && !q.parcelles.includes(i) ? idParcelle(i) : null
          if (vise !== null && vise !== m.choisi && (m.choisi === null || n || t)) { jouer('leve'); if (n) T.animer(vise, 'rebond'); changerMode({ m: 'libre', choisi: vise }) } else if (m.choisi !== null) changerMode(LIBRE)
        } else if (m.m === 'pose') {
          const n = BATIMENTS[m.type].taille, [x, y] = borner(m.type, l.x - n / 2, l.y - n / 2)
          changerMode({ ...m, x, y }); jouer('leve')
        } else if (m.m === 'chemin') {
          const x = Math.floor(l.x), y = Math.floor(l.y), deja = m.cases.some(([i, j]) => i === x && j === y)
          if (deja) changerMode({ ...m, cases: m.cases.filter(([i, j]) => i !== x || j !== y) })
          else if (tracable(m.r, x, y)) { jouer('pas'); changerMode({ ...m, cases: [...m.cases, [x, y]] }) }
        } else changerMode({ ...m, tenu: bat(l.id)?.id ?? null })
      },
      long(l) {
        const m = lireMode(), b = bat(l.id)
        if (m.m !== 'libre' || !b) return false
        const q = T.vue.sol(l.px, l.py)
        jouer('leve'); setParole(null)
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
        if (m.m === 'chemin') {
          const x = Math.floor(l.x), y = Math.floor(l.y)
          if (!dedans(x, y)) return false
          trait = { x, y, avant: m.cases }; tracer(l)
          return true
        }
        const b = m.m === 'amenager' ? bat(l.id) : undefined
        if (m.m === 'amenager' && b) {
          const e = m.places.find((q) => q.id === b.id)!
          prise = { dx: l.x - e.x, dy: l.y - e.y }; depart = m.places
          changerMode({ ...m, tenu: b.id })
          return true
        }
        return false
      },
      tirer(l) {
        const m = lireMode()
        if (trait) { tracer(l); return }
        if (!prise) return
        if (m.m === 'pose') { const [x, y] = borner(m.type, l.x - prise.dx, l.y - prise.dy); if (x !== m.x || y !== m.y) changerMode({ ...m, x, y }) }
        if (m.m === 'amenager' && depart && m.tenu !== null) {
          const [x, y] = borner(bat(m.tenu)!.type, l.x - prise.dx, l.y - prise.dy), e = m.places.find((q) => q.id === m.tenu)!
          if (e.x !== x || e.y !== y) changerMode({ ...m, places: m.places.map((q) => (q.id === m.tenu ? { ...q, x, y } : q)) })
        }
      },
      lacher(_l, annule) {
        const m = lireMode()
        if (trait && annule && m.m === 'chemin') changerMode({ ...m, cases: trait.avant })
        trait = null; prise = null
        if (m.m === 'amenager' && depart) {
          const debut = depart
          depart = null
          if (debut === m.places) return
          if (annule || genant(lire(), m)) { if (!annule) { annoncer('Place prise : il retourne où il était.'); jouer('refus') } changerMode({ ...m, places: debut }); return }
          jouer('pose')
          if (m.tenu !== null) T.animer(m.tenu, 'pose')
          changerMode({ ...m, passe: [...m.passe, debut].slice(-60), futur: [], tenu: null })
        }
      },
    })
    const tracable = (r: number, x: number, y: number): boolean => { const q = lire(), c = y * TAILLE + x; return dedans(x, y) && (r === 0 ? Boolean(q.chemins[c]) : occupation(q)[c] === 0 && q.chemins[c] !== r) }
    const tracer = (l: Lieu) => {
      const m = lireMode()
      if (!trait || m.m !== 'chemin') return
      const q = lire(), o = occupation(q), vu = new Set(trait.avant.map(([x, y]) => y * TAILLE + x)), l2 = [...trait.avant], au = (v: number) => Math.min(TAILLE - 1, Math.max(0, Math.floor(v)))
      for (const [x, y] of ligne(trait.x, trait.y, au(l.x), au(l.y))) { const c = y * TAILLE + x; if (!vu.has(c) && (m.r === 0 ? q.chemins[c] : !o[c] && q.chemins[c] !== m.r)) l2.push([x, y]) }
      if (l2.length !== m.cases.length || l2.at(-1)?.join() !== m.cases.at(-1)?.join()) { if (l2.length > m.cases.length) jouer('leve'); changerMode({ ...m, cases: l2 }) }
    }
    terrain.current = repere.terrain = T
    vie.current = new Vie(T)
    T.eclairage(maintenant())
    T.avant = (dt) => {
      const m = lireMode(), s = suivi.current
      vie.current!.avancer(dt, new Set(m.m === 'pose' && m.id !== undefined ? [m.id] : m.m === 'amenager' && m.tenu !== null ? [m.tenu] : []))
      // Bulle de parole et flèche : elles suivent la personne ou le bâtiment dont on parle.
      if (s.g && bulle.current) { const [x, y] = T.vue.ecran(s.g.x, 1.95, s.g.y); bulle.current.style.transform = `translate(${Math.round(Math.min(T.vue.largeur - 130, Math.max(130, x)))}px, ${Math.round(Math.max(80, y))}px)` }
      if (s.but !== null && fleche.current) { const h = T.hautDe(s.but); fleche.current.style.transform = h ? `translate(${Math.round(h[0])}px, ${Math.round(h[1])}px)` : 'translate(-200px, 0)' }
    }
    cle.current = ''; avant.current = null
    const guet = setInterval(() => { if (T.pret) { clearInterval(guet); avancer('village') } }, 80)
    // Repère pour les essais automatiques : où est un bâtiment à l'écran, et ce que coûte une image.
    ;(window as unknown as { fort?: unknown }).fort = { terrain: T, vie: vie.current, partie: lire, poser, mode: changerMode, idDormeur, idNature, idParcelle }
    return () => { clearInterval(guet); T.liberer(); terrain.current = repere.terrain = null; vie.current = null }
  }, [])

  /* Partie et mode, vers le terrain */
  useEffect(() => {
    const T = terrain.current
    if (!T) return
    const a = maintenant(), kl = JSON.stringify([a.nuit.toFixed(3), a.saison, a.neige])
    if (kl !== lumiere.current) { lumiere.current = kl; T.eclairage(a) }
    let l: Dessin[] = dessinsVillage(p, a.saison)
    if (mode.m === 'amenager') { const o = new Map(mode.places.map((q) => [q.id, q])); l = l.map((d) => { const q = o.get(d.id); return q ? { ...d, x: q.x, y: q.y } : d }) }
    if (mode.m === 'pose') { if (mode.id === undefined) l.push(dessinNeuf(mode.type, mode.x, mode.y)); else l = l.map((d) => (d.id === mode.id ? { ...d, x: mode.x, y: mode.y } : d)) }
    const k = JSON.stringify(l)
    if (k !== cle.current) { cle.current = k; T.montrer(l) }
    T.carte(p.chemins, p.parcelles)
    vie.current!.base(p)
    const calme = mode.m === 'libre'
    T.bullesDe(calme ? bulles(p).filter((b) => b.id !== mode.choisi || b.genre !== 'vide') : [])
    T.barresDe(p.batiments.filter((b) => b.chantier && b.chantier.duree > 2).map((b) => ({ id: b.id, part: 1 - (b.chantier!.fin - p.t) / b.chantier!.duree, genre: 2 })))
    T.grille(!calme)
    T.reperes.devant(mode.m === 'pose' || mode.m === 'amenager')
    if (mode.m === 'libre') {
      const t = mode.choisi === null ? null : lireId(mode.choisi), b = t?.genre === 'batiment' ? p.batiments.find((e) => e.id === t.id) : undefined
      T.soulever(b?.id ?? null)
      T.reperes.montrer(b ? cases(b.type, b.x, b.y, CHOISI) : t?.genre === 'nature' ? [[t.x, t.y, CHOISI]] : t?.genre === 'parcelle' ? casesParcelle(t.i).map(([x, y]) => [x, y, CHOISI]) : [])
    } else if (mode.m === 'pose') {
      T.soulever(mode.id ?? NEUF)
      T.reperes.montrer(cases(mode.type, mode.x, mode.y, genant(p, mode) ? NON : OUI))
    } else if (mode.m === 'chemin') { T.soulever(null); T.reperes.montrer(mode.cases.map(([x, y]) => [x, y, mode.r ? OUI : NON])) } else {
      const e = mode.places.find((q) => q.id === mode.tenu)
      T.soulever(mode.tenu)
      T.reperes.montrer(e ? cases(p.batiments.find((b) => b.id === e.id)!.type, e.x, e.y, genant(p, mode) ? NON : OUI) : [])
    }
    // La flèche de la mission en cours
    const m = calme ? missionsEnCours(p)[0] : undefined
    suivi.current.but = !m || finie(p, m) || !m.vise ? null : m.vise === 'dormeur' ? (p.dormeurs.liste[0] ? idDormeur(p.dormeurs.liste[0].id) : null) : p.batiments.find((b) => b.type === m.vise)?.id ?? null
    T.salir()
    if (avant.current) feter(T, vie.current!, avant.current, p)
    avant.current = p
  }, [p, mode, prefs])

  /* Demandes venues d'un panneau : un bâtiment neuf attend au milieu de l'écran, sur une place libre ; ou l'on va voir quelque chose. */
  useEffect(() => {
    const T = terrain.current
    if (!T || pathname !== '/') return
    const type = demande.poser, id = demande.voir
    demande.poser = null; demande.voir = null
    if (id !== null) { const b = lire().batiments.find((e) => e.id === id), d = b ? null : T.dessin(id), n = b ? BATIMENTS[b.type].taille : 1, q = b ?? d; if (q) { T.viser(q.x + n / 2, q.y + n / 2, Math.max(T.vue.zoom, 34)); if (b) changerMode({ m: 'libre', choisi: b.id }) } return }
    if (!type) return
    const n = BATIMENTS[type].taille, l = placeChezMoi(lire(), type, T.vue.cible.x - n / 2, T.vue.cible.z - n / 2)
    if (!l) { annoncer('Plus de place : dégage du terrain, ou achète une parcelle.'); jouer('refus'); return }
    changerMode({ m: 'pose', type, x: l[0], y: l[1] })
    if (T.vue.zoom < 24) T.viser(l[0] + n / 2, l[1] + n / 2, 30)
  }, [pathname])
  useEffect(() => { if (terrain.current) terrain.current.pause = pathname !== '/' }, [pathname])
  // Une tenue changée au vestiaire se retrouve dans le village.
  useEffect(() => surRhabille((n) => terrain.current?.rhabiller(n as Personnage)), [])
  useEffect(() => { if (pathname === '/') void mettreAuPropre(lire) }, [pathname, p.garde.portees])
  useEffect(() => () => changerMode(LIBRE), [])
  useEffect(() => { if (!parole) { suivi.current.g = null; return } const t = setTimeout(() => setParole(null), 5200); return () => clearTimeout(t) }, [parole])

  const toutPrendre = () => {
    const q = lire(), g = ramasser(q)
    if (g.partie === q) { annoncer('Tes réserves sont pleines. Vends, livre, ou agrandis.'); jouer('refus'); return }
    for (const b of aCueillir(q)) { const h = terrain.current?.hautDe(b.id), r = aRamasser(q, b)!; if (h && h[0] > 0 && h[0] < terrain.current!.vue.largeur) { const l = surEcran(boite.current!, h[0], h[1]); envoler(r.bien, l.x, l.y, 3) } terrain.current?.animer(b.id, 'rebond') }
    jouer(g.pieces ? 'pieces' : 'recolte'); poser(g.partie)
    const n = Object.values(g.lots).reduce((s, e) => s + e!, 0)
    annoncer([g.pieces && `+${nombre(g.pieces)} pièces`, n && `+${nombre(n)} biens en réserve`].filter(Boolean).join(', ') + (g.bloque.length ? `. Plus de place pour ${g.bloque.map((e) => nomDe(e)).join(', ')}.` : '.'))
  }
  const poussiere = (id: number | undefined) => { const i = id ?? lire().batiments.at(-1)!.id; requestAnimationFrame(() => { const T = terrain.current, b = lire().batiments.find((e) => e.id === i); if (!T || !b) return; const n = BATIMENTS[b.type].taille / 2; T.animer(i, 'pose'); T.fumee(b.x + n, 0.1, b.y + n, 8 * n, '#cdbfb2', 0.6 * n) }) }
  const degage = (x: number, y: number, g: keyof typeof NATURE) => { const T = terrain.current; jouer(g === 'rocher' ? 'pioche' : g === 'cartons' ? 'pieces' : 'coupe'); T?.eclats(x + 0.5, 0.5, y + 0.5, 16, g === 'rocher' ? ['#8f97a3', '#5e6672'] : g === 'cartons' ? ['#d2a56d', '#ffcb45'] : ['#7fb548', '#8a5a30', '#4f8f3a'], 1, 0.16); T?.fumee(x + 0.5, 0.2, y + 0.5, 6, '#d8cbb8', 0.5) }

  const nb = aCueillir(p).length, vue = pathname === '/', fleche_ = mode.m === 'libre' && mode.choisi === null && vue
  return (
    <div className="ecran">
      <h1 className="sr-only">{p.nom}</h1>
      <div ref={boite} className="absolute inset-0" />
      <div ref={fleche} aria-hidden="true" className={`fleche ${fleche_ ? '' : 'invisible'}`}><Icone nom="bas" taille={27} strokeWidth={4} /></div>
      {parole && <div ref={bulle} className="parole" role="status"><p className="parole-texte"><b className="block text-[11.5px] text-encre-2">{parole.nom}</b>{parole.dit}</p></div>}
      <div className="dessus">
        <div className="flex items-start justify-between gap-2">{mode.m === 'libre' ? <Etat p={p} /> : <span />}<div className="flex gap-2"><Bourse p={p} />{mode.m === 'libre' && <Reglage />}</div></div>
        <div className="flex items-start pt-1.5">{mode.m === 'libre' && mode.choisi === null && <CarteMission p={p} />}</div>
        {mode.m === 'libre' && mode.choisi === null ? <Barre p={p} nb={nb} toutPrendre={toutPrendre} /> : <Pied p={p} mode={mode} poussiere={poussiere} degage={degage} />}
      </div>
    </div>
  )
}

/** Ce qui vient de changer mérite un peu de spectacle : niveau gagné, commande partie, repas offert. */
function feter(T: Terrain, v: Vie, a: Partie, b: Partie) {
  if (a.batiments !== b.batiments) for (const n of b.batiments) {
    const e = a.batiments.find((q) => q.id === n.id), m = BATIMENTS[n.type].taille / 2
    if (e && n.niveau > e.niveau && estPlein(n.type)) { T.animer(n.id, 'pose'); T.eclats(n.x + m, 1.2, n.y + m, 34, ['#ffcb45', '#ff7a14', '#7ee6b0', '#8fc3ff', '#ffffff'], 1.4, 0.15); T.anneau(n.x + m, n.y + m, m * 1.6, '#ffd25a', 0.7) }
  }
  const quai = b.batiments.find((q) => q.type === 'quai')
  if (quai && b.compteurs.commandes > a.compteurs.commandes) v.livrer(quai.id)
  if (b.compteurs.repas > a.compteurs.repas) for (const h of b.batiments.filter((q) => q.type === 'maison' || q.type === 'salle')) { const m = BATIMENTS[h.type].taille / 2; T.eclats(h.x + m, 2.2, h.y + m, 10, ['#ff8fb0', '#ffcb45', '#ffffff'], 0.9, 0.14) }
}
