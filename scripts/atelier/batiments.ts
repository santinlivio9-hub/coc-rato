/* Planche de contrôle : tous les bâtiments à un niveau, vus comme dans le jeu. */
import { Box3, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from 'three'
import { MODELES, sculpter, TETES } from '../../src/rendu/batiments.ts'
import { matiereVolumes } from '../../src/rendu/formes.ts'
import { reglerRendu } from '../../src/rendu/moteur.ts'
const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
reglerRendu(r)
Object.assign(window, {
  rendre: ({ niveaux, liste, l = 1600, h = 1000, colonnes = 8, zoom = 1 }: { niveaux: number[]; liste?: string[]; l?: number; h?: number; colonnes?: number; zoom?: number }) => {
    const sc = new Scene(), m = matiereVolumes(), noms = MODELES.filter((n) => !n.startsWith('tete-') && (!liste || liste.includes(n)))
    let k = 0
    for (const n of noms) for (const nv of niveaux) {
      const u = (k % colonnes) * 4.6, v = Math.floor(k / colonnes) * 6.4, x = (u + v) * 0.7071, z = (v - u) * 0.7071
      const t = TETES[n as keyof typeof TETES]
      for (const mod of t ? [n, t] : [n]) { const b = new Mesh(sculpter(mod, nv, 3).g, m); b.position.set(x, 0, z); b.castShadow = b.receiveShadow = true; sc.add(b) }
      k++
    }
    const lignes = Math.ceil(k / colonnes), cu = ((colonnes - 1) * 4.6) / 2, cv = ((lignes - 1) * 6.4) / 2, cx = (cu + cv) * 0.7071, cz = (cv - cu) * 0.7071
    const sol = new Mesh(new PlaneGeometry(200, 200), new MeshLambertMaterial({ color: '#7d8f5a' })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sc.add(sol)
    sc.add(new HemisphereLight('#e6e4f5', '#8a6a5c', 1.9))
    const s = new DirectionalLight('#ffdcae', 2.6); s.position.set(cx - 14, 26, cz + 20); s.target.position.set(cx, 0, cz); s.castShadow = true; s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 90 }); s.shadow.normalBias = 0.03; sc.add(s, s.target)
    const larg = (colonnes * 4.8) / zoom, c = new OrthographicCamera(-larg / 2, larg / 2, (larg * h) / l / 2, (-larg * h) / l / 2, 0.1, 300), e = (38 * Math.PI) / 180
    c.position.set(cx + Math.cos(e) * 70 * 0.7071, 1 + Math.sin(e) * 70, cz + Math.cos(e) * 70 * 0.7071); c.lookAt(cx, 1, cz)
    r.setSize(l, h); r.render(sc, c)
    return r.domElement.toDataURL('image/webp', 0.9)
  },
  /** Images des menus : un bâtiment, tous ses niveaux côte à côte, fond transparent. */
  vignette: ({ nom, n, taille = 176 }: { nom: string; n: number; taille?: number }) => {
    const k = document.createElement('canvas'), x = k.getContext('2d')!, S = 3, t = TETES[nom as keyof typeof TETES], m = matiereVolumes()
    k.width = taille * n; k.height = taille; x.imageSmoothingQuality = 'high'
    r.setSize(taille * S, taille * S, false); r.setClearColor('#000', 0)
    for (let i = 0; i < n; i++) {
      const sc = new Scene(), boite = new Box3(), e = (30 * Math.PI) / 180
      for (const mod of t ? [nom, t] : [nom]) { const b = new Mesh(sculpter(mod as never, i + 1, 4).g, m); if (mod !== nom) b.rotation.y = 0.6; b.castShadow = b.receiveShadow = true; sc.add(b); boite.expandByObject(b) }
      const c0 = boite.getCenter(new Vector3()), d = new DirectionalLight('#ffe2ba', 2.7)
      d.position.set(-6, 12, 9); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); d.shadow.normalBias = 0.03
      sc.add(new HemisphereLight('#efeaf8', '#9a7a6a', 2.1), d)
      // Cadrage au plus juste sur les coins du volume.
      const c = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
      c.position.set(c0.x + Math.cos(e) * 30 * 0.7071, c0.y + Math.sin(e) * 30, c0.z + Math.cos(e) * 30 * 0.7071); c.lookAt(c0); c.updateMatrixWorld()
      const v = new Box3()
      for (const a of [boite.min, boite.max]) for (const b of [boite.min, boite.max]) for (const q of [boite.min, boite.max]) v.expandByPoint(new Vector3(a.x, b.y, q.z).applyMatrix4(c.matrixWorldInverse))
      const cote = Math.max(v.max.x - v.min.x, v.max.y - v.min.y) / 2 * 1.02, mx = (v.max.x + v.min.x) / 2, my = (v.max.y + v.min.y) / 2
      Object.assign(c, { left: mx - cote, right: mx + cote, top: my + cote, bottom: my - cote }); c.updateProjectionMatrix()
      r.render(sc, c)
      x.drawImage(r.domElement, i * taille, 0, taille, taille)
    }
    return k.toDataURL('image/webp', 0.88)
  },
  pret: true,
})
