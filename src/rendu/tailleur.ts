import { PerspectiveCamera, Scene, Vector2 } from 'three'
import type { Look } from '../mascotte/garderobe.ts'
import { fondre } from '../mascotte/fondre.ts'
import { Mascotte } from '../mascotte/mascotte.ts'
import type { NomVisage } from '../mascotte/poses.ts'
import { allumer, cadrerPlan, CHAMP } from '../mascotte/studio.ts'
import { emballer } from './gens.ts'
import type { NomOutil } from './images.ts'
import { prendreMoteur, rendreMoteur } from './moteur.ts'
import { equiper, TENUE_OUTIL } from './outils.ts'

/** Refait un personnage du village dans sa nouvelle tenue : sa version légère, et son portrait. Même recette que `npm run gens` et `npm run portraits`. */
export async function coudre(look: Look, visage: NomVisage, outil: NomOutil | undefined, heros: boolean): Promise<{ corps: ArrayBuffer; portrait: ArrayBuffer }> {
  const { r } = prendreMoteur(), masc = new Mascotte(), scene = new Scene(), eteindre = allumer(scene, r), cam = new PerspectiveCamera(CHAMP, 1, 0.1, 30)
  try {
    await masc.vetir(look)
    masc.calmer(); masc.humeur(visage); masc.prendre('repos', true); masc.maj(0, 0, true)
    const f = await fondre(masc, r, heros ? 5000 : 3000), corps = await emballer(equiper(f, outil), outil ? TENUE_OUTIL[outil] : 'main')
    masc.prendre('hanches', true); masc.maj(0, 0, true)
    scene.add(masc.groupe)
    cadrerPlan(cam, 'buste', 0.3)
    await r.compileAsync(scene, cam)
    // D'un seul trait : le moteur est aussi celui de l'écran, il retrouve sa taille avant l'image suivante.
    const avant = r.getSize(new Vector2()), dpr = r.getPixelRatio(), k = document.createElement('canvas')
    k.width = k.height = 256
    r.setPixelRatio(1); r.setSize(256, 256, false); r.setClearColor(0, 0); r.render(scene, cam)
    k.getContext('2d')!.drawImage(r.domElement, 0, 0)
    r.setPixelRatio(dpr); r.setSize(avant.x, avant.y, false)
    const b = await new Promise<Blob | null>((ok) => k.toBlob(ok, 'image/webp', 0.9))
    return { corps: corps.buffer, portrait: await b!.arrayBuffer() }
  } finally { masc.liberer(); eteindre(); rendreMoteur() }
}
