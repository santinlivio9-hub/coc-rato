import { useNavigate, useSearchParams } from 'react-router'
import { AIDES, COURS_COUT, COURS_DUREE, DEBLOQUE, EQUIPIERS, FORCE, HEROS, TYPES_AIDES, TYPES_EQUIPIERS } from '../catalogue/equipiers.ts'
import { NIVEAU_MAX } from '../catalogue/economie.ts'
import * as Q from '../domaine/equipe.ts'
import { medaillesPour } from '../domaine/partie.ts'
import { duree } from '../domaine/temps.ts'
import { enStock, niveauDe, niveauSalle } from '../domaine/village.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { Bouton, BoutonIcone, Jauge, Portrait, Somme } from '../ui/base.tsx'
import { Panneau } from '../ui/Panneau.tsx'
import { Icone } from '../ui/icones.tsx'

/** L'équipe de pillage. Chaque départ se paie en shakers. */
export function Equipe() {
  const p = usePartie(), nav = useNavigate(), vue = useSearchParams()[0].get('vue') ?? 'gens', places = Q.places(p), pris = Q.placesPrises(p.equipe), reforme = Q.prixReformer(p), sac = Object.values(p.aides).reduce((s, n) => s + n!, 0), sacMax = Q.aidesMax(p), shakers = enStock(p, 'shaker')
  return (
    <Panneau titre="Équipe" droite={<><span className="sceau"><Somme quoi="shaker" n={shakers} /></span><span className="sceau tab"><Icone nom="amis" taille={16} />{pris}/{places}<span className="sr-only"> places</span></span></>}>
      {!places && <p className="carte mb-2">Construis un Vestiaire et une Salle d’entraînement pour avoir une équipe.</p>}
      {vue === 'gens' && <ul className="etagere">
        {reforme > 0 && <li><button type="button" className="touche-carte fiche justify-center" onClick={() => agir(Q.reformer, 'depot')}><Icone nom="retablir" taille={31} className="text-accent-texte" /><span className="text-[14px] leading-tight font-bold">Refaire la dernière équipe</span><span className="mt-1 font-bold"><Somme quoi="shaker" n={reforme} a={shakers} /></span></button></li>}
        {TYPES_EQUIPIERS.map((t) => {
        const f = EQUIPIERS[t], ok = Q.debloque(p, t), n = p.equipe[t] ?? 0
        return (
          <li key={t}><div className={`carte fiche p-3!`}>
            <span className={`socle w-full ${ok ? '' : 'terne'}`}><Portrait type={t} taille={59} /></span>
            <span className="text-[14px] font-bold">{f.nom} {ok && <span className="text-[12px] text-encre-2">niv. {Q.niveauEquipier(p, t)}</span>}</span>
            <span className="text-[12px] leading-snug text-encre-2">{f.role}</span>
            {ok ? <><span className="mt-auto flex items-center gap-2.5 pt-1 text-[12px] font-semibold"><Somme quoi="shaker" n={Q.coutEquipier(p, t)} taille={16} /><span>{f.places} place{f.places > 1 ? 's' : ''}</span></span>
              <span className="flex items-center gap-1" data-son="autre"><BoutonIcone icone="moins" nom={`Renvoyer : ${f.nom}`} disabled={!n} onClick={() => agir((q) => Q.renvoyer(q, t), 'appui')} /><span className="chiffres min-w-8 text-[18px]"><span className="sr-only">Dans l’équipe : </span>{n}</span><BoutonIcone icone="plus" nom={`Entraîner : ${f.nom}`} disabled={pris + f.places > places} onClick={() => agir((q) => Q.entrainer(q, t), 'depot')} /></span></>
              : <span className="mt-auto inline-flex items-center gap-1.5 text-[12px] font-semibold"><Icone nom="cadenas" taille={13} className="shrink-0" />Salle d’entraînement {DEBLOQUE[t]}</span>}
          </div></li>
        )
      })}
        {niveauDe(p, 'coach') > 0 && <li><button type="button" className="touche-carte fiche justify-center" onClick={() => nav('/coach')}><Icone nom="haut" taille={31} className="text-accent-texte" /><span className="text-[14px] font-bold">Améliorer un équipier</span><span className="text-[12px] text-encre-2">Bureau du coach</span></button></li>}
      </ul>}
      {vue === 'heros' && <ul className="etagere">{(['livio', 'rato'] as const).map((h) => { const la = Q.heros(p).includes(h), r = (p.repos[h] ?? 0) - p.t; return (
        <li key={h}><button type="button" className="touche-carte fiche" onClick={() => nav(`/heros/${h}`)}><span className={`socle w-full ${la ? '' : 'terne'}`}><Portrait type={h} taille={84} /></span><span className="text-[14.5px] font-bold">{HEROS[h].nom}</span><span className="text-[12px] text-encre-2">{!la ? (niveauSalle(p) < HEROS[h].salle ? `Grande Salle ${HEROS[h].salle}` : 'Construis le Podium') : r > 0 ? `Au repos, ${duree(r)}` : 'Part avec toi'}</span></button></li>
      ) })}</ul>}
      {vue === 'aides' && <ul className="etagere">{TYPES_AIDES.map((a) => { const ferme = niveauSalle(p) < AIDES[a].salle; return (
        <li key={a}><div className="carte fiche p-3!"><Icone nom={a} taille={59} className={a === 'shaker' ? 'text-vert' : 'text-violet'} /><span className="text-[14px] font-bold">{AIDES[a].nom} × {p.aides[a] ?? 0}</span><span className="text-[12px] leading-snug text-encre-2">{ferme ? `Demande la Grande Salle ${AIDES[a].salle}.` : AIDES[a].role}</span><Bouton className="mt-auto w-full px-3!" disabled={ferme || sac >= sacMax} onClick={() => agir((q) => Q.preparerAide(q, a), 'depot')}>{sac >= sacMax && !ferme ? 'Sac plein' : <>Préparer <Somme quoi="shaker" n={Q.coutAide(p, a)} a={shakers} /></>}</Bouton></div></li>
      ) })}</ul>}
    </Panneau>
  )
}

/** Le Bureau du coach : un équipier à la fois monte de niveau. */
export function Coach() {
  const p = usePartie(), b = niveauDe(p, 'coach'), c = p.cours
  return (
    <Panneau titre="Cours du coach" droite={b > 0 && <span className="sceau">Niveau {b}</span>}>
      {!b && <p className="carte mb-2 max-w-[560px]">Construis un Bureau du coach pour rendre tes équipiers plus forts. Il s’ouvre avec la Grande Salle 3.</p>}
      {c && <div className="carte mb-2.5 flex max-w-[620px] flex-wrap items-center gap-3 p-3!"><Portrait type={c.type} taille={50} /><div className="min-w-0 flex-1"><p className="mb-1.5 font-bold">{EQUIPIERS[c.type].nom} : encore {duree(c.fin - p.t)}</p><Jauge nom="Avancement du cours" part={1 - (c.fin - p.t) / c.duree} /></div><Bouton variante="principal" onClick={() => agir(Q.finirCours, 'fini')}>Finir <Somme quoi="medailles" n={medaillesPour(c.fin - p.t)} a={p.medailles} /></Bouton></div>}
      <ul className="etagere">{TYPES_EQUIPIERS.map((t) => {
        const n = Q.niveauEquipier(p, t), bloque = !Q.debloque(p, t) ? 'Pas encore débloqué' : n >= NIVEAU_MAX ? 'Niveau maximum' : n >= b ? `Bureau du coach ${n + 1}` : null
        return (
          <li key={t}><div className={`carte fiche p-3!`}><span className={`socle w-full ${bloque && n < b ? 'terne' : ''}`}><Portrait type={t} taille={67} /></span><span className="text-[14px] font-bold">{EQUIPIERS[t].nom}</span><span className="text-[12px] text-encre-2">Niveau {n}{!bloque && ` · +${Math.round((FORCE[n]! / FORCE[n - 1]! - 1) * 100)} % de force`}</span>
            {bloque ? <span className="mt-auto inline-flex items-center gap-1.5 text-[12px] font-semibold"><Icone nom="cadenas" taille={13} />{bloque}</span> : <><span className="tab text-[12px] text-encre-2">{duree(COURS_DUREE[n]!)}</span><Bouton className="mt-auto w-full px-3!" disabled={!!c} aria-label={`Cours pour ${EQUIPIERS[t].nom}, ${COURS_COUT[n]} pièces`} onClick={() => agir((q) => Q.prendreCours(q, t))}><Somme quoi="pieces" n={COURS_COUT[n]!} a={p.pieces} /></Bouton></>}
          </div></li>
        )
      })}</ul>
    </Panneau>
  )
}
