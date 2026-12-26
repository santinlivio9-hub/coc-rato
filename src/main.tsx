import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App.tsx'
import { demarrer } from './etat/jeu.ts'
import { ecouterAppuis } from './ui/son.ts'
import './styles.css'

ecouterAppuis()
void demarrer()
createRoot(document.getElementById('racine')!).render(<HashRouter><App /></HashRouter>)
