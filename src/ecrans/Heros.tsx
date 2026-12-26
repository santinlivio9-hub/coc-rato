import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FORCE, HEROS, TYPES_HEROS, type TypeHeros } from '../catalogue/equipiers.ts'
import { lookDe } from '../domaine/garde.ts'
import { heros } from '../domaine/equipe.ts'
import { niveauDe, niveauSalle } from '../domaine/village.ts'
import { duree, nombre } from '../domaine/temps.ts'
import { usePartie } from '../etat/jeu.ts'
import { Scene } from '../mascotte/Scene.tsx'
import { Bouton, BoutonIcone, Niveau, Segments } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

export function Heros() {
  const { qui } = useParams(), h: TypeHeros = qui === 'rato' ? 'rato' : 'livio', p = usePartie(), nav = useNavigate(), f = HEROS[h], [fier, setFier] = useState(false), look = useMemo(() => ({ ...lookDe(p, h) }), [p.garde, h]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = niveauDe(p, 'podium'), la = heros(p).includes(h), repos = (p.repos[h] ?? 0) - p.t, k = FORCE[Math.max(1, n) - 1]!
  return (
    <main className="page-jeu heros-page">
      <div className="flex items-center gap-2.5"><BoutonIcone icone="retour" nom="Revenir au village" onClick={() => nav(-1)} /><h1 className="text-[19px]">Héros</h1><div className="ml-auto w-[210px]"><Segments nom="Héros" valeur={h} options={TYPES_HEROS.map((t) => ({ v: t, nom: HEROS[t].nom }))} onChange={(t) => nav(`/heros/${t}`, { replace: true })} /></div></div>
      <Scene key={h} qui={h} nom={f.nom} look={look} pose={fier ? (h === 'livio' ? 'garde' : 'dab') : 'hanches'} visage={fier ? 'severe' : 'content'} plan="pied" zoom={1.06} onToucher={() => { setFier(true); setTimeout(() => setFier(false), 1700) }} className="heros-3d"><Bouton icone="cintre" className="absolute! right-3 bottom-4" onClick={() => nav(`/garde-robe/${h}`)}>Habiller</Bouton></Scene>
      <div className="heros-fiche">
        <p className="flex items-center gap-2 text-[18px] font-extrabold">{f.nom}{la && <Niveau n={n} />}</p>
        <p className="text-encre-2">{f.role}</p>
        <p role="status" className={`mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[12.5px] font-semibold ${la && repos <= 0 ? 'text-vert' : 'text-encre'}`}><Icone nom={!la ? 'cadenas' : repos > 0 ? 'horloge' : 'valide'} taille={14} />{!la ? (niveauSalle(p) < f.salle ? `Arrive avec la Grande Salle ${f.salle}` : 'Construis le Podium') : repos > 0 ? `Se repose encore ${duree(repos)}` : 'Prêt à partir'}</p>
        <dl className="groupe mt-2 text-[12.5px]">{([['Points de vie', nombre(f.pv * k)], ['Dégâts par seconde', nombre((f.degats * k) / f.cadence)], ['Vitesse', `${String(f.vitesse).replace('.', ',')} cases par seconde`]] as const).map(([a, b]) => <div key={a} className="flex justify-between gap-2.5 px-3 py-1.5"><dt className="text-encre-2">{a}</dt><dd className="tab font-bold">{b}</dd></div>)}</dl>
        <div className="carte mt-2 flex items-start gap-2.5 p-3!"><Icone nom="eclair" className="shrink-0 text-or" /><div><p className="font-bold">{f.pouvoir}</p><p className="text-[12.5px] text-encre-2">{f.dit} Une fois par pillage.</p></div></div>
        <p className="mt-2 text-[12px] text-encre-2">Son niveau est celui du Podium. Battu, il se repose 10 minutes.</p>
      </div>
    </main>
  )
}
