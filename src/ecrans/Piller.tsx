import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BIENS, type Bien } from '../catalogue/biens.ts'
import { BATIMENTS } from '../catalogue/batiments.ts'
import { CAMPAGNE, TOUTES } from '../catalogue/campagne.ts'
import { gainEtage, TOURNEE } from '../catalogue/jour.ts'
import { HEURES_VOISIN } from '../catalogue/economie.ts'
import { TROPHEE_DE, VOISINS } from '../catalogue/ennemis.ts'
import { lireDessin, ouverte, prochaine } from '../domaine/campagne.ts'
import type { Butin } from '../domaine/combat/types.ts'
import * as R from '../domaine/raid.ts'
import { duree } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { niveauSalle } from '../domaine/village.ts'
import { prevoir } from '../etat/combat.ts'
import { lire, usePartie } from '../etat/jeu.ts'
import { Bouton, Disques, Jauge, Objet, Onglets, Portrait, Somme, Vignette } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone } from '../ui/icones.tsx'
import { Gains } from './Jour.tsx'

type Vue = 'voisins' | 'tournee' | (typeof CAMPAGNE)[number]['id']
const Tresor = ({ b, bien }: { b: Butin; bien: Bien }) => <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px] font-bold"><Somme quoi="pieces" n={b.pieces} />{b.caisses > 0 && <span className="inline-flex items-center gap-1.5"><Icone nom="colis" taille={18} className="text-or" /><span className="tab">{b.caisses}</span><Objet quoi={bien} taille={21} /><span className="sr-only">caisses, surtout {BIENS[bien].plusieurs}</span></span>}</p>

/** La vallée : les voisins, qui refont leurs réserves, et les 24 villages tenus par La Flemme. */
export function Piller() {
  const p = usePartie(), nav = useNavigate(), suite = prochaine(p.campagne), [vue, setVue] = useState<Vue>('voisins'), a = R.attaquantDe(p), pret = a.troupes.length + a.heros.length > 0, q = CAMPAGNE.find((e) => e.id === vue)
  const chez = (id: string) => { const v = VOISINS.find((e) => e.id === id)!, c = R.raidVoisin(lire(), v); prevoir({ lieu: { genre: 'voisin', id }, nom: v.nom, config: c, quartier: 'maison', bien: v.bien }); nav('/combat', { replace: true }) }
  const liberer = (id: string) => { const b = TOUTES.find((e) => e.id === id)!, base = lireDessin(b); prevoir({ lieu: { genre: 'campagne', id }, nom: b.nom, config: R.raidCampagne(lire(), id, base), quartier: b.quartier, bien: base.bien!, idee: b.idee }); nav('/combat', { replace: true }) }
  const monter = () => { const q = lire(), n = R.etageSuivant(q), c = R.raidEtage(q); prevoir({ lieu: { genre: 'tournee', id: String(n) }, nom: `Tournée, étage ${n}`, config: c, quartier: CAMPAGNE[Math.floor((n - 1) / 5) % CAMPAGNE.length]!.id, bien: c.base.bien ?? 'bois' }); nav('/combat', { replace: true }) }
  return (
    <Panneau titre="Piller" rayons={<Onglets nom="Où aller" valeur={vue} onChange={setVue} options={[{ v: 'voisins' as Vue, nom: 'Voisins' }, { v: 'tournee' as Vue, nom: 'Tournée' }, ...CAMPAGNE.map((e) => ({ v: e.id as Vue, nom: <>{e.nom}{e.bases.some((b) => b.id === suite?.id) && <Icone nom="drapeau" taille={13} className="ml-1.5 inline" />}</> }))]} />}>
      {!pret && <p className="mb-2 flex items-center gap-2.5 font-semibold"><Portrait type="basketteur" taille={34} />Personne pour y aller. Entraîne quelques équipiers d’abord.<Bouton className="ml-auto" icone="amis" onClick={() => nav('/equipe', { replace: true })}>Équipiers</Bouton></p>}
      {q ? <Quartier p={p} q={q} pret={pret} aller={liberer} /> : vue === 'tournee' ? <Tournee p={p} pret={pret} aller={monter} /> : <Voisins p={p} pret={pret} aller={chez} />}
    </Panneau>
  )
}
/** La Tournée : une suite sans fin de villages, un étage à la fois. */
function Tournee({ p, pret, aller }: { p: Partie; pret: boolean; aller: () => void }) {
  const n = R.etageSuivant(p), ouvert = niveauSalle(p) >= TOURNEE.salle, c = R.raidEtage(p), s = R.salleEtage(n), apres = [n + 1, n + 2, n + 3], gros = [5, 10, 20].map((k) => Math.ceil((n + 0.5) / k) * k).filter((k, i, l) => k > n + 3 && l.indexOf(k) === i).slice(0, 2)
  return (
    <ul className="etagere etagere-large">
      <li><div className="carte fiche fiche-large">
        <span className="flex w-full items-center gap-2.5 text-left"><span className={`socle shrink-0 ${ouvert ? '' : 'opacity-60'}`}><Vignette type="canape-geant" niveau={s} taille={62} /></span><span className="chiffres text-[20px] leading-tight">Étage {n}</span></span>
        <span className="text-[12.5px] leading-snug text-encre-2">Village de Grande Salle {s}. Un disque suffit pour monter.</span>
        <div className="mt-auto grid w-full gap-2 pt-2">{ouvert ? <><Tresor b={c.base.butin} bien={c.base.bien ?? 'bois'} /><span className="flex items-center justify-center gap-2 text-[12.5px]">À la clé : <Gains p={p} c={gainEtage(n)} /></span>{s > niveauSalle(p) && <span className="text-[12px] text-encre-2">Conseillé : Grande Salle {s}</span>}<Bouton variante="principal" className="w-full" disabled={!pret} onClick={aller}>Y aller</Bouton></> : <span className="inline-flex min-h-10 items-center justify-center gap-1.5 font-semibold"><Icone nom="cadenas" taille={14} />Grande Salle {TOURNEE.salle}</span>}</div>
      </div></li>
      <li><div className="carte fiche fiche-large items-stretch! text-left!">
        <span className="text-[15px] leading-tight font-bold">Les étages suivants</span>
        <ul className="mt-1 grid gap-2">{[...apres, ...gros].map((k) => <li key={k} className="flex items-center justify-between gap-2.5"><span className="tab font-semibold">Étage {k}</span><Gains p={p} c={gainEtage(k)} taille={16} /></li>)}</ul>
        <span className="mt-auto pt-2 text-[12px] leading-snug text-encre-2">{p.etage ? `${p.etage} étage${p.etage > 1 ? 's' : ''} gagné${p.etage > 1 ? 's' : ''}. ` : ''}Il n’y a pas de dernier étage. On a cherché.</span>
      </div></li>
    </ul>
  )
}
function Voisins({ p, pret, aller }: { p: Partie; pret: boolean; aller: (id: string) => void }) {
  const la = new Set(R.connus(p).map((v) => v.id))
  return (
    <ul className="etagere etagere-large">{[...VOISINS].sort((x, y) => x.salle - y.salle).map((v) => {
      const ok = la.has(v.id), part = R.partVoisin(p, v.id), c = ok ? R.raidVoisin(p, v) : null, vide = part < 0.15
      return (
        <li key={v.id}><div className={`carte fiche fiche-large`}>
          <div className="flex w-full items-center gap-2.5 text-left"><span className={`socle shrink-0 ${ok ? '' : 'terne'}`}><Vignette type={v.special} niveau={ok ? R.niveauVoisin(p, v) : 1} taille={67} /></span><span className="text-[15px] leading-tight font-bold">{v.nom}</span></div>
          <span className="text-[12.5px] leading-snug text-encre-2">{v.dit}</span>
          <div className="mt-auto grid w-full gap-2 pt-2">
            {c ? <><Tresor b={c.base.butin} bien={v.bien} />{part < 1 && <><Jauge nom="Réserves refaites" part={part} ton="vert" /><span className="tab text-[11.5px] text-encre-2">Pleines dans {duree((1 - part) * HEURES_VOISIN * 3600)}</span></>}
              <Bouton variante="principal" className="w-full" disabled={!pret || vide} onClick={() => aller(v.id)}>{vide ? 'Plus rien à prendre' : 'Y aller'}</Bouton></>
              : <span className="inline-flex items-center justify-center gap-1.5 font-semibold"><Icone nom="cadenas" taille={14} />Grande Salle {v.salle}</span>}
          </div>
        </div></li>
      )
    })}</ul>
  )
}
function Quartier({ p, q, pret, aller }: { p: Partie; q: (typeof CAMPAGNE)[number]; pret: boolean; aller: (id: string) => void }) {
  const s = niveauSalle(p), t = TROPHEE_DE[q.id as keyof typeof TROPHEE_DE], libres = q.bases.filter((b) => p.campagne[b.id]).length
  return (
      <ul className="etagere etagere-large">
        <li><div className="carte fiche fiche-large"><span className={`socle w-full ${libres === 6 ? '' : 'opacity-70'}`}><Vignette type={t} taille={73} /></span><span className="text-[12.5px] leading-snug text-encre-2">{q.dit}</span><b className="mt-auto">{libres === 6 ? `Quartier libéré. ${BATIMENTS[t].nom} gagné` : `${libres} sur 6 libérés. À la clé : ${BATIMENTS[t].nom}`}</b><Jauge nom="Villages libérés" part={libres / 6} ton="vert" className="mt-1 w-full" /></div></li>
        {q.bases.map((b, i) => {
        const o = ouverte(p.campagne, b.id), n = p.campagne[b.id] ?? 0, base = lireDessin(b), c = R.raidCampagne(p, b.id, base)
        return (
          <li key={b.id}><div className={`carte fiche fiche-large`}>
            <span className="flex w-full items-center justify-between"><span className="chiffres text-[20px] leading-none">{i + 1}</span><Disques n={n} taille={21} /></span>
            <span className="text-[15px] leading-tight font-bold">{b.nom}</span>
            <span className="text-[12.5px] leading-snug">{b.idee}</span>
            <div className="mt-auto grid w-full gap-2 pt-2">
              <Tresor b={c.base.butin} bien={base.bien!} />
              {b.salle > s && o && <span className="text-[12px] text-encre-2">Conseillé : Grande Salle {b.salle}</span>}
              <Bouton variante={n === 3 ? 'second' : 'principal'} className="w-full" disabled={!o || !pret} onClick={() => aller(b.id)}>{!o ? 'Libère le précédent' : n === 3 ? 'Y retourner' : 'Libérer'}</Bouton>
            </div>
          </div></li>
        )
      })}</ul>
  )
}
