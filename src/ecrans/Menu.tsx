import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BATIMENTS, TYPES } from '../catalogue/batiments.ts'
import * as J from '../domaine/partie.ts'
import { succesAPrendre } from '../domaine/succes.ts'
import { duree } from '../domaine/temps.ts'
import { agir, lire, poser, usePartie } from '../etat/jeu.ts'
import { changerMode, lireMode, useMode } from '../etat/mode.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, BoutonIcone, Panneau, Vignette } from '../ui/base.tsx'
import { Icone, type NomIcone } from '../ui/icones.tsx'

export function amenager() { changerMode({ m: 'amenager', places: J.lireBase(lire()), passe: [], futur: [], tenu: [], rangee: true }) }

export function Menu() {
  const nav = useNavigate(), aPrendre = succesAPrendre(usePartie())
  const l: [NomIcone, string, string, () => void][] = [
    ['deplacer', 'Aménager', 'Tout déplacer, trois plans gardés', () => { amenager(); nav('/', { replace: true }) }],
    ['liste', 'Mes bâtiments', 'La base en liste', () => nav('/batiments')],
    ['bouclier', 'Journal', 'Tes combats et les attaques de La Flemme', () => nav('/journal')],
    ['record', 'Succès', aPrendre ? `${aPrendre} à prendre` : 'Des médailles à gagner', () => nav('/succes')],
    ['reglage', 'Réglages', 'Sons, thème, sauvegarde', () => nav('/reglages')],
  ]
  return (
    <Panneau titre="Menu">
      <ul className="groupe">{l.map(([i, nom, dit, f]) => <li key={nom}><button type="button" className="tuile px-4! active:bg-surface-2" onClick={f}><Icone nom={i} className="text-accent-texte" /><span className="min-w-0 flex-1"><span className="block font-semibold">{nom}</span><span className="block text-[15px] text-encre-2">{dit}</span></span><Icone nom="suivant" taille={18} className="text-encre-2" /></button></li>)}</ul>
    </Panneau>
  )
}

/** La base en liste : tout ce que fait le doigt sur le terrain se fait aussi d'ici, au lecteur d'écran compris. */
export function Liste() {
  const p = usePartie(), nav = useNavigate()
  const recolte = p.batiments.some((b) => J.contenu(b, p.t) >= 1)
  return (
    <Panneau titre="Mes bâtiments" pied={<Bouton className="flex-1" variante="principal" disabled={!recolte} onClick={() => { const g = J.recolter(lire()); if (g.partie === lire()) annoncer('Tes réserves sont pleines.'); else { poser(g.partie); annoncer(`Récolté : ${g.fonte} de fonte, ${g.proteines} de protéines.`) } }}>Tout récolter</Bouton>}>
      <ul className="groupe">
        {TYPES.filter((t) => t !== 'mur').flatMap((t) => p.batiments.filter((b) => b.type === t)).map((b) => (
          <li key={b.id} className="flex items-center">
            <button type="button" className="tuile active:bg-surface-2" onClick={() => nav(`/batiment/${b.id}`)}><Vignette type={b.type} niveau={b.niveau} taille={42} /><span className="min-w-0 flex-1"><span className="block font-semibold">{BATIMENTS[b.type].nom}</span><span className="block text-[14px] text-encre-2">{b.chantier ? `Chantier : ${duree(b.chantier.fin - p.t)}` : BATIMENTS[b.type].cout.length > 1 ? `Niveau ${b.niveau}` : BATIMENTS[b.type].famille === 'piege' ? 'Prêt' : 'Décor'} · colonne {b.x + 1}, ligne {b.y + 1}</span></span></button>
            <BoutonIcone icone="deplacer" nom={`Déplacer ${BATIMENTS[b.type].le}`} className="mr-2" onClick={() => { changerMode({ m: 'pose', type: b.type, id: b.id, x: b.x, y: b.y }); nav('/', { replace: true }) }} />
          </li>
        ))}
        {(() => { const m = p.batiments.filter((b) => b.type === 'mur'); return m.length > 0 && <li><button type="button" className="tuile active:bg-surface-2" onClick={() => nav(`/murs/${m[0]!.id}`)}><Vignette type="mur" niveau={m[0]!.niveau} taille={42} /><span className="font-semibold">Murs : {m.length}</span></button></li> })()}
      </ul>
    </Panneau>
  )
}

/** Trois plans de base gardés. */
export function Plans() {
  const p = usePartie(), nav = useNavigate(), mode = useMode(), [sur, setSur] = useState<number | null>(null)
  const ouvrir = (i: number) => {
    const l = J.placesDuPlan(p, i)
    if (!l) { annoncer('Ce plan ne rentre plus sur le terrain.'); return }
    const m = lireMode()
    if (m.m !== 'amenager') amenager()
    const n = lireMode()
    if (n.m === 'amenager') changerMode({ ...n, passe: [...n.passe, n.places], futur: [], tenu: [], places: l })
    nav('/', { replace: true })
  }
  const garder = (i: number) => {
    const m = lireMode()
    if (p.plans[i] && sur !== i) { setSur(i); return }
    setSur(null)
    if (agir((q) => ({ ok: true, partie: J.garderPlan(q, i, `Plan ${i + 1}`, m.m === 'amenager' ? m.places : J.lireBase(q)) }))) annoncer(`Plan ${i + 1} gardé.`)
  }
  return (
    <Panneau titre="Plans de base">
      <p className="mb-3 px-1 text-[15px] text-encre-2">{mode.m === 'amenager' ? 'Garde ce que tu as sous les yeux, ou essaie un plan : rien ne bouge pour de vrai avant « Garder ».' : 'Garde ta base actuelle, ou essaie un plan.'}</p>
      <div className="grid gap-2.5">{p.plans.map((q, i) => (
        <div key={i} className="carte flex items-center gap-3 p-3!">
          {q ? <Mini places={q.places} types={p.batiments} /> : <span className="creux grid size-[84px] place-items-center rounded-s bg-surface-2 text-[14px] text-encre-2">Vide</span>}
          <div className="min-w-0 flex-1"><p className="mb-1.5 font-bold">Plan {i + 1}</p><div className="flex flex-wrap gap-2"><Bouton className="px-4!" onClick={() => garder(i)}>{sur === i ? 'Oui, remplacer' : 'Garder ici'}</Bouton>{q && <Bouton className="px-4!" onClick={() => ouvrir(i)}>Essayer</Bouton>}</div></div>
        </div>
      ))}</div>
    </Panneau>
  )
}
const COULEUR = { coeur: '#ffb238', ressources: '#7ee6b0', equipe: '#c9a6ff', defense: '#ff7a6b', mur: '#9aa3ab', piege: '#ffd25a', decor: '#6b8f4e' }
export function Mini({ places, types, taille = 84 }: { places: { id: number; x: number; y: number }[]; types: { id: number; type: keyof typeof BATIMENTS }[]; taille?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 28 28" width={taille} height={taille} className="shrink-0 rounded-s bg-surface-2">{places.map((q) => { const t = types.find((b) => b.id === q.id)?.type; return t && <rect key={q.id} x={q.x + 0.1} y={q.y + 0.1} width={BATIMENTS[t].taille - 0.2} height={BATIMENTS[t].taille - 0.2} rx="0.3" fill={COULEUR[BATIMENTS[t].famille]} /> })}</svg>
}
