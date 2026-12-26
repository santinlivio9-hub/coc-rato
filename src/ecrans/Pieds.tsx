import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { BATIMENTS, estPlein } from '../catalogue/batiments.ts'
import { NATURE, REVETEMENTS, type Revetement } from '../catalogue/economie.ts'
import * as J from '../domaine/partie.ts'
import { nombre } from '../domaine/temps.ts'
import * as T from '../domaine/terrain.ts'
import type { Partie } from '../domaine/types.ts'
import { compte, parcelleDe, village } from '../domaine/village.ts'
import { agir, lire } from '../etat/jeu.ts'
import { changerMode, LIBRE, type Mode } from '../etat/mode.ts'
import { lireId } from '../rendu/dessins.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, BoutonIcone, Cout, nomDe, Somme } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { jouer } from '../ui/son.ts'
import { action, etat, un } from './fiche.ts'
import { genant } from './Village.tsx'

export interface Effets { poussiere: (id?: number) => void; degage: (x: number, y: number, g: keyof typeof NATURE) => void }
const Socle = ({ titre, detail, children }: { titre: ReactNode; detail?: ReactNode; children: ReactNode }) => (
  <div className="flex justify-center">
    <div className="verre-fort flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-l px-4 py-2.5">
      <div className="min-w-0 max-w-[340px]"><p className="leading-tight font-bold">{titre}</p>{detail && <p role="status" className="tab text-[15px] leading-tight text-encre-2">{detail}</p>}</div>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  </div>
)
const Fermer = () => <BoutonIcone icone="croix" nom="Désélectionner" onClick={() => changerMode(LIBRE)} />

export function Pied({ p, mode, poussiere, degage }: { p: Partie; mode: Mode } & Effets) {
  if (mode.m === 'pose') return <PiedPose p={p} mode={mode} poussiere={poussiere} />
  if (mode.m === 'chemin') return <PiedChemin p={p} mode={mode} />
  if (mode.m === 'amenager') return <PiedAmenager p={p} mode={mode} />
  const t = mode.choisi === null ? null : lireId(mode.choisi)
  if (t?.genre === 'batiment') return <PiedBatiment p={p} id={t.id} />
  if (t?.genre === 'nature') return <PiedNature p={p} x={t.x} y={t.y} degage={degage} />
  if (t?.genre === 'parcelle') return <PiedParcelle p={p} i={t.i} />
  return <div />
}

function PiedBatiment({ p, id }: { p: Partie; id: number }) {
  const nav = useNavigate(), b = p.batiments.find((e) => e.id === id)
  if (!b) return <div />
  const f = BATIMENTS[b.type], bloque = J.peutAmeliorer(p, b), a = b.chantier ? null : action(b), plein = estPlein(b.type), seul = plein && b.niveau > 0 && !village(p).relies.has(b.id) && ['ferme', 'atelier', 'commerce'].includes(f.famille)
  return (
    <Socle titre={<>{f.nom}{plein && b.niveau > 0 && <span className="text-encre-2"> · niv. {b.niveau}</span>}</>} detail={<>{etat(p, b)}{seul && ' · Pas relié : 10 % plus lent.'}</>}>
      {b.chantier && <Bouton variante="principal" onClick={() => { if (agir((q) => J.terminer(q, id), 'fini')) changerMode(LIBRE) }}>Finir <Somme quoi="medailles" n={J.medaillesPour(b.chantier.fin - p.t)} /></Bouton>}
      {a && <Bouton variante="principal" icone={a.icone} onClick={() => nav(a.vers)}>{a.nom}</Bouton>}
      {!b.chantier && plein && !bloque && <Bouton variante={a ? 'second' : 'principal'} icone="haut" onClick={() => nav(`/batiment/${id}`)}>Améliorer</Bouton>}
      {!plein && f.famille === 'decor' && <Bouton onClick={() => { if (agir((q) => J.enlever(q, id), 'leve')) { changerMode(LIBRE); annoncer('Retiré. La moitié du prix est revenue.') } }}>Retirer</Bouton>}
      {!plein && f.famille === 'trophee' && <Bouton onClick={() => { if (agir((q) => J.enlever(q, id), 'leve')) { changerMode(LIBRE); annoncer('Rangé. Il t’attend dans Construire, avec les trophées.') } }}>Ranger</Bouton>}
      {plein && <BoutonIcone icone="info" nom={`Fiche : ${f.nom}`} onClick={() => nav(`/batiment/${id}`)} />}
      <BoutonIcone icone="deplacer" nom="Déplacer" onClick={() => changerMode({ m: 'pose', type: b.type, id, x: b.x, y: b.y })} />
      <Fermer />
    </Socle>
  )
}
function PiedNature({ p, x, y, degage }: { p: Partie; x: number; y: number; degage: Effets['degage'] }) {
  const n = p.nature.find((e) => e.x === x && e.y === y)
  if (!n) return <div />
  const f = NATURE[n.g], g = T.gainNature(p, n.g), c = T.coutNature(p, n.g)
  return (
    <Socle titre={f.nom} detail={<>Donne {g.pieces ? `${nombre(g.pieces)} pièces` : g.bien ? `${nombre(g.n)} ${nomDe(g.bien, g.n)}` : 'de la place'}.{f.charme > 0 && ` Garde-le : +${un(f.charme)} de charme.`}</>}>
      <Bouton variante="principal" data-son="autre" onClick={() => { if (agir((q) => T.degager(q, x, y), 'pas')) { degage(x, y, n.g); changerMode(LIBRE) } }}>{f.verbe} {c > 0 && <Somme quoi="pieces" n={c} a={p.pieces} />}</Bouton>
      <Fermer />
    </Socle>
  )
}
function PiedParcelle({ p, i }: { p: Partie; i: number }) {
  const non = T.parcelleFermee(p, i), c = T.prixParcelle(p), la = p.nature.filter((n) => parcelleDe(n.x, n.y) === i).length
  return (
    <Socle titre="Parcelle à vendre" detail={non ?? `49 cases, dont ${la} à dégager.`}>
      {!non && <Bouton variante="principal" icone="drapeau" onClick={() => { if (agir((q) => T.acheterParcelle(q, i), 'fini')) { changerMode(LIBRE); annoncer('C’est à toi. La clôture a reculé toute seule.') } }}>Acheter <Somme quoi="pieces" n={c} a={p.pieces} /></Bouton>}
      <Fermer />
    </Socle>
  )
}

function PiedPose({ p, mode, poussiere }: { p: Partie; mode: Extract<Mode, { m: 'pose' }>; poussiere: Effets['poussiere'] }) {
  const f = BATIMENTS[mode.type], non = genant(p, mode), neuf = mode.id === undefined, cout = J.prix(mode.type, 1), manque = neuf ? J.manque(p, cout) : null
  const valider = () => {
    const encore = neuf && f.famille === 'decor' && compte(p, mode.type) + 1 < J.permis(p, mode.type)
    if (!agir((q) => (neuf ? J.construire(q, mode.type, mode.x, mode.y) : J.deplacer(q, [{ id: mode.id!, x: mode.x, y: mode.y }])), 'pose')) return
    changerMode(LIBRE); poussiere(mode.id)
    // Les décors se posent à la chaîne : le suivant attend déjà à côté.
    if (encore && !J.manque(lire(), cout)) { const l = T.placeChezMoi(lire(), mode.type, mode.x + f.taille, mode.y); if (l) changerMode({ m: 'pose', type: mode.type, x: l[0], y: l[1] }) }
  }
  return (
    <Socle titre={neuf ? f.nom : `Déplacer ${f.le}`} detail={non ?? manque ?? (neuf && !estPlein(mode.type) ? `Encore ${J.permis(p, mode.type) - compte(p, mode.type)} à poser.` : 'Fais-le glisser, puis valide.')}>
      <Bouton onClick={() => changerMode(LIBRE)}>{neuf && !estPlein(mode.type) ? 'Terminé' : 'Annuler'}</Bouton>
      <Bouton variante="principal" icone="valide" disabled={non !== null} onClick={valider}>Poser ici {neuf && <Cout c={cout} p={p} taille={20} />}</Bouton>
    </Socle>
  )
}
function PiedChemin({ p, mode }: { p: Partie; mode: Extract<Mode, { m: 'chemin' }> }) {
  const n = mode.cases.length, cout = mode.r ? n * REVETEMENTS[mode.r].cout : 0, changer = (r: Revetement | 0) => changerMode({ m: 'chemin', r, cases: r === 0 || mode.r === 0 ? [] : mode.cases })
  const relier = () => { if (agir((q) => T.relierTout(q, mode.r || 1), 'pas')) { changerMode(LIBRE); annoncer('Tout est relié : 10 % de vitesse en plus.') } }
  return (
    <Socle titre={mode.r ? (n ? `${n} case${n > 1 ? 's' : ''} de chemin` : 'Trace un chemin') : n ? `${n} case${n > 1 ? 's' : ''} à effacer` : 'Gomme'} detail={mode.r ? 'Glisse un doigt. Deux doigts : bouger la vue.' : 'Glisse sur les chemins à retirer.'}>
      <div role="radiogroup" aria-label="Revêtement" className="creux flex gap-1 rounded-full bg-surface p-1">
        {([1, 2, 3, 0] as const).map((r) => <button key={r} type="button" role="radio" aria-checked={mode.r === r} onClick={() => changer(r)} className={`flex min-h-12 items-center gap-1 rounded-full px-3 text-[15px] font-semibold ${mode.r === r ? 'plein' : 'text-encre-2'}`}>{r ? <>{REVETEMENTS[r].nom}<span className="text-[13px] opacity-80">{REVETEMENTS[r].cout || 'gratuit'}</span></> : <><Icone nom="effacer" taille={20} />Gomme</>}</button>)}
      </div>
      {mode.r > 0 && !n && <Bouton icone="lien" onClick={relier}>Relier tout</Bouton>}
      <Bouton onClick={() => changerMode(LIBRE)}>{n ? 'Annuler' : 'Terminé'}</Bouton>
      {n > 0 && <Bouton variante="principal" icone="valide" onClick={() => { const m = mode; if (agir((q) => (m.r ? T.tracer(q, m.cases, m.r) : T.effacer(q, m.cases)), 'pas')) changerMode({ ...m, cases: [] }) }}>{mode.r ? <>Poser {cout > 0 && <Somme quoi="pieces" n={cout} a={p.pieces} />}</> : 'Effacer'}</Bouton>}
    </Socle>
  )
}
function PiedAmenager({ p, mode }: { p: Partie; mode: Extract<Mode, { m: 'amenager' }> }) {
  const tenu = p.batiments.find((b) => b.id === mode.tenu)
  return (
    <Socle titre="Aménager" detail={tenu ? BATIMENTS[tenu.type].nom : 'Fais glisser ce que tu veux. Rien n’est perdu avant « Garder ».'}>
      <BoutonIcone icone="retablir" nom="Annuler le dernier déplacement" disabled={!mode.passe.length} onClick={() => { jouer('leve'); changerMode({ ...mode, places: mode.passe.at(-1)!, passe: mode.passe.slice(0, -1), futur: [mode.places, ...mode.futur], tenu: null }) }} />
      <BoutonIcone icone="retablir" nom="Refaire" className="-scale-x-100" disabled={!mode.futur.length} onClick={() => { jouer('leve'); changerMode({ ...mode, places: mode.futur[0]!, passe: [...mode.passe, mode.places], futur: mode.futur.slice(1), tenu: null }) }} />
      <Bouton onClick={() => changerMode(LIBRE)}>Abandonner</Bouton>
      <Bouton variante="principal" icone="valide" onClick={() => { if (!mode.passe.length || agir((q) => J.deplacer(q, mode.places), 'pose')) changerMode(LIBRE) }}>Garder</Bouton>
    </Socle>
  )
}
export const amenager = (): void => changerMode({ m: 'amenager', places: lire().batiments.map((b) => ({ id: b.id, x: b.x, y: b.y })), passe: [], futur: [], tenu: null })
