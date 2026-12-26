import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { AIDES, COMBATTANTS, HEROS, TYPES_AIDES, TYPES_EQUIPIERS, TYPES_HEROS, type TypeAide, type TypeCombattant, type TypeHeros } from '../catalogue/equipiers.ts'
import { SACS } from '../catalogue/jour.ts'
import { garderCombat } from '../db/base.ts'
import { Combat as Moteur, DUREE, PAS, Relecture, REPERAGE } from '../domaine/combat/moteur.ts'
import type { Bilan } from '../domaine/combat/types.ts'
import { finirRaid, phrasePerdu, type Gains } from '../domaine/raid.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { CHAMP } from '../catalogue/economie.ts'
import { lire, poser, sauver } from '../etat/jeu.ts'
import { lirePrevu, prevoir, type Prevu } from '../etat/combat.ts'
import { debout } from '../rendu/ecran.ts'
import { SceneCombat } from '../rendu/combat.ts'
import { Terrain } from '../rendu/scene.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, BoutonIcone, Disques, Objet, Portrait, Somme } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'
import { jourCivil, nombre } from '../domaine/temps.ts'

type Choix = TypeCombattant | TypeAide
const estAide = (c: Choix): c is TypeAide => c in AIDES
const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function Combat() {
  const [tour, setTour] = useState(0), prevu = lirePrevu()
  if (!prevu) return <Navigate to="/" replace />
  return <Scene key={tour} prevu={prevu} recommencer={() => setTour((n) => n + 1)} />
}

function Scene({ prevu, recommencer }: { prevu: Prevu; recommencer: () => void }) {
  const nav = useNavigate(), boite = useRef<HTMLDivElement>(null), revoir = prevu.revoir
  const [combat, relecture] = useState(() => { if (revoir) { const r = new Relecture(prevu.config, revoir.actions); return [r.combat, r] as const } return [new Moteur(prevu.config), null] as const })[0]
  const scene = useRef<SceneCombat | null>(null), terrain = useRef<Terrain | null>(null), [, redire] = useState(0)
  const premier = [...TYPES_EQUIPIERS, ...TYPES_HEROS].find((t) => combat.reserve[t]) ?? null
  const [choix, setChoix] = useState<Choix | null>(premier), choisi = useRef(choix), [lance, setLance] = useState(!!revoir), [reperage, setReperage] = useState(REPERAGE), [vitesse, setVitesse] = useState(1)
  const [fin, setFin] = useState<{ bilan: Bilan; gains: Gains | null } | null>(null), fini = useRef(false)
  useEffect(() => { choisi.current = choix })

  const lancer = useRef(() => { if (!scene.current || scene.current.lance) return; scene.current.lance = true; terrain.current?.reperes.montrer([]); setLance(true) })
  const interdit = useRef(() => { const T = terrain.current!; T.reperes.montrer([], combat.zoneInterdite); T.reperes.force(1) })
  /** Joue le choix en cours à cet endroit. Rend faux si c'est impossible. */
  const agir = useRef((x: number, y: number, suite = false): boolean => {
    const c = choisi.current
    if (!c || revoir || combat.fini) return false
    if (estAide(c)) { if (!combat.jouer({ a: 'aide', type: c, x, y })) { annoncer('Il n’y en a plus.'); return false } lancer.current(); redire((n) => n + 1); return true }
    if (!combat.reserve[c]) return false
    if (!combat.jouer({ a: 'pose', type: c, x, y })) { if (suite) return false; interdit.current(); jouer('refus'); setTimeout(() => { if (scene.current?.lance && !terrain.current?.detruit) terrain.current?.reperes.montrer([]) }, 1300); return false }
    lancer.current()
    if (!combat.reserve[c]) { const s = [...TYPES_EQUIPIERS, ...TYPES_HEROS].find((t) => combat.reserve[t]); setChoix(s ?? null) }
    redire((n) => n + 1)
    return true
  })
  const conclure = useRef(() => {
    if (fini.current) return
    fini.current = true
    const bilan = combat.bilan()
    if (revoir) { setTimeout(() => setFin({ bilan, gains: null }), 700); return }
    const { partie, gains } = finirRaid(lire(), bilan, jourCivil(Date.now()), prevu.lieu, prevu.bien), compte = partie !== lire()
    poser(partie, 0); void sauver()
    if (compte) void garderCombat({ quand: Date.now(), genre: prevu.lieu.genre, nom: prevu.nom, config: prevu.config, actions: [...combat.actions], bilan, gains: { pieces: gains.pieces, lots: gains.lots.map((l) => [l.bien, l.n]) } }).catch(() => {})
    setTimeout(() => { jouer(bilan.disques ? 'victoire' : 'defaite'); setFin({ bilan, gains }) }, compte ? 1100 : 0)
  })

  useEffect(() => {
    let verse: ReturnType<typeof setInterval> | undefined, doigt = { x: 0, y: 0 }
    const T = new Terrain(boite.current!, {
      toucher: (l) => void agir.current(l.x, l.y),
      // Doigt tenu : les équipiers sortent à la suite, là où il passe.
      long(l) {
        const c = choisi.current
        if (!c || estAide(c) || revoir || !combat.reserve[c]) return false
        doigt = l; agir.current(l.x, l.y)
        // Ce type d'équipier fini, on s'arrête : le suivant attend un nouvel appui.
        verse = setInterval(() => { if (choisi.current !== c || !combat.reserve[c]) clearInterval(verse); else agir.current(doigt.x, doigt.y, true) }, 130)
        return true
      },
      tirer: (l) => { doigt = l },
      lacher: () => clearInterval(verse),
    }, { quartier: prevu.quartier, nom: 'combat', graine: prevu.config.graine, desordre: prevu.lieu.genre !== 'voisin', tout: true, cote: CHAMP })
    terrain.current = T
    const S = new SceneCombat(T, combat, () => { if (relecture) relecture.pas(); else combat.pas() }, prevu.lieu.genre !== 'voisin')
    scene.current = S
    S.lance = !!revoir
    if (!revoir) interdit.current()
    const i = setInterval(() => { redire((n) => n + 1); if (combat.fini) conclure.current() }, 200)
    ;(window as unknown as { fort?: unknown }).fort = { terrain: T, partie: lire, poser, combat, scene: S, lancer: () => lancer.current() }
    return () => { clearInterval(i); clearInterval(verse); T.liberer(); terrain.current = null; scene.current = null }
  }, [combat, relecture, revoir, prevu])
  // Compte à rebours du repérage. En arrière-plan, le temps ne passe pas : personne n'attaque pendant un appel.
  useEffect(() => {
    if (lance || fin) return
    const i = setInterval(() => { if (!document.hidden && !debout()) setReperage((n) => n - 1) }, 1000)
    return () => clearInterval(i)
  }, [lance, fin])
  useEffect(() => { if (reperage <= 0) lancer.current() }, [reperage])
  useEffect(() => { if (scene.current) scene.current.vitesse = vitesse }, [vitesse])

  const b = combat.bilan(), reste = (DUREE - combat.t) / PAS
  const quitter = () => { prevoir(null); nav(revoir ? '/journal' : '/', { replace: true }) }
  return (
    <div className="ecran" data-univers="muscu">
      <h1 className="sr-only">{revoir ? 'Combat revu' : 'Raid'} : {prevu.nom}</h1>
      <div ref={boite} className="absolute inset-0" />
      <div className="dessus">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {revoir ? <BoutonIcone icone="retour" nom="Quitter" className="verre-fort" onClick={quitter} />
              : !lance ? <Bouton className="verre-fort px-3!" icone="retour" onClick={quitter}>Partir</Bouton>
                : <Bouton className="verre-fort px-3!" onClick={() => { combat.jouer({ a: 'arret' }) }} disabled={combat.fini}>Arrêter</Bouton>}
            <div className="verre-fort flex min-h-10 items-center gap-2.5 rounded-full px-3 text-[12.5px] font-bold"><span className="sr-only">Butin : </span><Somme quoi="pieces" n={lance ? b.butin.pieces : prevu.config.base.butin.pieces} /><span className="tab inline-flex items-center gap-1"><Icone nom="colis" taille={16} className="text-or" />{lance ? b.butin.caisses : prevu.config.base.butin.caisses}<span className="sr-only"> caisses</span></span></div>
          </div>
          <div className="verre-fort flex min-h-10 items-center gap-2.5 rounded-full px-3">
            {lance ? <><Disques n={b.disques} taille={18} /><span className="chiffres text-[14.5px]">{b.pourcent} %</span><span className={`tab font-bold ${reste < 20 ? 'text-alerte' : 'text-encre-2'}`} aria-label={`Temps restant ${minutes(reste)}`}>{minutes(reste)}</span></> : <span className="font-semibold">Repérage <span className="tab">{Math.max(0, reperage)} s</span></span>}
          </div>
        </div>
        <div className="flex items-start justify-center pt-2">{!lance && <p className="verre-fort max-w-[46ch] rounded-m px-3 py-2 text-center text-[12.5px] font-semibold">{prevu.idee ?? 'Touche le sol hors de la zone rouge pour lâcher un équipier. Doigt tenu : ils sortent à la suite.'}</p>}</div>
        {!fin && (revoir
          ? <div className="flex justify-center"><div className="verre-fort flex items-center gap-1 rounded-full p-1.5" role="radiogroup" aria-label="Vitesse">{[1, 2, 4].map((v) => <button key={v} type="button" role="radio" aria-checked={v === vitesse} onClick={() => setVitesse(v)} className={`min-h-10 min-w-14 rounded-full px-3 font-bold ${v === vitesse ? 'plein' : ''}`}>× {v}</button>)}</div></div>
          : <Plateau combat={combat} choix={choix} setChoix={setChoix} pouvoir={(h) => { if (combat.jouer({ a: 'pouvoir', type: h })) redire((n) => n + 1) }} />)}
      </div>
      {fin && <Fin bilan={fin.bilan} gains={fin.gains} quitter={quitter} revoirEncore={revoir ? recommencer : null} />}
    </div>
  )
}

/** Les équipiers à poser, les aides et le pouvoir de chaque héros. */
function Plateau({ combat, choix, setChoix, pouvoir }: { combat: Moteur; choix: Choix | null; setChoix: (c: Choix) => void; pouvoir: (h: TypeHeros) => void }) {
  const depart = combat.config.attaquant, carte = 'relative grid h-[66px] w-[58px] shrink-0 place-items-center rounded-[12px] touche disabled:opacity-35'
  const actif = 'outline-3 outline-accent -translate-y-1 bg-surface-3!'
  return (
    <div className="flex justify-center gap-2">
      <div className="verre-fort defile flex max-w-full gap-1.5 rounded-[22px] p-1.5 pb-1.5!" data-son="autre">
        {depart.troupes.map((t) => { const n = combat.reserve[t.type] ?? 0; return (
          <button key={t.type} type="button" disabled={!n} aria-pressed={choix === t.type} aria-label={`${COMBATTANTS[t.type].nom}, ${n} à poser`} onClick={() => setChoix(t.type)} className={`${carte} ${n ? '' : 'order-last'} ${choix === t.type && n ? actif : ''}`}><Portrait type={t.type} taille={34} /><span className="chiffres absolute right-1 bottom-0.5 text-[13.5px] [text-shadow:0_1px_3px_var(--fond),0_0_2px_var(--fond)]">{n}</span></button>
        ) })}
        {depart.heros.map(({ type }) => {
          const u = combat.heros(type), pris = combat.pouvoirPris.has(type)
          return u
            ? <button key={type} type="button" disabled={!u.vivant || pris} aria-label={`${HEROS[type].pouvoir} de ${HEROS[type].nom}${pris ? ', déjà lancé' : ''}`} onClick={() => pouvoir(type)} className={`${carte} ${u.vivant && !pris ? 'plein!' : ''}`}><Portrait type={type} taille={34} /><Icone nom="eclair" taille={16} className="absolute right-0.5 bottom-0.5" /><span className="jauge absolute inset-x-1.5 top-1 h-1.5!"><span style={{ width: `${(u.pv / u.max) * 100}%`, background: '#38d68d' }} /></span></button>
            : <button key={type} type="button" aria-pressed={choix === type} aria-label={`${HEROS[type].nom}, à poser`} onClick={() => setChoix(type)} className={`${carte} ${choix === type ? actif : ''}`}><Portrait type={type} taille={34} /><Icone nom="couronne" taille={14} className="absolute right-1 bottom-1 text-or" /></button>
        })}
        {TYPES_AIDES.filter((a) => depart.aides[a]).map((a) => { const n = combat.sac[a] ?? 0; return (
          <button key={a} type="button" disabled={!n} aria-pressed={choix === a} aria-label={`${AIDES[a].nom}, ${n}`} onClick={() => setChoix(a)} className={`${carte} ${choix === a ? actif : ''}`}><Icone nom={a === 'shaker' ? 'shaker' : 'musique'} taille={26} className={a === 'shaker' ? 'text-vert' : 'text-violet'} /><span className="chiffres absolute right-1 bottom-0.5 text-[13.5px]">{n}</span></button>
        ) })}
      </div>
    </div>
  )
}

function Fin({ bilan, gains, quitter, revoirEncore }: { bilan: Bilan; gains: Gains | null; quitter: () => void; revoirEncore: (() => void) | null }) {
  const ref = useRef<HTMLDialogElement>(null), bien = bilan.disques > 0
  useEffect(() => { ref.current?.showModal(); ref.current?.focus() }, [])
  const titre = ['Raté. Ils ricanent encore', 'Village secoué', 'Belle série', 'Tout par terre'][bilan.disques]!
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby="fin" onCancel={(e) => { e.preventDefault(); quitter() }} className="fin">
      <img src={`${import.meta.env.BASE_URL}images/rato-${bien ? 'fete' : 'mechant'}.webp`} alt="" className="fin-image" />
      <div className="min-w-0">
        <h2 id="fin" className="text-[19px]">{titre}</h2>
        <div className="mt-2 flex items-center gap-2.5"><Disques n={bilan.disques} taille={27} /><span className="chiffres text-[18px]">{bilan.pourcent} %</span></div>
        <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px]">
          <li><Somme quoi="pieces" n={gains ? gains.pieces : bilan.butin.pieces} plus taille={24} /></li>
          {gains?.lots.map((l) => <li key={l.bien} className="inline-flex items-center gap-1"><Objet quoi={l.bien} taille={26} /><span className="chiffres">+{nombre(l.n)}</span></li>)}
          {gains && gains.bobines > 0 && <li><Somme quoi="bobines" n={gains.bobines} plus taille={22} /></li>}
          {gains && gains.medailles > 0 && <li><Somme quoi="medailles" n={gains.medailles} plus taille={22} /></li>}
          {gains?.sac && <li className="inline-flex items-center gap-1.5"><Objet quoi={SACS[gains.sac].image} taille={27} /><span className="font-bold">{SACS[gains.sac].nom}</span></li>}
        </ul>
        {gains?.trophee && <p className="mt-2 flex items-center gap-2 font-bold text-or"><Icone nom="couronne" />Trophée : {BATIMENTS[gains.trophee].nom}, à poser dans ton village</p>}
        {gains && gains.perdu.length > 0 && <p className="mt-1 text-[12.5px] text-encre-2">{phrasePerdu(gains.perdu)}</p>}
        {!bien && <p className="mt-2 text-[12.5px] text-encre-2">Un disque se gagne à 50 % détruits, ou en faisant tomber la Grande Salle.</p>}
        <div className="mt-2.5 flex flex-wrap gap-2">{revoirEncore && <Bouton icone="retablir" onClick={revoirEncore}>Revoir</Bouton>}<Bouton variante="principal" className="min-w-32" onClick={quitter}>{revoirEncore ? 'Fermer' : 'Rentrer'}</Bouton></div>
      </div>
    </dialog>
  )
}
