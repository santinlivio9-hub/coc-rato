import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FORCE, HEROS, TYPES_HEROS, type TypeHeros } from '../catalogue/equipiers.ts'
import { heros } from '../domaine/equipe.ts'
import { niveauDe, niveauSalle } from '../domaine/village.ts'
import { duree, nombre } from '../domaine/temps.ts'
import { usePartie } from '../etat/jeu.ts'
import { BoutonIcone, Niveau, Portrait, Segments } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'

export function Heros() {
  const { qui } = useParams(), h: TypeHeros = qui === 'rato' ? 'rato' : 'livio', p = usePartie(), nav = useNavigate(), f = HEROS[h], boite = useRef<HTMLDivElement>(null), [vu, setVu] = useState<TypeHeros | null>(null)
  const n = niveauDe(p, 'podium'), la = heros(p).includes(h), repos = (p.repos[h] ?? 0) - p.t, k = FORCE[Math.max(1, n) - 1]!
  useEffect(() => {
    let fin: (() => void) | undefined, vif = true
    // La vraie 3D ne se charge qu'ici.
    void import('../rendu/heros.ts').then((m) => { if (vif && boite.current) fin = m.montrerHeros(boite.current, h, () => setVu(h)) }).catch(() => setVu(null))
    return () => { vif = false; fin?.() }
  }, [h])
  return (
    <main className="page-jeu heros-page">
      <div className="flex items-center gap-3"><BoutonIcone icone="retour" nom="Revenir au village" onClick={() => nav(-1)} /><h1 className="text-[26px]">Héros</h1><div className="ml-auto w-[210px]"><Segments nom="Héros" valeur={h} options={TYPES_HEROS.map((t) => ({ v: t, nom: HEROS[t].nom }))} onChange={(t) => nav(`/heros/${t}`, { replace: true })} /></div></div>
      <div ref={boite} role="img" aria-label={`${f.nom} en trois dimensions`} className="heros-3d">{vu !== h && <span className="absolute inset-0 grid place-items-center"><Portrait type={h} taille={150} /></span>}</div>
      <div className="heros-fiche">
        <p className="flex items-center gap-2 text-[24px] font-extrabold">{f.nom}{la && <Niveau n={n} />}</p>
        <p className="text-encre-2">{f.role}</p>
        <p role="status" className={`mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[15px] font-semibold ${la && repos <= 0 ? 'text-vert' : 'text-encre'}`}><Icone nom={!la ? 'cadenas' : repos > 0 ? 'horloge' : 'valide'} taille={17} />{!la ? (niveauSalle(p) < f.salle ? `Arrive avec la Grande Salle ${f.salle}` : 'Construis le Podium') : repos > 0 ? `Se repose encore ${duree(repos)}` : 'Prêt à partir'}</p>
        <dl className="groupe mt-3 text-[15px]">{([['Points de vie', nombre(f.pv * k)], ['Dégâts par seconde', nombre((f.degats * k) / f.cadence)], ['Vitesse', `${String(f.vitesse).replace('.', ',')} cases par seconde`]] as const).map(([a, b]) => <div key={a} className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-encre-2">{a}</dt><dd className="tab font-bold">{b}</dd></div>)}</dl>
        <div className="carte mt-3 flex items-start gap-3 p-4!"><Icone nom="eclair" className="shrink-0 text-or" /><div><p className="font-bold">{f.pouvoir}</p><p className="text-[15px] text-encre-2">{f.dit} Une fois par pillage.</p></div></div>
        <p className="mt-3 text-[14px] text-encre-2">Son niveau est celui du Podium. Battu, il se repose 10 minutes.</p>
      </div>
    </main>
  )
}
