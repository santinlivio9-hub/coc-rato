// La base la plus lourde du jeu : tout au complet, niveaux mélangés, plus la partie qui va avec.
import { BATIMENTS, TYPES } from '../src/catalogue/batiments.ts'
import { nouvellePartie } from '../src/domaine/partie.ts'
import { libre, occuper, placeLibre } from '../src/domaine/grille.ts'
export function partieLourde(salle = 6, melange = true) {
  const p = nouvellePartie(Date.now(), 5), l = []
  let id = 0
  const poser = (type, x, y) => l.push({ id: ++id, type, x, y, niveau: BATIMENTS[type].cout.length > 1 ? (type === 'salle' ? salle : Math.max(1, salle - (melange ? id % 2 : 0))) : 1, ...(['fonderie', 'bar'].includes(type) && { plein: { depuis: 0, reste: 9000 } }) })
  poser('salle', 12, 12)
  const n = BATIMENTS.mur.nombre[salle - 1], anneaux = [[8, 19], [3, 24]]
  let reste = n
  for (const [a, b] of anneaux) { const c = new Set(); for (let k = a; k <= b; k++) for (const q of [[k, a], [k, b], [a, k], [b, k]]) c.add(q.join()); for (const q of c) if (reste-- > 0) { const [x, y] = q.split(',').map(Number); poser('mur', x, y) } }
  const types = TYPES.filter((t) => !['salle', 'mur'].includes(t)).sort((a, b) => BATIMENTS[b].taille - BATIMENTS[a].taille)
  for (const t of types) for (let k = 0; k < BATIMENTS[t].nombre[salle - 1]; k++) {
    const o = occuper(l), t0 = (l.length * 2.4) % 6.28, q = placeLibre(o, t, 13 + Math.cos(t0) * (k % 2 ? 5 : 9), 13 + Math.sin(t0) * (k % 2 ? 5 : 9))
    if (q && libre(o, t, ...q)) poser(t, ...q)
  }
  const equipe = salle > 4 ? { haltero: 5, sorcier: 6, boxeur: 4, ouvrier: 4, ange: 2, basketteur: 9 } : { debutant: 8, basketteur: 9, coureur: 5, ouvrier: 2, boxeur: 3 }
  return { ...p, batiments: l, suivant: id + 1, fonte: 180000, proteines: 120000, medailles: 240, t: 86400 * 9, guide: 99, campagne: {}, equipe, modele: equipe, aides: salle > 4 ? { shaker: 2, musique: 2 } : { shaker: 1, musique: 1 }, niveaux: { debutant: 4, haltero: 4, boxeur: 3 }, compteurs: { ...p.compteurs, recoltes: 60000, raids: 12, victoires: 9 } }
}
