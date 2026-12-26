import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { nomArticle, RARETES, A_GAGNER, type Rarete } from '../catalogue/garde.ts'
import * as C from '../catalogue/jour.ts'
import * as J from '../domaine/jour.ts'
import { nombre } from '../domaine/temps.ts'
import type { Partie, Resultat } from '../domaine/types.ts'
import { possede } from '../domaine/garde.ts'
import { enStock, niveauSalle } from '../domaine/village.ts'
import { agir, lire, poser, usePartie } from '../etat/jeu.ts'
import { ImageArticle } from '../mascotte/Case.tsx'
import { FONDS } from '../mascotte/Fond.tsx'
import type { Dessin, Image } from '../rendu/images.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, Jauge, Objet, Onglets, Panneau, Somme } from '../ui/base.tsx'
import { envoler } from '../ui/envol.ts'
import { Icone } from '../ui/icones.tsx'
import { paliersAPrendre } from '../domaine/saison.ts'
import { Saison } from './Saison.tsx'
import { jouer } from '../ui/son.ts'

type Vue = 'jour' | 'saison' | 'carnet' | 'promos' | 'sacs' | 'carriere'
const VUES: Vue[] = ['jour', 'saison', 'carnet', 'promos', 'sacs', 'carriere']
const s = (n: number, m: string) => `${nombre(n)} ${m}${n > 1 ? 's' : ''}`

/** Ce qui s'envole vers un compteur. */
const imageVol = (c: C.Cadeau): Image => (c.sac ? C.SACS[c.sac].image : c.medailles ? 'medailles' : c.bobines ? 'bobines' : 'pieces')
/** L'image qui résume un cadeau. */
export const imageDe = (c: C.Cadeau): Dessin => (c.sac ? C.SACS[c.sac].image : c.cafes ? 'cafe' : c.medailles ? 'medailles' : c.bobines ? 'bobines' : 'pieces')
/** `seul` : le texte sans son image, déjà montrée à côté. */
export const Gains = ({ p, c, taille = 24, seul }: { p: Partie; c: C.Cadeau; taille?: number; seul?: boolean }) => seul ? <>{c.sac ? C.SACS[c.sac].nom : c.cafes ? s(c.cafes, 'café') : c.medailles ? s(c.medailles, 'médaille') : c.bobines ? s(c.bobines, 'bobine') : s(J.enPieces(p, c.pieces ?? 0), 'pièce')}</> : (
  <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-bold">
    {c.pieces && <Somme quoi="pieces" n={J.enPieces(p, c.pieces)} plus taille={taille} />}{c.bobines && <Somme quoi="bobines" n={c.bobines} plus taille={taille} />}{c.medailles && <Somme quoi="medailles" n={c.medailles} plus taille={taille} />}
    {c.cafes && <span className="inline-flex items-center gap-1"><Objet quoi="cafe" taille={taille + 2} />+{c.cafes} café{c.cafes > 1 ? 's' : ''}</span>}
    {c.sac && <span className="inline-flex items-center gap-1"><Objet quoi={C.SACS[c.sac].image} taille={taille + 6} />{C.SACS[c.sac].nom}</span>}
  </span>
)
/** Prend une récompense, et la fait voler vers son compteur. */
function prendre(f: (p: Partie) => Resultat, c: C.Cadeau, e: HTMLElement): void {
  const r = e.getBoundingClientRect()
  if (agir(f, 'fini')) envoler(imageVol(c), r.left + r.width / 2, r.top)
}

export function Jour() { const [params] = useSearchParams(), v = params.get('vue'); return <RendezVous key={v} voulue={v as Vue | null} /> }
function RendezVous({ voulue }: { voulue: Vue | null }) {
  const p = usePartie(), [vue, setVue] = useState<Vue>(voulue && VUES.includes(voulue) ? voulue : 'jour'), [ouvert, setOuvert] = useState<J.Contenu | null>(null)
  const point = (n: number) => (n > 0 ? <span className="plein ml-2 inline-grid min-w-6 place-items-center rounded-full px-1.5 text-[14px] leading-6">{n}<span className="sr-only"> à prendre</span></span> : null)
  const aFaire = p.jour.seances.filter((e) => !e.prise && J.seanceFaite(p, e)).length + (J.palierPret(p) ? 1 : 0) + (J.cadeauPret(p) ? 1 : 0), rang = J.niveauFort(p) - p.rang
  const ouvrir = (sac: C.Sac) => { const r = J.ouvrirSac(lire(), sac); if (!r) return; poser(r.partie, 0); jouer('victoire'); setOuvert(r.contenu) }
  return (
    <Panneau plein titre="Rendez-vous" onglets={<Onglets nom="Rubrique" valeur={vue} onChange={setVue} options={[{ v: 'jour', nom: <>Aujourd’hui{point(aFaire)}</> }, { v: 'saison', nom: <>Saison{point(paliersAPrendre(p).length)}</> }, { v: 'carnet', nom: 'Carnet' }, { v: 'sacs', nom: <>Sacs{point(J.nombreSacs(p))}</> }, { v: 'promos', nom: 'Promos' }, { v: 'carriere', nom: <>Carrière{point(rang)}</> }]} />}>
      {vue === 'jour' && <Aujourdhui p={p} />}
      {vue === 'saison' && <Saison p={p} prendre={prendre} />}
      {vue === 'carnet' && <Carnet p={p} />}
      {vue === 'promos' && <Promos p={p} />}
      {vue === 'sacs' && <Sacs p={p} ouvrir={ouvrir} />}
      {vue === 'carriere' && <Carriere p={p} />}
      {ouvert && <Ouverture c={ouvert} reste={p.sacs[ouvert.sac]} suivant={() => ouvrir(ouvert.sac)} fermer={() => setOuvert(null)} />}
    </Panneau>
  )
}

const Carte = ({ image, titre, children, pied, fait }: { image: Dessin; titre: ReactNode; children: ReactNode; pied: ReactNode; fait?: boolean }) => (
  <li><div className={`carte fiche fiche-large ${fait ? 'opacity-75' : ''}`}><span className="socle size-[84px]"><Objet quoi={image} taille={70} /></span><span className="text-[20px] leading-tight font-bold">{titre}</span>{children}<div className="mt-auto grid w-full gap-2.5 pt-3">{pied}</div></div></li>
)
const Fait = ({ children }: { children: ReactNode }) => <span className="inline-flex min-h-12 items-center justify-center gap-2 font-bold text-vert"><Icone nom="valide" strokeWidth={3} />{children}</span>

function Aujourdhui({ p }: { p: Partie }) {
  const nav = useNavigate(), c = J.cadeauDuJour(p), pret = J.cadeauPret(p), w = p.jour.semaine, palier = C.SEMAINE[w.prises], reste = p.jour.seances.filter((e) => !e.prise).length
  return (
    <ul className="etagere etagere-large">
      <Carte image="cadeau" titre="Cadeau du jour" fait={!pret} pied={pret ? <Bouton variante="principal" icone="cadeau" data-son="autre" onClick={(e) => prendre(J.pointer, c, e.currentTarget)}>Prendre</Bouton> : <Fait>Pris aujourd’hui</Fait>}>
        <span className="text-[15px] leading-snug text-encre-2">{pret ? `Case ${(p.jour.presence % C.PRESENCE.length) + 1} de ton carnet.` : 'Demain :'}</span><Gains p={p} c={c} />
      </Carte>
      {p.jour.seances.map((e) => {
        const f = J.seance(e.id), a = J.avancement(p, e), fini = a >= e.but
        return (
          <Carte key={e.id} image={f.image} titre={f.nom} fait={e.prise} pied={e.prise ? <Fait>Faite</Fait> : <>
            <span className="flex items-center gap-2.5"><Jauge nom={`Avancement : ${f.nom}`} part={a / e.but} ton={fini ? 'vert' : 'accent'} className="flex-1" /><span className="tab text-[14px] font-semibold">{nombre(a)}/{nombre(e.but)}</span></span>
            {fini ? <Bouton variante="principal" icone="cadeau" data-son="autre" onClick={(ev) => prendre((q) => J.prendreSeance(q, e.id), reste === 1 ? C.GAIN_JOUR : C.GAIN_SEANCE, ev.currentTarget)}>Prendre</Bouton> : <Bouton onClick={() => nav(f.ou, { replace: f.ou === '/' })}>Y aller</Bouton>}</>}>
            <span className="text-[15px] leading-snug text-encre-2">{f.dit(nombre(e.but))}</span><Gains p={p} c={C.GAIN_SEANCE} />
          </Carte>
        )
      })}
      <li><div className="carte fiche fiche-large items-stretch! text-left!" data-univers="records">
        <span className="text-[20px] leading-tight font-bold">La semaine</span>
        <span className="text-[15px] leading-snug text-encre-2">{reste ? `Les trois séances du jour : un ${C.SACS.toile.nom.toLowerCase()} en plus.` : 'Journée complète. Va te reposer.'}</span>
        <ul className="mt-2 grid gap-2">{C.SEMAINE.map((e, i) => <li key={e.n} className="flex items-center gap-3"><Icone nom={i < w.prises ? 'valide' : 'seance'} taille={22} strokeWidth={3} className={i < w.prises ? 'text-vert' : 'text-or'} /><span className="tab min-w-0 flex-1 font-semibold">{e.n} séances{i < w.prises && <span className="sr-only"> (pris)</span>}</span><Gains p={p} c={e.gain} taille={20} /></li>)}</ul>
        <div className="mt-auto grid gap-2.5 pt-3">
          <span className="flex items-center gap-2.5"><Jauge nom="Séances de la semaine" part={w.faites / 15} ton="vert" className="flex-1" /><span className="tab text-[14px] font-semibold">{w.faites}/15</span></span>
          {J.palierPret(p) && <Bouton variante="principal" icone="cadeau" data-son="autre" onClick={(e) => prendre(J.prendrePalier, palier!.gain, e.currentTarget)}>Prendre</Bouton>}
        </div>
      </div></li>
    </ul>
  )
}

function Carnet({ p }: { p: Partie }) {
  const n = p.jour.presence % C.PRESENCE.length, pret = J.cadeauPret(p), c = J.cadeauDuJour(p)
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3"><p className="min-w-52 flex-1 leading-snug"><b className="block">Une case par jour de visite.</b><span className="text-[15px] text-encre-2">Tu sautes un jour ? Le carnet t’attend, rien n’est perdu.</span></p>{pret ? <Bouton variante="principal" icone="cadeau" data-son="autre" onClick={(e) => prendre(J.pointer, c, e.currentTarget)}>Prendre le cadeau du jour</Bouton> : <span className="sceau"><Icone nom="valide" taille={18} strokeWidth={3} className="text-vert" />À demain</span>}</div>
      <ol className="carnet">{C.PRESENCE.map((e, i) => {
        const pris = i < n, la = i === n
        return <li key={i} aria-current={la ? 'step' : undefined} className={`carnet-case ${la ? 'carnet-la' : ''} ${i % 7 === 6 ? 'carnet-gros' : ''}`}><span className="text-[13px] font-bold text-encre-2">{i + 1}</span><Objet quoi={imageDe(e)} taille={i % 7 === 6 ? 50 : 42} className={pris ? 'opacity-30' : ''} /><span className="chiffres text-[14px]">{pris ? <Icone nom="valide" taille={18} strokeWidth={3.4} className="text-vert" /> : e.sac ? C.SACS[e.sac].nom.replace('Sac ', '').replace(/^./, (l) => l.toUpperCase()) : nombre(e.medailles ?? e.bobines ?? J.enPieces(p, e.pieces ?? 0))}</span><span className="sr-only">{pris ? 'pris' : la ? 'le prochain' : ''}</span></li>
      })}</ol>
    </>
  )
}

const NomRarete = ({ r }: { r: Rarete }) => <span className={`garde-rarete rarete-${r}`}>{RARETES[r].nom}</span>
function Promos({ p }: { p: Partie }) {
  if (!p.jour.vitrine.length) return <p className="carte">Tu as déjà tout le vestiaire. Il ne reste qu’à le porter.</p>
  return (
    <>
      <div className="mb-1 flex items-center gap-4"><p className="min-w-0 flex-1 text-[15px] leading-snug text-encre-2">Six articles à −30 % jusqu’à ce soir. Ils restent en rayon toute l’année au prix normal.</p><span className="text-[18px] font-bold"><Somme quoi="bobines" n={p.garde.bobines} taille={28} /></span></div>
      <ul className="etagere">{p.jour.vitrine.map((id) => {
        const la = possede(p, id), n = J.prixPromo(id), nom = nomArticle(id, FONDS)
        return <li key={id}><div className="carte fiche"><span className="promo-image"><span className="block overflow-hidden rounded-[18px]"><ImageArticle id={id} /></span><span className="absolute inset-x-0 -bottom-1 text-center"><NomRarete r={A_GAGNER.get(id)!} /></span></span><span className="leading-tight font-bold">{nom}</span><div className="mt-auto w-full pt-2">{la ? <Fait>À toi</Fait> : <Bouton variante="principal" className="w-full px-3!" aria-label={`Prendre ${nom} pour ${n} bobines`} onClick={() => { if (agir((q) => J.acheterPromo(q, id), 'fini')) annoncer(`${nom} : dans ta garde-robe.`) }}><Somme quoi="bobines" n={n} a={p.garde.bobines} /></Bouton>}</div></div></li>
      })}</ul>
    </>
  )
}

function Sacs({ p, ouvrir }: { p: Partie; ouvrir: (s: C.Sac) => void }) {
  return (
    <ul className="etagere etagere-large">{C.TYPES_SACS.map((t) => {
      const f = C.SACS[t], n = p.sacs[t], parts = Object.entries(f.parts) as [Rarete, number][]
      return (
        <li key={t}><div className="carte fiche fiche-large" data-univers="records">
          <span className="socle w-full"><Objet quoi={f.image} taille={86} /></span>
          <span className="text-[20px] leading-tight font-bold">{f.nom} <span className="tab text-encre-2">× {n}</span></span>
          <span className="inline-flex flex-wrap justify-center gap-x-3 font-bold"><Somme quoi="pieces" n={J.enPieces(p, f.pieces)} plus />{<span className="inline-flex items-center gap-1"><Objet quoi="bobines" taille={22} /><span className="chiffres">{f.bobines[0]} à {f.bobines[1]}</span></span>}{f.medailles > 0 && <Somme quoi="medailles" n={f.medailles} plus />}</span>
          <span className="text-[14px] leading-snug text-encre-2">{f.vetement < 1 ? `Un vêtement ${Math.round(f.vetement * 100)} fois sur 100` : 'Toujours un vêtement'} : {parts.map(([r, k]) => `${RARETES[r].nom.toLowerCase()} ${Math.round(k * 100)}\u00a0%`).join(', ')}.</span>
          <div className="mt-auto grid w-full gap-2.5 pt-3">
            {n > 0 ? <Bouton variante="principal" data-son="autre" onClick={() => ouvrir(t)}>Ouvrir</Bouton> : <Bouton onClick={() => agir((q) => J.acheterSac(q, t), 'pieces')}>En prendre un <Somme quoi="medailles" n={f.prix} a={p.medailles} /></Bouton>}
          </div>
        </div></li>
      )
    })}</ul>
  )
}

function Ouverture({ c, reste, suivant, fermer }: { c: J.Contenu; reste: number; suivant: () => void; fermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), nav = useNavigate(), f = C.SACS[c.sac]
  useEffect(() => { ref.current?.showModal(); ref.current?.focus() }, [])
  return (
    <dialog ref={ref} tabIndex={-1} aria-labelledby="ouverture" className="fin" data-univers="records" onClick={(e) => e.stopPropagation()} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); fermer() }}>
      <span key={`${c.article}${c.pieces}${reste}`} className="ouverture grid w-[168px] place-items-center">{c.article ? <span className={`block w-full overflow-hidden rounded-[24px] rarete-${c.rarete}`}><ImageArticle id={c.article} /></span> : <Objet quoi={f.image} taille={150} />}</span>
      <div className="min-w-0">
        <p className="font-semibold text-encre-2">{f.nom}</p>
        <h2 id="ouverture" className="text-[26px]">{c.article ? nomArticle(c.article, FONDS) : 'De quoi coudre'}</h2>
        {c.rarete && <div className="mt-1.5 flex"><NomRarete r={c.rarete} /></div>}
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[19px]"><Somme quoi="pieces" n={c.pieces} plus taille={28} /><Somme quoi="bobines" n={c.bobines} plus taille={28} />{c.medailles > 0 && <Somme quoi="medailles" n={c.medailles} plus taille={28} />}</p>
        <div className="mt-4 flex flex-wrap gap-3">{c.article && <Bouton icone="cintre" onClick={() => nav('/garde-robe')}>Le porter</Bouton>}{reste > 0 && <Bouton data-son="autre" onClick={suivant}>Le suivant ({reste})</Bouton>}<Bouton variante="principal" className="min-w-32" onClick={fermer}>Ranger</Bouton></div>
      </div>
    </dialog>
  )
}

function Carriere({ p }: { p: Partie }) {
  const n = J.niveauFort(p), x = J.points(p), de = C.seuil(n), a = C.seuil(n + 1), suivant = p.rang + 1, attend = n - p.rang, e = J.prixEtoile(p), ouvert = niveauSalle(p) >= C.ETOILE.salle, k = C.POINTS
  const paie: [string, number][] = [['Une séance du jour', k.seances], ['Un disque gagné sur La Flemme', k.disque], ['Un étage de la Tournée', k.etage], ['Une mission', k.mission], ['Un pillage', k.raids], ['Une commande livrée', k.commandes], ['Un flemmard réveillé', k.reveils]]
  return (
    <ul className="etagere etagere-large">
      <li><div className="carte fiche fiche-large" data-univers="records">
        <span className="chiffres text-[54px] leading-none text-or">{n}</span><span className="text-[20px] font-bold">{C.titre(n)}</span>
        <span className="mt-1 flex w-full items-center gap-2.5"><Jauge nom="Vers le niveau suivant" part={(x - de) / (a - de)} className="flex-1" /><span className="tab text-[14px] font-semibold">{nombre(x - de)}/{nombre(a - de)}</span></span>
        <div className="mt-auto grid w-full gap-2 pt-3"><span className="text-[15px] text-encre-2">Niveau {suivant} :</span><Gains p={p} c={C.gainNiveau(suivant)} />{attend > 0 ? <Bouton variante="principal" icone="cadeau" data-son="autre" onClick={(ev) => prendre(J.prendreNiveau, C.gainNiveau(suivant), ev.currentTarget)}>Prendre{attend > 1 ? ` (${attend} niveaux)` : ''}</Bouton> : <span className="grid min-h-12 place-items-center text-[15px] text-encre-2">Pas encore atteint</span>}</div>
      </div></li>
      <li><div className="carte fiche fiche-large items-stretch! text-left!">
        <span className="mb-1 text-[20px] leading-tight font-bold">Ce qui fait monter</span>
        <ul className="grid gap-1.5 text-[15px]">{paie.map(([nom, v]) => <li key={nom} className="flex justify-between gap-3"><span>{nom}</span><b className="chiffres">+{v}</b></li>)}</ul>
        <span className="mt-auto pt-2 text-[14px] leading-snug text-encre-2">Et chaque bâtiment amélioré, de plus en plus. Aucun plafond.</span>
      </div></li>
      <li><div className="carte fiche fiche-large" data-univers="amis">
        <span className={`socle w-full text-violet ${ouvert ? '' : 'opacity-60'}`}><Objet quoi="etoile" taille={54} /></span>
        <span className="text-[20px] leading-tight font-bold">Étoiles du village{p.etoiles > 0 && <span className="tab text-encre-2"> × {p.etoiles}</span>}</span>
        <span className="text-[15px] leading-snug text-encre-2">Les grands travaux d’un village arrivé au bout. Chaque étoile coûte un peu plus cher que la précédente.</span>
        <div className="mt-auto grid w-full gap-2.5 pt-3">{ouvert ? <><span className="inline-flex flex-wrap justify-center gap-x-3 font-bold"><Somme quoi="pieces" n={e.pieces} a={p.pieces} /><Somme quoi="bois" n={e.bois} a={enStock(p, 'bois')} /><Somme quoi="fonte" n={e.fonte} a={enStock(p, 'fonte')} /></span><Bouton variante="principal" data-son="autre" onClick={() => { if (agir(J.etoiler, 'victoire')) annoncer(`${s(lire().etoiles, 'étoile')} au-dessus du village. Un sac en or t’attend.`) }}>Offrir une étoile</Bouton></> : <span className="inline-flex min-h-12 items-center justify-center gap-1.5 font-semibold"><Icone nom="cadenas" taille={18} />Grande Salle {C.ETOILE.salle}</span>}</div>
      </div></li>
    </ul>
  )
}
