import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ALLURES } from '../catalogue/allures.ts'
import { EQUIPIERS, HEROS, type TypeEquipier } from '../catalogue/equipiers.ts'
import { A_GAGNER, DECORS_RARES, NOMS, nomArticle, OUVERTS, PALETTE, PERSO_DE, PRIX_DECOR, prixArticle, RARETES, TENUES_PRETES, TEXTE_MAX } from '../catalogue/garde.ts'
import * as G from '../domaine/garde.ts'
import { mettreAuPropre } from '../etat/garde.ts'
import { agir, lire, usePartie } from '../etat/jeu.ts'
import { Case } from '../mascotte/Case.tsx'
import { Fond, FONDS } from '../mascotte/Fond.tsx'
import { accepteTexte, article, completer, RAYONS, teintesDe, type Habits, type Look, type Rayon, type Retouche } from '../mascotte/garderobe.ts'
import { dureeGeste, GESTES, type Geste } from '../mascotte/gestes.ts'
import type { NomPose, NomVisage } from '../mascotte/poses.ts'
import { Scene } from '../mascotte/Scene.tsx'
import type { Plan } from '../mascotte/studio.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, BoutonIcone, Onglets, Portrait, Somme } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'

type Vue = 'tenues' | Rayon | 'decor' | 'poses' | 'retouche'
const VUES: { v: Vue; nom: string }[] = [
  { v: 'tenues', nom: 'Tenues' }, { v: 'hauts', nom: 'Hauts' }, { v: 'bas', nom: 'Bas' }, { v: 'chaussures', nom: 'Chaussures' }, { v: 'chapeaux', nom: 'Chapeaux' }, { v: 'lunettes', nom: 'Lunettes' }, { v: 'cheveux', nom: 'Coiffures' },
  { v: 'couleurs', nom: 'Teintures' }, { v: 'barbe', nom: 'Barbes' }, { v: 'accessoires', nom: 'Accessoires' }, { v: 'mains', nom: 'En main' }, { v: 'poses', nom: 'Poses' }, { v: 'decor', nom: 'Décors' },
]
const PLANS: Partial<Record<Vue, [Plan, number]>> = { chapeaux: ['tete', 1.35], lunettes: ['tete', 1.2], cheveux: ['tete', 1.3], couleurs: ['tete', 1.3], barbe: ['tete', 1.2], hauts: ['buste', 1.02], chaussures: ['jambes', 1] }
const REACTIONS: [NomPose, NomVisage][] = [['biceps', 'rire'], ['coucou', 'content'], ['pouce', 'content'], ['victoire', 'rire'], ['salut', 'neutre'], ['garde', 'severe'], ['hausse', 'surpris']]
export const POSES: { nom: string; pose: NomPose; visage: NomVisage }[] = [
  { nom: 'Tranquille', pose: 'hanches', visage: 'content' }, { nom: 'Bras croisés', pose: 'croise', visage: 'fier' }, { nom: 'Biceps', pose: 'biceps', visage: 'dur' }, { nom: 'Coucou', pose: 'coucou', visage: 'content' }, { nom: 'Pouce levé', pose: 'pouce', visage: 'content' },
  { nom: 'Victoire', pose: 'victoire', visage: 'rire' }, { nom: 'Salut', pose: 'salut', visage: 'neutre' }, { nom: 'En garde', pose: 'garde', visage: 'severe' }, { nom: 'Dab', pose: 'dab', visage: 'fier' }, { nom: 'Vers le ciel', pose: 'ciel', visage: 'rire' }, { nom: 'Aucune idée', pose: 'hausse', visage: 'surpris' },
]
export const nomDeQui = (q: string): string => (q in HEROS ? HEROS[q as 'livio'].nom : q in EQUIPIERS ? EQUIPIERS[q as TypeEquipier].nom : NOMS[q] ?? q)
const FAMILLES = [...new Set(TENUES_PRETES.map((t) => t.famille))].sort((a, b) => Number(a === 'Exclusives') - Number(b === 'Exclusives'))
const nomFamille = (f: string) => (f === 'Exclusives' ? 'Légendaires' : f)

/** Pose tenue, puis retour au calme. */
function useGeste() {
  const [etat, setEtat] = useState<{ pose: NomPose; visage: NomVisage; saut: number; tour: number }>({ pose: 'hanches', visage: 'content', saut: 0, tour: 0 }), repos = useRef<[NomPose, NomVisage]>(['hanches', 'content']), t = useRef<ReturnType<typeof setTimeout>[]>([])
  const arreter = () => { t.current.forEach(clearTimeout); t.current = [] }
  useEffect(() => arreter, [])
  const mettre = (pose: NomPose, visage: NomVisage, saut = false, tour = false) => setEtat((e) => ({ pose, visage, saut: e.saut + Number(saut), tour: e.tour + Number(tour) }))
  return {
    etat,
    reagir: (pose: NomPose, visage: NomVisage, ms: number, saut = false) => { arreter(); mettre(pose, visage, saut); t.current.push(setTimeout(() => mettre(...repos.current), ms)) },
    tenir: (pose: NomPose, visage: NomVisage) => { arreter(); repos.current = [pose, visage]; mettre(pose, visage) },
    jouer: (g: Geste) => { arreter(); let q = 0; for (const e of g.temps) { t.current.push(setTimeout(() => mettre(e.pose, e.visage, e.saut, e.tour), q)); q += e.ms } t.current.push(setTimeout(() => mettre(...repos.current), dureeGeste(g))) },
  }
}

export function GardeRobe() {
  const { qui: demande = 'livio' } = useParams(), qui = Object.hasOwn(ALLURES, demande) ? demande : 'livio'
  return <Cabine key={qui} qui={qui} />
}
function Cabine({ qui }: { qui: string }) {
  const p = usePartie(), nav = useNavigate(), perso = PERSO_DE(qui), porte = G.porteeDe(p, qui)
  const [vue, voir] = useState<Vue>('tenues'), [avantRetouche, setAvant] = useState<Rayon>('hauts'), [essai, essayer] = useState<G.Portee | null>(null), [decorEssai, setDecor] = useState<string | null>(null)
  const [passe, empiler] = useState<G.Portee[]>([]), [choix, choisir] = useState(false), [part, setPart] = useState(false), [photo, setPhoto] = useState<string | null>(null)
  const { etat, reagir, tenir, jouer: enchainer } = useGeste(), capture = useRef<((l: number, h: number) => HTMLCanvasElement) | null>(null), scene = useRef<HTMLDivElement>(null)
  const q = essai ?? porte, decor = decorEssai ?? p.garde.decor
  const look = useMemo<Look>(() => ({ perso, habits: q.habits, retouches: q.retouches, fond: decor }), [perso, q.habits, q.retouches, decor])
  const aPayer = (e: G.Portee) => G.manquants(p, G.articlesDe(e.habits)).filter((id) => { const [r, a] = id.split('/') as [Rayon, string]; return porte.habits[r] !== a })
  const manque = [...(essai ? aPayer(essai) : []), ...(decorEssai ? [`decor/${decorEssai}`] : [])]

  const changer = (e: G.Portee) => {
    if (aPayer(e).length) return essayer(e)
    essayer(null)
    if (agir((x) => G.habiller(x, qui, e), 'appui')) empiler((l) => [...l.slice(-29), porte])
  }
  /** Un vêtement remplacé perd ses retouches ; les autres gardent les leurs. */
  const mettre = (h: Partial<Habits>, retouches?: G.Portee['retouches']) => {
    changer({ habits: { ...q.habits, ...h }, retouches: retouches ?? Object.fromEntries(Object.entries(q.retouches).filter(([r]) => !(r in h) || h[r as Rayon] === q.habits[r as Rayon])) })
    reagir(PLANS[vue]?.[0] === 'tete' ? 'hanches' : 'pouce', 'content', 1500, true)
  }
  const prendre = () => {
    if (!agir((x) => {
      const r = G.acheter(x, manque)
      if (!r.ok) return r
      const s = essai ? G.habiller(r.partie, qui, essai) : r
      return s.ok && decorEssai ? G.choisirDecor(s.partie, decorEssai) : s
    }, 'fini')) return
    if (essai) empiler((l) => [...l.slice(-29), porte])
    essayer(null); setDecor(null); reagir('victoire', 'rire', 1900, true)
  }
  const annuler = () => {
    if (manque.length) { essayer(null); setDecor(null); return }
    const d = passe.at(-1)
    if (d && agir((x) => G.habiller(x, qui, d), 'appui')) empiler((l) => l.slice(0, -1))
  }
  /** Le personnage du village se refait avant de partir : on le retrouve déjà changé. */
  const finir = () => {
    setPart(true)
    // Après l'image « On recoud… », sinon elle ne se verrait pas.
    setTimeout(() => void mettreAuPropre(lire).finally(() => { if ((window.history.state?.idx ?? 0) > 0) void nav(-1); else void nav('/', { replace: true }) }), 60)
  }
  const photographier = async () => {
    const svg = scene.current?.querySelector<SVGSVGElement>('svg.decor-3d'), m = capture.current?.(1080, 1350)
    if (!svg || !m) return annoncer('La photo attend que le personnage soit prêt.')
    try {
      const s = svg.cloneNode(true) as SVGSVGElement
      s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', '1080'); s.setAttribute('height', '1350'); s.removeAttribute('class')
      const im = new Image(), k = document.createElement('canvas'), x = k.getContext('2d')!
      im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(s))}`
      await im.decode()
      k.width = 1080; k.height = 1350
      x.drawImage(im, 0, 0, 1080, 1350); x.drawImage(m, 0, 0)
      jouer('fini'); setPhoto(k.toDataURL('image/jpeg', 0.92))
    } catch { annoncer('La photo n’a pas pu se faire.') }
  }
  const [plan, zoom] = PLANS[vue === 'retouche' ? avantRetouche : vue] ?? ['pied', 1.06]
  const prevoir = useMemo(() => (vue in RAYONS ? RAYONS[vue as Rayon].map((a) => ({ rayon: vue as Rayon, l: a.l })) : []), [vue])
  const retouchable = (r: Rayon) => teintesDe(article(r, q.habits[r])).length > 0
  const garderPhoto = useCallback((f: (l: number, h: number) => HTMLCanvasElement) => { capture.current = f }, [])

  return (
    <main className="garde-robe">
      <h1 className="sr-only">Garde-robe de {nomDeQui(qui)}</h1>
      <div ref={scene} className="garde-scene">
        <Scene qui={qui} nom={nomDeQui(qui)} look={look} prevoir={prevoir} pose={etat.pose} visage={etat.visage} saut={etat.saut} tour={etat.tour} plan={plan} zoom={zoom} capture={garderPhoto} className="size-full" marge={manque.length ? 'garde-marge garde-marge-haut' : 'garde-marge'}
          onToucher={() => reagir(...REACTIONS[Math.floor(Math.random() * REACTIONS.length)]!, 1900)}>
          <div className="garde-boutons">
            <BoutonIcone icone="retablir" nom="Annuler le dernier changement" disabled={!manque.length && !passe.length} onClick={annuler} />
            <BoutonIcone icone="de" nom="Tenue au hasard" onClick={() => { setDecor(null); changer(G.auHasard(p, qui, Math.random)); reagir('pouce', 'content', 1500, true) }} />
            <BoutonIcone icone="photo" nom="Prendre une photo" onClick={() => void photographier()} />
          </div>
          {manque.length > 0 && (
            <div role="status" className="garde-essai verre-fort">
              <span className="min-w-0 flex-1 leading-tight"><span className="block text-[11.5px]">Essayage</span><span className="block truncate font-bold">{manque.length > 1 ? `${manque.length} articles` : nomArticle(manque[0]!, FONDS)}</span></span>
              <Bouton variante="principal" className="px-3!" onClick={prendre}>Prendre <Somme quoi="bobines" n={G.prixDe(manque)} a={p.garde.bobines} /></Bouton>
            </div>
          )}
        </Scene>
      </div>
      <section className="garde-dock">
        <div className="flex items-center gap-2.5">
          <button type="button" className="touche flex min-h-10 items-center gap-2 rounded-[13px] py-1 pr-4 pl-1.5 font-bold" onClick={() => choisir(true)} aria-label={`Changer de personnage, ${nomDeQui(qui)}`}><Portrait type={qui} taille={29} />{nomDeQui(qui)}<Icone nom="bas" taille={14} /></button>
          <span className="ml-auto text-[14.5px] font-bold"><Somme quoi="bobines" n={p.garde.bobines} taille={22} /></span>
          <Bouton variante="principal" onClick={finir}>Terminé</Bouton>
        </div>
        {vue === 'retouche'
          ? <div className="flex items-center gap-2.5 py-1"><BoutonIcone icone="retour" nom="Revenir au rayon" onClick={() => voir(avantRetouche)} /><h2 className="min-w-0 truncate text-[15px]">{article(avantRetouche, q.habits[avantRetouche]).nom}</h2></div>
          : <Onglets nom="Rayons" valeur={vue} onChange={voir} options={VUES} />}
        <div key={vue} className="garde-rayon">
          {vue === 'tenues' && <Tenues p={p} perso={perso} q={q} onMettre={mettre} essai={manque.length > 0} />}
          {vue in RAYONS && (
            <div className="garde-grille">
              {retouchable(vue as Rayon) && <button type="button" className="touche-carte garde-case justify-center gap-2 px-1" onClick={() => { setAvant(vue as Rayon); voir('retouche') }}><Icone nom="crayon" taille={29} className="mx-auto text-accent-texte" /><span className="text-[12px] leading-tight font-bold">{vue === 'hauts' ? 'Couleurs et texte' : 'Couleurs'}</span></button>}
              {RAYONS[vue as Rayon].map((a, i, l) => <Choix key={a.id} nom={a.nom} actif={q.habits[vue as Rayon] === a.id} id={`${vue}/${a.id}`} aMoi={G.possede(p, `${vue}/${a.id}`)} onClick={() => mettre({ [vue]: a.id })}><Case perso={perso} planche={vue} i={i} n={l.length} /></Choix>)}
            </div>
          )}
          {vue === 'retouche' && <Retouches rayon={avantRetouche} habits={q.habits} r={q.retouches[avantRetouche] ?? {}} onChange={(e) => changer({ habits: q.habits, retouches: { ...q.retouches, [avantRetouche]: e } })} />}
          {vue === 'poses' && (
            <div className="garde-grille garde-larges">
              {GESTES.map((g) => <button key={g.id} type="button" className="touche-carte flex min-h-11 items-center gap-2 rounded-[13px] px-3 font-bold" onClick={() => enchainer(g)}><Icone nom="lecture" taille={16} className="text-accent-texte" />{g.nom}</button>)}
              {POSES.map((g) => <button key={g.pose} type="button" aria-pressed={etat.pose === g.pose} className={`min-h-11 rounded-[13px] px-3 text-left font-bold ${etat.pose === g.pose ? 'plein' : 'touche-carte'}`} onClick={() => tenir(g.pose, g.visage)}>{g.nom}</button>)}
            </div>
          )}
          {vue === 'decor' && (
            <div className="garde-grille">
              {FONDS.map((f) => { const rare = (DECORS_RARES as readonly string[]).includes(f.id), aMoi = G.possede(p, `decor/${f.id}`); return <Choix key={f.id} nom={f.nom} actif={decor === f.id} id={`decor/${f.id}`} aMoi={!rare || aMoi} prix={PRIX_DECOR} onClick={() => { if (aMoi) { setDecor(null); agir((x) => G.choisirDecor(x, f.id), 'appui') } else setDecor(f.id) }}><Fond id={f.id} className="aspect-square w-full" /></Choix> })}
            </div>
          )}
        </div>
      </section>
      {choix && <Gens qui={qui} onFermer={() => choisir(false)} onChoisir={(n) => { choisir(false); void nav(`/garde-robe/${n}`, { replace: true }) }} />}
      {photo && <Photo image={photo} nom={nomDeQui(qui)} onFermer={() => setPhoto(null)} />}
      {part && <div role="status" className="garde-part"><span className="verre-fort flex items-center gap-2.5 rounded-[22px] px-4.5 py-4 text-[14.5px] font-bold"><Icone nom="cintre" taille={22} />On recoud les boutons…</span></div>}
    </main>
  )
}

function Tenues({ p, perso, q, onMettre, essai }: { p: ReturnType<typeof usePartie>; perso: 'livio' | 'rato'; q: G.Portee; onMettre: (h: Partial<Habits>, r?: G.Portee['retouches']) => void; essai: boolean }) {
  const [nom, nommer] = useState<string | null>(null), portee = (h: Partial<Habits>) => (Object.keys(h) as Rayon[]).every((r) => q.habits[r] === h[r])
  return (
    <>
      {nom === null
        ? <Bouton icone="plus" className="mb-2.5" disabled={essai} onClick={() => nommer('')}>Garder cette tenue</Bouton>
        : <form className="mb-2.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (agir((x) => G.garderTenue(x, nom, q), 'fini')) nommer(null) }}><input autoFocus aria-label="Nom de la tenue" className="champ min-w-0 flex-1" maxLength={24} placeholder="Jour de jambes" value={nom} onChange={(e) => nommer(e.target.value)} /><Bouton variante="principal" type="submit">Garder</Bouton></form>}
      {p.garde.gardees.length > 0 && (
        <Groupe nom="Mes tenues">{p.garde.gardees.map((t) => {
          const i = TENUES_PRETES.findIndex((e) => e.habits.hauts === t.habits.hauts), k = RAYONS.hauts.findIndex((a) => a.id === t.habits.hauts)
          return (
            <div key={t.id} className="relative">
              <Choix nom={t.nom} actif={G.cleDe(t) === G.cleDe(q)} id="" aMoi onClick={() => onMettre(completer(t.habits), t.retouches)}>{i >= 0 ? <Case perso={perso} planche="tenues" i={i} n={TENUES_PRETES.length} /> : <Case perso={perso} planche="hauts" i={k} n={RAYONS.hauts.length} />}</Choix>
              <button type="button" aria-label={`Jeter la tenue ${t.nom}`} className="absolute -top-2 -right-2 grid size-10 place-items-center" onClick={() => { agir((x) => G.jeterTenue(x, t.id), 'appui') }}><span className="touche grid size-8 place-items-center rounded-full"><Icone nom="croix" taille={13} /></span></button>
            </div>
          )
        })}</Groupe>
      )}
      {FAMILLES.map((f) => (
        <Groupe key={f} nom={nomFamille(f)}>{TENUES_PRETES.map((t, i) => t.famille === f && (() => { const m = G.manquants(p, G.articlesDe(t.habits)); return <Choix key={t.id} nom={t.nom} actif={portee(t.habits)} id="" aMoi={!m.length} prix={G.prixDe(m)} onClick={() => onMettre(t.habits)}><Case perso={perso} planche="tenues" i={i} n={TENUES_PRETES.length} /></Choix> })())}</Groupe>
      ))}
    </>
  )
}
const Groupe = ({ nom, children }: { nom: string; children: ReactNode }) => <section className="mb-5"><h2 className="mb-2.5 text-[14.5px]">{nom}</h2><div className="garde-grille">{children}</div></section>

function Choix({ nom, actif, id, aMoi, prix, onClick, children }: { nom: string; actif: boolean; id: string; aMoi: boolean; prix?: number; onClick: () => void; children: ReactNode }) {
  const r = A_GAGNER.get(id)
  return (
    <button type="button" aria-pressed={actif} onClick={onClick} className="touche-carte garde-case" title={r && RARETES[r].nom}>
      <span className="block overflow-hidden rounded-t-[16px]">{children}</span>
      <span className="grid flex-1 place-items-center px-1.5 pt-1 pb-1.5 text-[11.5px] leading-tight font-semibold hyphens-auto" lang="fr">{nom.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}</span>
      {!aMoi && <span className={`garde-prix ${r ? `rarete-${r}` : ''}`}><Somme quoi="bobines" n={prix ?? prixArticle(id)} taille={14} />{r && r !== 'commun' && <span className="text-[11px]">{RARETES[r].nom}</span>}</span>}
      {actif && <><span className="pointer-events-none absolute inset-0 rounded-[13px] border-3 border-accent" /><span className="plein absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full"><Icone nom="valide" taille={13} strokeWidth={3.4} /></span></>}
    </button>
  )
}

/** Teindre un vêtement, et écrire dessus. */
function Retouches({ rayon, habits, r, onChange }: { rayon: Rayon; habits: Habits; r: Retouche; onChange: (r: Retouche) => void }) {
  const a = article(rayon, habits[rayon]), l = teintesDe(a), [k, choisir] = useState(0), de = l[Math.min(k, l.length - 1)]!, vers = r.c?.[de] ?? de
  const teindre = (c: string) => onChange({ ...r, c: { ...r.c, [de]: c } }), vierge = !r.c && !r.texte && !r.numero
  return (
    <div className="grid grid-cols-1 gap-3.5">
      {l.length > 1 && <div role="radiogroup" aria-label="Partie à teindre" className="flex flex-wrap gap-2">{l.map((c, i) => <button key={c} type="button" role="radio" aria-checked={i === k} onClick={() => choisir(i)} className={`flex min-h-10 items-center gap-2 rounded-[13px] px-3 font-semibold ${i === k ? 'plein' : 'touche'}`}><span className="size-7 rounded-full border-2 border-white/60" style={{ background: r.c?.[c] ?? c }} />{i ? `Détail ${i}` : 'Principale'}</button>)}</div>}
      <div role="group" aria-label="Couleur" className="grid grid-cols-[repeat(auto-fill,48px)] gap-2">
        {PALETTE.map(([c, nom]) => <button key={c} type="button" aria-label={nom} aria-pressed={vers === c} onClick={() => teindre(c)} className="garde-teinte" style={{ background: c }}>{vers === c && <Icone nom="valide" taille={18} strokeWidth={3.4} />}</button>)}
        <label className="garde-teinte garde-libre"><span className="sr-only">Une autre couleur</span><Icone nom="plus" taille={18} strokeWidth={3} /><input type="color" value={vers} onChange={(e) => teindre(e.target.value)} /></label>
      </div>
      {rayon === 'hauts' && accepteTexte(a) && <Ecrire r={r} onChange={onChange} />}
      {!vierge && <Bouton icone="retablir" className="justify-self-start" onClick={() => onChange({})}>Comme à l’origine</Bouton>}
      {OUVERTS.includes(rayon) || <p className="text-[12px] text-encre-2">Les retouches restent sur ce vêtement tant qu’il est porté. Garde la tenue pour la retrouver plus tard.</p>}
    </div>
  )
}
function Ecrire({ r, onChange }: { r: Retouche; onChange: (r: Retouche) => void }) {
  const [t0, t1] = (r.texte ?? '').split('\n'), [l, ecrire] = useState([t0 ?? '', t1 ?? '', r.numero ?? '']), dernier = useRef(onChange), etat = useRef(r)
  useEffect(() => { dernier.current = onChange; etat.current = r })
  const vu = useRef(l)
  // Le tissu se refait une fois la frappe finie, pas à chaque lettre.
  useEffect(() => { if (vu.current === l) return; vu.current = l; const m = setTimeout(() => dernier.current({ ...etat.current, texte: `${l[0]}\n${l[1]}`.replace(/\s+$/, ''), numero: l[2]! }), 500); return () => clearTimeout(m) }, [l])
  const champ = (i: number, nom: string, max: number, plus = {}) => <label className="grid gap-1 text-[12px] font-semibold">{nom}<input className="champ w-full" value={l[i]} maxLength={max} onChange={(e) => ecrire(l.map((v, k) => (k === i ? (i === 2 ? e.target.value.replace(/\D/g, '') : e.target.value.toUpperCase()) : v)))} {...plus} /></label>
  return <div className="grid max-w-[460px] grid-cols-[1fr_1fr_84px] gap-2.5">{champ(0, 'Texte', TEXTE_MAX)}{champ(1, 'Dessous', TEXTE_MAX)}{champ(2, 'Numéro', 2, { inputMode: 'numeric' })}</div>
}

function Gens({ qui, onFermer, onChoisir }: { qui: string; onFermer: () => void; onChoisir: (n: string) => void }) {
  const l = Object.keys(ALLURES), groupes = [['Les patrons', l.filter((n) => n in HEROS)], ['L’équipe', l.filter((n) => n in EQUIPIERS)], ['Le village', l.filter((n) => n in NOMS)]] as const
  return (
    <Panneau titre="Qui s’habille ?" onFermer={onFermer}>
      {groupes.map(([nom, g]) => <section key={nom} className="mb-6"><h3 className="mb-2 text-[14.5px]">{nom}</h3><ul className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2.5">{g.map((n) => <li key={n}><button type="button" aria-pressed={n === qui} className={`touche-carte fiche py-2! ${n === qui ? 'outline-3 outline-accent' : ''}`} onClick={() => onChoisir(n)}><span className="socle w-full"><Portrait type={n} taille={59} /></span><span className="font-bold">{nomDeQui(n)}</span></button></li>)}</ul></section>)}
    </Panneau>
  )
}
function Photo({ image, nom, onFermer }: { image: string; nom: string; onFermer: () => void }) {
  const envoyer = async () => {
    const b = await (await fetch(image)).blob(), f = new File([b], `rato-fort-${nom.toLowerCase()}.jpg`, { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch { /* partage refermé */ } return }
    const a = document.createElement('a'); a.href = image; a.download = f.name; a.click()
  }
  return <Panneau titre="Dans la boîte" onFermer={onFermer} pied={<Bouton variante="principal" icone="partage" className="flex-1" onClick={() => void envoyer()}>Enregistrer ou envoyer</Bouton>}><img src={image} alt={`${nom} dans sa tenue`} className="mx-auto max-h-[calc(var(--h)*0.6)] rounded-[22px]" /></Panneau>
}
