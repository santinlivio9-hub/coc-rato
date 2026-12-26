/* Fabrique des planches de personnages, à partir des mascottes de Rato Track. Marche, coup et chute sont créés ici : elles n'existaient pas. */
import { BoxGeometry, CylinderGeometry, Euler, Group, Mesh, MeshStandardMaterial, OrthographicCamera, Quaternion, Scene, SphereGeometry, TorusGeometry, WebGLRenderer } from 'three'
import { LOOK_DEFAUT, TENUES, type Habits, type Perso } from '../../src/mascotte/garderobe.ts'
import { Mascotte } from '../../src/mascotte/mascotte.ts'
import { OS, type Os } from '../../src/mascotte/os.ts'
import type { NomPose, NomVisage } from '../../src/mascotte/poses.ts'
import { allumer } from '../../src/mascotte/studio.ts'
import { COLONNES, ELEVATION, PLANCHE } from '../../src/rendu/images.ts'
import { reglerRendu } from '../../src/rendu/moteur.ts'

type Objet = 'marteau' | 'ballon' | 'barre' | 'baton'
interface Modele { perso: Perso; tenue: string; habits?: Partial<Habits>; marche: NomPose; coups: [NomPose, NomPose, NomPose, NomPose]; objet?: Objet; visage: NomVisage; foulee: number }
const M: Record<string, Modele> = {
  debutant: { perso: 'livio', tenue: 'salle', habits: { cheveux: 'court' }, marche: 'repos', coups: ['garde', 'directD', 'garde', 'directG'], visage: 'effort', foulee: 0.6 },
  basketteur: { perso: 'rato', tenue: 'basket', marche: 'repos', coups: ['tient', 'victoire', 'ciel', 'directD'], objet: 'ballon', visage: 'content', foulee: 0.65 },
  coureur: { perso: 'livio', tenue: 'course', habits: { cheveux: 'crete' }, marche: 'garde', coups: ['garde', 'directD', 'garde', 'directG'], visage: 'effort', foulee: 0.95 },
  ouvrier: { perso: 'rato', tenue: 'plombier', marche: 'tient', coups: ['curlHaut', 'victoire', 'directD', 'tient'], objet: 'marteau', visage: 'severe', foulee: 0.6 },
  boxeur: { perso: 'livio', tenue: 'boxe', habits: { cheveux: 'degrade' }, marche: 'garde', coups: ['garde', 'directD', 'garde', 'directG'], visage: 'severe', foulee: 0.6 },
  haltero: { perso: 'rato', tenue: 'haltero', marche: 'victoire', coups: ['victoire', 'victoire', 'tient', 'curlHaut'], objet: 'barre', visage: 'dur', foulee: 0.42 },
  sorcier: { perso: 'livio', tenue: 'sorcier', habits: { barbe: 'barbe-pleine' }, marche: 'tient', coups: ['tient', 'ciel', 'ciel', 'directD'], objet: 'baton', visage: 'mechant', foulee: 0.45 },
  ange: { perso: 'rato', tenue: 'ange', marche: 'hausse', coups: ['hausse', 'ciel', 'victoire', 'hausse'], visage: 'content', foulee: 0.12 },
  livio: { perso: 'livio', tenue: 'treillis', marche: 'repos', coups: ['garde', 'directD', 'garde', 'directG'], visage: 'severe', foulee: 0.65 },
  rato: { perso: 'rato', tenue: 'jean', marche: 'garde', coups: ['garde', 'directD', 'dab', 'directG'], visage: 'mechant', foulee: 0.8 },
}

const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
reglerRendu(r)
const scene = new Scene(), masc = new Mascotte(), socle = new Group()
allumer(scene, r)
scene.getObjectByName('sol')!.visible = false
socle.add(masc.groupe)
scene.add(socle)

const mat = (c: string, m = 0) => new MeshStandardMaterial({ color: c, roughness: 0.5, metalness: m })
function objet(o: Objet): Group {
  const g = new Group(), pose = (geo: ConstructorParameters<typeof Mesh>[0], c: string, x = 0, y = 0, z = 0, rx = 0, rz = 0, m = 0) => { const p = new Mesh(geo, mat(c, m)); p.position.set(x, y, z); p.rotation.set(rx, 0, rz); p.castShadow = true; g.add(p) }
  if (o === 'marteau') { pose(new CylinderGeometry(0.022, 0.026, 0.62), '#a86f3e', 0, 0, 0.18, Math.PI / 2); pose(new BoxGeometry(0.26, 0.15, 0.15), '#5a616b', 0, 0, 0.5, 0, 0, 0.4) }
  if (o === 'ballon') { pose(new SphereGeometry(0.125, 20, 14), '#e8792e', 0, -0.06, 0.12); for (const a of [0, 1.57]) pose(new TorusGeometry(0.126, 0.006, 6, 24), '#3a1c0c', 0, -0.06, 0.12, a) }
  if (o === 'baton') { pose(new CylinderGeometry(0.02, 0.026, 1.15), '#7a4f2e', 0, 0.12, 0); pose(new SphereGeometry(0.085, 14, 10), '#ffa14a', 0, 0.74, 0); (g.children[1] as Mesh<SphereGeometry, MeshStandardMaterial>).material.emissive.set('#ff7a14') }
  if (o === 'barre') { pose(new CylinderGeometry(0.018, 0.018, 1.36), '#cfd5dc', 0, 0, 0, 0, Math.PI / 2, 0.5); for (const s of [-1, 1]) for (const [k, R] of [[0.6, 0.2], [0.52, 0.25]] as const) pose(new CylinderGeometry(R, R, 0.06, 26), k > 0.55 ? '#3b3a42' : '#d8492f', s * k, 0, 0, 0, Math.PI / 2) }
  return g
}
const os = (n: Os) => masc.articulations[OS.indexOf(n)]!
const tourner = (n: Os, x: number, y = 0, z = 0) => os(n).quaternion.premultiply(new Quaternion().setFromEuler(new Euler(x, y, z)))

let outil: Group | null = null
/** Pose une image du mouvement. `k` : colonne de la planche. */
function animer(m: Modele, vole: boolean, k: number) {
  const { marche, coup, pause } = PLANCHE
  for (const n of ['bassin', 'cuisseG', 'cuisseD', 'tibiaG', 'tibiaD', 'piedG', 'piedD'] as const) os(n).quaternion.identity()
  os('bassin').position.y = 0.58
  socle.rotation.x = 0; socle.position.set(0, 0, 0)
  const poser = (p: NomPose, v: NomVisage) => { masc.calmer(); masc.humeur(v); masc.prendre(p, true); masc.maj(0, 0, true) }
  const jambe = (c: 'G' | 'D', a: number, plie: number) => { tourner(`cuisse${c}`, -a); tourner(`tibia${c}`, plie); tourner(`pied${c}`, a * 0.4 - plie * 0.5) }
  let barreHaut = 1
  if (k < marche) {
    const f = (k / marche) * Math.PI * 2, s = Math.sin(f), A = m.foulee
    poser(m.marche, m.visage)
    jambe('G', s * A, Math.max(0, -Math.cos(f + 0.5)) * A * 1.25 + 0.08); jambe('D', -s * A, Math.max(0, Math.cos(f + 0.5)) * A * 1.25 + 0.08)
    if (m.marche === 'repos') { tourner('brasG', s * A * 0.9); tourner('brasD', -s * A * 0.9) } else if (!m.objet) { tourner('brasG', s * 0.16); tourner('brasD', -s * 0.16) }
    os('bassin').position.y += Math.abs(Math.cos(f)) * 0.035 * (vole ? 0 : 1) - 0.02
    tourner('torse', A * 0.16, s * 0.1, 0)
    if (vole) { socle.position.y = 0.1 + Math.sin(f) * 0.035; tourner('cuisseG', 0.3); tourner('cuisseD', 0.42) }
  } else if (k < marche + coup) {
    const c = k - marche
    poser(m.coups[c]!, c === 1 || c === 3 ? 'dur' : m.visage)
    jambe('G', 0.32, 0.22); jambe('D', -0.3, 0.2)
    os('bassin').position.y -= 0.02
    tourner('torse', c === 1 || c === 3 ? 0.16 : -0.06)
    if (m.objet === 'marteau') tourner('torse', [-0.05, -0.22, 0.42, 0.2][c]!)
    if (m.objet === 'barre') { barreHaut = [1, 1.06, 0, 0.5][c]!; tourner('torse', [0, -0.08, 0.36, 0.15][c]!) }
    if (vole) socle.position.y = 0.1
  } else if (k < marche + coup + pause) {
    poser(m.marche === 'repos' ? 'hanches' : m.marche, m.visage)
    if (vole) { socle.position.y = 0.1; tourner('cuisseG', 0.3); tourner('cuisseD', 0.42) }
  } else {
    const c = k - marche - coup - pause
    poser(c ? 'hausse' : 'explique', c === 2 ? 'dort' : 'epuise')
    jambe('G', [0.3, 0.5, 0.12][c]!, 0.3); jambe('D', [0.1, 0.35, -0.02][c]!, 0.2)
    // Tombe à la renverse : assommé, jamais blessé.
    socle.rotation.x = -[0.4, 1, 1.5][c]!
    socle.position.set(0, [0.02, 0.06, 0.13][c]!, [0.06, 0.27, 0.48][c]!)
    barreHaut = c ? -9 : 0.8
  }
  if (outil && m.objet === 'barre') { outil.visible = barreHaut > -1; outil.position.set(0, 0.86 + barreHaut * 0.62, 0.36 - barreHaut * 0.31) }
  if (outil && m.objet === 'ballon') outil.visible = k < marche + 2 || k === marche + coup
}

async function planche(nom: string): Promise<string> {
  const m = M[nom]!, { l, h } = PLANCHE, S = 2
  outil?.removeFromParent(); outil = null
  const t = TENUES.find((x) => x.id === m.tenue)!
  await masc.vetir({ perso: m.perso, fond: '', habits: { ...LOOK_DEFAUT[m.perso].habits, ...t.habits, ...m.habits } as Habits })
  if (m.objet) { outil = objet(m.objet); if (m.objet === 'barre') masc.groupe.add(outil); else { os('mainD').add(outil); outil.position.set(-0.03, -0.05, 0.02); if (m.objet === 'baton') outil.rotation.x = 1.5 } }
  const H = PLANCHE.metres, L = (H * l) / h, c = new OrthographicCamera(-L / 2, L / 2, H - PLANCHE.pied, -PLANCHE.pied, 0.1, 30)
  c.position.set(0, Math.sin(ELEVATION) * 10, Math.cos(ELEVATION) * 10); c.lookAt(0, 0, 0)
  r.setPixelRatio(1); r.setSize(l * S, h * S, false); r.setClearColor('#000', 0)
  const k = document.createElement('canvas'), un = document.createElement('canvas')
  k.width = l * COLONNES; k.height = h * PLANCHE.directions; un.width = l; un.height = h
  const x = k.getContext('2d')!, u = un.getContext('2d')!
  u.imageSmoothingQuality = 'high'
  const pivot = new Group(); scene.add(pivot); pivot.add(socle)
  for (let i = 0; i < COLONNES; i++) {
    animer(m, nom === 'ange', i)
    for (let d = 0; d < PLANCHE.directions; d++) {
      pivot.rotation.y = (d * Math.PI) / 4
      r.render(scene, c)
      u.clearRect(0, 0, l, h); u.drawImage(r.domElement, 0, 0, l, h)
      // Un liseré sombre : l'équipier se détache du sol, même petit.
      x.save(); x.beginPath(); x.rect(i * l, d * h, l, h); x.clip()
      x.filter = 'brightness(0.12) opacity(0.75)'
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) x.drawImage(un, i * l + a, d * h + b)
      x.filter = 'none'; x.drawImage(un, i * l, d * h)
      x.restore()
    }
  }
  scene.add(socle); pivot.removeFromParent()
  return k.toDataURL('image/webp', 0.86)
}
Object.assign(window, { rendre: ({ nom }: { nom: string }) => planche(nom), modeles: Object.keys(M), pret: true })
