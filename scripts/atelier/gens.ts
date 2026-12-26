/* Fabrique les habitants du village : la mascotte habillée, refondue en une seule pièce légère. */
import { DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three'
import { fondre } from '../../src/mascotte/fondre.ts'
import { TENUES_EXCLUSIVES } from '../../src/mascotte/exclusifs.ts'
import type { NomPose, NomVisage } from '../../src/mascotte/poses.ts'
import { Mascotte } from '../../src/mascotte/mascotte.ts'
import { allumer as studio, cadrerPlan, CHAMP } from '../../src/mascotte/studio.ts'
import { allumer, ambiance } from '../../src/rendu/ambiance.ts'
import { emballer, Foule, poserAllure } from '../../src/rendu/gens.ts'
import { ELEVATION } from '../../src/rendu/images.ts'
import { reglerRendu } from '../../src/rendu/moteur.ts'
import { Corps, type Geste } from '../../src/rendu/mouvements.ts'
import { equiper, TENUE_OUTIL } from '../../src/rendu/outils.ts'
import { ALLURES, lookDe } from '../../src/catalogue/allures.ts'

const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
reglerRendu(r)
const masc = new Mascotte()
async function habiller(nom: string) { const a = ALLURES[nom]!; await masc.vetir(lookDe(a)); masc.calmer(); masc.humeur(a.visage); masc.prendre('repos', true); masc.maj(0, 0, true) }

const comptes: Record<string, number> = {}, pris = new Set<string>()
/** Personnages déjà fabriqués : pris dans `public/gens`. */
async function prendre(nom: string) {
  if (pris.has(nom)) return
  pris.add(nom)
  const f = await fetch(`/gens/${nom}.bin`)
  poserAllure(nom, await new Response(f.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
async function faire(nom: string, but: number, cote = 512): Promise<Uint8Array<ArrayBuffer>> {
  await habiller(nom)
  const o = ALLURES[nom]!.outil, f = await fondre(masc, r, but, cote)
  comptes[nom] = f.idx.length / 3
  return emballer(equiper(f, o), o ? TENUE_OUTIL[o] : 'main')
}
const enUrl = (b: Uint8Array): string => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:application/octet-stream;base64,${btoa(s)}` }

interface Vue { nom: string; geste?: Geste; t?: number; angle?: number; x?: number; z?: number }
/** Les légers, sous la lumière du jeu. `px` : pixels par mètre. */
function montrer(l: Vue[], o: { l: number; h: number; px: number; jour?: string; incliner?: boolean }): Promise<string> {
  const s = new Scene(), ciel = new HemisphereLight(), sol = new DirectionalLight(), foule = new Foule(s), c = new OrthographicCamera(-o.l / 2 / o.px, o.l / 2 / o.px, o.h / 2 / o.px, -o.h / 2 / o.px, 0.1, 200), e = o.incliner === false ? 0.08 : ELEVATION
  allumer(ambiance(o.jour ? new Date(o.jour) : new Date('2026-06-12T13:00')), ciel, sol)
  sol.position.set(-6, 14, 8)
  const herbe = new Mesh(new PlaneGeometry(60, 60), new MeshLambertMaterial({ color: '#7fa653' })); herbe.rotation.x = -Math.PI / 2
  s.add(ciel, sol, herbe)
  c.position.set(0, Math.sin(e) * 60, Math.cos(e) * 60); c.lookAt(0, 0.75, 0)
  r.setPixelRatio(1); r.setSize(o.l, o.h, false); r.setClearColor('#bcd3e8', 1)
  foule.preparer(l.map((v) => v.nom), () => {})
  return attendre(foule, l, s, c)
}
async function attendre(foule: Foule, l: Vue[], s: Scene, c: OrthographicCamera): Promise<string> {
  await new Promise((f) => setTimeout(f, 250))
  foule.vider()
  l.forEach((v, i) => {
    const k = new Corps(); k.phase = 0
    k.tourner(Math.sin(v.angle ?? 0.4), Math.cos(v.angle ?? 0.4), 1, true)
    const t = v.t ?? 0.5, g = v.geste ?? 'pause'
    for (let q = 0; q <= 60; q++) k.animer(g, (t * q) / 60 + (g === 'tombe' ? 0 : 3), 1 / 60, t / 60 * 1.6)
    foule.ajouter(v.nom, k, v.x ?? (i - (l.length - 1) / 2) * 1.2, 0, v.z ?? 0)
  })
  foule.poser()
  r.render(s, c)
  console.info(`appels ${r.info.render.calls}, triangles ${r.info.render.triangles}`)
  const u = r.domElement.toDataURL('image/webp', 0.92)
  foule.liberer()
  return u
}
/** L'original, dans son studio. */
async function original({ nom, l = 420, h = 560, azimut = 0.4 }: { nom: string; l?: number; h?: number; azimut?: number }): Promise<string> {
  await habiller(nom)
  const s = new Scene(), fin = studio(s, r), c = new PerspectiveCamera(CHAMP, l / h, 0.1, 30)
  s.add(masc.groupe)
  cadrerPlan(c, 'pied', azimut)
  r.setPixelRatio(1); r.setSize(l, h, false); r.setClearColor('#bcd3e8', 1); r.render(s, c)
  const u = r.domElement.toDataURL('image/webp', 0.92)
  fin(); masc.groupe.removeFromParent()
  return u
}
/** Portrait en buste, sur fond transparent, dans la lumière du studio. */
async function portrait({ nom }: { nom: string }): Promise<string> {
  await habiller(nom)
  masc.prendre('hanches', true); masc.maj(0, 0, true)
  const s = new Scene(), fin = studio(s, r), c = new PerspectiveCamera(CHAMP, 1, 0.1, 30)
  s.add(masc.groupe)
  cadrerPlan(c, 'buste', 0.3)
  r.setPixelRatio(1); r.setSize(256, 256, false); r.setClearColor(0, 0); r.render(s, c)
  const u = r.domElement.toDataURL('image/webp', 0.9)
  fin(); masc.groupe.removeFromParent()
  return u
}
/** Rato en armure, pour l'icône de l'appli : sur fond transparent, en grand. */
async function armure({ cote = 1024, pose = 'hanches', visage = 'severe', azimut = 0.32, tenue = 'x-gladiateur', casque = true }: { cote?: number; pose?: NomPose; visage?: NomVisage; azimut?: number; tenue?: string; casque?: boolean }): Promise<string> {
  const t = TENUES_EXCLUSIVES.find((e) => e.id === tenue)!, look = lookDe(ALLURES.rato!)
  await masc.vetir({ ...look, habits: { ...look.habits, ...t.habits, ...(!casque && { chapeaux: 'rien' }) } })
  masc.calmer(); masc.humeur(visage); masc.prendre(pose, true); masc.maj(0, 0, true)
  const s = new Scene(), fin = studio(s, r), c = new PerspectiveCamera(CHAMP, 1, 0.1, 30)
  s.add(masc.groupe); cadrerPlan(c, 'buste', azimut)
  // La crête du casque dépasse du cadre d'un buste.
  c.fov *= 1.35; c.updateProjectionMatrix()
  r.setPixelRatio(1); r.setSize(cote, cote, false); r.setClearColor(0, 0); r.render(s, c)
  const u = r.domElement.toDataURL('image/png')
  fin(); masc.groupe.removeFromParent()
  return u
}
Object.assign(window, {
  portrait, armure,
  modeles: Object.keys(ALLURES), original,
  fabriquer: async ({ nom, but, cote }: { nom: string; but: number; cote?: number }) => enUrl(await faire(nom, but, cote)),
  charger: async ({ nom, but, sous, cote }: { nom: string; but: number; sous?: string; cote?: number }) => { const b = await faire(nom, but, cote); pris.add(sous ?? nom); poserAllure(sous ?? nom, b.buffer); return `data:text/plain;base64,${btoa(`${comptes[nom]} triangles, ${b.length} octets`)}` },
  montrer: async ({ gens, ...o }: { gens: Vue[]; l: number; h: number; px: number; jour?: string; incliner?: boolean }) => { await Promise.all(gens.map((g) => prendre(g.nom))); return montrer(gens, o) },
  pret: true,
})
