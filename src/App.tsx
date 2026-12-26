import { Route, Routes, useLocation, Navigate } from 'react-router'
import { Base } from './ecrans/Base.tsx'
import { Attaquer } from './ecrans/Attaquer.tsx'
import { Combat } from './ecrans/Combat.tsx'
import { Coach, Equipe } from './ecrans/Equipe.tsx'
import { Heros } from './ecrans/Heros.tsx'
import { PageSucces, Reglages } from './ecrans/Reglages.tsx'
import { Retour } from './ecrans/Retour.tsx'
import { Journal } from './ecrans/Journal.tsx'
import { Batiment, Murs } from './ecrans/Batiment.tsx'
import { Chantiers } from './ecrans/Chantiers.tsx'
import { Construire } from './ecrans/Construire.tsx'
import { Liste, Menu, Plans } from './ecrans/Menu.tsx'
import { useEtat } from './etat/jeu.ts'
import { MiseAJour } from './ui/MiseAJour.tsx'
import { Annonces } from './ui/Annonces.tsx'

/** Écrans qui prennent toute la place : la base est démontée pendant ce temps, il n'y a qu'un moteur 3D. */
const PLEINS = ['/combat', '/heros']

export function App() {
  const etat = useEtat(), { pathname } = useLocation()
  if (etat !== 'pret') return null
  const plein = PLEINS.some((c) => pathname.startsWith(c))
  return (
    <>
      {!plein && <Base />}
      <Routes>
        <Route path="/" element={null} />
        <Route path="/construire" element={<Construire />} />
        <Route path="/batiment/:id" element={<Batiment />} />
        <Route path="/murs/:id" element={<Murs />} />
        <Route path="/chantiers" element={<Chantiers />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/batiments" element={<Liste />} />
        <Route path="/plans" element={<Plans />} />
        <Route path="/attaquer" element={<Attaquer />} />
        <Route path="/equipe" element={<Equipe />} />
        <Route path="/coach" element={<Coach />} />
        <Route path="/heros/:qui" element={<Heros />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/succes" element={<PageSucces />} />
        <Route path="/reglages" element={<Reglages />} />
        <Route path="/combat" element={<Combat />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {pathname === '/' && <Retour />}
      <MiseAJour />
      <Annonces />
    </>
  )
}
