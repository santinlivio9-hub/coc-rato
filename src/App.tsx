import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Batiment } from './ecrans/Batiment.tsx'
import { Chantiers } from './ecrans/Chantiers.tsx'
import { Combat } from './ecrans/Combat.tsx'
import { Construire } from './ecrans/Construire.tsx'
import { Coach, Equipe } from './ecrans/Equipe.tsx'
import { Comptes, Habitants } from './ecrans/Habitants.tsx'
import { GardeRobe } from './ecrans/GardeRobe.tsx'
import { Heros } from './ecrans/Heros.tsx'
import { Jour } from './ecrans/Jour.tsx'
import { Journal } from './ecrans/Journal.tsx'
import { Liste } from './ecrans/Liste.tsx'
import { Missions, Succes } from './ecrans/Missions.tsx'
import { Piller } from './ecrans/Piller.tsx'
import { Reglages } from './ecrans/Reglages.tsx'
import { Commandes, Marche, Reserve } from './ecrans/Reserve.tsx'
import { Retour } from './ecrans/Retour.tsx'
import { Tuto } from './ecrans/Tuto.tsx'
import { Village } from './ecrans/Village.tsx'
import { useEtat } from './etat/jeu.ts'
import { Annonces } from './ui/Annonces.tsx'
import { avancer, useCharge } from './ui/chargement.ts'
import { MiseAJour } from './ui/MiseAJour.tsx'

/** Écrans avec leur propre 3D : le village est démonté pendant ce temps, il n'y a qu'un moteur. */
const PLEINS = ['/combat', '/heros', '/garde-robe']

export function App() {
  const etat = useEtat(), charge = useCharge(), { pathname } = useLocation()
  // Ces écrans n'attendent pas le village.
  const seul = etat === 'pret' && PLEINS.some((c) => pathname.startsWith(c))
  useEffect(() => { if (seul) avancer('village') }, [seul])
  if (etat !== 'pret') return null
  return (
    <>
      {!PLEINS.some((c) => pathname.startsWith(c)) && <Village />}
      <Routes>
        <Route path="/" element={null} />
        <Route path="/construire" element={<Construire />} />
        <Route path="/batiment/:id" element={<Batiment />} />
        <Route path="/reserve" element={<Reserve />} />
        <Route path="/marche" element={<Marche />} />
        <Route path="/commandes" element={<Commandes />} />
        <Route path="/habitants" element={<Habitants />} />
        <Route path="/comptes" element={<Comptes />} />
        <Route path="/missions" element={<Missions />} />
        <Route path="/chantiers" element={<Chantiers />} />
        <Route path="/succes" element={<Succes />} />
        <Route path="/batiments" element={<Liste />} />
        <Route path="/piller" element={<Piller />} />
        <Route path="/equipe" element={<Equipe />} />
        <Route path="/coach" element={<Coach />} />
        <Route path="/heros/:qui" element={<Heros />} />
        <Route path="/garde-robe/:qui?" element={<GardeRobe />} />
        <Route path="/jour" element={<Jour />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/reglages" element={<Reglages />} />
        <Route path="/combat" element={<Combat />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {pathname === '/' && charge && <Retour />}
      {charge && !seul && <Tuto />}
      <MiseAJour />
      <Annonces />
    </>
  )
}
