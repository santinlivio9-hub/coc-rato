// Banc d'essai du village entier, sans l'interface : une partie simulée jusqu'au jour voulu, à l'heure et à la date voulues.
import { simuler } from '../../src/domaine/simulation.ts'
import { aRamasser } from '../../src/domaine/production.ts'
import { relierTout } from '../../src/domaine/terrain.ts'
import { mettreAJour, nouvellePartie } from '../../src/domaine/partie.ts'
import { ambiance } from '../../src/rendu/ambiance.ts'
import { dessinsVillage } from '../../src/rendu/dessins.ts'
import { Terrain } from '../../src/rendu/scene.ts'
import { Vie } from '../../src/rendu/vie.ts'
import type { Partie } from '../../src/domaine/types.ts'

let terrain: Terrain | null = null
interface Demande { jour?: number; heure?: number; mois?: number; zoom?: number; x?: number; z?: number; l?: number; h?: number; attendre?: number; quartier?: 'maison' | 'salon' | 'chambre' | 'bureau' | 'canapeville'; bulles?: boolean }
const parties = new Map<number, Partie>()
function partie(jour: number): Partie {
  let p = parties.get(jour)
  if (!p) { p = jour ? simuler(jour).partie : nouvellePartie(Date.UTC(2026, 5, 1), 7); const r = relierTout(p, 1); if (r.ok) p = r.partie; p = mettreAJour(p, p.horloge + 2 * 3_600_000); parties.set(jour, p) }
  return p
}
Object.assign(window, {
  async rendre({ jour = 0, heure = 15, mois = 6, zoom = 0, x = 21, z = 21, l = 844, h = 390, attendre = 1500, quartier = 'maison', bulles = true }: Demande) {
    terrain?.liberer()
    const el = document.getElementById('v')!, p = partie(jour), a = ambiance(new Date(2026, mois - 1, 25, Math.floor(heure), (heure % 1) * 60))
    Object.assign(el.style, { width: `${l}px`, height: `${h}px` })
    const T = (terrain = new Terrain(el, { toucher() {} }, { quartier, nom: `essai${Math.random()}` })), v = new Vie(T)
    T.carte(p.chemins, p.parcelles); T.montrer(dessinsVillage(p, a.saison)); v.base(p)
    if (quartier === 'maison') T.eclairage(a)
    if (bulles) T.bullesDe(p.batiments.flatMap((b) => { const r = aRamasser(p, b); return r ? [{ id: b.id, genre: r.bien, plein: r.plein }] : [] }))
    if (zoom) { T.vue.cible.set(x, 0, z); T.vue.zoom = zoom; T.vue.appliquer() }
    T.avant = (dt) => v.avancer(dt, new Set())
    await new Promise((s) => setTimeout(s, attendre / 2))
    if (zoom) { T.vue.cible.set(x, 0, z); T.vue.zoom = zoom; T.vue.appliquer() }
    await new Promise((s) => setTimeout(s, attendre / 2))
    document.title = JSON.stringify({ ...T.mesures, batiments: p.batiments.length, nature: p.nature.length })
    return ''
  },
  pret: true,
})
