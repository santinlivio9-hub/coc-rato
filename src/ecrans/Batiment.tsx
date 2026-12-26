import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { BATIMENTS, estAtelier, estPlein, estProducteur, niveauMaxDe, TYPES, type TypeBatiment } from '../catalogue/batiments.ts'
import { BIENS, RECETTES, recettesDe, TOUS_BIENS, type Bien, type Produit, type TypeAtelier } from '../catalogue/biens.ts'
import { PRIX } from '../catalogue/economie.ts'
import * as J from '../domaine/partie.ts'
import * as A from '../domaine/production.ts'
import { duree, nombre } from '../domaine/temps.ts'
import type { Batiment as Bat, Partie } from '../domaine/types.ts'
import { contenance, contenu, debitRayon, enStock, placesRayon, vendu } from '../domaine/village.ts'
import { agir, usePartie } from '../etat/jeu.ts'
import { changerMode, LIBRE } from '../etat/mode.ts'
import { Bouton, BoutonIcone, Cout, Jauge, nomDe, Objet, Onglets, Panneau, Segments, Somme, Vignette } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { effets, etat } from './fiche.ts'

/** Un bâtiment : ce qu'il fait d'abord, le faire grandir ensuite. */
export function Batiment() {
  const { id } = useParams(), p = usePartie(), b = p.batiments.find((e) => e.id === Number(id)), agit = b && b.niveau > 0 && !b.chantier && (estAtelier(b.type) || b.type === 'boutique')
  const [vue, setVue] = useState<'faire' | 'grandir'>(agit ? 'faire' : 'grandir')
  if (!b) return null
  const f = BATIMENTS[b.type]
  return (
    <Panneau plein titre={f.nom} droite={estPlein(b.type) && b.niveau > 0 && <span className="sceau">Niveau {b.niveau}</span>}
      onglets={agit && <Onglets nom="Vue" valeur={vue} onChange={setVue} options={[{ v: 'faire', nom: b.type === 'boutique' ? 'Rayons' : 'Fabriquer' }, { v: 'grandir', nom: 'Améliorer' }]} />}>
      {agit && vue === 'faire' ? (b.type === 'boutique' ? <Rayons p={p} b={b} /> : <Atelier p={p} b={b} />) : <Grandir p={p} b={b} />}
    </Panneau>
  )
}

function Grandir({ p, b }: { p: Partie; b: Bat }) {
  const nav = useNavigate(), f = BATIMENTS[b.type], max = niveauMaxDe(b.type), suite = max > 1 && b.niveau < max && b.niveau > 0, bloque = J.peutAmeliorer(p, b)
  const rang = b.type === 'vestiaire' ? p.batiments.filter((e) => e.type === 'vestiaire' && (e.niveau > b.niveau || (e.niveau === b.niveau && e.id < b.id))).length : 0
  const ici = effets(b.type, b.niveau, rang), avant = new Map(ici), apres = suite ? effets(b.type, b.niveau + 1, rang) : [], c = J.prix(b.type, b.niveau + 1), lignes = suite ? apres : ici
  const nouveau = b.type === 'salle' && suite ? TYPES.map((t): [TypeBatiment, number] => [t, BATIMENTS[t].nombre[b.niveau]! - BATIMENTS[t].nombre[b.niveau - 1]!]).filter(([t, n]) => n > 0 && estPlein(t)) : []
  const metier = b.niveau > 0 && !b.chantier && ['ferme', 'atelier', 'commerce'].includes(f.famille)
  return (
    <div className="grid gap-6 landscape:grid-cols-[minmax(230px,0.8fr)_1.2fr]">
      <div>
        <div className="flex items-center justify-center gap-2">
          <span className="socle p-2"><Vignette type={b.type} niveau={b.niveau} taille={suite ? 116 : 160} /></span>
          {suite && <><Icone nom="suivant" className="shrink-0 text-or" /><span className="socle p-2"><Vignette type={b.type} niveau={b.niveau + 1} taille={136} /></span></>}
        </div>
        <p className="mt-2 text-center text-encre-2">{f.role}</p>
        {estProducteur(b.type) && b.niveau > 0 && !b.chantier && <Jauge nom="Remplissage" ton="vert" part={contenu(p, b) / contenance(b)} className="mt-4 h-3!" />}
        {!b.chantier && b.niveau > 0 && <p role="status" className="mt-2 text-center text-[15px] font-semibold">{etat(p, b)}</p>}
        {metier && <Bouton variante="discret" className="mt-2 w-full text-encre-2" icone={b.pause ? 'lecture' : 'pause'} onClick={() => agir((q) => A.arreter(q, b.id))}>{b.pause ? 'Remettre au travail' : 'Mettre à l’arrêt'}</Bouton>}
      </div>
      <div className="grid content-start gap-4">
        {b.chantier && (
          <div className="carte grid gap-3 p-5!">
            <p className="text-[18px] font-bold">{b.niveau ? `Bientôt le niveau ${b.niveau + 1}` : 'En construction'}</p>
            <Jauge nom="Avancement du chantier" part={1 - (b.chantier.fin - p.t) / b.chantier.duree} className="h-3!" />
            <p className="tab text-encre-2">Encore {duree(b.chantier.fin - p.t)}</p>
            <Bouton variante="principal" onClick={() => agir((q) => J.terminer(q, b.id), 'fini')}>Finir maintenant <Somme quoi="medailles" n={J.medaillesPour(b.chantier.fin - p.t)} a={p.medailles} /></Bouton>
          </div>
        )}
        {lignes.length > 0 && !b.chantier && (
          <dl className="groupe">{lignes.map(([nom, v]) => { const a = avant.get(nom), monte = suite && a !== v; return <div key={nom} className="flex items-baseline justify-between gap-4 px-5 py-3"><dt className="text-encre-2">{nom}</dt><dd className="tab text-right font-bold">{monte && a && <span className="text-encre-2">{a} <span aria-label="devient">→</span> </span>}<span className={monte ? 'text-vert' : ''}>{v}</span></dd></div> })}</dl>
        )}
        {nouveau.length > 0 && <div><h3 className="mb-2">Débloque</h3><ul className="flex flex-wrap gap-2.5">{nouveau.map(([t, n]) => <li key={t} className="flex items-center gap-1.5 rounded-m bg-surface-2 py-1 pr-3.5 pl-1.5 text-[15px] font-semibold"><Vignette type={t} taille={38} />{BATIMENTS[t].nom}{n > 1 && ` × ${n}`}</li>)}</ul></div>}
        {b.type === 'salle' && suite && !b.chantier && <ul className="grid gap-3">{J.besoins(p).map((e) => <li key={e.nom}><p className="mb-1.5 flex justify-between gap-3 font-semibold"><span>{e.nom}</span><span className="tab">{nombre(Math.min(e.a, e.but))}/{nombre(e.but)}</span></p><Jauge nom={e.nom} part={e.a / e.but} ton={e.a >= e.but ? 'vert' : 'accent'} /></li>)}</ul>}
        {suite && !b.chantier && (
          <div className="grid gap-3">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[18px] font-bold"><Cout c={c} p={p} taille={28} /><span className="tab inline-flex items-center gap-1.5 text-encre-2"><Icone nom="horloge" taille={20} />{duree(J.tempsChantier(p, b.type, b.niveau + 1))}</span></p>
            <Bouton variante="principal" icone="haut" className="min-h-14! text-[18px]" disabled={!!bloque} onClick={() => { if (agir((q) => J.ameliorer(q, b.id), 'pose')) { changerMode(LIBRE); nav('/', { replace: true }) } }}>{bloque ?? `Passer au niveau ${b.niveau + 1}`}</Bouton>
          </div>
        )}
        {estPlein(b.type) && b.niveau >= max && <p className="flex items-center gap-2 text-[18px] font-bold text-or"><Icone nom="couronne" />Niveau maximum. Respect.</p>}
      </div>
    </div>
  )
}

function Atelier({ p, b }: { p: Partie; b: Bat }) {
  const file = b.file ?? [], places = A.placesAtelier(b), pretes = A.pretes(p, b), reste = file.filter((f) => f.fin > p.t)
  return (
    <ul className="etagere etagere-large">
      <li>
        <div className="carte flex h-full flex-col gap-3 p-4!">
          <h3 className="text-[18px]">{file.length ? 'En cours' : 'Atelier libre'} <span className="tab text-[15px] text-encre-2">{file.length}/{places}</span></h3>
          <ol aria-label="Fournées" className="grid gap-2">
            {reste.map((f, i) => { const rang = file.indexOf(f); return (
              <li key={`${f.fin}`} className="flex items-center gap-2.5"><Objet quoi={f.recette} taille={38} /><span className="tab flex-1 leading-tight font-bold">{f.n} {nomDe(f.recette, f.n)}<span className="block text-[14px] text-encre-2">{i ? 'ensuite' : duree(f.fin - p.t)}</span></span><BoutonIcone icone="croix" nom={`Annuler ${f.n} ${nomDe(f.recette, f.n)}`} onClick={() => agir((q) => A.annuler(q, b.id, rang), 'leve')} /></li>
            ) })}
            {!file.length && <li className="text-encre-2">Choisis une recette. Elle cuit même quand le jeu est fermé.</li>}
          </ol>
          <div className="mt-auto grid gap-2.5">
            {pretes.length > 0 && <Bouton variante="principal" icone="panier" onClick={() => agir((q) => ({ ok: true, partie: A.ramasser(q, b.id).partie }), 'recolte')}>Ramasser {[...new Set(pretes.map((f) => f.recette))].map((r) => <span key={r} className="inline-flex items-center gap-1"><Objet quoi={r} taille={26} />{pretes.reduce((s, f) => s + (f.recette === r ? f.n : 0), 0)}</span>)}</Bouton>}
            {reste.length > 0 && <Bouton onClick={() => agir((q) => A.presser(q, b.id), 'fini')}>Finir <Somme quoi="medailles" n={J.medaillesPour(reste[0]!.fin - p.t)} a={p.medailles} /></Bouton>}
          </div>
        </div>
      </li>
      {recettesDe(b.type as TypeAtelier).map((r) => <Recette key={r} p={p} b={b} r={r} pleine={file.length >= places} />)}
    </ul>
  )
}
function Recette({ p, b, r, pleine }: { p: Partie; b: Bat; r: Produit; pleine: boolean }) {
  const f = RECETTES[r], ferme = f.niveau > b.niveau, max = A.fourneeMax(b), possible = A.possibles(p, b, r), [part, setPart] = useState(1), n = Math.max(1, Math.round((possible || max) * part))
  return (
    <li>
      <div className={`carte flex h-full flex-col gap-3 p-4!`}>
        <div className="flex items-center gap-3">
          <span className={`socle size-20 shrink-0 ${ferme ? 'terne' : ''}`}><Objet quoi={r} taille={66} /></span>
          <div className="min-w-0"><p className="text-[18px] leading-tight font-bold">{BIENS[r].nom}</p><p className="mt-1 flex items-center gap-2 text-[15px] text-encre-2"><Somme quoi="pieces" n={BIENS[r].valeur} taille={18} /> pièce</p><p className="tab text-[14px] text-encre-2">En réserve : {nombre(enStock(p, r))}</p></div>
        </div>
        {ferme ? <p className="mt-auto inline-flex items-center gap-2 font-semibold"><Icone nom="cadenas" taille={18} />{BATIMENTS[b.type].nom} niveau {f.niveau}</p> : <>
          <p className="flex flex-wrap gap-x-4 gap-y-1 font-semibold">{A.ingredients(r, n).map((l) => <Somme key={l.bien} quoi={l.bien} n={l.n} a={enStock(p, l.bien)} taille={26} />)}</p>
          <div className="mt-auto flex items-center gap-2">
            <Bouton variante="principal" className="flex-1 px-3!" disabled={pleine || !possible} onClick={() => agir((q) => A.fabriquer(q, b.id, r, n), 'depot')}>{pleine ? 'File pleine' : possible ? <>Faire {n} <span className="tab text-[14px] font-semibold opacity-80">{duree(A.dureeFournee(p, b, r, n))}</span></> : 'Il manque de quoi'}</Bouton>
            {possible > 1 && <BoutonIcone icone={part === 1 ? 'moins' : 'plus'} nom={part === 1 ? 'En faire la moitié' : 'En faire le plus possible'} onClick={() => setPart(part === 1 ? 0.5 : 1)} />}
          </div>
        </>}
      </div>
    </li>
  )
}

function Rayons({ p, b }: { p: Partie; b: Bat }) {
  const v = vendu(p, b), n = A.rayonsDe(b), [choix, setChoix] = useState<number | null>(null)
  if (choix !== null) return <Choisir p={p} b={b} fermer={() => setChoix(null)} i={choix} />
  return (
    <ul className="etagere etagere-large">
      <li><div className="carte flex h-full flex-col justify-between gap-3 p-4!">
        <div><h3 className="text-[18px]">Caisse</h3><p className="mt-1 text-[26px]"><Somme quoi="pieces" n={Math.floor(v.caisse)} taille={34} /></p><p className="mt-1 text-[15px] text-encre-2">Les habitants achètent même quand le jeu est fermé.</p></div>
        <div className="grid gap-2.5"><Bouton variante="principal" disabled={v.caisse < 1} onClick={() => agir((q) => ({ ok: true, partie: A.ramasser(q, b.id).partie }), 'pieces')}>Vider la caisse</Bouton><Bouton icone="etal" onClick={() => agir((q) => A.toutGarnir(q, b.id), 'depot')}>Garnir tout seul</Bouton></div>
      </div></li>
      {Array.from({ length: n }, (_, i) => {
        const r = v.rayons[i]
        if (!r) return <li key={i}><button type="button" className="touche-carte fiche min-h-[200px] justify-center" onClick={() => setChoix(i)}><Icone nom="plus" taille={34} className="text-accent-texte" /><span className="text-[17px] font-bold">Rayon {i + 1} : vide</span><span className="text-[15px] text-encre-2">Choisis quoi vendre</span></button></li>
        const place = placesRayon(b, r.bien), debit = debitRayon(p, b, r)
        return (
          <li key={i}>
            <div className="carte grid h-full content-between gap-3 p-4!">
              <div className="flex items-center gap-3"><span className="socle size-20 shrink-0"><Objet quoi={r.bien} taille={66} /></span><div className="min-w-0 flex-1"><p className="text-[18px] leading-tight font-bold">{BIENS[r.bien].nom}</p><p className="tab text-[15px] text-encre-2">{nombre(r.reste)} sur {nombre(place)}</p><Jauge part={r.reste / place} ton="vert" className="mt-1.5" /></div></div>
              <p className="flex flex-wrap items-center gap-x-1.5 text-[15px] font-semibold whitespace-nowrap"><Somme quoi="pieces" n={debit * BIENS[r.bien].valeur * PRIX[r.prix].prix} plus />/ h{r.reste >= 1 && <span className="tab text-encre-2">vide dans {duree((r.reste / debit) * 3600)}</span>}</p>
              <Segments nom={`Prix du rayon ${i + 1}`} valeur={String(r.prix)} options={PRIX.map((e, k) => ({ v: String(k), nom: e.nom }))} onChange={(k) => agir((q) => A.etiqueter(q, b.id, i, Number(k) as 0 | 1 | 2))} />
              <div className="flex gap-2"><Bouton className="flex-1 px-3!" onClick={() => agir((q) => A.garnir(q, b.id, i, r.bien), 'depot')}>Remplir</Bouton><Bouton className="flex-1 px-3!" onClick={() => setChoix(i)}>Changer</Bouton></div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
function Choisir({ p, b, i, fermer }: { p: Partie; b: Bat; i: number; fermer: () => void }) {
  const l = TOUS_BIENS.filter((e) => enStock(p, e) >= 1).sort((x, y) => BIENS[y].valeur - BIENS[x].valeur)
  const prendre = (e: Bien) => { if (agir((q) => A.garnir(q, b.id, i, e), 'depot')) fermer() }
  return (
    <>
      <div className="mb-3 flex items-center gap-3"><BoutonIcone icone="retour" nom="Revenir aux rayons" onClick={fermer} /><h3 className="text-[19px]">Quoi mettre au rayon {i + 1} ?</h3></div>
      {l.length ? <ul className="etagere">{l.map((e) => <li key={e}><button type="button" className="touche-carte fiche" onClick={() => prendre(e)}><span className="socle w-full"><Objet quoi={e} taille={84} /></span><span className="font-bold">{BIENS[e].nom}</span><span className="tab text-[15px] text-encre-2">{nombre(enStock(p, e))} en réserve</span><span className="mt-auto font-bold"><Somme quoi="pieces" n={BIENS[e].valeur} /></span></button></li>)}</ul> : <p className="carte max-w-[460px]">Rien en réserve. Ramasse ou fabrique d’abord quelque chose.</p>}
      {p.batiments.find((e) => e.id === b.id)?.vente?.rayons[i] && <Bouton variante="discret" onClick={() => { if (agir((q) => A.vider(q, b.id, i), 'leve')) fermer() }}>Vider ce rayon</Bouton>}
    </>
  )
}
