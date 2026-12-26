import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App.tsx'
import { demarrer } from './etat/jeu.ts'
import { lirePrefs } from './etat/prefs.ts'
import { surveillerVersion } from './ui/nouveaute.ts'
import { avancer, ouvrirChargement } from './ui/chargement.ts'
import { surveillerSens } from './ui/orientation.ts'
import { ecouterAppuis } from './ui/son.ts'
import './styles.css'

ouvrirChargement()
lirePrefs()
ecouterAppuis()
surveillerSens()
void demarrer().then(() => avancer('partie'))
void surveillerVersion()
createRoot(document.getElementById('racine')!).render(<HashRouter><App /></HashRouter>)
