import { useRef, useState } from 'react'
import { exporter, importer } from '../db/base.ts'
import { SUCCES } from '../catalogue/succes.ts'
import { prendreSucces } from '../domaine/succes.ts'
import { jourCivil, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { agir, importerPartie, lire, recommencer, usePartie } from '../etat/jeu.ts'
import { installee, reglerPrefs, usePrefs } from '../etat/prefs.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, Interrupteur, Jauge, Panneau, Segments } from '../ui/base.tsx'
import { Icone } from '../ui/icones.tsx'
import { CarteVersion } from '../ui/MiseAJour.tsx'
import { jouer } from '../ui/son.ts'

export function Reglages() {
  const r = usePrefs(), fichier = useRef<HTMLInputElement>(null), [sur, setSur] = useState<'effacer' | Partie | null>(null)
  const exporterFichier = async () => {
    const f = new File([exporter(lire())], `rato-fort-${jourCivil(Date.now())}.json`, { type: 'application/json' })
    // Sur iPhone, la feuille de partage range le fichier où l'on veut.
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch { /* partage refermé */ } return }
    const u = URL.createObjectURL(f), a = document.createElement('a')
    a.href = u; a.download = f.name; a.click()
    setTimeout(() => URL.revokeObjectURL(u), 10_000)
    annoncer('Sauvegarde enregistrée dans tes fichiers.')
  }
  const lireFichier = async (f: File | undefined) => {
    if (!f) return
    const p = importer(await f.text())
    if (p) setSur(p); else { annoncer('Ce fichier n’est pas une sauvegarde de Rato Fort.'); jouer('refus') }
  }
  return (
    <Panneau titre="Réglages">
      <div className="groupe">
        <Interrupteur titre="Sons" actif={r.sons} onChange={(sons) => { reglerPrefs({ sons }); if (sons) jouer('valide') }} />
        <label className="flex min-h-14 items-center gap-4 px-4"><span className="font-semibold">Volume</span><input type="range" min="0" max="1" step="0.05" value={r.volume} disabled={!r.sons} onChange={(e) => reglerPrefs({ volume: Number(e.target.value) })} onPointerUp={() => jouer('recolte')} className="h-12 min-w-0 flex-1 accent-(--accent)" /></label>
      </div>
      <h3 className="mt-5 mb-2">Thème</h3>
      <Segments nom="Thème" valeur={r.theme} options={[{ v: 'sombre', nom: 'Sombre' }, { v: 'clair', nom: 'Clair' }, { v: 'systeme', nom: 'Auto' }]} onChange={(theme) => reglerPrefs({ theme })} />
      {!installee() && <><h3 className="mt-5 mb-2">Installer sur l’iPhone</h3><ol className="carte grid gap-2 p-4! text-[15px]"><li>1. Ouvre cette page dans Safari.</li><li>2. Touche Partager, puis « Sur l’écran d’accueil ».</li><li>3. Lance le jeu depuis son icône : plein écran, et sans réseau.</li></ol></>}
      <h3 className="mt-5 mb-2">Sauvegarde</h3>
      <p className="mb-2 px-1 text-[15px] text-encre-2">La partie vit sur ce téléphone. Supprimer l’appli l’efface : garde une copie.</p>
      <div className="grid gap-2">
        <Bouton icone="partage" onClick={() => void exporterFichier()}>Exporter ma partie</Bouton>
        <Bouton icone="dossier" onClick={() => fichier.current?.click()}>Importer une sauvegarde</Bouton>
        <input ref={fichier} type="file" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde" onChange={(e) => { void lireFichier(e.target.files?.[0]); e.target.value = '' }} />
        {sur && sur !== 'effacer' && <div role="alert" className="carte p-4!"><p className="font-semibold">Remplacer ta partie par celle du fichier ?</p><p className="text-[15px] text-encre-2">{nombre(sur.fonte)} de fonte, {sur.batiments.length} bâtiments. La partie actuelle sera perdue.</p><div className="mt-3 flex gap-2"><Bouton className="flex-1" onClick={() => setSur(null)}>Garder la mienne</Bouton><Bouton variante="danger" className="flex-1" onClick={() => { void importerPartie(sur).then(() => annoncer('Partie importée.')); setSur(null) }}>Remplacer</Bouton></div></div>}
      </div>
      <h3 className="mt-5 mb-2">Version</h3>
      <CarteVersion />
      <div className="mt-5 grid">
        {sur === 'effacer' ? <div role="alert" className="carte p-4!"><p className="font-semibold">Effacer toute la partie ?</p><p className="text-[15px] text-encre-2">Rien ne pourra la ramener, sauf un export.</p><div className="mt-3 flex gap-2"><Bouton className="flex-1" onClick={() => setSur(null)}>Annuler</Bouton><Bouton variante="danger" className="flex-1" onClick={() => { void recommencer().then(() => annoncer('Nouvelle partie.')); setSur(null) }}>Tout effacer</Bouton></div></div>
          : <Bouton variante="danger" icone="corbeille" onClick={() => setSur('effacer')}>Recommencer à zéro</Bouton>}
      </div>
    </Panneau>
  )
}

export function PageSucces() {
  const p = usePartie(), l = SUCCES.map((s) => ({ s, n: Math.min(s.but, s.mesure(p)), pris: p.succes.includes(s.id) })), rang = (e: (typeof l)[number]) => (e.pris ? 2 : e.n >= e.s.but ? 0 : 1)
  return (
    <Panneau titre="Succès" droite={<span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5"><Icone nom="medaille" taille={20} className="text-or" /><span className="chiffres">{p.medailles}</span><span className="sr-only">médailles</span></span>}>
      <ul className="grid gap-2">{l.sort((a, b) => rang(a) - rang(b)).map(({ s, n, pris }) => (
        <li key={s.id} className="carte flex items-center gap-3 p-3!" data-univers="records">
          <div className="min-w-0 flex-1"><p className="leading-tight font-bold">{s.nom}</p><p className="text-[14px] text-encre-2">{s.dit}</p>{!pris && n < s.but && <><Jauge nom={s.nom} part={n / s.but} className="mt-2" /><p className="tab mt-1 text-[13px] text-encre-2">{nombre(n)} / {nombre(s.but)}</p></>}</div>
          {pris ? <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-encre-2"><Icone nom="valide" taille={18} />Pris</span>
            : n >= s.but ? <Bouton variante="principal" className="px-4!" aria-label={`Prendre ${s.medailles} médailles : ${s.nom}`} onClick={() => agir((q) => prendreSucces(q, s.id), 'fini')}><Icone nom="medaille" taille={20} />+{s.medailles}</Bouton>
              : <span className="inline-flex items-center gap-1"><Icone nom="medaille" taille={20} className="text-or" /><span className="chiffres">{s.medailles}</span></span>}
        </li>
      ))}</ul>
    </Panneau>
  )
}
