// Arc I, « Le sable » : ce qui se passe, dans l'ordre où l'on marche. Rien n'y est expliqué ; tout y est posé quelque part.
import * as THREE from 'three';
import { tr } from './langue';
import { construire, type NomArme } from './arsenal';
import { DIR_OEIL, type Ciel } from './ciel';
import type { Cinema, Plan } from './cine';
import { avance, DALLES, ici as lieu, LIEUX, type Desert } from './desert';
import { axe, bord, BOUCHE, LIEU, OASIS, Z0 } from './dunes';
import type { Brasiers, Foyer } from './feu';
import type { Joueur } from './joueur';
import type { Airs } from './musique';
import type { Lumiere } from './lieux';
import { hauteur } from './monde';
import type { Objet, Poste } from './objets';
import type { Ombres } from './ombres';
import type { Particules, Jet } from './particules';
import type { Penchee } from './penchee';
import type { Personnage } from './perso';
import type { Peur } from './peur';
import type { Retro } from './retro';
import type { Son } from './son';
import { Pierre } from './pierre';
import { Treizieme, TREIZE } from './treizieme';
import { MIROIR } from './cieux';

export interface Regie {
  /** La lampe est allumée. */ lampe(): boolean; couperLampe(): void; obstacles: import('./monde').Obstacle[]; couvert(a: THREE.Vector3, b: THREE.Vector3): boolean; vie(): number; panne(s: number): void;
  cam: THREE.PerspectiveCamera; scene: THREE.Scene; joueur: Joueur; desert: Desert; cine: Cinema; son: Son; peur: Peur; ombres: Ombres; penchee: Penchee; part: Particules; retro: Retro; ciel: Ciel; soeur: Personnage; hemi: THREE.HemisphereLight; soleil: THREE.DirectionalLight; regard: THREE.Vector3; postes: Poste[]; feu: Brasiers;
  dire(m: string, d?: number): void; plusTard(d: number, f: () => void): void; ici(p: THREE.Vector3, portee: number, f: () => void): void; changer(e: 'jeu' | 'cine' | 'fin'): void; surgir(o: { courent?: number; cachees?: number; murs?: number; tapies?: number; toits?: number; emmurees?: number; geants?: number }): void; rythmer(plafond: number, jetons: number): void; calmer(): void; sursaut(f: number): void; traverser(z: number): void;
  blesser(d: number, dx: number, dz: number): void; mourir(m: string): void; soigner(n: number): void; titre(m: string, s: string, d: number): void; paupieres(k: number): void; fin(): void; jouable(): boolean; temps(): number; /** Un faux : elle se retourne, et ce n'est pas elle. */ pieger(p: THREE.Vector3): void; piege(): boolean;
}
const lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), SABLE = '#b9ab90';
const NUIT = new THREE.Color('#2b3554'), TEMPETE = new THREE.Color('#54463a'), NOIR = new THREE.Color('#0a0c10');
/** Cap du chemin, en radians, pour un personnage. */
const cap = (s: number) => Math.atan2(axe(s + 1.5) - axe(s - 1.5), -3);
const entre = (s: number, l: readonly [number, number]) => s > l[0] && s < l[1];

interface Station { s: number; u: number; pres?: number; loin?: number; assise?: boolean; /** Celle-ci n'est pas elle. Le miroir le sait. */ piege?: boolean }
const STATIONS: Station[] = [{ s: 46, u: 3 }, { s: 84, u: -3 }, { s: 114, u: 0, pres: 9 }, { s: 143, u: 0, pres: 8, loin: 22 }, { s: 186, u: 0, pres: 7, loin: 24 }, { s: 229, u: 0, pres: 7, loin: 20 }, { s: 268, u: -2 }, { s: 318, u: 3 }, { s: 366, u: -2 }, { s: 446, u: 5 }, { s: 486, u: 0 }, { s: 551, u: 0, pres: 6, loin: 24 }, { s: 611, u: 0, pres: 6, loin: 24 }, { s: 650, u: 3, pres: 10 }, { s: 692, u: 0, pres: 8 }, { s: 721, u: -1, pres: 6, loin: 26, piege: true }, { s: 757, u: 6, pres: 7, loin: 24 }, { s: 799, u: 5, pres: 7, loin: 24 }, { s: 842, u: 0 }, { s: OASIS.s - 13.6, u: OASIS.u - 2, pres: 5.5, assise: true }, { s: 1196, u: 0 }, { s: 1230, u: -3 }, { s: 1296, u: 3 }, { s: 1358, u: 0, pres: 8 }, { s: 1425, u: 1.5, pres: 9, loin: 30 }, { s: 1498, u: -1 }, { s: 1526, u: 2, pres: 7 }, { s: 1578, u: -2, pres: 6 }, { s: 1624, u: 1, pres: 7 }, { s: 1692, u: 0, pres: 7, loin: 22 }, { s: 1842, u: 0 }, { s: BOUCHE - 3, u: 0, pres: 6 }];
/** Le faux revient rarement, et jamais au même endroit d'une partie à l'autre : un seul de ceux-ci, tiré au sort. */
const PIEGES = [366, 799, 1358, 1526, 1578, 1624];
const MOMENTS: Record<string, number> = { eclat: 11, tranchee: 116, abri: 157, traque: 170, sortieT: 248, passeur: 290, ver0: 340, pyramides: 376, premiere: 418, train: 486, wagon: 530, wagon2: 596, dernier: 638, village: 695, cour: 742, maison: 765, place: 796, sortieV: 838, oasis: 871, crue: 940, sec: 1190, mer: 1206, ver: 1256, boyaux: 1386, camp: 1426, maree: 1474, tempete: 1500, dernieres: 1598, blockhaus: 1648, hall: 1682, sortieB: 1750, abandon: 1772, montagne: 1826, puits: BOUCHE - 7 };
/** Un son nouveau à la fois : d'abord le silence, puis lui seul. Ensuite il rejoint le fond, de loin en loin. [mètre, son, volume, vitesse, distance] */
const DECOUVERTES: [number, string, number, number, number][] = [[70, 'plainte', 0.7, 0.75, 30], [178, 'ongles', 0.9, 0.8, 5], [262, 'homme', 0.9, 0.9, 34], [345, 'sirene', 0.7, 0.75, 40], [440, 'choeur', 0.5, 0.8, 30], [578, 'nourrisson', 0.8, 0.9, 9], [712, 'machoire', 0.9, 0.7, 7], [786, 'tambour', 1, 0.9, 20], [1228, 'colosse', 0.9, 0.4, 40], [1534, 'grogne', 1, 0.45, 12]];
/** Là où l'on se relève, même sans feu. */
const REPRISES = [6, 112, 248, 377, 487, 640, 696, 840, 936, 1192, 1258, 1381, 1430, 1501, 1650, 1752, 1774, 1828];
const RECITS = ['« Maman dit que le soleil est en retard. Ça fait trente-neuf jours. »', '« On a couvert les miroirs. Ça n’a servi à rien : ils regardent aussi. »', '« Les chiens sont partis les premiers. Puis les oiseaux. Puis papa. »', '« Ceux qui se bandent les yeux durcissent aussi. Mais ils ne savent pas quand. »', '« Il y a une petite fille qui frappe aux portes. Ne pas ouvrir. »', '« J’ai compté mes voisins. Il y a une statue de trop. »', '« Le sergent partage sa ration en deux. Il pose l’autre moitié à côté de lui. »', '« La mer est montée en une nuit. Elle a la couleur de l’intérieur. »', '« S’il pose une question avec sa voix à elle, ne réponds pas. »'];
type Tenue = 'rien' | 'c96' | 'stg44';
/** Il ferme les yeux là, et les rouvre plus loin. Entre les deux, il ne sait pas. */
const ABSENCES: { a: number; b: number; m: string }[] = [{ a: 250, b: 298, m: 'Tu fermes les yeux.' }, { a: 452, b: 485, m: 'Tu ne te souviens pas d’avoir marché.' }, { a: 640, b: 689, m: 'Il te manque des heures.' }, { a: 843, b: 870, m: '' }, { a: 1779, b: 1824, m: 'Une seule rangée de pas. Ce ne sont pas les tiens.' }];
/** Les places vides : deux pieds de pierre, et plus personne dessus. [mètre, écart] */
const PLACES: [number, number][] = [[124, 1.0], [160, -2.6], [188.6, -2.2], [204, 2.6], [232, -2.4]];
/** Ce qu'on trouve en fouillant, dans l'ordre ; le besoin passe avant. */
const BUTIN = ['balles', 'recit', 'pansement', 'balles', 'pile', 'main', 'balles', 'fusee', 'recit', 'pansement', 'vide', 'balles', 'pile', 'recit', 'fusee', 'main'];
interface Sac { engage: number; poche: number; stg: number; pansements: number; pile: number; fusees: number }

export class Arc1 {
  objets: Objet[] = []; tempete = 0; fusees = 0;
  private vus = new Set<string>(); private lus = new Set<string>(); private reprise = { s: 6, u: 0 }; private tenue: Tenue = 'rien'; private couleur = NUIT.clone();
  private station = 0; private vision: { e: 0 | 1 | 2; t: number; p: THREE.Vector3 } = { e: 0, t: 0, p: V() };
  private suit = false; private attenteSuiveur = 0;
  readonly pierre = new Pierre(); readonly treize: Treizieme; pansements = 0; /** Charge de la lampe, 0 à 1. */ pile = 1;
  /** Il a pris la place d'une statue. */ cache: { p: THREE.Vector3; t: number; lacet: number; geste: number; f: THREE.Vector3 } | null = null; private souffle = 1; private retient = 0; private trahi = 0;
  private sac: Sac = { engage: 10, poche: 0, stg: 0, pansements: 0, pile: 1, fusees: 0 }; private butin = 0; private soin = 0; private yeuxT = -1;
  private absent = new THREE.Group(); private abs = { on: false, d: 0, s: 0, pas: 0, vu: 0, dit: 0 }; private refuge: { l: Lumiere; t: number } | null = null;
  /** Vrai tant qu'il se soigne. */ get soigne() { return this.soin > 0; }
  private verDans = 8; private ecoute = 0; private bosse = V(); private bosseA = 0; private bosseRepos = 0; private rafale = 0;
  private posee = new THREE.Group(); private eclat: THREE.Mesh; private eclatT = -1; private pEclat = V(0, -99, 0);
  private manivelle = new THREE.Group(); private pManivelle = V(0, -99, 0); private aManivelle = false; private fus: { o: THREE.Group; p: THREE.Vector3; pris: boolean }[] = []; private nFus = 0;
  private crue = -1; private crueH = 0; private siege = -1; private sonne = 0; private connus: string[] = []; private piege_ = 0; private possede = new Set<NomArme>(); private proieT = 0; private nProies = 0; private lCrue: Lumiere = { p: V(), c: '#ffb566', i: 0, r: 52, on: false }; private fuyardes = 0; private suivant = 0; private musique = 0; private marche = 0; private immobile = 0; private repos = 0; private recit = 0; private nPlaques = 0; private projet: { p: THREE.Vector3; v: THREE.Vector3; t: number } | null = null; private feux: { l: Lumiere; f: Foyer | null; vie: number }[] = []; private dedans = 0; private zoneDedans = false;

  constructor(private r: Regie) {
    { const surgir = r.surgir, rythmer = r.rythmer, moins = (n = 0) => { const k = n * 0.42; return Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); }; this.r = r = { ...r, surgir: (o) => { let libres = Math.max(0, 3 - r.ombres.liste.filter((x) => x.vivante && !x.irreelle && x.etat !== 'mime').length); const q = (n?: number) => { const k = Math.min(libres, moins(n)); libres -= k; return k; }; surgir({ courent: q(o.courent), toits: q(o.toits), murs: q(o.murs), emmurees: q(o.emmurees), cachees: q(o.cachees), tapies: q(o.tapies), geants: o.geants }); }, rythmer: (p) => rythmer(Math.min(p, 2), 1) }; } // peu d'ombres, mais chacune compte
    const T13 = this.treize = new Treizieme(r.desert.suiveur, r.obstacles, r.couvert); this.brancher(T13);
    const d = r.desert, R = d.repere, voir = (n: string, p: THREE.Vector3, invite: string, f: string | (() => void), portee = 2.4) => this.objets.push({ p, portee, texte: () => invite, actif: () => this.actif && !this.lus.has(n), faire: () => { this.lus.add(n); if (typeof f === 'string') r.dire(f, 5.5); else f(); } }), voirA = (n: string, s: number, u: number, h: number, invite: string, f: string | (() => void), portee?: number) => voir(n, lieu(s, u, h), invite, f, portee);
    voirA('montre', 6.2, -1.9, 0.9, 'Regarder sa montre', '4 h 12. L’aiguille recule.');
    voirA('char', 16, -7.3, 1.2, 'Toucher le blindage', 'Il roulait encore hier.', 3.2);
    voirA('plaque', 19, -2.2, 1.2, 'Lire sa plaque', 'Vasseur. Dix-neuf ans. Il avait peur du noir.');
    voirA('tombes', 100, -4.6, 0.9, 'Compter les casques', () => { r.dire('Douze casques. Vous étiez treize.', 5); r.plusTard(5.4, () => r.dire('Leurs plaques manquent. Quelqu’un les a semées.', 5)); }, 3.6);
    voirA('bus', 289, 7.6, 1.5, 'Regarder à l’intérieur', 'Toutes les places sont prises.', 3.6);
    voirA('porte', 335.6, -2.2, 1.2, 'Frapper', () => { for (let i = 0; i < 3; i++) r.plusTard(i * 0.42, () => r.son.impact()); r.son.silence(5); for (let i = 0; i < 3; i++) r.plusTard(3.4 + i * 0.42, () => { r.son.impact(); if (i === 2) { r.peur.choc(0.18); r.joueur.secousse = 0.3; } }); }, 2.8);
    voirA('dessin', 422, 5.2, 1.3, 'Regarder la gravure', 'Une maison, deux bonshommes, un soleil. C’est son dessin.', 2.8);
    voirA('eau', OASIS.s - OASIS.r + 0.4, OASIS.u + 1.5, 0.1, 'Se pencher sur l’eau', () => { r.dire('Dans l’eau, il fait jour.', 4.5); r.plusTard(5, () => r.dire('Et quelqu’un te regarde, d’en bas.', 4)); }, 3);
    voirA('carnet', LIEUX.stg - 3, -3.6, 0.5, 'Lire le carnet', () => { r.dire('« Jour 61. Le sergent parle encore à sa sœur. »', 5); r.plusTard(5.4, () => r.dire('« Personne n’ose lui dire. »', 4.5)); });
    voirA('ecriteau', BOUCHE - 3, -1.5, 1.5, 'Lire l’écriteau', 'Puits 4. Descendus : 212. Remontés : 0.', 3);
    voir('carte', R.carte, 'Lire la carte', 'Toutes les flèches vont au puits. Aucune n’en revient.');
    voir('poteaux', R.poteaux, 'Regarder les poteaux', () => { r.dire('Les yeux bandés. Fusillés parce qu’ils avaient peur.', 5); r.plusTard(5.4, () => { r.son.halete(0.9); r.peur.choc(0.12); }); }, 3);
    voir('balancoire', R.balancoire, 'Arrêter la balançoire', () => { r.son.silence(5); r.plusTard(1.6, () => r.ici(r.joueur.p.clone().addScaledVector(r.regard, -2.5).add(V(0, 1, 0)), 20, () => r.son.enfant('rire', 1.2))); }, 3);
    voir('puitsV', R.puitsVillage, 'Jeter une pierre', () => { r.son.silence(8); r.plusTard(3.2, () => r.dire('Rien. Pas de fond.', 2.6)); r.plusTard(6.8, () => { const p = r.joueur.p.clone().addScaledVector(r.regard, 1.2); r.son.impact(); r.son.pierre(1.4); r.sursaut(0.2); this.gerbe(p, 30, 0.1, 1.8, 0.5); r.dire('Elle est revenue.', 3.5); }); }, 3);
    this.objets.push({ p: R.cabine, portee: 2.6, texte: () => 'Décrocher', actif: () => this.actif && this.sonne > 0 && !this.lus.has('cabine'), faire: () => { this.lus.add('cabine'); r.son.mecanique('sec'); r.son.silence(9); r.plusTard(1.6, () => { r.son.chuchoter(1.4); r.dire('« Tu as mis longtemps. »', 3.6); }); r.plusTard(6, () => { r.son.chuchoter(1.1); r.dire('« Ce n’est pas moi, sur la dune. »', 4.5); }); r.plusTard(10.8, () => { r.son.parasite(0.4); r.peur.choc(0.15); }); } });
    this.objets.push({ p: R.gramophone, portee: 2.2, texte: () => 'Remonter le gramophone', actif: () => this.actif && this.musique <= 0, faire: () => { this.musique = 34; r.son.mecanique('visse'); r.dire('Elles viendront écouter.', 3.5); } });
    // l'éclat de ciel
    { const s = new THREE.Shape([[-0.26, -0.3], [0.2, -0.34], [0.3, 0.12], [0.06, 0.52], [-0.2, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))); this.eclat = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: '#cfe2ff', fog: false })); this.eclat.visible = false; d.groupe.add(this.eclat); }
    this.objets.push({ p: this.pEclat, portee: 2.6, texte: () => 'Ramasser l’éclat de ciel', actif: () => this.actif && !r.joueur.aMiroir && this.eclatT > 2.6, faire: () => this.prendreEclat() });
    this.objets.push({ p: d.dernier.mains[0].getWorldPosition(V()), portee: 2.7, texte: () => 'Prendre le pistolet', actif: () => this.actif && this.tenue === 'rien' && d.mauser.visible, faire: () => this.prendreMauser() });
    this.objets.push({ p: lieu(LIEUX.stg, 0, 0.55), portee: 2.8, texte: () => 'Prendre le StG 44', actif: () => this.actif && !this.possede.has('stg44') && d.stg.visible, faire: () => { this.armer('stg44'); r.joueur.arme.charger('stg44', 30); this.poches.stg44 = 0; r.son.mecanique('manche'); r.dire('Un seul chargeur.', 3); this.siege = 0; } });
    // portes, coffres, plaques, feux
    for (const q of d.portes) this.objets.push({ p: q.p, portee: 2.3, texte: () => (q.verrou === 'manivelle' ? (this.aManivelle ? 'Tourner la manivelle' : 'Lever la herse') : q.verrou ? 'Ouvrir la porte blindée' : 'Ouvrir'), actif: () => this.actif && !q.ouverte && q.verrou !== 'fusibles', faire: () => {
      if (q.verrou === 'manivelle' && !this.aManivelle) { r.son.clic(); r.dire('Il manque la manivelle. Ses petits pas repartent vers une maison.', 5.5); return; }
      q.ouverte = true; if (q.verrou) { for (let i = 0; i < 9; i++) r.plusTard(i * 0.8, () => r.ici(q.p, 40, () => r.son.cri_('grince', 0.9, 0.5 + Math.random() * 0.3))); r.rythmer(4, 2); r.surgir({ courent: 4, murs: 1 }); r.dire('Tout le village l’a entendue.', 4); } else { r.ici(q.p, 20, () => { r.son.cri_('grince', 0.55, 0.9 + Math.random() * 0.4, 0.3); }); if (Math.random() < 0.13 && this.s > 260) r.plusTard(0.5, () => { const o = r.ombres.naitre(q.p.x + r.regard.x * 2.6, q.p.z + r.regard.z * 2.6, 'fige'); if (o) { o.irreelle = Math.random() < 0.5; o.chrono = 0.6; o.apres = 'rampe'; } r.sursaut(0.24); r.son.cri(false); }); } } });
    this.objets.push({ p: this.pManivelle, portee: 2.4, texte: () => 'Prendre la manivelle', actif: () => this.actif && !this.aManivelle, faire: () => { this.aManivelle = true; this.manivelle.visible = false; r.son.mecanique('manche'); r.son.silence(5); r.dire('La manivelle.', 2.5); r.plusTard(3.2, () => { r.son.cri(); r.rythmer(3, 1); r.surgir({ cachees: 1, murs: 2, courent: 1 }); for (const o of r.ombres.liste) if (o.etat === 'mime') o.chrono = -1; }); } });
    d.fusibles.forEach((p, i) => { const o = this.objetTas((t) => { t.b(0.1, 0.24, 0.1, '#c9c3b2').b(0.12, 0.05, 0.12, '#a5823f', 0, 0.12, 0).b(0.12, 0.05, 0.12, '#a5823f', 0, -0.12, 0); }); o.position.copy(p).add(V(0, 0.08, 0)); d.groupe.add(o); this.fus.push({ o, p, pris: false }); this.objets.push({ p: o.position, portee: 2.3, texte: () => 'Prendre le fusible', actif: () => this.actif && !this.fus[i].pris, faire: () => { this.fus[i].pris = true; o.visible = false; this.nFus++; r.son.mecanique('sec'); if (this.nFus === 1) { r.dire('Il en faut un autre.', 3); r.son.silence(6); r.plusTard(4, () => { const a = lieu(1692, 0); r.penchee.apparaitre(a.x + 7, a.z); r.ici(r.penchee.p, 60, () => r.son.craque()); r.dire('Quelque chose de grand vient de se lever.', 4.5); }); } else { r.dire('Le tableau est près de la grande porte.', 4); r.rythmer(2, 1); r.surgir({ murs: 2, cachees: 1 }); } } }); });
    { const g = d.portes.find((q) => q.verrou === 'fusibles')!; this.objets.push({ p: R.tableau, portee: 2.6, texte: () => 'Remettre le courant', actif: () => this.actif && !g.ouverte, faire: () => { if (this.nFus < 2) { r.son.clic(); r.dire(this.nFus ? 'Deux logements. Tu n’as qu’un fusible.' : 'Deux logements vides.', 4); return; } g.ouverte = true; r.son.mecanique('manche'); r.son.trompe(0.7); r.retro.parasites = 0.2; r.penchee.disparaitre(); for (let i = 0; i < 9; i++) r.plusTard(0.8 + i * 0.75, () => r.ici(g.p, 50, () => r.son.cri_('grince', 1, 0.45))); r.plusTard(1.5, () => { r.rythmer(4, 2); r.surgir({ courent: 4, murs: 2 }); r.dire('Cours.', 2.5); }); } }); }
    for (const q of d.plaques) this.objets.push({ p: q.p, portee: 2.2, texte: () => 'Ramasser la plaque', actif: () => this.actif && q.o.visible, faire: () => { q.o.visible = false; this.nPlaques++; r.peur.cran = this.nPlaques * 0.033; r.peur.defouler(0.5); r.son.douille(1.6); r.dire(`${tr(q.nom)}. ${tr(q.recit)}`, 6.5); if (this.nPlaques === 1) r.plusTard(7, () => r.dire('Une plaque sur douze. Ton cœur ralentit un peu.', 5)); else r.plusTard(7, () => r.dire(`${this.nPlaques} sur 12.`, 2.5)); } });
    this.objets.push({ p: lieu(BOUCHE - 5, 1.7, 0.5), portee: 2.6, texte: () => 'Ramasser la treizième plaque', actif: () => this.actif && this.nPlaques >= 12 && !this.lus.has('treize'), faire: () => { this.lus.add('treize'); r.son.silence(8); r.son.notes([69, 68, 64, 57], 1.3); r.dire('Elle porte ton nom.', 6); } });
    for (const f of d.fouilles) this.objets.push({ p: f.p, portee: 2.3, texte: () => f.invite, actif: () => this.actif && !f.lu, faire: () => { f.lu = true; r.son.geste('barda', 0.6); this.trouver(f.genre, f.p); } });
    for (const l of d.lumieres) if (l.brasero) this.objets.push({ p: l.p.clone().add(V(0, -0.5, 0)), portee: 2.5, texte: () => 'Allumer le feu', actif: () => this.actif && !l.on, faire: () => { l.on = true; if (l.flamme) l.flamme.visible = true; r.son.geste('gaz', 0.7); if (this.s > 1500 && this.s < 1640 && !this.vus.has('refuge')) { this.vus.add('refuge'); this.refuge = { l, t: 0 }; } this.reprise = { s: this.s, u: r.joueur.p.x - axe(this.s) }; this.garder(); r.soigner(3); r.peur.defouler(1); r.part.jet(l.p, { n: 40, couleur: '#ffa040', taille: 0.05, vie: 1.2, vitesse: 2, etale: 0.5, dir: HAUT, poids: -1, rayon: 0.3, eclat: 2 }); if (!this.lus.has('feu')) { this.lus.add('feu'); r.dire('Le feu défait la pierre. Tu te relèveras ici.', 5); } } });
    this.manivelle.add(this.objetTas((t) => { t.b(0.05, 0.05, 0.5, '#8d8f88').b(0.05, 0.3, 0.05, '#8d8f88', 0, 0.13, 0.24).r(0.035, 0.035, 0.18, '#8c3a34', 0.09, 0.28, 0.24, 0, 0, Math.PI / 2); })); d.groupe.add(this.manivelle);
    d.vers.forEach((v) => { v.surSable = (p) => this.gerbe(p, 34, 4.4, 26, 20); }); d.monstre.surSable = (p, f) => { this.gerbe(p, 44, 1.8, 17, 12); r.joueur.secousse = Math.max(r.joueur.secousse, 0.9 * f); };
    d.lumieres.push(this.lCrue); d.surColosse = (p) => { if (this.actif && r.jouable()) r.ici(p, 640, () => { r.son.pierre(3); r.son.cri_('colosse', 0.6, 0.35, 1); }); };
    d.surChute = (p, R) => { const e = Math.hypot(p.x - r.joueur.p.x, p.z - r.joueur.p.z); r.ici(p, 60, () => { r.son.seisme(0.8); r.son.pierre(3); }); r.joueur.secousse = Math.max(r.joueur.secousse, 1 - e / 22); this.gerbe(p, 50, 0.22, 4, 1.4); if (e < R + 0.75) r.blesser(3, (r.joueur.p.x - p.x) / (e || 1), (r.joueur.p.z - p.z) / (e || 1)); };
    this.posee.visible = false; d.groupe.add(this.posee); this.places();
    { const n = new THREE.MeshBasicMaterial({ color: '#020203' }), m = (g: THREE.BufferGeometry, x: number, y: number, z: number, rz = 0) => { const o = new THREE.Mesh(g, n); o.position.set(x, y, z); o.rotation.z = rz; this.vrai.add(o); }; m(new THREE.CylinderGeometry(0.1, 0.17, 1.5, 6), 0, 0.75, 0); m(new THREE.CylinderGeometry(0.16, 0.1, 0.9, 6), 0, 1.9, 0); m(new THREE.IcosahedronGeometry(0.2, 1), 0, 2.6, 0); for (const c of [-1, 1]) m(new THREE.CylinderGeometry(0.03, 0.05, 1.9, 5), c * 0.32, 1.35, 0.1, c * 0.14); const y = new THREE.MeshBasicMaterial({ color: '#ff3a22', fog: false }); for (const c of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), y); o.position.set(c * 0.08, 2.63, 0.17); this.vrai.add(o); } this.vrai.visible = false; d.groupe.add(this.vrai); this.absent.add(this.pale()); this.absent.traverse((o) => o.layers.set(MIROIR)); this.absent.visible = false; d.groupe.add(this.absent); }
  }
  private objetTas(f: (t: import('./desert').Tas) => void) { const t = this.r.desert.tasNeuf(); f(t); const g = new THREE.Group(); g.add(t.fin()); return g; }
  /** Ce que rend une fouille. */
  private trouver(genre: string, p: THREE.Vector3) {
    const r = this.r; if (genre === 'fusee' || genre === 'recit' || genre === 'vide' || genre === 'main') { genre = BUTIN[this.butin++ % BUTIN.length]; if (genre !== 'main') { if (this.tenue !== 'rien' && this.total < 7) genre = 'balles'; else if (r.vie() <= 4 && !this.pansements) genre = 'pansement'; else if (this.pile < 0.25) genre = 'pile'; } if (genre === 'balles' && this.tenue === 'rien') genre = 'pansement'; }
    if (genre === 'balles') { const n = 3 + Math.floor(Math.random() * 3); this.poches.c96! += n; r.son.douille(1.6); r.dire(tr('Des balles de Mauser :') + ' ' + n + '.', 3.5); return; }
    if (genre === 'pansement') { this.pansements++; r.son.mecanique('tissu'); r.dire(this.lus.has('pansement') ? 'Un pansement.' : 'Un pansement. H pour te soigner.', 4); this.lus.add('pansement'); return; }
    if (genre === 'pile') { this.pile = Math.min(1, this.pile + 0.5); r.son.mecanique('sec'); r.dire('Une pile. La lumière tient encore un peu.', 4); return; }
    if (genre === 'fusee') { this.fusees++; r.dire(this.lus.has('fusee') ? 'Une fusée éclairante.' : 'Une fusée éclairante. G pour la lancer.', 4); this.lus.add('fusee'); }
    else if (genre === 'recit') r.dire(RECITS[this.recit++ % RECITS.length], 6.5); else if (genre === 'vide') r.dire('Du sable.', 2.2); else if (genre === 'dessin') r.dire('Un dessin : toi, elle, et quelqu’un derrière vous.', 5.5);
    else if (genre === 'drap') { r.son.silence(4); r.dire('Personne. La forme tenait toute seule.', 4.5); r.plusTard(4.6, () => { r.son.halete(-0.8); r.peur.choc(0.2); }); }
    else { r.son.silence(1.2); r.plusTard(0.7, () => { r.sursaut(0.42); r.son.cri(false); r.son.os(); r.part.jet(p, { n: 60, couleur: '#020305', taille: 0.12, vie: 0.8, vitesse: 3, etale: 0.9, poids: 5 }); const o = r.ombres.naitre(p.x, p.z, 'rampe'); if (o) { o.recul = 0.9; o.bug = 0.4; } }); }
  }
  /** Pour les essais. */ moments() { return MOMENTS; }
  /** Vrai quand cet arc est à l'écran. */
  actif = false;
  get s() { return avance(this.r.joueur.p.z); }
  /** Secondes de calme avant un frisson. */
  get intervalle(): [number, number] { return this.s > 1646 && this.s < 1750 ? [9, 18] : this.clos ? [17, 32] : [24, 44]; }
  /** Lieu fermé : l'ambiance et les frissons changent. */
  get clos() { const s = this.s; return entre(s, LIEU.tranchee) || entre(s, LIEU.train) || entre(s, LIEU.village) || entre(s, LIEU.gorge) || entre(s, LIEU.boyaux) || entre(s, LIEU.blockhaus); }
  hud() { const l = this.armes; return (this.pansements ? `✚ ${this.pansements}   ` : '') + (this.pile < 0.98 ? `▮ ${Math.round(this.pile * 100)} %   ` : '') + (l.length > 1 ? l.map((n, i) => `${i + 1} ${n === 'c96' ? 'Mauser' : 'StG 44'}`).join('   ') : '') + (this.fusees ? `   ✶ ${this.fusees}` : ''); }
  foyers(): Foyer[] { return [...this.r.desert.lumieres.filter((l) => l.brasero && l.on).map((l) => ({ x: l.p.x, z: l.p.z, r: 2.6 })), ...this.feux.flatMap((f) => (f.f ? [f.f] : []))]; }
  private gerbe(p: THREE.Vector3, n: number, taille: number, v: number, rayon: number, o: Partial<Jet> = {}) { this.r.part.jet(V(p.x, hauteur(p.x, p.z) + 0.5, p.z), { n, couleur: SABLE, taille, vie: 2.6, vitesse: v, etale: 0.35, dir: HAUT, poids: 7, frein: 0.4, rayon, ...o }); }
  /** Les balles qu'il a en poche. */ private poches: Partial<Record<NomArme, number>> = { c96: 0, stg44: 0 };
  /** Toutes les balles du Mauser. */ private get total() { return this.r.joueur.arme.engagees('c96') + (this.poches.c96 ?? 0); }
  /** Ce qu'il rendra s'il meurt : ce qu'il avait ici. */
  private garder() { const a = this.r.joueur.arme; this.sac = { engage: a.engagees('c96'), poche: this.poches.c96 ?? 0, stg: this.possede.has('stg44') ? a.engagees('stg44') : 0, pansements: this.pansements, pile: this.pile, fusees: this.fusees }; }
  private rendre() { const a = this.r.joueur.arme, q = this.sac; a.charger('c96', q.engage); a.charger('stg44', q.stg); this.poches.c96 = Math.max(q.poche, 9 - q.engage); this.poches.stg44 = 0; this.pansements = q.pansements; this.pile = Math.max(0.35, q.pile); this.fusees = q.fusees; }
  private armer(n: Tenue) { const a = this.r.joueur.arme; this.tenue = n; if (n === 'rien') this.possede.clear(); else { this.possede.add(n); this.possede.add('c96'); } a.desarmee = n === 'rien'; if (n !== 'rien') { a.forcer(n); a.remplir(); this.r.cine.equiper(n); a.jouer('sortie'); } this.r.desert.stg.visible = !this.possede.has('stg44'); this.r.desert.mauser.visible = n === 'rien'; }

  /** Les armes qu'il porte, dans l'ordre des touches. */
  get armes() { return (['c96', 'stg44'] as const).filter((n) => this.possede.has(n)); }
  choisir(i: number) { const n = this.armes[i], a = this.r.joueur.arme; if (!n || n === a.nom || a.desarmee) return; this.tenue = n; a.changer(n); this.r.cine.equiper(n); }
  tourner(d: number) { const l = this.armes; if (l.length > 1) this.choisir((l.indexOf(this.tenue as 'c96') + d + l.length) % l.length); }

  // ------------------------------------------------------------ début, mort, reprise
  commencer() {
    const r = this.r, d = r.desert; this.vus.clear(); this.lus.clear(); this.reprise = { s: 6, u: 0 }; this.aManivelle = false; this.nFus = this.fusees = this.recit = this.nPlaques = 0; r.peur.cran = 0; r.joueur.aMiroir = false; this.pansements = 0; this.pile = 1; this.butin = 0; this.pierre.vider(); this.refuge = null; r.joueur.arme.reserve = this.poches; this.poches.c96 = this.poches.stg44 = 0; r.joueur.arme.charger('c96', 10); r.joueur.arme.charger('stg44', 30); r.ombres.vigueur = 1.7; this.eclatT = -1; this.eclat.visible = false; this.pEclat.y = -99; this.siege = -1; this.connus = []; this.nProies = 0; this.possede.clear(); this.piege_ = PIEGES[Math.floor(Math.random() * PIEGES.length)]; this.sonne = this.musique = 0; this.feux = [];
    for (const q of d.portes) q.ouverte = false; for (const f of d.fouilles) f.lu = false; for (const q of d.plaques) q.o.visible = true; for (const l of d.lumieres) if (l.brasero) { l.on = false; if (l.flamme) l.flamme.visible = false; } for (const f of this.fus) { f.pris = false; f.o.visible = true; } d.dernier.groupe.visible = true;
    const m = d.manivelles[Math.floor(Math.random() * d.manivelles.length)]; this.manivelle.position.copy(m).add(V(0, 0.08, 0)); this.manivelle.visible = true; this.pManivelle.copy(this.manivelle.position);
    this.remettre(); this.armer('rien'); this.garder(); r.changer('cine'); r.cine.jouer(this.reveil(), () => { r.paupieres(1); this.placer(6); r.changer('jeu'); r.dire('ZQSD pour marcher. Suis-la.', 4.5); this.suit = true; this.attenteSuiveur = 2.5; const p = lieu(-2.5, 1.6); this.treize.poser(p, r.joueur.p); });
  }
  /** Après une mort : on se relève au dernier feu, ou au dernier endroit sûr, avec ce qu'on avait. */
  reprendre() {
    const q = this.reprise; for (const [n, s] of Object.entries(MOMENTS)) if (s > q.s + 1) this.vus.delete(n); this.remettre(); this.placer(q.s, q.u); this.pierre.vider(Math.min(0.3, this.pierre.k)); const g = this.possede.has('stg44') && q.s >= 1430 && q.s <= 1770, t = this.tenue; this.possede.delete('stg44'); this.armer(t === 'rien' ? 'rien' : g ? 'stg44' : 'c96'); this.rendre(); this.suit = q.s < 60; if (this.s < LIEU.village[1] && this.s > LIEU.village[0] - 5) this.mimer('village'); if (entre(this.s, LIEU.train)) this.mimer('train'); if (entre(this.s, LIEU.blockhaus)) this.mimer('blockhaus'); if (entre(this.s, LIEU.boyaux)) this.mimer('boyaux'); if (this.siege >= 0 && this.siege < 72) this.siege = this.possede.has('stg44') ? 0 : -1;
  }
  private placer(s: number, u = 0) { const j = this.r.joueur; j.replacer(Z0 - s, axe(s) + u); j.lacet = cap(s) + Math.PI; }
  private atteindre(s: number) { if (s > this.reprise.s) this.reprise = { s, u: 0 }; }
  remettre() { const r = this.r; this.station = Math.max(0, STATIONS.findIndex((q) => q.s > this.reprise.s + 8)); this.vision.e = 0; r.soeur.groupe.visible = false; r.desert.replacer(this.reprise.s); this.suit = false; this.treize.vider(); this.quitterPlace(true); this.abs.on = false; this.absent.visible = false; this.refuge = null; this.soin = 0; this.yeuxT = -1; r.paupieres(1); this.ecoute = 0; this.bosseRepos = 0; this.posee.visible = false; this.crue = -1; this.crueH = 0; this.lCrue.on = false; this.fuyardes = 0; this.nProies = 0; this.proieT = 0; r.desert.flot.mesh.visible = false; for (const c of r.desert.chutes) { c.t = -1; c.o.visible = false; c.b.bas = 9e3; } this.projet = null; this.immobile = this.marche = 0; }
  quitter() { const j = this.r.joueur; this.actif = false; this.quitterPlace(true); this.treize.vider(); this.absent.visible = false; j.arme.reserve = null; j.arme.raideur = 1; j.arme.petrifier(0); j.entrave = 1; this.r.retro.pierre = 0; this.r.ombres.vigueur = 1; this.r.ombres.cible.vue = undefined; this.r.ombres.cible.cache = false; for (const c of ['pyramide', 'tempete', 'ver', 'oasis', 'angoisse', 'flot', 'sourd'] as const) this.r.son.couche(c, 0); this.r.son.repertoire = null; }

  // ------------------------------------------------------------ scènes
  private heros(s: number, u: number, dt: number, v: number, pose?: 'marche' | 'vise' | 'genou' | 'arme', angle = cap(s)) { const p = lieu(s, u); this.r.cine.acteur(this.r.cine.heros, p.x, p.z, angle, this.r.temps(), dt, v, pose); return p; }
  private elle(s: number, u: number, dt: number, v: number, angle: number, pose?: 'marche' | 'genou') { const p = lieu(s, u); this.r.cine.acteur(this.r.cine.soeur, p.x, p.z, angle, this.r.temps(), dt, v, pose); return p; }
  private vue(a: THREE.Vector3, b: THREE.Vector3, fov: number, flot = 1) { const y = hauteur(a.x, a.z) + 0.22; this.r.cine.camera(a.x, Math.max(a.y, y), a.z, b.x, b.y, b.z, fov, this.r.temps(), flot); }
  private get arme_() { return this.tenue === 'rien' ? 'marche' as const : 'arme' as const; }
  private jouer(l: Plan[], s: number, apres?: () => void) { const r = this.r; r.calmer(); r.soeur.groupe.visible = false; r.changer('cine'); r.cine.jouer(l, () => { this.placer(s); r.changer('jeu'); r.joueur.arme.jouer('sortie'); apres?.(); }); }

  reveil(): Plan[] {
    const r = this.r, p = lieu(6, 0), son = r.son;
    return [
      { duree: 7.2, debut: () => { r.paupieres(0); son.silence(4); { const S = r.desert.suiveur, a = V(DIR_OEIL.x, 0, DIR_OEIL.z).normalize(), q = p.clone().addScaledVector(a, 1.02); S.animer(0, { v: 0, phase: 0, vent: 0 }); S.groupe.position.set(q.x, p.y - 0.12, q.z); S.groupe.rotation.y = Math.atan2(-a.x, -a.z); S.torse.rotation.x = 0.55; S.tete.rotation.set(0.45, 0, 0.2); S.groupe.visible = true; r.plusTard(2.75, () => { if (this.treize.etat === 'absent') S.groupe.visible = false; r.ici(p, 20, () => son.pierre(1.6)); }); } r.plusTard(1, () => son.respirer(true, 'peur', 0.4)); r.plusTard(2.6, () => son.respirer(false, 'marche', 0.35)); r.plusTard(5, () => son.enfant('fredon' as 'chant', 0.7)); }, image: (k, s) => { // des paupières, puis l'oeil
        r.paupieres(s < 1.6 ? 0 : s < 2.5 ? 0.35 * Math.sin((s - 1.6) * 3.5) : s < 3.2 ? 0 : s < 4.7 ? 0.7 * lisse(s, 3.2, 4) : s < 5 ? 0.15 : lisse(s, 5, 6.2)); const a = p.clone().add(V(0, 0.3, 0)), b = a.clone().addScaledVector(DIR_OEIL, 10).add(V(-1 + k * 1.2, 2.4 - k * 2.6, 0)); this.vue(a, b, 66); r.cam.rotation.z += 0.45 - k * 0.2; } },
      { duree: 4.6, debut: () => { son.respirer(true, 'marche', 0.3); r.plusTard(1.4, () => son.respirer(false, 'marche', 0.3)); }, image: (k) => { // il tourne la tête : quelqu'un est assis là
        r.paupieres(1); const a = p.clone().add(V(0, 0.32 + k * 0.1, 0)), e = doux(Math.min(1, k * 1.6)), ciel = a.clone().addScaledVector(DIR_OEIL, 4), b = lieu(6.2, -1.9, 0.75); this.vue(a, ciel.lerp(b, e), 58); r.cam.rotation.z += 0.25 + e * 0.35; } },
      { duree: 7.5, debut: () => { son.trompe(0.8); r.titre('Low Ruins', 'I. Le sable', 6); }, image: (k, s, dt) => { // il se relève, tout petit
        const e = doux(k); this.heros(6, 0, dt, 0, s < 3.4 ? 'genou' : 'marche'); this.vue(p.clone().add(V(1.6 - e * 4, 0.9 + e * 9.5, 2.6 + e * 13)), p.clone().add(V(0, 0.9 + e * 2.5, -e * 26)), 44 + e * 14); } },
      { duree: 6.5, debut: () => { r.plusTard(1, () => son.enfant('rire', 0.55)); }, image: (k, s, dt) => { // elle, en haut de la dune
        const h = this.heros(8, 0.5, dt, 0), va = s > 3.2, q = this.elle(20 + (va ? (s - 3.2) * 1.3 : 0), -0.4, dt, va ? 1.3 : 0, va ? cap(22) : cap(22) + Math.PI); r.cine.soeur.groupe.visible = s < 5.4 || (s < 5.9 && Math.floor(s * 22) % 3 === 0); if (s > 5.3 && s < 5.8) r.retro.bug = 0.4; if (!va) r.cine.soeur.tendreMain(lisse(s, 1, 1.8) * 0.9); this.vue(h.clone().add(V(0.75, 1.72, 1.6)), q.clone().add(V(0, 1.0, 0)), 40 - k * 8); } },
      { duree: 1.8, image: (k, s, dt) => { const e = doux(k), h = this.heros(8, 0, dt, 0); r.cine.heros.groupe.visible = e < 0.72; r.cine.soeur.groupe.visible = false; this.vue(h.clone().add(V(0.5 * (1 - e), 1.62 + 0.2 * (1 - e), 1.7 * (1 - e))), h.clone().add(V(0, 1.7, -14)), 48 + e * 22); } },
    ];
  }
  pyramides(): Plan[] {
    return [
      { duree: 6, debut: () => this.r.son.trompe(0.9), image: (k, s, dt) => { const e = doux(k), h = this.heros(378 + s * 0.9, 0, dt, 0.9); this.vue(h.clone().add(V(-1.2 - e * 7, 1.9 + e * 10, 3.2 + e * 9)), lieu(452, 25, 20 + e * 6).lerp(lieu(432, -20, 14), 0.35), 52 + e * 8); } },
      { duree: 3.6, image: (k, s, dt) => { this.heros(436 + s * 1.1, 13, dt, 1.1); this.vue(lieu(443, 17, 0.7), lieu(452, 25, 11 + k * 12), 74); } },
    ];
  }
  /** L'éclat est planté là, tiède. Dedans, il y a ce qui se tient derrière toi. */
  private prendreEclat() {
    const r = this.r; this.eclat.visible = false; this.pEclat.y = -99; r.joueur.aMiroir = true; r.son.verre_(); r.son.notes([81, 80, 76], 0.5); r.dire('Un morceau du ciel. E pour voir derrière toi.', 5.5); this.suit = false; const p = r.joueur.p.clone().addScaledVector(r.regard, -1.75); this.treize.poser(p, r.joueur.p); r.desert.suiveur.tendreMain(1); this.premier = 0; r.plusTard(1.2, () => r.ici(p, 30, () => r.son.pierre(1.2)));
  }
  private prendreMauser() {
    const r = this.r, S = r.desert.dernier, g = S.groupe.position.clone(), main = r.desert.mauser.getWorldPosition(V()), a = S.groupe.rotation.y, av = V(Math.sin(a), 0, Math.cos(a)), co = V(av.z, 0, -av.x); r.cine.equiper('c96');
    const poser = (dt: number) => { const p = main.clone().addScaledVector(co, 0.95).addScaledVector(av, -0.1); r.cine.acteur(r.cine.heros, p.x, p.z, a - Math.PI / 2, r.temps(), dt, 0, 'marche'); };
    this.jouer([
      { duree: 6.5, texte: 'Il tenait encore, quand la peur l’a pris.', debut: () => { r.son.silence(7); r.son.notes([57, 60, 64, 63], 1.6); }, image: (k) => { r.cine.heros.groupe.visible = false; const w = a + 2.5 + k * 1.9; this.vue(g.clone().add(V(Math.sin(w) * (4.6 - k), 1.3 + k * 1.4, Math.cos(w) * (4.6 - k))), g.clone().add(V(0, 1.15, 0)), 50); } }, // on tourne autour du tableau
      { duree: 2.8, image: (k) => { r.cine.heros.groupe.visible = false; this.vue(main.clone().addScaledVector(co, 0.9 - k * 0.2).addScaledVector(av, -0.35).add(V(0, 0.22, 0)), main.clone().addScaledVector(av, 0.35), 42); } },
      { duree: 4.4, texte: 'Dix balles. Compte-les.', image: (k, q, dt) => { poser(dt); r.cine.heros.tendreMain(1.05); const pris = q > 1.1; r.cine.arme.visible = pris; r.desert.mauser.visible = !pris; if (pris && q - dt <= 1.1) r.son.mecanique('manche'); this.vue(main.clone().addScaledVector(co, 0.1).addScaledVector(av, 2.1 - k * 0.4).add(V(0, 0.3, 0)), main.clone().addScaledVector(co, 0.35).add(V(0, 0.02, 0)), 46); } },
    ], LIEUX.c96 - 2.9, () => { this.armer('c96'); this.atteindre(LIEUX.c96 + 1); this.garder(); r.plusTard(2.2, () => r.dire('Clic pour tirer. R pour recharger. Vise la tête.', 4)); r.plusTard(5, () => { // l'un d'eux n'était pas en pierre
      r.ici(g, 30, () => r.son.pierre(2.4)); r.son.craque(); const o = r.ombres.naitre(g.x + av.x * 2.6, g.z + av.z * 2.6, 'mime'); if (o) o.chrono = 0.5; r.rythmer(3, 1); r.surgir({ tapies: 2, cachees: 2, courent: 1 }); }); });
  }
  oasis(): Plan[] {
    const c = lieu(OASIS.s, OASIS.u), a = this.r.desert.eauY;
    return [
      { duree: 8, debut: () => { this.r.son.notes([69, 73, 76, 81, 80, 76, 73, 76], 0.95); }, image: (k, s, dt) => { const e = doux(k), h = this.heros(873 + s * 0.8, 0, dt, 0.8, this.arme_); this.elle(OASIS.s - 13.6, OASIS.u - 2, dt, 0, cap(896), 'genou'); this.vue(h.clone().add(V(-0.9 - e * 3, 1.7 + e * 5.5, 2.4 - e * 9)), c.clone().setY(a + 1 - e), 50 + e * 8); } },
      { duree: 6, image: (k, _s, dt) => { this.elle(OASIS.s - 13.6, OASIS.u - 2, dt, 0, cap(896), 'genou'); const q = lieu(OASIS.s - 13.6, OASIS.u - 2); this.vue(q.clone().add(V(2.3 - k * 0.6, 1.35, 1.9)), q.clone().add(V(-0.3, 0.45, -1.6)), 44); } },
    ];
  }
  merRouge(): Plan[] { return [{ duree: 7.5, debut: () => this.r.son.trompe(1), image: (k, s, dt) => { const e = doux(k), h = this.heros(1208 + s * 0.5, 1, dt, 0.5, this.arme_); this.vue(h.clone().add(V(-3.6 - e * 2.4, 1.9 + e * 3.2, 1.2)), lieu(1246, 58, 2 - e * 5), 50 + e * 6); } }]; }
  bond(): Plan[] {
    const r = this.r; return [{ duree: 11, debut: () => { r.son.silence(3); r.plusTard(1.3, () => { r.desert.monstre.bondir(lieu(1330, -78, 0), lieu(1322, 84, 0), 44, 15, 9.5); r.son.ver(1); }); r.plusTard(3.4, () => r.son.ver(1.3)); r.plusTard(6.6, () => r.son.ver(0.9)); }, image: (k, s, dt) => { const h = this.heros(1258, 0, dt, 0, s > 1.2 ? 'genou' : this.arme_); r.joueur.secousse = 0; const tr = s > 1.2 ? 0.05 * Math.exp(-(s - 1.2) * 0.25) : 0; this.vue(h.clone().add(V(1.5 + Math.random() * tr, 0.85 + Math.random() * tr, 3.4)), lieu(1325, 0, 9 + 24 * lisse(s, 1.6, 4.4)), 66); } }];
  }
  abandon(): Plan[] {
    const r = this.r, s0 = 1772, h = lieu(s0, 0), e = lieu(s0 + 3.4, 0.25), A = cap(s0), nom: NomArme = r.joueur.arme.desarmee ? 'c96' : r.joueur.arme.nom, sol = lieu(s0 + 0.95, -0.35); this.posee.clear(); this.posee.add(construire(nom)); this.posee.rotation.set(0, A + 1.4, 1.5); this.posee.position.copy(sol).add(V(0, 0.09, 0));
    return [
      { duree: 5.5, texte: 'Tu lui fais peur, avec ça.', debut: () => { r.son.silence(12); this.posee.visible = false; }, image: (k, s, dt) => { r.cine.equiper(nom); this.heros(s0, 0, dt, 0, 'arme'); const re = 0.5 * lisse(s, 1.4, 2.4), q = this.elle(s0 + 3.4 + re, 0.25, dt, s > 1.4 && s < 2.4 ? 0.7 : 0, A + Math.PI); r.cine.soeur.tete.rotation.x = 0.16; this.vue(h.clone().add(V(0.62, 1.55, 0.95)), q.clone().add(V(0, 0.98, 0)), 36 - k * 6); } },
      { duree: 6, debut: () => { r.son.mecanique('tissu'); this.posee.visible = true; }, image: (k, s, dt) => { // le sable la boit
        this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; this.elle(s0 + 3.9, 0.25, dt, 0, A + Math.PI); this.posee.position.y = sol.y + 0.09 - 0.24 * lisse(s, 2.6, 5.8); if (s > 1.8 && Math.random() < dt * 14) r.part.jet(sol.clone().add(V(0, 0.05, 0)), { n: 3, couleur: SABLE, taille: 0.05, vie: 0.8, vitesse: 0.35, etale: 0.8, poids: 1, rayon: 0.7 }); if (s > 1.8 && s - dt <= 1.8) r.son.pierre(0.8); this.vue(sol.clone().add(V(0.85 - k * 0.2, 0.5, -0.75)), sol.clone().add(V(0, 0.04, 0)), 46); } },
      { duree: 6.5, debut: () => { this.posee.visible = false; r.son.notes([76, 73, 69, 73], 1.1); }, image: (k, s, dt) => { // elle tend la main
        this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; const d = 3.9 - 2.5 * lisse(s, 0.4, 3), q = this.elle(s0 + d, 0.1, dt, s > 0.4 && s < 3 ? 1 : 0, A + Math.PI); if (s > 2.6) r.cine.soeur.tendreMain(lisse(s, 2.6, 3.4) * 0.85); const la = s < 4.9 || (s < 5.4 && Math.floor(s * 24) % 3 === 0); r.cine.soeur.groupe.visible = la; if (s >= 4.9 && s - dt < 4.9) { r.son.parasite(0.35); this.gerbe(q, 150, 0.07, 1.1, 0.8, { poids: 3, etale: 0.9 }); } if (s > 4.8 && s < 5.4) r.retro.bug = 0.5; this.vue(h.clone().add(V(-0.95, 1.12, 0.55)), h.clone().lerp(q, 0.75).setY(q.y + 0.95), 40); } },
      { duree: 5, texte: 'Du sable.', image: (k, _s, dt) => { this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; const c = doux(k); this.vue(h.clone().add(V(0.4, 1.7 + c * 7, 2.6 + c * 7)), h.clone().add(V(0, 0.8, -c * 6)), 46); } },
    ];
  }
  montagne(): Plan[] { return [{ duree: 5.5, debut: () => this.r.son.trompe(1.2), image: (k, s, dt) => { const e = doux(k), h = this.heros(1827 + s * 0.7, 0, dt, 0.7, this.arme_); this.vue(h.clone().add(V(0.8, 1.2 + e * 3.5, 4 + e * 6)), lieu(BOUCHE, 0).add(V(0, 3 + e * 22 - lisse(k, 0.75, 1) * 10, 0)), 58 + e * 8); } }]; }
  entree(): Plan[] {
    const r = this.r, y0 = lieu(BOUCHE, 0).y, au = (s: number, h: number, u = 0) => { const p = lieu(s, u); p.y = (s > BOUCHE - 2 ? y0 : p.y) + h; return p; }; let g = 0;
    const marcher = (s: number, dt: number, v: number) => { const p = au(s, 0); r.cine.acteur(r.cine.heros, p.x, p.z, cap(s), r.temps(), dt, v, this.arme_, p.y); return p; };
    return [
      { duree: 7, debut: () => r.son.enfant('chant', 0.8), image: (k, s, dt) => { marcher(BOUCHE - 11 + s * 1.45, dt, 1.45); r.cine.camera(au(BOUCHE + 13, 0).x, y0 + 0.75, Z0 - BOUCHE - 13, au(BOUCHE - 15, 0).x, y0 + 2.7 + k * 0.5, Z0 - BOUCHE + 15, 40, r.temps()); } }, // du noir, on regarde le ciel
      { duree: 7, texte: 'Attends-moi.', image: (k, s, dt) => { const h = marcher(BOUCHE + 0.5 + s * 0.9, dt, 0.9), q = au(BOUCHE + 7 + s * 1.5, 0); r.cine.acteur(r.cine.soeur, q.x, q.z, s < 1.8 ? Math.PI + cap(BOUCHE) : cap(BOUCHE), r.temps(), dt, 1.5, 'marche', y0); r.cine.soeur.groupe.visible = s < 5.6; r.cine.camera(h.x + 0.5, y0 + 1.66, h.z + 1.75, q.x, y0 + 1.05, q.z, 42 - k * 6, r.temps()); } },
      { duree: 11, debut: () => { r.son.trompe(1.3); r.plusTard(1.2, () => r.son.pierre(3)); r.plusTard(4.5, () => r.titre('Fin de l’arc I', 'Le puits', 9)); }, image: (k, s, dt) => { r.cine.heros.groupe.visible = r.cine.soeur.groupe.visible = false; g -= dt; if (g < 0 && s < 8) { g = 0.04; r.part.jet(au(BOUCHE - 1.4, 5.5).add(V(0, 0, 0.6)), { n: 16, couleur: SABLE, taille: 0.3, vie: 1.9, vitesse: 1.2, etale: 0.6, dir: V(0, -1, 0.4), poids: 7, rayon: 3.6 }); } const e = doux(Math.min(1, k * 1.25)), l = lisse(k, 0.45, 1); this.vue(au(BOUCHE - 16 - e * 38, 1.8 + e * 21), au(BOUCHE, 1.6).add(V(0, l * 62, -l * 60)), 50 + e * 14); } },
    ];
  }

  // ------------------------------------------------------------ rencontres
  private maree() { if (this.vus.has('maree')) return; this.vus.add('maree'); const r = this.r; r.son.silence(3); r.plusTard(2.6, () => { r.son.archet(1.6); r.rythmer(3, 2); r.surgir({ courent: 2, toits: 2, tapies: 1 }); }); }
  /** Des silhouettes noires se tiennent parmi les statues. */
  private mimer(ou: string) { const r = this.r; for (const m of r.desert.mimes) { if (m.ou !== ou || Math.random() < 0.18) continue; const p = lieu(m.s, m.u); if (p.distanceTo(r.joueur.p) < 7) continue; const o = r.ombres.naitre(p.x, p.z, 'mime'); if (o) o.chrono = 1 + Math.random() * 3; } }
  private passe(n: string) { if (this.vus.has(n) || this.s < MOMENTS[n]) return false; this.vus.add(n); return true; }
  private scenario() {
    const r = this.r, { son } = r, s = this.s;
    for (const q of REPRISES) if (s > q + 0.5 && q > this.reprise.s) { this.reprise = { s: q, u: 0 }; this.garder(); }
    if (this.passe('eclat') && !r.joueur.aMiroir) { this.eclatT = 0; const p = lieu(s + 9, 0.6); this.pEclat.copy(p); son.silence(4); son.cri_('sifflement', 0.6, 1.5); }
    if (s > 108 && !r.joueur.aMiroir) { if (this.eclatT < 0 || this.pEclat.distanceTo(r.joueur.p) > 20) { this.eclatT = 0; this.pEclat.copy(lieu(Math.min(s + 6, 116), 0.4)); } } // on ne descend pas sans lui
    if (this.passe('tranchee')) { this.mimer('tranchee'); r.rythmer(1, 1); r.dire('L pour la lampe. Ctrl pour t’accroupir : dans le noir, on ne te voit pas.', 6); }
    if (this.passe('abri')) { son.halete(-0.9); r.peur.choc(0.1); }
    for (const q of ABSENCES) if (s > q.a && s < q.a + 16 && !this.treize.traque) { this.absenter(q); return; }
    if (this.passe('traque')) { r.calmer(); son.silence(5); r.plusTard(1.2, () => { const p = lieu(214, 0); this.treize.traquer(p, r.joueur.p); r.dire('Quelqu’un remonte la tranchée.', 3.4); }); r.plusTard(5, () => r.dire('Une place est vide, dans l’abri. Prends-la. Ne respire plus.', 6)); }
    if (this.passe('sortieT')) { r.calmer(); son.trompe(0.7); }
    if (this.passe('passeur')) r.traverser(r.joueur.p.z - 170);
    if (this.passe('ver0')) this.verDans = 0;
    if (this.passe('pyramides')) { this.jouer(this.pyramides(), 382); return; }
    if (this.passe('premiere')) { son.silence(4); r.plusTard(2.8, () => { son.craque(); r.rythmer(1, 1); r.surgir({ tapies: 2, cachees: 2 }); r.dire('Accroupi, lampe éteinte, elles passent sans te voir.', 6); }); }
    if (this.passe('train')) { r.calmer(); this.mimer('train'); r.rythmer(1, 1); son.silence(5); }
    if (this.passe('wagon')) { r.calmer(); son.silence(6); r.plusTard(2.4, () => { son.impact(); this.abs = { on: true, d: 13, s: 0, pas: 0, vu: 0, dit: 0 }; }); }
    if (this.passe('wagon2')) son.pasDeTrop();
    if (this.passe('dernier')) { r.calmer(); son.silence(6); this.abs.on = false; this.absent.visible = false; }
    if (this.tenue === 'rien' && s > LIEUX.c96 - 0.5 && s < LIEUX.c96 + 40) { this.prendreMauser(); return; } // on ne passe pas sans le voir
    if (this.passe('village')) { r.calmer(); this.mimer('village'); r.rythmer(2, 1); son.cri_('cloche', 0.9, 0.6); r.plusTard(7, () => r.surgir({ toits: 1, emmurees: 1 })); }
    if (this.passe('cour')) r.surgir({ tapies: 1, toits: 2, emmurees: 1 });
    if (this.passe('maison')) { son.halete(0.9); r.plusTard(6, () => r.surgir({ murs: 1, emmurees: 1, toits: 1 })); }
    if (this.passe('place')) r.surgir({ toits: 2, tapies: 1, emmurees: 1 });
    if (this.passe('sortieV')) { r.calmer(); son.silence(5); }
    if (this.passe('oasis')) { r.calmer(); this.jouer(this.oasis(), 880); return; }
    if (this.passe('crue')) { this.crue = OASIS.s - 6; this.crueH = 0.2; r.calmer(); son.silence(3); r.dire('L’eau respire.', 2.4); r.joueur.secousse = 0.4; r.plusTard(2.6, () => { r.dire('Cours.', 3); r.sursaut(0.25); son.trompe(1.4); son.seisme(1); }); }
    if (this.passe('sec')) { r.plusTard(1.5, () => r.dire('Derrière toi, le sable est sec.', 4.5)); }
    if (this.passe('mer')) { this.jouer(this.merRouge(), 1212); return; }
    if (this.passe('ver')) { this.jouer(this.bond(), 1260, () => { r.dire('Il écoute. Ne cours pas. La pierre te cache.', 5.5); this.bosse.copy(lieu(1312, 14)); this.bosseA = 0; }); return; }
    if (this.passe('boyaux')) { this.ecoute = 0; r.calmer(); this.mimer('boyaux'); son.silence(6); r.rythmer(2, 1); r.plusTard(5, () => r.surgir({ emmurees: 1, toits: 1 })); }
    if (this.passe('camp')) son.silence(4);
    if (!this.vus.has('maree') && s > MOMENTS.maree && this.siege < 0) this.maree();
    if (this.passe('tempete')) { r.dire('Ne perds pas ses traces. Allume les feux.', 4.5); r.rythmer(2, 1); r.plusTard(9, () => r.surgir({ tapies: 1, courent: 1 })); }
    if (this.passe('dernieres')) { if (!this.treize.traque) { const p = lieu(s - 17, 1); this.treize.traquer(p, r.joueur.p); } son.archet(1.3); }
    if (this.passe('blockhaus')) { r.calmer(); this.treize.vider(); this.mimer('blockhaus'); r.rythmer(1, 1); son.silence(6); r.plusTard(1.5, () => r.dire('La tempête se tait. Pas le reste.', 4)); r.plusTard(16, () => r.surgir({ murs: 1 })); }
    if (this.passe('hall')) { son.cri_('foule', 0.9, 0.8); r.surgir({ cachees: 1, murs: 1 }); }
    if (this.passe('sortieB')) { r.calmer(); son.silence(5); }
    if (this.passe('abandon')) { r.calmer(); this.jouer(this.abandon(), 1774, () => { this.posee.visible = false; const n = this.poches.c96, e = this.r.joueur.arme.engagees('c96'); this.possede.clear(); this.armer('c96'); this.r.joueur.arme.charger('c96', e); this.poches.c96 = n; this.r.desert.stg.visible = false; }); return; }
    if (this.passe('montagne')) { this.jouer(this.montagne(), 1832); return; }
    if (this.passe('puits')) { r.calmer(); r.changer('fin'); r.soeur.groupe.visible = false; r.cine.jouer(this.entree(), () => r.fin()); }
  }
  /** Frissons possibles, selon l'endroit : jamais pendant l'oasis, la crue, le ver ou la fin. */
  /** La musique que réclame l'endroit. Presque partout : aucune. */
  airs(): Airs {
    const s = this.s, a: Airs = {}, d = this.r.desert.repere.gramophone.distanceTo(this.r.joueur.p);
    if (this.musique > 0) a.bal = 0.85 * Math.max(0, 1 - d / 48); // le vieux disque : on l'entend de loin
    if (this.siege > 6 && this.siege < 52) a.tenir = 0.85; else if (this.crue < 0 && s > 868 && s < 936) a.main = 0.8; else if (entre(s, [287, 432]) || s > 1822) a.sables = 0.8;
    return a;
  }
  frayeurs() {
    const s = this.s; if (s < 40 || (s > 868 && s < 1204) || (s > 1250 && s < 1356) || s > 1764 || this.siege >= 0 && this.siege < 74) return []; const noir = entre(s, LIEU.blockhaus), l = ['pas', 'pierre', 'vide'], su = (n: string) => this.connus.includes(n); if (s > 108) l.push('halete', 'course', 'appel'); if (this.clos) l.push('claque', 'verre', 'lampe', 'mur'); else l.push('silhouette'); for (const n of ['homme', 'sirene', 'tambour', 'nourrisson']) if (su(n)) l.push(n); if (s > 300) l.push('rire', 'suiveuse'); if (s > 480) l.push('diversion', 'dents', 'foule'); if (s > 640) l.push('apparition', 'guet'); if (noir) l.push('pleurs', 'archet', 'foule', 'halete', 'dents', 'nourrisson');
    return l;
  }

  /** L'hallucination : elle attend, sourit, repart, se brise. */
  private halluciner(dt: number, t: number) {
    const q = STATIONS[this.station], v = this.vision, g = this.r.soeur, j = this.r.joueur.p; if (this.r.piege()) return; if (!q) { g.groupe.visible = false; return; }
    if (v.e === 0) { if (this.s > q.s + 1) this.station++; else if (this.s > q.s - (q.loin ?? 74)) { v.e = 1; v.t = 0; v.p.copy(lieu(q.s, q.u)); g.groupe.position.copy(v.p); if (Math.random() < 0.6) this.r.ici(v.p, 80, () => this.r.son.enfant('chant', 0.8)); } g.groupe.visible = v.e === 1; return; }
    v.t += dt; if (this.s > q.s + 6) { v.e = 0; this.station++; g.groupe.visible = false; return; } const dx = j.x - v.p.x, dz = j.z - v.p.z, d = Math.hypot(dx, dz), vers = Math.atan2(dx, dz); g.groupe.visible = true;
    if (v.e === 1) { g.groupe.rotation.y = q.assise ? cap(q.s) : vers; g.animer(t, { v: 0, phase: 0, vent: 1.3 + this.tempete * 2, pose: q.assise ? 'genou' : 'marche' }); if (!q.assise && d < 30 && Math.sin(t * 0.7) > 0.2) g.tendreMain(0.8); if (q.assise) g.tete.rotation.y = 0; if (d < (q.pres ?? 12) || this.s > q.s + 1) { if ((q.piege || q.s === this.piege_)) { v.e = 0; this.station++; this.r.pieger(v.p); return; } v.e = 2; v.t = 0; if (Math.random() < 0.5) this.r.ici(v.p, 40, () => this.r.son.enfant('rire', 0.7)); } }
    else { const n = q.assise ? 0.35 : 2.6, a = cap(this.s + 10); if (!q.assise) { v.p.x += Math.sin(a) * dt * 2.7; v.p.z += Math.cos(a) * dt * 2.7; v.p.y = hauteur(v.p.x, v.p.z); g.groupe.rotation.y = a; g.animer(t, { v: 2.7, phase: v.t * 1.5, vent: 1.6 }); } g.groupe.position.copy(v.p);
      if (v.t > n) { g.groupe.visible = Math.floor(t * 24) % 3 === 0; if (v.t - dt <= n) this.r.ici(v.p, 40, () => this.r.son.bug(0.8)); } if (v.t > n + 0.5) { v.e = 0; this.station++; g.groupe.visible = false; this.gerbe(v.p, 26, 0.06, 0.7, 0.6, { etale: 0.9, poids: 2 }); } }
  }
  private premier = -1;
  /** Le soldat de pierre n'avance que lorsqu'on ne le regarde pas. Au début, il se contente de suivre. */
  private suivre(dt: number) {
    const r = this.r, T = this.treize, g = T.S.groupe, j = r.joueur.p; if (T.etat !== 'suit') return; const x = T.p.x - j.x, z = T.p.z - j.z, d = Math.hypot(x, z) || 1, vu = (x * r.regard.x + z * r.regard.z) / d > 0.3;
    if (this.premier >= 0) { this.premier += dt; if (r.joueur.arme.miroir > 0.72 && this.premier < 90) { this.premier = 100; r.sursaut(0.5); r.son.cri(false); r.plusTard(0.9, () => { T.vider(); r.panne(1.1); r.son.parasite(0.35); }); r.plusTard(3.4, () => r.dire('Il porte ton uniforme.', 4.5)); } else if (this.premier < 90 && (vu || d > 5.5)) { this.premier = 100; r.sursaut(0.42); r.son.cri(false); r.plusTard(0.7, () => { T.vider(); r.panne(1.1); }); r.plusTard(3.2, () => r.dire('Il porte ton uniforme.', 4.5)); } return; }
    if (!this.suit) { if (!vu && d > 16) T.vider(); return; } this.attenteSuiveur -= dt;
    if (this.attenteSuiveur < 0 && !vu && d > 3.4) { const k = Math.min(1, (d - 3) / d) * (0.5 + Math.random() * 0.5), X = T.p.x - x * k, Z = T.p.z - z * k; T.poser(V(X, 0, Z), j); if (d - d * k < 5) r.desert.suiveur.tendreMain(0.8); g.updateMatrixWorld(); this.attenteSuiveur = 2.2 + Math.random() * 3; r.ici(T.p, 34, () => r.son.pierre(1.6)); }
  }
  /** Sous le sable, quelque chose suit les pas. */
  private guetter(dt: number, t: number) {
    const r = this.r, j = r.joueur, s = this.s, zone = s > 1262 && s < 1347 && this.vus.has('ver'), o = r.desert.bosse; if (!zone) { this.ecoute = Math.max(0, this.ecoute - dt); o.visible = false; r.son.couche('ver', 0); return; }
    const pierre = DALLES.some(([a, u]) => { const p = lieu(a, u); return Math.hypot(p.x - j.p.x, p.z - j.p.z) < 2.9; }), bruit = pierre ? 0 : j.elan > 0 ? 1.6 : j.vitesse > 4.4 ? 0.62 : j.vitesse > 2.2 ? 0.2 : j.vitesse > 0.5 ? 0.05 : 0; this.bosseRepos -= dt; if (this.bosseRepos > 0) { o.visible = false; r.son.couche('ver', 0.1); this.ecoute = 0; return; }
    this.ecoute = Math.max(0, Math.min(1, this.ecoute + (bruit - 0.16 - (pierre ? 0.25 : 0)) * dt + (j.bruit > 2.8 ? dt * 3 : 0)));
    this.bosseA += dt * 0.35; this.proieT -= dt; if (this.nProies < 3 && s > 1270 + this.nProies * 24 && this.proieT < 0) { this.nProies++; this.proieT = 6; for (let i = 0; i < 3; i++) { const p = lieu(s + 17 + i * 3, (i - 1) * 6), q = r.ombres.naitre(p.x, p.z, 'court'); if (q) { q.rusee = true; q.recul = 0; } } } // elles courent. Elles n'auraient pas dû.
    const proie = this.ecoute < 0.75 ? r.ombres.liste.filter((q) => q.vivante && q.v > 1 && !q.irreelle && (q.etat === 'court' || q.etat === 'rampe')).sort((a, b) => a.p.distanceToSquared(this.bosse) - b.p.distanceToSquared(this.bosse))[0] : undefined; if (proie && proie.p.distanceTo(this.bosse) < 2.8) { const q = proie.p, c = V(q.x - 12, 0, q.z + 3), b = V(q.x + 15, 0, q.z - 5); r.desert.monstre.bondir(c.setY(hauteur(c.x, c.z)), b.setY(hauteur(b.x, b.z)), 15, 4.4, 3.4); r.ici(q, 90, () => { r.son.ver(1.1); r.son.ombre(proie.graine, 'mort', 1.4); }); for (const o_ of r.ombres.liste) if (o_.vivante && o_.p.distanceTo(q) < 6) { o_.vivante = false; o_.mort = 0.001; r.ombres.ev.mort(o_); } this.gerbe(q, 90, 0.5, 8, 5); j.secousse = Math.max(j.secousse, 0.9); this.bosseRepos = 3.4; if (!this.lus.has('mange')) { this.lus.add('mange'); r.plusTard(1.8, () => r.dire('Elles couraient.', 3.5)); } return; }
    const chasse = !!proie || this.ecoute > 0.3, but = proie ? proie.p : chasse ? j.p : lieu(Math.min(1342, s + 14) + Math.cos(this.bosseA) * 17, Math.sin(this.bosseA) * 15), x = but.x - this.bosse.x, z = but.z - this.bosse.z, d = Math.hypot(x, z) || 1, v = Math.min(d / Math.max(dt, 0.001), proie ? 12 : chasse ? 3.5 + this.ecoute * 7.5 : 6); this.bosse.x += (x / d) * v * dt; this.bosse.z += (z / d) * v * dt; this.bosse.y = hauteur(this.bosse.x, this.bosse.z);
    const dj = Math.hypot(this.bosse.x - j.p.x, this.bosse.z - j.p.z); o.visible = true; o.position.copy(this.bosse).add(V(0, -0.75 + 0.18 * Math.sin(t * 9), 0)); r.son.couche('ver', 0.12 + 0.88 * Math.max(0, 1 - dj / 26)); j.secousse = Math.max(j.secousse, 0.42 * Math.max(0, 1 - dj / 14)); r.peur.niveau = Math.min(1, r.peur.niveau + dt * 0.1 * Math.max(0, 1 - dj / 12)); this.rafale -= dt; if (this.rafale < 0) { this.rafale = 0.07; this.gerbe(this.bosse, 9, 0.4, 3.4, 9, { vie: 1.4 }); }
    if (dj < 2.6 && this.ecoute > 0.55 && !pierre) { const a = lieu(s, 0), c = V(j.p.x - 14, 0, j.p.z + 5), b = V(j.p.x + 20, 0, j.p.z - 8); void a; r.desert.monstre.bondir(c.setY(hauteur(c.x, c.z)), b.setY(hauteur(b.x, b.z)), 19, 5.2, 4.2); r.son.ver(1.2); r.blesser(5, 0.95, 0.3); this.bosseRepos = 7; this.ecoute = 0; r.retro.bug = 0.5; }
  }
  /** La crue : l'eau du jour se dresse, plus haute que les maisons, et tout ce qui vit s'enfuit devant elle. */
  private deborder(dt: number) {
    const r = this.r, f = r.desert.flot; if (this.crue < 0) { r.son.couche('flot', 0); r.son.couche('sourd', 0); this.lCrue.on = false; return; } const s = this.s, fin = LIEU.gorge[1] - 8, e = s - this.crue - 2.4;
    if (this.crue < fin) { const v = s < 948 ? 1.1 : Math.max(3.8, Math.min(6.2, 4.7 + (e - 13) * 0.1)); this.crue = Math.min(fin, this.crue + v * dt); this.crueH += (8.6 - this.crueH) * Math.min(1, dt * 0.3); } else { this.crueH -= dt * (this.crueH > 7.8 ? 0.12 : 2.4); if (s > fin + 14 && this.crueH > 7.8) this.crueH = 7.79; if (this.crueH <= 0) { this.crue = -1; f.mesh.visible = false; r.son.silence(5); return; } } // au bout de la gorge, elle s'arrête net, debout, puis n'a jamais existé
    f.mesh.visible = true; f.poser(this.crue, this.crueH); const k = Math.max(0, 1 - Math.max(0, e) / 40); r.son.couche('flot', 0.2 + 0.8 * k); r.son.couche('sourd', 0.45 + 0.55 * k); r.joueur.secousse = Math.max(r.joueur.secousse, 0.2 + 0.42 * k * k); r.peur.niveau = Math.max(r.peur.niveau, 0.25 + 0.4 * k); this.lCrue.on = true; this.lCrue.i = 60 + 150 * k; this.lCrue.p.copy(lieu(this.crue + 3, 0, this.crueH * 0.7)); // sa lumière te pousse, et ton ombre court devant toi
    this.rafale -= dt; if (this.rafale < 0) { this.rafale = 0.045; const l = bord(this.crue, 1), p = lieu(this.crue + 2.2, (Math.random() - 0.5) * 2 * l, this.crueH * (0.5 + 0.5 * Math.random())); r.part.jet(p, { n: 7, couleur: '#fff3e0', taille: 0.2, vie: 1, vitesse: 6.5, etale: 0.6, dir: V(0, 0.5, -1), poids: 11, rayon: 2.2, eclat: 1.2 }); if (Math.random() < 0.3) { const q = lieu(s + 4 + Math.random() * 14, (Math.random() < 0.5 ? -1 : 1) * l, 5 + Math.random() * 3); r.part.jet(q, { n: 5, couleur: SABLE, taille: 0.12, vie: 1.6, vitesse: 0.8, etale: 0.7, poids: 7, rayon: 1 }); } }
    for (const c of r.desert.chutes) if (c.t < 0 && c.s > s - 1 && c.s - s < 12.5) { c.t = 0; r.ici(c.sol.clone().add(V(0, 8, 0)), 50, () => { r.son.craque(); r.son.pierre(2); }); this.gerbe(c.sol, 14, 0.14, 1.2, 1.2); r.part.jet(c.sol.clone().add(V(0, 11, 0)), { n: 30, couleur: SABLE, taille: 0.25, vie: 1.3, vitesse: 1.6, etale: 0.7, poids: 8, rayon: 2 }); }
    const E = [958, 992, 1040, 1086, 1130]; if (this.fuyardes < E.length && s > E[this.fuyardes]) { const n = this.fuyardes++; for (let i = 0; i < 2 + (n % 2); i++) r.plusTard(i * 0.5, () => { const p = lieu(this.s - 6 - i, (i - 1) * 1.3), o = r.ombres.naitre(p.x, p.z, 'fuite'); if (o) { o.v = 7.4; r.ici(o.p, 40, () => r.son.ombre(o.graine, 'vu', 1.1)); } }); if (n >= 2) { const o = Math.random() < 0.5 ? r.ombres.emmurer(r.joueur.p, 7, 20) : r.ombres.tapir(r.joueur.p, 7, 18, r.regard); if (o) o.pv = 0.5; r.ombres.jetons = 1; } } // celles-là, en revanche, n'ont pas vu l'eau
    for (const o of r.ombres.liste) if (o.vivante) { const q = avance(o.p.z); if (q < this.crue + 1 || (o.etat === 'fuite' && q > 1196)) { o.vivante = false; o.mort = 0.6; } }
    if (e < -0.3 && this.crueH > 1.5) { r.son.eau(true); r.son.eau(true); r.son.coup(); this.crue = -1; f.mesh.visible = false; r.mourir('Il fait jour, en dessous.'); }
  }
  /** Le camp : tenir tant que la radio parle. */
  private tenir(dt: number) {
    if (this.siege < 0 || this.siege > 53) return; const r = this.r, a = this.siege; this.siege += dt; const b = this.siege, a_ = (t: number) => a < t && b >= t;
    if (a_(2)) { r.son.cri_('sirene', 0.7, 0.8); r.dire('La radio s’est allumée toute seule. Elles arrivent.', 4.5); const p = r.postes[5]; if (p) p.reste = 0; } if (a_(6)) { r.rythmer(3, 2); r.surgir({ courent: 2, toits: 2 }); } if (a_(18)) { r.surgir({ toits: 2, tapies: 2, emmurees: 1 }); r.son.cri_('tambour', 0.9); } if (a_(32)) { r.surgir({ geants: 1 }); r.son.cri(); } if (a_(52)) { this.siege = 90; this.poches.c96! += 8; r.son.silence(4); this.fusees += 2; r.dire('Le silence. Huit balles et deux fusées dans la caisse.', 4.5); }
  }
  /** Lance une fusée : elle roule, brûle rouge, et rien n'ose approcher. */
  lancer() { const r = this.r; if (!this.actif || !r.jouable()) return; if (!this.fusees) { r.son.clic(); return; } this.fusees--; const d = r.cam.getWorldDirection(V()); this.projet = { p: r.cam.position.clone().addScaledVector(d, 0.5), v: d.multiplyScalar(11).add(V(0, 2.6, 0)), t: 0 }; r.son.fend(); r.son.geste('gaz', 0.8); }
  private bruler(dt: number) {
    const r = this.r, q = this.projet; if (q) { q.t += dt; q.v.y -= 11 * dt; const n = q.p.clone().addScaledVector(q.v, dt), y = hauteur(n.x, n.z); if (r.desert.obstacles.some((o) => !o.mou && Math.hypot(o.x - n.x, o.z - n.z) < (o.r ?? 0) + 0.1 && n.y < o.haut)) q.v.set(-q.v.x * 0.3, q.v.y, -q.v.z * 0.3); q.p.copy(n); r.part.jet(q.p, { n: 3, couleur: '#ff4a2a', taille: 0.09, vie: 0.5, vitesse: 1, etale: 0.8, poids: 0, eclat: 2.4 }); if (q.p.y < y + 0.08) { q.p.y = y + 0.05; const l: Lumiere = { p: q.p.clone().add(V(0, 0.7, 0)), c: '#ff3018', i: 34, r: 26, on: true }; r.desert.lumieres.push(l); this.feux.push({ l, f: { x: q.p.x, z: q.p.z, r: 2.4 }, vie: 17 }); r.ombres.effaroucher(q.p.x, q.p.z, 9, 3); if (r.penchee.active && r.penchee.p.distanceTo(q.p) < 7) r.penchee.brule = 1.2; this.projet = null; } }
    for (const f of this.feux) { f.vie -= dt; f.l.i = 34 * Math.min(1, f.vie / 3); if (Math.random() < dt * 40) r.part.jet(f.l.p.clone().add(V(0, -0.6, 0)), { n: 2, couleur: Math.random() < 0.6 ? '#ff5a30' : '#5a2a2a', taille: 0.1, vie: 1.1, vitesse: 1.8, etale: 0.35, dir: HAUT, poids: -1, eclat: 2.2 }); if (f.vie <= 0) r.desert.lumieres.splice(r.desert.lumieres.indexOf(f.l), 1); } this.feux = this.feux.filter((f) => f.vie > 0);
    if (r.desert.lumieres.some((l) => l.brasero && l.on && l.p.distanceTo(r.joueur.p) < 7)) { r.peur.niveau = Math.max(0, r.peur.niveau - dt * 0.22); this.pierre.fondre(dt); }
  }
  /** Les sons arrivent un par un : silence, puis lui seul. Ce qu'on connaît déjà s'éloigne. */
  private presenter(dt: number) {
    const r = this.r, s = this.s, noir = entre(s, LIEU.blockhaus); this.suivant -= dt; r.son.repertoire = noir ? null : this.connus.slice(-3).map((n) => { const q = DECOUVERTES.find((x) => x[1] === n)!; return [n, q[2] * 0.42, q[3] * 0.9, q[3] * 1.05] as [string, number, number, number]; }); r.son.cadence = this.clos ? [17, 32] : [22, 42];
    if (this.crue >= 0 || this.siege >= 0 && this.siege < 74 || this.suivant > 0) return; for (const [q, n, g, v, d] of DECOUVERTES) { if (s < q || s > q + 60 || this.connus.includes(n)) continue; this.connus.push(n); this.suivant = 14; r.son.silence(5); r.plusTard(2.8, () => { const a = Math.random() * 6.28, p = r.joueur.p.clone().add(V(Math.sin(a) * d, 1.5, Math.cos(a) * d)); r.ici(p, d * 2.2, () => r.son.cri_(n, g * 1.5, v, 0.9)); r.peur.choc(0.1); }); break; }
  }
  /** Ses paupières tombent. Quand elles se relèvent, il est plus loin. */
  private absenter(q: { a: number; b: number; m: string }) {
    const r = this.r, c = r.cam.position.clone(), o = r.cam.rotation.clone(), f = r.cam.fov; r.calmer(); r.joueur.touches.clear(); r.son.silence(4); r.soeur.groupe.visible = false; r.changer('cine');
    r.cine.jouer([{ duree: 3.4, image: (_k, s, dt) => { r.cam.position.copy(c); r.cam.position.y = c.y - 0.12 * lisse(s, 0, 1.1); r.cam.rotation.set(o.x - 0.2 * lisse(s, 0, 1), o.y, o.z + 0.07 * lisse(s, 0, 1.1)); r.cam.fov = f; r.cam.updateProjectionMatrix(); r.paupieres(s < 0.35 ? 1 - 0.6 * lisse(s, 0, 0.35) : s < 0.6 ? 0.4 + 0.3 * lisse(s, 0.35, 0.6) : 0.7 * (1 - lisse(s, 0.6, 1.05))); if (s >= 1.3 && s - dt < 1.3) { if (q.m) r.dire(q.m, 3); for (let i = 0; i < 4; i++) r.plusTard(i * 0.42, () => r.son.pas(false, 0.5)); } } }], () => { r.paupieres(0); this.placer(q.b); r.changer('jeu'); this.yeuxT = 0; });
  }
  /** Trop grand, trop maigre, sans visage : seulement une bouche. */
  private pale() {
    const t = this.r.desert.tasNeuf(), c = '#c9cdc2', o = '#8f978d', n = '#0a0808', m = (a: number[], b: number[], r0: number, r1: number, k = c) => { const A = V(...a as [number, number, number]), B = V(...b as [number, number, number]), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 7).toNonIndexed(), q = new THREE.Quaternion().setFromUnitVectors(HAUT, B.clone().sub(A).normalize()); t.a(g, k, new THREE.Matrix4().compose(A.lerp(B, 0.5), q, V(1, 1, 1))); };
    for (const s of [-1, 1]) { m([s * 0.1, 0, 0.06], [s * 0.12, 0.52, 0.02], 0.035, 0.05); m([s * 0.12, 0.52, 0.02], [s * 0.07, 1.02, 0], 0.045, 0.075); m([s * 0.2, 1.6, 0], [s * 0.3, 1.08, 0.1], 0.045, 0.034); m([s * 0.3, 1.08, 0.1], [s * 0.2, 0.5, 0.2], 0.036, 0.026); for (let i = 0; i < 4; i++) m([s * 0.2 + (i - 1.5) * 0.03, 0.5, 0.2], [s * 0.19 + (i - 1.5) * 0.05, 0.22, 0.27], 0.012, 0.005, o); }
    m([0, 1.0, 0], [0, 1.34, -0.05], 0.1, 0.11); m([0, 1.34, -0.05], [0, 1.64, 0], 0.12, 0.17); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m([s * 0.03, 1.3 + i * 0.065, 0.1], [s * 0.15, 1.33 + i * 0.065, 0.03], 0.012, 0.012, o); m([0, 1.62, 0], [0.03, 1.82, 0.06], 0.045, 0.04);
    t.a(new THREE.SphereGeometry(1, 12, 9).scale(0.105, 0.16, 0.12).toNonIndexed(), c, new THREE.Matrix4().makeRotationZ(-0.25).setPosition(0.05, 1.95, 0.08)); t.a(new THREE.SphereGeometry(1, 10, 7).scale(0.055, 0.085, 0.05).toNonIndexed(), n, new THREE.Matrix4().makeRotationZ(-0.25).setPosition(0.038, 1.9, 0.165)); for (let i = 0; i < 6; i++) t.a(new THREE.ConeGeometry(0.008, 0.04, 4).toNonIndexed(), '#e8e2cc', new THREE.Matrix4().makeRotationX(i % 2 ? 0 : Math.PI).setPosition(0.012 + i * 0.011, i % 2 ? 1.845 : 1.955, 0.205));
    return t.fin(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#3f4540' }) as never);
  }
  /** Les places vides : des bottes de pierre, brisées à la cheville. */
  private places() {
    const r = this.r, d = r.desert, l: { p: THREE.Vector3; a: number }[] = PLACES.map(([s, u]) => ({ p: lieu(s, u), a: Math.atan2(axe(s) - lieu(s, u).x, 0.001) })); let k = 0; for (const m of d.mimes) if (m.ou !== 'tranchee' && m.ou !== 'train' && k++ % 3 === 0) { const p = lieu(m.s, m.u); l.push({ p, a: m.ou === 'village' ? Math.PI : Math.random() * 6 }); }
    const im = new THREE.InstancedMesh(this.botte(), new THREE.MeshLambertMaterial({ color: '#b9b8b0', flatShading: true }), l.length); im.receiveShadow = true; im.frustumCulled = false; const M = new THREE.Matrix4(); l.forEach((q, i) => im.setMatrixAt(i, M.makeRotationY(q.a).setPosition(q.p.x, q.p.y - 0.01, q.p.z))); d.groupe.add(im);
    for (const q of l) this.objets.push({ p: q.p.clone().add(V(0, 0.35, 0)), portee: 2.5, texte: () => 'Prendre la place vide', actif: () => this.actif && !this.cache && r.joueur.auSolA(q.p), faire: () => this.prendrePlace(q.p, q.a) });
  }
  private botte() { const t = this.r.desert.tasNeuf(); for (const c of [-1, 1]) { t.b(0.11, 0.08, 0.28, '#ffffff', c * 0.12, 0.05, 0.05, 0, c * 0.12).b(0.1, 0.12, 0.12, '#ffffff', c * 0.115, 0.13, -0.03, 0.1, c * 0.12, 0.08 * c).b(0.07, 0.05, 0.08, '#ffffff', c * 0.12, 0.2, -0.03, 0.5, 0.3, 0.3); } t.b(0.5, 0.025, 0.46, '#ffffff', 0, 0.012, 0, 0, 0.2); const g = t.fin().geometry.clone(); g.deleteAttribute('color'); return g; }
  private prendrePlace(p: THREE.Vector3, a: number) { const r = this.r, j = r.joueur; this.cache = { p: p.clone(), f: p.clone().add(V(Math.sin(a) * 1.15, 0, Math.cos(a) * 1.15)), t: 0, lacet: j.lacet, geste: 0 }; j.abord = p.clone(); j.range = true; j.accroupi = false; j.touches.clear(); j.lacet = a + Math.PI; j.tangage = 0; r.couperLampe(); r.son.pierre(0.8); this.souffle = 1; this.trahi = 0; if (!this.lus.has('place')) { this.lus.add('place'); r.dire('Espace, maintenu : ne plus respirer. Ne bouge pas la tête. Avance pour sortir.', 6.5); } }
  private quitterPlace(sec = false) { if (!this.cache) return; const r = this.r, j = r.joueur; this.cache = null; j.abord = null; j.range = false; if (!sec) { r.son.pierre(1); r.son.geste('barda', 0.5); } }
  /** H : il se bande la main, le bras, ce qui saigne. Trois secondes sans rien d'autre. */
  soigner() { const r = this.r; if (!this.actif || !r.jouable() || this.soin > 0 || this.cache) return; if (!this.pansements) { r.dire('Plus de pansement.', 2); return; } if (r.vie() >= 10) { r.dire('Rien ne saigne.', 2); return; } this.pansements--; this.soin = 2.6; r.joueur.range = true; r.son.mecanique('tissu'); r.plusTard(1.1, () => r.son.mecanique('tissu')); }
  /** Frapper de si près, c'est toucher la pierre. */
  cogner() { this.pierre.ajouter(0.07); if (!this.lus.has('cogne')) { this.lus.add('cogne'); this.r.plusTard(1.2, () => this.r.dire('Ce que tu frappes te durcit un peu.', 4)); } }
  private brancher(T: Treizieme) {
    const r = this.r; this.pierre.surSeuil = (n) => { if (!this.actif) return; r.son.pierre(1.8); r.son.craque(); r.joueur.secousse = Math.max(r.joueur.secousse, 0.4); if (n === 3) { r.mourir('La pierre te gagne.'); return; } const m = n === 1 ? 'Tes doigts se figent. Trouve un feu.' : 'Ta jambe ne plie plus.'; if (!this.lus.has('seuil' + n)) { this.lus.add('seuil' + n); r.dire(m, 4.5); } };
    T.ev = {
      pas: (d) => { r.ici(T.p, 46, () => r.son.pierre(1.5)); r.son.seisme(Math.max(0, 0.22 - d / 90)); r.joueur.secousse = Math.max(r.joueur.secousse, 0.34 * Math.max(0, 1 - d / 13)); this.gerbe(T.p, 7, 0.09, 0.7, 0.3, { poids: 1.4, vie: 0.9 }); },
      vu: () => { r.son.archet(1.5); r.ici(T.p, 70, () => r.son.cri_('colosse', 0.7, 0.8, 0.8)); r.peur.choc(0.25); },
      saisie: () => { this.quitterPlace(true); r.joueur.pris = true; r.son.cri(false); r.son.craque(); r.sursaut(0.5); const a = Math.atan2(-(T.p.x - r.joueur.p.x), -(T.p.z - r.joueur.p.z)); this.tenu = { a, t: 0 }; },
      lache: () => { this.tenu = null; r.joueur.pris = false; const x = T.p.x - r.joueur.p.x, z = T.p.z - r.joueur.p.z, l = Math.hypot(x, z) || 1; r.blesser(TREIZE.degats, x / l, z / l); this.pierre.ajouter(TREIZE.pierre); r.son.pierre(2.4); if (!this.lus.has('saisi')) { this.lus.add('saisi'); r.plusTard(1.2, () => r.dire('Là où il t’a touché, tu ne sens plus rien.', 4.5)); } },
      touche: (p) => { r.son.impact(); r.part.jet(p, { n: 26, couleur: '#c3c1b8', taille: 0.07, vie: 1, vitesse: 3.4, etale: 0.9, poids: 8 }); if (!this.lus.has('ebreche')) { this.lus.add('ebreche'); r.plusTard(0.8, () => r.dire('Les balles l’ébrèchent. C’est tout ce qu’elles font.', 4.5)); } },
      passe: (p) => { r.ici(p, 40, () => { r.son.cri_('effondre', 0.7, 1.3); r.son.impact(); }); r.joueur.secousse = Math.max(r.joueur.secousse, 0.6); this.gerbe(p, 40, 0.2, 2.4, 0.8); },
      penche: () => { r.son.silence(5); r.son.halete(0.6); }, parti: () => { r.son.silence(3); if (!this.lus.has('parti')) { this.lus.add('parti'); r.plusTard(1, () => r.dire('Il a compté les statues. Il en manque toujours une.', 5)); } },
    };
  }
  private tenu: { a: number; t: number } | null = null;
  /** Il vise la statue : les éclats volent, elle ralentit. */
  touche13(o: THREE.Vector3, d: THREE.Vector3, max: number) { const l = this.treize.viser(o, d, max); if (l < 0) return false; this.treize.toucher(o.clone().addScaledVector(d, l)); return true; }
  /** Le corps, la lampe, le souffle, et ceux qui le cherchent. */
  private survivre(dt: number, t: number) {
    const r = this.r, j = r.joueur, c = this.cache, T = this.treize, lampe = r.lampe(), s = this.s;
    this.pierre.avancer(dt, r.peur.niveau, !!c); const P = this.pierre; j.arme.petrifier(P.k); j.arme.raideur = P.doigts; j.entrave = P.jambe * (this.soin > 0 ? 0.45 : 1); r.retro.pierre += ((P.k < 0.2 ? 0 : P.k * 0.92) - r.retro.pierre) * Math.min(1, dt * 2);
    if (this.soin > 0) { this.soin -= dt; if (this.soin <= 0) { j.range = false; r.soigner(4); r.dire('Ça tiendra.', 2.2); } }
    if (lampe) this.pile = Math.max(0, this.pile - dt / 330); if (lampe && this.pile < 0.12 && Math.random() < dt * (this.pile <= 0 ? 1.5 : 0.35)) r.panne(0.25 + Math.random() * (this.pile <= 0 ? 1.4 : 0.6)); r.ombres.cible.vue = lampe ? 48 : 20; r.ombres.cible.cache = !!c;
    // faire la statue
    const pres = T.etat === 'cherche' && T.p.distanceTo(j.p) < 4.2 || r.ombres.liste.some((o) => o.vivante && !o.irreelle && o.etat !== 'mime' && o.p.distanceTo(j.p) < 5); let trahi = false;
    if (c) { c.t += dt; const g = Math.abs(j.lacet - c.lacet) / Math.max(dt, 0.001); c.lacet = j.lacet; c.geste += (g - c.geste) * Math.min(1, dt * 6); const tient = j.touches.has('Space') && this.souffle > 0; this.retient = tient ? this.retient + dt : 0; this.souffle = Math.max(0, Math.min(1, this.souffle + (tient ? -dt / 9 : dt / 5))); if (this.souffle <= 0 && !this.lus.has('souffle' + Math.floor(t / 4))) { this.lus.add('souffle' + Math.floor(t / 4)); r.son.respirer(true, 'peur', 1); } this.trahi = pres && c.t > 1.2 && (!tient || c.geste > 1.1) ? this.trahi + dt : Math.max(0, this.trahi - dt * 0.7); trahi = this.trahi > 1.5 || lampe && T.etat === 'cherche'; if (pres && T.etat === 'cherche') r.peur.niveau = Math.max(r.peur.niveau, 0.5);
      if (c.t > 0.7 && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => j.touches.has(k))) this.quitterPlace(); }
    T.avancer(dt, { t, j: j.p, yeux: j.yeux, regard: r.regard, cache: !!this.cache, devant: this.cache?.f ?? null, trahi, bruit: j.bruit, lampe, course: j.vitesse > 4.6, feux: this.feux.flatMap((f) => (f.f ? [f.f] : [])) });
    if (T.traque) r.peur.niveau = Math.min(1, r.peur.niveau + dt * 0.12 * Math.max(0, 1 - T.p.distanceTo(j.p) / 16)); if (T.traque && s > 834 && s < 850) T.vider(); if (T.etat === 'chasse' && s > 1645) T.vider();
    if (this.tenu) { const q = this.tenu; q.t += dt; const k = 1 - Math.exp(-dt * 14), a = Math.atan2(-(T.p.x - j.p.x), -(T.p.z - j.p.z)); j.lacet += Math.atan2(Math.sin(a - j.lacet), Math.cos(a - j.lacet)) * k; j.tangage += (0.02 - j.tangage) * k; j.secousse = Math.max(j.secousse, 0.4); if (q.t > 2.2) { this.tenu = null; j.pris = false; } }
    // celui qu'on ne voit que dans l'éclat : il gagne du terrain, sauf quand on le regarde
    const A = this.abs, g = this.absent; if (A.on) { if (!A.s) A.s = s; const vu = j.arme.miroir > 0.6 && r.regard.z < 0.2; A.vu = vu ? A.vu + dt : 0; A.dit += dt; A.d += dt * (vu ? j.vitesse * 0.85 + 1.5 : (j.vitesse > 0.4 ? -0.95 : -1.35)); A.d = Math.min(15, A.d); if (vu && A.vu > 0.35 && !this.lus.has('absent')) { this.lus.add('absent'); r.sursaut(0.3); r.son.cri_('aspire', 0.8, 0.7); } A.pas += dt * (vu ? 0 : 2.1); const p = lieu(Math.max(488, s - A.d), 0); if (Math.floor(A.pas) !== Math.floor(A.pas - dt * (vu ? 0 : 2.1))) r.ici(p, 16, () => r.son.cri_('pattes', 0.34, 0.55, 0.2)); g.visible = true; g.position.copy(p); g.rotation.y = Math.atan2(j.p.x - p.x, j.p.z - p.z) + (vu ? Math.sin(t * 0.8) * 0.1 : 0); if (A.d < 4 && Math.random() < dt * 0.8) r.panne(0.3); r.peur.niveau = Math.min(1, r.peur.niveau + dt * 0.09 * Math.max(0, 1 - A.d / 9));
      if (A.dit > 1.5 && A.dit - dt <= 1.5) r.dire('Quelque chose est monté derrière toi.', 4); if (A.dit > 7 && A.dit - dt <= 7 && !this.lus.has('absent')) r.dire('Tes yeux ne le voient pas. L’éclat, si.', 5);
      if (A.d < 0.75) { A.d = 14; r.sursaut(0.45); r.son.cri(false); r.blesser(2, -r.regard.x, -r.regard.z); this.pierre.ajouter(0.1); if (!this.lus.has('mordu')) { this.lus.add('mordu'); r.plusTard(1.4, () => r.dire('Tant que tu le regardes, il recule.', 4.5)); } } } else g.visible = false;
    // le refuge qui trahit, une fois
    const R = this.refuge; if (R) { R.t += dt; const v = R.t; if (v > 5 && v - dt <= 5) { r.son.silence(5); R.l.c = '#5f8fff'; R.l.i = 9; } if (v > 6.6 && v - dt <= 6.6) { R.l.on = false; if (R.l.flamme) R.l.flamme.visible = false; R.l.c = '#ff9340'; R.l.i = 22; r.son.fend(); r.panne(1.3); const p = j.p.clone().addScaledVector(r.regard, -3.2); this.treize.poser(p, j.p); } if (v > 8.2) { this.refuge = null; r.dire('Quelqu’un a soufflé le feu.', 3.5); this.treize.traquer(this.treize.p.clone(), j.p); } }
  }
  /** Les petites cruautés : un pas de trop quand on s'arrête, une main quand on ne bouge plus. */
  private tourmenter(dt: number) {
    const r = this.r, v = r.joueur.vitesse, s = this.s; this.repos -= dt; if (v > 2) { this.marche += dt; this.immobile = 0; } else if (v < 0.3) { if (this.marche > 3.5 && this.repos < 0 && s > 60 && Math.random() < 0.34) { this.repos = 38; r.plusTard(0.32, () => r.son.pasDeTrop()); } this.marche = 0; this.immobile += dt; }
    if (this.immobile > 13 && s > 420 && !(s > 868 && s < 1204) && s < 1760 && r.ombres.vivantes < 2 && !this.foyers().some((f) => Math.hypot(f.x - r.joueur.p.x, f.z - r.joueur.p.z) < 9)) { this.immobile = -14; const p = r.joueur.p.clone().addScaledVector(r.regard, -1.7), o = r.ombres.naitre(p.x, p.z, 'flaque'); if (o) o.chrono = 0.4; r.son.nuque(); }
    for (const c of r.desert.cassables) if (!c.casse && Math.abs(c.p.z - r.joueur.p.z) < 1 && Math.hypot(c.p.x - r.joueur.p.x, c.p.z - r.joueur.p.z) < (c.ombre ? 0.5 : 0.42) && c.p.y < r.joueur.p.y + (c.ombre ? 1.3 : 0.8) && v > 1) this.casser(c, true);
    { const q = r.desert.plaques.find((x) => x.o.visible && x.p.distanceTo(r.joueur.p) < 13); if (q && Math.floor(r.temps() / 2.6) > Math.floor((r.temps() - dt) / 2.6)) r.ici(q.p, 18, () => r.son.douille(1.3)); }
    if (this.sonne > 0 || (s > 304 && s < 312 && !this.lus.has('cabine'))) { this.sonne = Math.max(this.sonne, 0.01); if (s > 366 || this.lus.has('cabine')) this.sonne = 0; else { const a = Math.floor(this.sonne / 3.1); this.sonne += dt; if (Math.floor(this.sonne / 3.1) > a || this.sonne < 0.02 + dt) r.ici(r.desert.repere.cabine, 90, () => r.son.cri_('sonnerie', 0.8, 1, 0.5)); } }
    if (this.musique > 0) { this.musique -= dt; r.ombres.appat = r.desert.repere.gramophone; }
  }
  /** Dans le miroir, elle n'y est pas. Mais si ce n'est pas elle, on voit ce que c'est. */
  refleter(dedans: boolean) { const q = STATIONS[this.station]; this.vrai.visible = dedans && !!(q?.piege || q?.s === this.piege_) && this.vision.e === 1; if (this.vrai.visible) { this.vrai.position.copy(this.vision.p); this.vrai.rotation.y = this.r.soeur.groupe.rotation.y; } }
  private vrai = new THREE.Group();
  casser(c: import('./lieux').Cassable, marche = false) { const r = this.r; c.casse = true; c.im.setMatrixAt(c.i, new THREE.Matrix4().makeScale(0, 0, 0)); c.im.instanceMatrix.needsUpdate = true; if (c.ombre) { r.son.dechirure(); r.part.jet(c.p, { n: 70, couleur: '#050507', taille: 0.09, vie: 1.8, vitesse: 1, etale: 0.9, poids: 1.6, rayon: 0.8, frein: 1 }); } else { r.ici(c.p, 40, () => r.son.verre_()); r.part.jet(c.p, { n: 24, couleur: '#a5714c', taille: 0.05, vie: 0.8, vitesse: 2.2, etale: 0.9, poids: 8 }); } if (marche) r.joueur.bruit = Math.max(r.joueur.bruit, 1.6); }
  /** Une balle passe : ce qui est fragile éclate. */
  tirer(o: THREE.Vector3, d: THREE.Vector3, max: number) { const v = V(); for (const c of this.r.desert.cassables) { if (c.casse) continue; v.subVectors(c.p, o); const l = v.dot(d); if (l < 0 || l > max + 0.4 || v.lengthSq() - l * l > (c.ombre ? 0.17 : 0.045)) continue; this.casser(c); } }

  // ------------------------------------------------------------ à chaque image
  /** Sous un toit ? */
  private couvert(p: THREE.Vector3) { const D = this.r.desert.dedansCases, s = avance(p.z); if (entre(s, LIEU.tranchee)) return D.has('t' + Math.round(s)); if (entre(s, LIEU.train)) return D.has(`-8,${Math.round(p.z)}`); return D.has(`${2 * Math.round((p.x - 1) / 2) + 1},${2 * Math.round((p.z - 1) / 2) + 1}`); }
  ambiance(dt: number, but: number) {
    const r = this.r, s = avance(r.cam.position.z), bunker = entre(s, [1646.5, 1748]); this.zoneDedans = this.couvert(r.cam.position); this.dedans += ((this.zoneDedans ? 1 : 0) - this.dedans) * Math.min(1, dt * 4); const n = this.dedans, k = this.tempete += (but - this.tempete) * Math.min(1, dt * 0.9), q0 = bunker ? 0 : k, c = this.couleur.copy(NUIT).lerp(TEMPETE, Math.min(1, q0 * 1.3)).lerp(NOIR, bunker ? 1 : n * 0.5), d = bunker ? 0.045 : 0.0043 + 0.05 * k ** 1.4 + 0.012 * n + (entre(s, [694, 838]) ? 0.013 : entre(s, LIEU.gorge) ? 0.008 : entre(s, LIEU.tranchee) ? 0.006 : 0), f = r.scene.fog as THREE.FogExp2; f.color.copy(c); f.density = d; r.ciel.teinter(c, true, Math.min(1, k * 1.25)); r.part.brume(c, d * 1.15); const q = c.clone().convertLinearToSRGB(); (r.desert.merU.uB.value as THREE.Vector3).set(q.r, q.g, q.b); r.desert.merU.uD.value = d;
    r.retro.teinte.set(0.86 + 0.2 * k, 0.96 - 0.03 * k, 1.16 - 0.36 * k); r.retro.verse = 0.26; const lieu_ = this.clos ? 0.82 : 1; r.hemi.color.set('#8496cc').lerp(TEMPETE, k * 0.5); r.hemi.groundColor.set('#4b4741'); r.hemi.intensity = 1.5 * lieu_ * (1 - (bunker ? 0.9 : 0.66) * n); r.soleil.color.set('#e9ecff'); r.soleil.intensity = 3.1 * (1 - 0.72 * k) * (bunker ? 0 : 1);
  }
  avancer(dt: number, t: number) {
    const r = this.r, jeu = r.jouable(), s = this.s; this.ambiance(dt, lisse(s, 1498, 1530) * (1 - lisse(s, 1750, 1766)));
    r.desert.avancer(dt, t, r.cam.position, entre(s, LIEU.blockhaus) ? 0 : this.tempete, jeu && !entre(s, LIEU.village) && !entre(s, LIEU.blockhaus));
    if (this.eclatT >= 0) { const a = this.eclatT; this.eclatT += dt; const e = this.eclat; e.visible = !r.joueur.aMiroir; const k = Math.min(1, this.eclatT / 2.4); e.position.copy(this.pEclat).add(V((1 - k) * 26, 0.28 + (1 - k * k) * 95, -(1 - k) * 60)); e.rotation.set(k < 1 ? this.eclatT * 7 : 0.25, k < 1 ? this.eclatT * 5 : 0.6 + Math.sin(t * 0.3) * 0.1, k < 1 ? 0 : 0.2); e.scale.setScalar(k < 1 ? 1 + (1 - k) * 3 : 1); if (k < 1) r.part.jet(e.position, { n: 3, couleur: '#bcd4ff', taille: 0.4, vie: 1, vitesse: 0.5, etale: 1, poids: 0, eclat: 1.6 }); if (a < 2.4 && this.eclatT >= 2.4) { this.gerbe(this.pEclat, 90, 0.16, 5, 0.8); r.son.verre_(); r.son.seisme(0.5); r.joueur.secousse = 0.6; } if (k >= 1) (e.material as THREE.MeshBasicMaterial).color.setRGB(0.6 + 0.35 * Math.sin(t * 2.2), 0.75 + 0.25 * Math.sin(t * 2.2), 1.1); }
    // vers au loin, plus hauts que les pyramides
    this.verDans -= dt; if (this.verDans < 0 && s > 250 && s < 1480 && !this.clos && this.tempete < 0.2) { const v = r.desert.vers.find((x) => !x.actif), c = Math.random() < 0.5 ? -1 : 1; this.verDans = 20 + Math.random() * 26; if (v) { const p = r.cam.position, a = V(p.x + c * (190 + Math.random() * 90), 0, p.z - 170 - Math.random() * 130), b = V(a.x - c * (150 + Math.random() * 110), 0, a.z - 40 + Math.random() * 80); a.y = hauteur(a.x, a.z); b.y = hauteur(b.x, b.z); v.bondir(a, b, 95 + Math.random() * 40, 19 + Math.random() * 7, 15); r.ici(a, 620, () => r.son.ver(1.2)); r.plusTard(5, () => { if (this.actif) r.joueur.secousse = Math.max(r.joueur.secousse, 0.4); }); } }
    r.son.couche('pyramide', Math.exp(-(((s - 452) / 48) ** 2))); r.son.couche('tempete', entre(s, LIEU.blockhaus) ? 0.12 : this.tempete); r.son.couche('oasis', this.crue >= 0 ? 0 : Math.exp(-(((s - 916) / 34) ** 2))); r.son.couche('angoisse', jeu && s > 60 && !(s > 868 && s < 1190) ? Math.min(1, (entre(s, LIEU.blockhaus) ? 0.55 : this.clos ? 0.2 : 0.05) + r.peur.niveau * 0.5) : 0);
    if (!jeu) { r.son.couche('ver', 0); return; }
    if (this.yeuxT >= 0) { this.yeuxT += dt; r.paupieres(lisse(this.yeuxT, 0, 1.3)); if (this.yeuxT > 1.4) this.yeuxT = -1; }
    this.survivre(dt, t); this.halluciner(dt, t); this.suivre(dt); this.guetter(dt, t); this.deborder(dt); this.tenir(dt); this.bruler(dt); this.presenter(dt); this.tourmenter(dt); this.scenario();
  }
}
