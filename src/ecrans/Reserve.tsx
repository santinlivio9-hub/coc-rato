import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BIENS, MATIERES, PLATS, PRODUITS, RECETTES, type Bien } from '../catalogue/biens.ts'
import { BATIMENTS, PRODUCTION } from '../catalogue/batiments.ts'
import { HEURES_REPAS } from '../catalogue/economie.ts'
import { CLIENTS } from '../catalogue/clients.ts'
import * as C from '../domaine/commerce.ts'
import { bonusRepas, offrirRepas, partsRepas } from '../domaine/habitants.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { assez, capacite, enStock, niveauDe } from '../domaine/village.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { Bouton, BoutonIcone, Jauge, nomDe, Objet, Onglets, Panneau, Somme } from '../ui/base.tsx'
import { envoler } from '../ui/envol.ts'
import { Icone } from '../ui/icones.tsx'

type Rayon = 'matieres' | 'plats' | 'objets'
const TRI: Record<Rayon, Bien[]> = { matieres: MATIERES, plats: PLATS, objets: PRODUITS.filter((b) => !BIENS[b].plat) }
/** Qui donne ce bien. */
const source = (b: Bien): string => { if (b in RECETTES) return BATIMENTS[RECETTES[b as keyof typeof RECETTES].atelier].nom; const e = Object.entries(PRODUCTION).find(([, f]) => f.bien === b); return e ? BATIMENTS[e[0] as keyof typeof BATIMENTS].nom : '' }

export function Reserve() {
  const p = usePartie(), nav = useNavigate(), [rayon, setRayon] = useState<Rayon | 'repas'>('matieres')
  return (
    <Panneau plein titre="Réserve" droite={niveauDe(p, 'marche') > 0 && <Bouton icone="echange" className="px-4!" onClick={() => nav('/marche', { replace: true })}>Marché</Bouton>}
      onglets={<Onglets nom="Rayon" valeur={rayon} onChange={setRayon} options={[{ v: 'matieres', nom: 'Matières' }, { v: 'plats', nom: 'Plats' }, { v: 'objets', nom: 'Objets' }, { v: 'repas', nom: 'Offrir un repas' }]} />}>
      {rayon === 'repas' ? <Repas p={p} /> : (
        <ul className="etagere">{TRI[rayon].map((b) => {
          const n = enStock(p, b), max = capacite(p, b), k = n / max
          return (
            <li key={b}><div className={`carte fiche p-4!`}>
              <span className={`socle w-full ${n ? '' : 'terne'}`}><Objet quoi={b} taille={88} /></span>
              <span className="text-[17px] leading-tight font-bold">{BIENS[b].nom}</span>
              <span className="chiffres text-[22px]">{nombre(n)}<span className="text-[14px] text-encre-2"> / {nombre(max)}</span></span>
              <Jauge nom={`Place prise : ${BIENS[b].nom}`} part={k} ton={k >= 0.99 ? 'alerte' : 'vert'} className="w-full" />
              <span className="mt-1 text-[14px] leading-snug text-encre-2">{k >= 0.99 ? 'Plein : vends-en ou agrandis.' : source(b)}</span>
            </div></li>
          )
        })}</ul>
      )}
    </Panneau>
  )
}
function Repas({ p }: { p: Partie }) {
  const n = partsRepas(p)
  return (
    <>
      <p className="mb-2 max-w-[60ch] text-encre-2">{p.repas ? <>Au menu : <b className="text-encre">{BIENS[p.repas.plat].nom}</b>, encore {duree(p.repas.fin - p.t)}. Un autre repas le remplace.</> : <>Un plat par habitant ({nombre(n)}), et tout le village est de meilleure humeur pendant {HEURES_REPAS} h.</>}</p>
      <ul className="etagere">{PLATS.map((b) => { const a = enStock(p, b), ok = a >= n; return (
        <li key={b}><div className="carte fiche p-4!">
          <span className={`socle w-full ${ok ? '' : 'terne'}`}><Objet quoi={b} taille={80} /></span><span className="text-[17px] leading-tight font-bold">{BIENS[b].nom}</span>
          <span className="text-[14px] text-encre-2">+{bonusRepas(p, b)} de bonheur</span>
          <Bouton variante={ok ? 'principal' : 'second'} className="mt-auto w-full px-3!" disabled={!ok} onClick={() => agir((q) => offrirRepas(q, b), 'fini')}>{ok ? 'Offrir' : `${nombre(a)}/${nombre(n)}`}</Bouton>
        </div></li>
      ) })}</ul>
    </>
  )
}

/** Le marché : tout se vend, au cours du jour. */
export function Marche() {
  const p = usePartie(), [b, setB] = useState<Bien | null>(null), [k, setK] = useState(1), l = [...MATIERES, ...PRODUITS].filter((e) => enStock(p, e) >= 1 || (MATIERES as Bien[]).includes(e)).sort((x, y) => C.cours(p, y) - C.cours(p, x))
  if (!niveauDe(p, 'marche')) return <Panneau titre="Marché"><p className="carte">Construis d’abord un Marché. Il s’ouvre avec la Grande Salle 2.</p></Panneau>
  const bon = (e: Bien) => { const c = C.cours(p, e); return c >= 0.75 ? { nom: 'Bon prix', ton: 'text-vert', icone: 'haut' as const } : c <= 0.64 ? { nom: 'Prix bas', ton: 'text-alerte', icone: 'bas' as const } : { nom: 'Prix moyen', ton: 'text-encre-2', icone: 'moins' as const } }
  if (b) {
    const libre = Math.max(0, enStock(p, b) - C.promis(p, b)), n = Math.floor(enStock(p, b) * k), matiere = (MATIERES as Bien[]).includes(b), achat = Math.max(1, Math.min(50, Math.floor(capacite(p, b) - enStock(p, b))))
    return (
      <Panneau plein titre={BIENS[b].nom} droite={<Bouton icone="retour" className="px-4!" onClick={() => { setB(null); setK(1) }}>Tous les prix</Bouton>}>
        <div className="grid items-center gap-6 landscape:grid-cols-[0.6fr_1.3fr_0.9fr]">
          <div className="text-center"><span className="socle mx-auto w-full max-w-44"><Objet quoi={b} taille={128} /></span><p className={`font-bold ${bon(b).ton}`}>{bon(b).nom} aujourd’hui</p></div>
            <div className="carte grid gap-3 p-5!">
              <h3>Vendre</h3>
              <Onglets nom="Quantité" valeur={String(k)} onChange={(v) => setK(Number(v))} options={[{ v: '0.25', nom: 'Un quart' }, { v: '0.5', nom: 'La moitié' }, { v: '1', nom: 'Tout' }]} />
              {n > libre && <p className="text-[15px] text-encre-2">Attention : {nombre(C.promis(p, b))} sont promis à des commandes.</p>}
              <Bouton variante="principal" disabled={n < 1} onClick={(e) => { const c = e.currentTarget.getBoundingClientRect(); if (agir((q) => C.vendre(q, b, n), 'pieces')) envoler('pieces', c.left + c.width / 2, c.top) }}>Vendre {nombre(n)} <Somme quoi="pieces" n={C.prixVente(p, b, n)} plus /></Bouton>
            </div>
            {matiere && <div className="carte grid gap-3 p-5!"><h3>Acheter</h3><Bouton disabled={capacite(p, b) - enStock(p, b) < 1} onClick={() => agir((q) => C.acheter(q, b, achat), 'depot')}>Acheter {achat} <Somme quoi="pieces" n={C.prixAchat(b, achat)} a={p.pieces} /></Bouton></div>}
        </div>
      </Panneau>
    )
  }
  return (
    <Panneau plein titre="Marché" droite={<span className="sceau text-[17px]!"><Somme quoi="pieces" n={p.pieces} /></span>}>
      <p className="mb-2 text-encre-2">Les prix changent chaque jour. Touche un bien pour le vendre{', ou pour acheter une matière'}.</p>
      <ul className="etagere">{l.map((e) => { const f = bon(e); return <li key={e}><button type="button" className="touche-carte fiche" onClick={() => setB(e)}><span className="socle w-full"><Objet quoi={e} taille={84} /></span><span className="leading-tight font-bold">{BIENS[e].nom}</span><span className="tab text-[14px] text-encre-2">{nombre(enStock(p, e))} en réserve</span><span className={`mt-auto inline-flex items-center gap-1 text-[15px] font-bold ${f.ton}`}><Icone nom={f.icone} taille={18} />{f.nom}</span></button></li> })}</ul>
    </Panneau>
  )
}

/** Le quai : qui demande quoi, et ce que ça rapporte. */
export function Commandes() {
  const p = usePartie(), nav = useNavigate(), l = C.commandes(p), attend = p.quai.flatMap((c) => ('id' in c ? [] : [c.retour])).sort((a, b) => a - b)[0]
  if (!niveauDe(p, 'quai')) return <Panneau titre="Commandes"><p className="carte">Construis le Quai des commandes : des gens viendront te passer commande.</p><Bouton variante="principal" className="mt-4" onClick={() => nav('/construire')}>Construire</Bouton></Panneau>
  return (
    <Panneau plein titre="Commandes" droite={attend !== undefined && <span className="sceau tab"><Icone nom="horloge" taille={18} />Prochaine {duree(Math.max(0, attend - p.t))}</span>}>
      {!l.length && <p className="carte max-w-[460px]">Personne pour l’instant. Le livreur regarde la route.</p>}
      <ul className="etagere etagere-large">{l.map((c) => {
        const qui = CLIENTS[c.qui % CLIENTS.length]!, pret = assez(p, c.lots)
        return (
          <li key={c.id}><div className={`carte flex h-full flex-col gap-2.5 p-4! ${pret ? 'outline-3 outline-(--vert)' : ''}`}>
            <div><p className="text-[18px] leading-tight font-bold">{qui.nom}</p><p className="mt-1 line-clamp-2 text-[14px] leading-snug text-encre-2">« {qui.mots[c.mot % qui.mots.length]} »</p></div>
            <ul className="grid gap-1.5">{c.lots.map((e) => { const a = enStock(p, e.bien), ok = a >= e.n; return <li key={e.bien} className="flex items-center gap-3"><Objet quoi={e.bien} taille={36} /><span className="min-w-0 flex-1"><span className="flex justify-between gap-2 font-semibold"><span className="truncate first-letter:uppercase">{nomDe(e.bien, e.n)}</span><span className={`tab ${ok ? 'text-vert' : ''}`}>{nombre(Math.min(a, e.n))}/{nombre(e.n)}</span></span><Jauge part={a / e.n} ton={ok ? 'vert' : 'accent'} className="mt-1" /></span></li> })}</ul>
            <div className="mt-auto flex items-center gap-2">
              <Bouton variante={pret ? 'principal' : 'second'} disabled={!pret} className="flex-1 px-3!" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (agir((q) => C.livrer(q, c.id), 'pieces')) { envoler('pieces', r.left + r.width / 2, r.top, 6); if (c.medailles) envoler('medailles', r.left + r.width / 2, r.top, 2) } }}>{pret ? 'Livrer' : 'Pas encore'} <Somme quoi="pieces" n={C.paieCommande(p, c)} plus />{c.medailles > 0 && <Somme quoi="medailles" n={c.medailles} plus />}</Bouton>
              <BoutonIcone icone="corbeille" nom={`Refuser la commande de ${qui.nom}`} onClick={() => agir((q) => C.refuser(q, c.id), 'leve')} />
            </div>
          </div></li>
        )
      })}</ul>
    </Panneau>
  )
}
