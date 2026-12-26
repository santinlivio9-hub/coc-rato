import { Base } from './ecrans/Base.tsx'
import { useEtat } from './etat/jeu.ts'
import { Annonces } from './ui/Annonces.tsx'

export function App() {
  return useEtat() === 'pret' ? <><Base /><Annonces /></> : null
}
