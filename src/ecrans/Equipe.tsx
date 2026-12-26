import { useNavigate } from 'react-router'
import { AIDES, COURS_COUT, COURS_DUREE, DEBLOQUE, EQUIPIERS, FORCE, TYPES_AIDES, TYPES_EQUIPIERS } from '../catalogue/equipiers.ts'
import { NIVEAU_MAX } from '../catalogue/economie.ts'
import * as J from '../domaine/partie.ts'
import { duree, nombre } from '../domaine/temps.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { Bouton, BoutonIcone, Jauge, Niveau, Panneau, Portrait, Prix } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

export function Equipe() {
  const p = usePartie(), nav = useNavigate(), places = J.places(p), pris = J.placesPrises(p.equipe), reforme = J.prixReformer(p), heros = J.heros(p), sac = Object.values(p.aides).reduce((s, n) => s + n!, 0), sacMax = J.aidesMax(p)
  return (
    <Panneau titre="Équipe" large droite={<span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5"><Icone nom="amis" taille={20} /><span className="chiffres">{pris}/{places}</span><span className="sr-only">places</span></span>}
      pied={reforme > 0 ? <Bouton variante="principal" className="flex-1" onClick={() => agir(J.reformer, 'depot')}>Reformer l’équipe <Prix r="proteines" n={reforme} neutre /></Bouton> : undefined}>
      <Jauge nom="Places prises" part={places ? pris / places : 0} className="mb-3" />
      <ul className="grid gap-2 landscape:grid-cols-2">
        {TYPES_EQUIPIERS.map((t) => {
          const f = EQUIPIERS[t], ok = J.debloque(p, t), n = p.equipe[t] ?? 0
          return (
            <li key={t} className={`carte p-2.5! ${ok ? '' : 'opacity-70'}`}>
              <div className="flex items-center gap-2.5">
                <Portrait type={t} taille={52} buste className={ok ? '' : 'grayscale'} />
                <div className="min-w-0 flex-1">
                  <p className="leading-tight font-bold">{f.nom}</p>
                  {ok ? <p className="mt-1 flex items-center gap-2 text-[14px]"><span className="whitespace-nowrap text-encre-2">Niv. {J.niveauEquipier(p, t)}</span><Prix r="proteines" n={J.coutEquipier(p, t)} taille={15} /></p>
                    : <p className="mt-0.5 flex items-center gap-1 text-[14px] font-semibold"><Icone nom="cadenas" taille={14} className="shrink-0" />Salle d’entraînement {DEBLOQUE[t]}</p>}
                </div>
                {ok && <div className="flex items-center" data-son="autre">
                  <BoutonIcone icone="moins" nom={`Renvoyer : ${f.nom}`} disabled={!n} onClick={() => agir((q) => J.renvoyer(q, t), 'appui')} />
                  <span className="chiffres min-w-8 text-center text-[19px]"><span className="sr-only">Dans l’équipe : </span>{n}</span>
                  <BoutonIcone icone="plus" nom={`Entraîner : ${f.nom}`} disabled={pris + f.places > places} onClick={() => agir((q) => J.entrainer(q, t), 'depot')} />
                </div>}
              </div>
              <p className="mt-1.5 px-1 text-[14px] leading-snug text-encre-2">{f.role} {f.places} place{f.places > 1 ? 's' : ''}.</p>
            </li>
          )
        })}
      </ul>
      {sacMax > 0 && <><h3 className="mt-5 mb-2">Aides <span className="text-encre-2">{sac}/{sacMax}</span></h3>
        <ul className="grid gap-2 landscape:grid-cols-2">{TYPES_AIDES.map((a) => <li key={a} className="carte flex items-center gap-3 p-2.5!"><Icone nom={a} taille={32} className={a === 'shaker' ? 'text-vert' : 'text-violet'} /><div className="min-w-0 flex-1"><p className="leading-tight font-bold">{AIDES[a].nom} <span className="chiffres">× {p.aides[a] ?? 0}</span></p><p className="text-[13.5px] leading-snug text-encre-2">{J.niveauSalle(p) < AIDES[a].salle ? `Demande la Grande Salle ${AIDES[a].salle}.` : AIDES[a].role}</p></div><Bouton className="px-3.5!" disabled={sac >= sacMax || J.niveauSalle(p) < AIDES[a].salle} aria-label={`Préparer : ${AIDES[a].nom}`} onClick={() => agir((q) => J.preparerAide(q, a), 'depot')}><Prix r="proteines" n={J.coutAide(p, a)} /></Bouton></li>)}</ul></>}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Bouton icone="couronne" className="px-3!" onClick={() => nav('/heros/livio')}>Héros{heros.some((h) => (p.repos[h] ?? 0) > p.t) ? ' (au repos)' : ''}</Bouton>
        <Bouton icone="haut" className="px-3!" onClick={() => nav('/coach')}>Cours du coach</Bouton>
      </div>
    </Panneau>
  )
}

/** Le Bureau du coach : un équipier à la fois monte de niveau. */
export function Coach() {
  const p = usePartie(), b = J.niveauDe(p, 'coach'), c = p.cours
  return (
    <Panneau titre="Cours du coach">
      {!b && <p className="carte mb-3 text-[15px]">Construis un Bureau du coach pour rendre tes équipiers plus forts. Il s’ouvre avec la Grande Salle 3.</p>}
      {c && <div className="carte mb-3 p-4!"><p className="mb-1.5 font-semibold">{EQUIPIERS[c.type].nom} : encore {duree(c.fin - p.t)}</p><Jauge nom="Avancement du cours" part={1 - (c.fin - p.t) / c.duree} /><Bouton variante="principal" className="mt-3 w-full" onClick={() => agir(J.finirCours, 'fini')}>Finir maintenant <Prix r="medailles" n={J.medaillesPour(c.fin - p.t)} neutre /></Bouton></div>}
      <ul className="groupe">{TYPES_EQUIPIERS.map((t) => {
        const n = J.niveauEquipier(p, t), max = n >= NIVEAU_MAX, bloque = !J.debloque(p, t) ? 'Pas encore débloqué' : max ? 'Niveau maximum' : n >= b ? `Demande le Bureau du coach ${n + 1}` : null
        return (
          <li key={t} className="flex items-center gap-3 px-3 py-2">
            <Portrait type={t} taille={48} buste />
            <div className="min-w-0 flex-1"><p className="leading-tight font-bold">{EQUIPIERS[t].nom} <Niveau n={n} /></p><p className="text-[14px] text-encre-2">{bloque ?? `+${Math.round((FORCE[n]! / FORCE[n - 1]! - 1) * 100)} % de force · ${duree(COURS_DUREE[n]!)}`}</p></div>
            {!bloque && <Bouton className="px-3.5!" disabled={!!c} aria-label={`Cours pour ${EQUIPIERS[t].nom}, ${nombre(COURS_COUT[n]!)} protéines`} onClick={() => agir((q) => J.prendreCours(q, t), 'valide')}><Prix r="proteines" n={COURS_COUT[n]!} manque={p.proteines < COURS_COUT[n]!} /></Bouton>}
          </li>
        )
      })}</ul>
    </Panneau>
  )
}
