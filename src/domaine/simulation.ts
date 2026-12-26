import { BUTIN, type Ressource } from '../catalogue/economie.ts'
import { composer } from './combat/equipes.ts'
import { placeLibre, occuper } from './grille.ts'
import { achatsPossibles, ameliorer, ameliorerMurs, compte, construire, coutEquipier, crediter, debloque, mettreAJour, niveauDe, niveauEquipier, niveauSalle, nouvellePartie, ouvriersLibres, permis, places, prendreCours, prixMurs, recolter, toutFini } from './partie.ts'
import { TYPES_EQUIPIERS, type TypeEquipier } from '../catalogue/equipiers.ts'
import type { Partie } from './types.ts'

/** Un joueur régulier : quatre passages par jour, un raid à chaque fois, il lance tout ce qu'il peut. Sert à régler l'économie. */
const PASSAGES = [8, 12.5, 18.5, 22]
/** Part du butin prise en moyenne, d'après l'équilibrage des raids. */
const PART_BUTIN = 0.6
const ORDRE = ['salle', 'fonderie', 'bar', 'vestiaire', 'disques', 'elastiques', 'depot', 'frigo', 'entrainement', 'podium', 'coach', 'catapulte', 'ventilo', 'enceinte']

export interface Journal { fin: number | null; salles: number[]; /** Plus longue attente, en heures, sans pouvoir rien lancer. */ attente: number; partie: Partie }

export function simuler(joursMax = 60): Journal {
  let p = nouvellePartie(0)
  const salles = [0], jour = 86_400_000
  let attente = 0, dernier = 0
  for (let d = 0; d < joursMax; d++) for (const h of PASSAGES) {
    p = mettreAJour(p, d * jour + (h - PASSAGES[0]!) * 3_600_000)
    while (niveauSalle(p) > salles.length) salles.push(p.batiments.find((b) => b.type === 'salle') ? p.t / 86_400 : 0)
    let lance = false
    for (let tour = 0; tour < 2; tour++) {
      p = recolter(p).partie
      for (let q = acheter(p); q; q = acheter(p)) { p = q; lance = true; p = recolter(p).partie }
      const m = murs(p)
      if (m) { p = m; lance = true }
      const c = cours(p)
      if (c) { p = c; lance = true }
      if (!tour) p = raid(p)
    }
    if (lance) dernier = p.t
    attente = Math.max(attente, (p.t - dernier) / 3600)
    if (toutFini(p)) return { fin: p.t / 86_400, salles, attente, partie: p }
  }
  return { fin: null, salles, attente, partie: p }
}
function acheter(p: Partie): Partie | null {
  if (ouvriersLibres(p) < 1) return null
  const l = achatsPossibles(p), salle = l.find((a) => a.type === 'salle'), autres = l.filter((a) => a.type !== 'salle')
  // La Grande Salle passe devant quand le plus gros est fait ; d'ici là, on met de côté sans bloquer l'autre ressource.
  const pret = salle && autres.length <= 8 + niveauSalle(p)
  const suite = pret ? [salle, ...autres.filter((a) => a.paie !== salle.paie || p[a.paie] - a.cout >= salle.cout)] : [...autres, ...(salle ? [salle] : [])]
  suite.sort((a, b) => (pret && a.type === 'salle' ? -1 : pret && b.type === 'salle' ? 1 : a.niveau - b.niveau || ORDRE.indexOf(a.type) - ORDRE.indexOf(b.type)))
  for (const a of suite) {
    if (p[a.paie] < a.cout) continue
    const place = a.id ? null : placeLibre(occuper(p.batiments), a.type, 13, 13)
    const r = a.id ? ameliorer(p, a.id) : place ? construire(p, a.type, ...place) : null
    if (r?.ok) return r.partie
  }
  return null
}
function murs(p: Partie): Partie | null {
  let q = p
  while (compte(q, 'mur') < permis(q, 'mur')) { const l = placeLibre(occuper(q.batiments), 'mur', 0, 0), r = l ? construire(q, 'mur', ...l) : null; if (!r?.ok) break; q = r.partie }
  // Les murs prennent ce qui dépasse : la moitié de la fonte au plus, tout quand il ne reste rien d'autre.
  const libre = achatsPossibles(q).some((a) => a.paie === 'fonte') ? q.fonte * 0.35 : q.fonte, bas = q.batiments.filter((b) => b.type === 'mur').sort((a, b) => a.niveau - b.niveau)
  let ids: number[] = []
  for (const b of bas) { const n = [...ids, b.id]; if (prixMurs(q, n).cout > libre) break; ids = n }
  const r = ids.length ? ameliorerMurs(q, ids) : null
  return r?.ok ? r.partie : q !== p ? q : null
}
function cours(p: Partie): Partie | null {
  if (p.cours || !niveauDe(p, 'coach')) return null
  const t = TYPES_EQUIPIERS.filter((e) => debloque(p, e)).sort((a, b) => niveauEquipier(p, a) - niveauEquipier(p, b))[0]
  const r = t ? prendreCours(p, t) : null
  return r?.ok ? r.partie : null
}
function raid(p: Partie): Partie {
  const s = niveauSalle(p), e = composer(places(p), s, niveauDe(p, 'entrainement')), prix = (Object.entries(e) as [TypeEquipier, number][]).reduce((n, [t, k]) => n + k * coutEquipier(p, t), 0)
  if (p.proteines < prix) return p
  const gain = BUTIN[s - 1]! * PART_BUTIN
  let q = { ...p, proteines: p.proteines - prix }
  for (const r of ['fonte', 'proteines'] as Ressource[]) q = crediter(q, r, gain)
  return q
}
