import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App.tsx'
import { demarrer } from './etat/jeu.ts'
import { lirePrefs } from './etat/prefs.ts'
import { surveillerVersion } from './ui/nouveaute.ts'
import { ecouterAppuis } from './ui/son.ts'
import './styles.css'

lirePrefs()
ecouterAppuis()
void demarrer()
void surveillerVersion()
createRoot(document.getElementById('racine')!).render(<HashRouter><App /></HashRouter>)
