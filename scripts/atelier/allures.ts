/* Qui est qui dans le village : le corps, la tenue et l'outil de chacun. */
import { LOOK_DEFAUT, TENUES, type Habits, type Look, type Perso } from '../../src/mascotte/garderobe.ts'
import type { NomVisage } from '../../src/mascotte/poses.ts'
import type { NomOutil } from '../../src/rendu/outils.ts'

export interface Allure { perso: Perso; tenue: string; habits?: Partial<Habits>; outil?: NomOutil; visage: NomVisage }
export const ALLURES: Record<string, Allure> = {
  // L'équipe
  debutant: { perso: 'livio', tenue: 'salle', habits: { cheveux: 'court' }, visage: 'effort' },
  basketteur: { perso: 'rato', tenue: 'basket', outil: 'ballon', visage: 'content' },
  coureur: { perso: 'livio', tenue: 'course', habits: { cheveux: 'crete' }, visage: 'effort' },
  ouvrier: { perso: 'rato', tenue: 'plombier', outil: 'marteau', visage: 'severe' },
  boxeur: { perso: 'livio', tenue: 'boxe', habits: { cheveux: 'degrade' }, visage: 'severe' },
  haltero: { perso: 'rato', tenue: 'haltero', outil: 'barre', visage: 'dur' },
  sorcier: { perso: 'livio', tenue: 'sorcier', habits: { barbe: 'barbe-pleine' }, outil: 'baton', visage: 'mechant' },
  ange: { perso: 'rato', tenue: 'ange', visage: 'content' },
  // Les métiers
  fermier: { perso: 'livio', tenue: 'bucheron', habits: { hauts: 'chemise-carreaux', bas: 'salopette', chaussures: 'bottes', chapeaux: 'paille', barbe: 'barbe-courte', couleurs: 'roux' }, outil: 'fourche', visage: 'content' },
  cuisinier: { perso: 'rato', tenue: 'entretien', habits: { hauts: 'cuisinier', bas: 'pantalon-noir', chaussures: 'mocassins', chapeaux: 'toque', accessoires: 'rien' }, outil: 'poele', visage: 'content' },
  bucheron: { perso: 'livio', tenue: 'bucheron', habits: { barbe: 'barbe-pleine', couleurs: 'brun', cheveux: 'court' }, outil: 'hache', visage: 'fier' },
  couturiere: { perso: 'rato', tenue: 'jean', habits: { hauts: 'pull-rouge', bas: 'jean-clair', chaussures: 'baskets-blanches', lunettes: 'rondes' }, visage: 'content' },
  vendeur: { perso: 'livio', tenue: 'mariniere', habits: { barbe: 'moustache', couleurs: 'noir', bas: 'jean-brut' }, visage: 'content' },
  livreur: { perso: 'rato', tenue: 'tech', habits: { hauts: 'capuche-orange', bas: 'jogging-noir', chapeaux: 'casquette-envers', chaussures: 'baskets-noires' }, visage: 'content' },
  // Les habitants
  etudiant: { perso: 'livio', tenue: 'teddy', habits: { cheveux: 'afro', couleurs: 'brun', accessoires: 'sac' }, visage: 'content' },
  randonneur: { perso: 'rato', tenue: 'rando', habits: { chapeaux: 'bob', mains: 'rien' }, visage: 'neutre' },
  ancien: { perso: 'livio', tenue: 'entretien', habits: { hauts: 'pull-roule', bas: 'costume-bas', chaussures: 'mocassins', cheveux: 'raie', couleurs: 'gris', barbe: 'moustache', lunettes: 'rondes', chapeaux: 'beret', accessoires: 'rien' }, visage: 'content' },
  pyjama: { perso: 'livio', tenue: 'dimanche', habits: { cheveux: 'boucles', couleurs: 'blond', mains: 'rien' }, visage: 'fatigue' },
  // Les deux héros, dans leur tenue de départ
  livio: { perso: 'livio', tenue: 'treillis', visage: 'content' },
  rato: { perso: 'rato', tenue: 'jean', visage: 'content' },
}
export const lookDe = (a: Allure): Look => ({ perso: a.perso, fond: '', habits: { ...LOOK_DEFAUT[a.perso].habits, ...TENUES.find((t) => t.id === a.tenue)!.habits, ...a.habits } })
