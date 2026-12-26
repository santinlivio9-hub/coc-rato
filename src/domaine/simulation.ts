import { BATIMENTS, estAtelier, MIENS } from '../catalogue/batiments.ts'
import { BIENS, PLATS, TOUS_BIENS, type Bien } from '../catalogue/biens.ts'
import * as E from '../catalogue/economie.ts'
import { TYPES_EQUIPIERS, type TypeEquipier } from '../catalogue/equipiers.ts'
import { TYPES_SACS } from '../catalogue/jour.ts'
import { paliersAPrendre } from './saison.ts'
import { composer } from './combat/equipes.ts'
import { acheter as acheterBien, commandes, livrer, pretesALivrer, refuser, vendre } from './commerce.ts'
import { gagner } from './comptes.ts'
import { coutEquipier, debloque, niveauEquipier, places, prendreCours } from './equipe.ts'
import { etoiler, niveauFort, ouvrirSac, palierPret, pointer, prendreNiveau, prendrePalier, prendrePalierSaison, prendreSeance, prixEtoile } from './jour.ts'
import { offrirRepas } from './habitants.ts'
import { missionsEnCours, prendreMission } from './missions.ts'
import { boireCafe, achatsPossibles, ameliorer, besoins, construire, mettreAJour, nouvellePartie, ouvriersLibres, permis, reveiller, toutFini, type Achat } from './partie.ts'
import { conseil, fabriquer, placesAtelier, ramasser, toutGarnir } from './production.ts'
import { acheterParcelle, degager, parcelleFermee, placeChezMoi, prixParcelle, relierTout } from './terrain.ts'
import type { Partie, Resultat } from './types.ts'
import { capacite, compte, enStock, niveauDe, niveauSalle, parcelleDe, ranger, sortir, village } from './village.ts'

/** Un joueur régulier : quatre passages d'un quart d'heure par jour, un pillage à chaque fois. Sert à régler l'économie. */
const PASSAGES = [8, 12.5, 18.5, 22]
const VISITE = 15 * 60
/** Part du butin prise en moyenne, d'après l'équilibrage des raids. */
const PART_BUTIN = 0.6
const PRIORITE: Partial<Record<string, number>> = { maison: -3, scierie: -2, quai: -2, fonderie: -1, marche: -1, boutique: -1, cuisine: -1 }

export interface Journal { fin: number | null; salles: number[]; /** Plus long temps, en heures, entre deux chantiers lancés. */ attente: number; /** Part des passages finis avec des ouvriers libres faute de moyens. */ court: number; gagne: number[]; partie: Partie }
const si = (p: Partie, r: Resultat): Partie => (r.ok ? r.partie : p)

export function simuler(joursMax = 160, journal = false): Journal {
  let p = nouvellePartie(0)
  const salles = [0], jour = 86_400_000, gagne: number[] = []
  let attente = 0, dernier = 0, passages = 0, courts = 0, fin: number | null = null
  for (let d = 0; d < joursMax; d++) for (const h of PASSAGES) {
    p = mettreAJour(p, d * jour + (h - PASSAGES[0]!) * 3_600_000)
    const debut = p.t, avant = p.compteurs.ameliorations + p.batiments.length
    p = rendezVous(pillage(p))
    // Pendant la visite, il revient sur chaque chantier et chaque fournée qui finit.
    for (;;) {
      p = agir(p)
      const fins = p.batiments.flatMap((b) => [...(b.chantier ? [b.chantier.fin] : []), ...(b.file ?? []).map((f) => f.fin)]).filter((f) => f > p.t && f - debut < VISITE)
      if (!fins.length) break
      p = mettreAJour(p, p.horloge + (Math.min(...fins) - p.t) * 1000 + 1)
    }
    while (niveauSalle(p) > salles.length) { salles.push(p.t / 86_400); gagne.push(p.compteurs.gagne) }
    passages++
    if (ouvriersLibres(p) > 0 && achatsPossibles(p).length) courts++
    if (p.compteurs.ameliorations + p.batiments.length > avant) { attente = Math.max(attente, (p.t - dernier) / 3600); dernier = p.t }
    if (journal) console.log(`j${(p.t / 86_400).toFixed(2)} GS${niveauSalle(p)} ${Math.round(p.pieces)} p, bois ${enStock(p, 'bois')}, fonte ${enStock(p, 'fonte')}, bonheur ${village(p).bonheur}, bras ${village(p).habitants}/${village(p).emplois}, reste ${achatsPossibles(p).length}, libres ${ouvriersLibres(p)}, cmd ${p.compteurs.commandes}, gagné ${Math.round(p.compteurs.gagne)}`)
    if (toutFini(p) && fin === null) { fin = p.t / 86_400; gagne.push(p.compteurs.gagne) }
    // Une fois tout bâti, il reste les étoiles : il s'arrête à la première.
    if (fin !== null) { p = etoile(p); if (p.etoiles) return { fin, salles, attente, court: courts / passages, gagne, partie: p } }
  }
  return { fin, salles, attente, court: courts / passages, gagne, partie: p }
}
/** Le rendez-vous du jour : cadeau, séances finies, semaine, sacs, carrière. */
function rendezVous(p: Partie): Partie {
  p = si(p, pointer(p))
  for (const s of p.jour.seances) p = si(p, prendreSeance(p, s.id))
  while (palierPret(p)) p = si(p, prendrePalier(p))
  while (p.rang < niveauFort(p)) p = si(p, prendreNiveau(p))
  for (const n of paliersAPrendre(p)) p = si(p, prendrePalierSaison(p, n))
  while (p.cafes && p.batiments.some((b) => b.chantier && b.chantier.fin - p.t > 3600)) p = si(p, boireCafe(p))
  for (const s of TYPES_SACS) for (let r = ouvrirSac(p, s); r; r = ouvrirSac(p, s)) p = r.partie
  return p
}
function etoile(p: Partie): Partie {
  const c = prixEtoile(p)
  for (const b of ['bois', 'fonte'] as const) if (c[b] > enStock(p, b)) p = si(p, acheterBien(p, b, c[b] - enStock(p, b)))
  return si(p, etoiler(p))
}
/** Un tour de village : ramasser, livrer, bâtir, fabriquer, vendre. */
function agir(p: Partie): Partie {
  for (let tour = 0; tour < 2; tour++) {
    p = ramasser(p).partie
    for (const m of missionsEnCours(p)) p = si(p, prendreMission(p, m.id))
    for (const d of p.dormeurs.liste) p = si(p, reveiller(p, d.id))
    while (pretesALivrer(p)) { const n = p.compteurs.commandes; for (const c of commandes(p)) p = si(p, livrer(p, c.id)); if (p.compteurs.commandes === n) break }
    // Une commande de fonte ou de bois quand les chantiers en manquent : il la refuse.
    for (const c of commandes(p)) if (c.lots.some((l) => (l.bien === 'bois' || l.bien === 'fonte') && enStock(p, l.bien) < l.n)) p = si(p, refuser(p, c.id))
    for (let q = acheter(p); q; q = acheter(p)) p = q
    // Les ateliers gardent de quoi honorer les commandes en attente ; le reste va en rayon, puis au marché.
    for (const b of p.batiments) if (estAtelier(b.type)) for (let k = b.file?.length ?? 0; k < placesAtelier(b); k++) { const r = conseil(p, b); if (!r) break; p = si(p, fabriquer(p, b.id, r, Infinity)) }
    p = garder(p, (q) => { for (const b of q.batiments) if (b.type === 'boutique') q = si(q, toutGarnir(q, b.id)); return q })
    if (!p.repas) { const n = village(p).habitants, plat = PLATS.find((b) => enStock(p, b) >= n * 1.5 && b !== p.dernierPlat); if (plat) p = si(p, offrirRepas(p, plat)) }
    if (niveauDe(p, 'marche')) for (const b of TOUS_BIENS) { const trop = enStock(p, b) - capacite(p, b) * 0.6; if (trop > 5) p = si(p, vendre(p, b, trop)) }
    p = embellir(p)
    p = si(p, relierTout(p, 1))
    const t = TYPES_EQUIPIERS.filter((e) => debloque(p, e)).sort((a, b) => niveauEquipier(p, a) - niveauEquipier(p, b))[0]
    if (t && !p.cours && p.pieces > coutMoyen(p) * 2) p = si(p, prendreCours(p, t))
  }
  return p
}
/** Fait quelque chose en mettant de côté ce que demandent les commandes et l'équipe. */
function garder(p: Partie, f: (p: Partie) => Partie): Partie {
  const cote: { bien: Bien; n: number }[] = []
  for (const c of commandes(p)) for (const l of c.lots) cote.push({ bien: l.bien, n: Math.min(l.n, enStock(p, l.bien) - cote.filter((e) => e.bien === l.bien).reduce((s, e) => s + e.n, 0)) })
  cote.push({ bien: 'shaker', n: Math.max(0, Math.min(prixEquipe(p), enStock(p, 'shaker') - cote.filter((e) => e.bien === 'shaker').reduce((s, e) => s + e.n, 0))) })
  const l = cote.filter((e) => e.n > 0)
  let q = f(sortir(p, l))
  for (const e of l) q = { ...q, stock: { ...q.stock, [e.bien]: enStock(q, e.bien) + e.n } }
  return q
}
const coutMoyen = (p: Partie) => E.COUT_BASE[niveauSalle(p) - 1]!
function acheter(p: Partie): Partie | null {
  if (ouvriersLibres(p) < 1) return null
  const l = achatsPossibles(p), salle = l.find((a) => a.type === 'salle'), autres = l.filter((a) => a.type !== 'salle')
  // La Grande Salle passe devant quand le plus gros est fait.
  const pret = salle && autres.length <= 6 + niveauSalle(p) * 2
  autres.sort((a, b) => a.niveau - b.niveau || (PRIORITE[a.type] ?? 0) - (PRIORITE[b.type] ?? 0) || a.cout.pieces - b.cout.pieces)
  if (salle && pret) { const r = lancer(p, salle); if (r) return r }
  // On met de côté pour elle, sans jamais tout bloquer.
  const reserve = salle && pret && besoins(p).every((b) => b.a >= b.but) ? salle.cout.pieces * 0.5 : 0
  for (const a of autres) if (p.pieces - a.cout.pieces >= reserve) { const r = lancer(p, a); if (r) return r }
  return salle ? lancer(p, salle) : null
}
function lancer(p: Partie, a: Achat): Partie | null {
  for (const b of ['bois', 'fonte'] as const) { const m = a.cout[b] - enStock(p, b); if (m > 0) { if (p.pieces < a.cout.pieces + m * BIENS[b].valeur * E.COURS.achat) return null; p = si(p, acheterBien(p, b, m)) } }
  if (a.id) { const r = ameliorer(p, a.id); return r.ok ? r.partie : null }
  // Il prend du terrain plutôt que de tout serrer.
  let place = placeChezMoi(p, a.type, 21, 21, true)
  if (!place && prixParcelle(p) && prixParcelle(p) < p.pieces * 0.35) { p = agrandir(p); place = placeChezMoi(p, a.type, 21, 21, true) }
  if (!place) place = placeChezMoi(p, a.type, 21, 21)
  if (!place) { for (const n of p.nature) if (p.parcelles.includes(parcelleDe(n.x, n.y))) p = si(p, degager(p, n.x, n.y)); place = placeChezMoi(p, a.type, 21, 21) }
  if (!place) { p = agrandir(p); place = placeChezMoi(p, a.type, 21, 21) }
  const r = place ? construire(p, a.type, ...place) : null
  return r?.ok ? r.partie : null
}
function agrandir(p: Partie): Partie {
  for (let i = 0; i < E.PARCELLES ** 2; i++) if (!parcelleFermee(p, i)) { const r = acheterParcelle(p, i); if (r.ok) return r.partie }
  return p
}
/** Un peu de décor quand il manque du charme et que ça ne coûte presque rien, une parcelle quand on peut. */
function embellir(p: Partie): Partie {
  if (prixParcelle(p) && p.pieces > prixParcelle(p) * 4) p = agrandir(p)
  for (const t of MIENS) {
    const f = BATIMENTS[t]
    while (f.famille === 'decor' && !f.medailles && village(p).charme < village(p).charmeVoulu && compte(p, t) < permis(p, t) && f.cout[0]! < p.pieces * 0.05) {
      const l = placeChezMoi(p, t, 15, 21), r = l && construire(p, t, ...l)
      if (!r || !r.ok) break
      p = r.partie
    }
  }
  return p
}
const equipeType = (p: Partie) => composer(places(p), niveauSalle(p), niveauDe(p, 'entrainement'))
const prixEquipe = (p: Partie): number => (niveauDe(p, 'vestiaire') && niveauDe(p, 'entrainement') ? (Object.entries(equipeType(p)) as [TypeEquipier, number][]).reduce((n, [t, k]) => n + k * coutEquipier(p, t), 0) : 0)
function pillage(p: Partie): Partie {
  const s = niveauSalle(p), n = prixEquipe(p)
  if (!n || enStock(p, 'shaker') < n) return p
  const bien = (['fonte', 'bois', 'lait', 'bananes', 'oeufs'] as const)[p.compteurs.raids % 5]!
  const q = ranger(sortir(p, [{ bien: 'shaker', n }]), bien, (E.VALEUR_CAISSE[s - 1]! * E.CAISSES[s - 1]! * PART_BUTIN) / BIENS[bien].valeur).partie
  return gagner({ ...q, compteurs: { ...q.compteurs, raids: q.compteurs.raids + 1, victoires: q.compteurs.victoires + 1 } }, 'pillage', Math.round(E.BUTIN[s - 1]! * PART_BUTIN))
}
