import { useRef, useState } from 'react'
import { exporter, importer } from '../db/base.ts'
import { jourCivil, nombre } from '../domaine/temps.ts'
import type { Partie } from '../domaine/types.ts'
import { importerPartie, lire, poser, recommencer, usePartie } from '../etat/jeu.ts'
import { installee, reglerPrefs, usePrefs } from '../etat/prefs.ts'
import { annoncer } from '../ui/Annonces.tsx'
import { Bouton, Interrupteur, Panneau, Segments } from '../ui/base.tsx'
import { CarteVersion } from '../ui/MiseAJour.tsx'
import { jouer } from '../ui/son.ts'

export function Reglages() {
  const r = usePrefs(), p = usePartie(), fichier = useRef<HTMLInputElement>(null), [sur, setSur] = useState<'effacer' | Partie | null>(null)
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
    const q = importer(await f.text())
    if (q) setSur(q); else { annoncer('Ce fichier n’est pas une sauvegarde de Rato Fort.'); jouer('refus') }
  }
  return (
    <Panneau large titre="Réglages">
      <label className="carte mb-3 flex items-center gap-4 py-2! pr-2!"><span className="font-semibold">Nom du village</span><input defaultValue={p.nom} maxLength={18} onBlur={(e) => { const nom = e.target.value.trim(); if (nom) poser({ ...lire(), nom }); else e.target.value = p.nom }} className="creux h-12 min-w-0 flex-1 rounded-s bg-surface-2 px-4 font-bold" /></label>
      <div className="groupe">
        <Interrupteur titre="Sons" actif={r.sons} onChange={(sons) => { reglerPrefs({ sons }); if (sons) jouer('valide') }} />
        <label className="flex min-h-14 items-center gap-4 px-4"><span className="font-semibold">Volume</span><input type="range" min="0" max="1" step="0.05" value={r.volume} disabled={!r.sons} onChange={(e) => reglerPrefs({ volume: Number(e.target.value) })} onPointerUp={() => jouer('recolte')} className="h-12 min-w-0 flex-1 accent-(--accent)" /></label>
      </div>
      <div className="groupe mt-3">
        <Interrupteur titre="Nuit et jour" detail="Le village suit l’heure du téléphone." actif={r.nuit} onChange={(nuit) => reglerPrefs({ nuit })} />
        <Interrupteur titre="Saisons" detail="Feuilles d’automne, neige en hiver." actif={r.saisons} onChange={(saisons) => reglerPrefs({ saisons })} />
      </div>
      <h3 className="mt-5 mb-2">Thème</h3>
      <Segments nom="Thème" valeur={r.theme} options={[{ v: 'sombre', nom: 'Sombre' }, { v: 'clair', nom: 'Clair' }, { v: 'systeme', nom: 'Auto' }]} onChange={(theme) => reglerPrefs({ theme })} />
      {!installee() && <><h3 className="mt-5 mb-2">Installer sur l’iPhone</h3><ol className="carte grid gap-2 p-4! text-[15px]"><li>1. Ouvre cette page dans Safari.</li><li>2. Touche Partager, puis « Sur l’écran d’accueil ».</li><li>3. Lance le jeu depuis son icône : plein écran, et sans réseau.</li></ol></>}
      <h3 className="mt-5 mb-2">Sauvegarde</h3>
      <p className="mb-2 px-1 text-[15px] text-encre-2">La partie vit sur ce téléphone. Supprimer l’appli l’efface : garde une copie.</p>
      <div className="grid gap-2">
        <Bouton icone="partage" onClick={() => void exporterFichier()}>Exporter ma partie</Bouton>
        <Bouton icone="dossier" onClick={() => fichier.current?.click()}>Importer une sauvegarde</Bouton>
        <input ref={fichier} type="file" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde" onChange={(e) => { void lireFichier(e.target.files?.[0]); e.target.value = '' }} />
        {sur && sur !== 'effacer' && <div role="alert" className="carte p-4!"><p className="font-semibold">Remplacer ta partie par celle du fichier ?</p><p className="text-[15px] text-encre-2">{sur.nom} : {nombre(sur.pieces)} pièces, {sur.batiments.length} constructions. La partie actuelle sera perdue.</p><div className="mt-3 flex gap-2"><Bouton className="flex-1" onClick={() => setSur(null)}>Garder la mienne</Bouton><Bouton variante="danger" className="flex-1" onClick={() => { void importerPartie(sur).then(() => annoncer('Partie importée.')); setSur(null) }}>Remplacer</Bouton></div></div>}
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
