// Arc I : le sable. Quatre cents mètres, trois monstres, un poursuivant, et du silence entre.
// Chaque geste s'apprend au moment où l'on en a besoin ; le jeu attend qu'il soit fait.
import * as THREE from 'three';
import type { NomArme } from './arsenal';
import { Chemins } from './acte/chemins';
import type { Decor } from './acte/decor';
import { cadence, foulee } from './acte/allures';
import { couteau } from './acte/couteau';
import { Galerie } from './acte/galerie';
import { Gore, type Tache } from './acte/gore';
import { barre, Guide, reste } from './acte/guide';
import { surface } from './acte/matieres';
import { Habit, mainFP, type MainFP } from './acte/modeles';
import { avance, dansFaille, FAILLES, lieu, lieuDe, type Lieu, matiereSol, solActe, ZA } from './acte/plan';
import { Prises } from './acte/prises';
import { Serein } from './acte/serein';
import { Treizieme, TREIZE } from './acte/treizieme';
import { construire } from './arsenal';
import type { Ciel } from './ciel';
import { MIROIR } from './cieux';
import type { Cinema, Plan } from './cine';
import type { Brasiers, Foyer } from './feu';
import type { Joueur } from './joueur';
import { tr } from './langue';
import type { Obstacle } from './monde';
import type { Airs } from './musique';
import type { Objet, Poste } from './objets';
import type { Ombres } from './ombres';
import type { Particules, Jet } from './particules';
import type { Penchee } from './penchee';
import { Personnage } from './perso';
import type { Peur } from './peur';
import { Pierre } from './pierre';
import type { Retro } from './retro';
import type { Son } from './son';

export interface Regie {
  /** La lampe est allumée. */ lampe(): boolean; couperLampe(): void; allumer(): void; obstacles: Obstacle[]; couvert(a: THREE.Vector3, b: THREE.Vector3): boolean; vie(): number; panne(s: number): void;
  cam: THREE.PerspectiveCamera; scene: THREE.Scene; joueur: Joueur; cine: Cinema; son: Son; peur: Peur; ombres: Ombres; penchee: Penchee; part: Particules; retro: Retro; ciel: Ciel; soeur: Personnage; hemi: THREE.HemisphereLight; soleil: THREE.DirectionalLight; regard: THREE.Vector3; postes: Poste[]; feu: Brasiers;
  dire(m: string, d?: number): void; plusTard(d: number, f: () => void): void; ici(p: THREE.Vector3, portee: number, f: () => void): void; changer(e: 'jeu' | 'cine' | 'fin'): void; surgir(o: { courent?: number; cachees?: number; murs?: number; tapies?: number; toits?: number; emmurees?: number; geants?: number }): void; rythmer(plafond: number, jetons: number): void; calmer(): void; sursaut(f: number): void; traverser(z: number): void;
  blesser(d: number, dx: number, dz: number): void; mourir(m?: string): void; /** Du sang sur l'œil : -1 à gauche, 1 à droite. */ gicler(cote: number, f: number): void; /** Ce coup le tuerait. */ mortel(d: number): boolean; soigner(n: number): void; titre(m: string, s: string, d: number): void; paupieres(k: number): void; fin(): void; /** Rend l'accueil. */ retour(): void; jouable(): boolean; temps(): number; /** Un faux : elle se retourne, et ce n'est pas elle. */ pieger(p: THREE.Vector3): void; piege(): boolean;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1);
const NUIT = new THREE.Color('#1b2540'), CLOS = new THREE.Color('#05060a'), TEMPETE = new THREE.Color('#3a3128'), FRONT = new THREE.Color('#232c46'), PLUIE = new THREE.Color('#161d30');
/** Couleur des ombres, puis des lumières, lieu par lieu. */
const TEINTES: Partial<Record<Lieu, [number[], number[]]>> = { tranchee: [[0.82, 0.94, 1.2], [1.08, 1, 0.88]], abri: [[0.9, 0.95, 1.08], [1.12, 1, 0.82]], front: [[0.8, 0.93, 1.24], [1.02, 1.01, 0.95]], maison: [[0.88, 0.97, 1.06], [1.08, 1.01, 0.84]], cour: [[0.8, 0.93, 1.22], [1.06, 1, 0.88]], eglise: [[0.82, 0.94, 1.18], [1.08, 1, 0.86]], crypte: [[0.86, 0.99, 1.04], [1.1, 1, 0.8]], descente: [[0.86, 0.99, 1.04], [1.1, 1, 0.8]], tempete: [[0.96, 0.95, 1.0], [1.08, 1, 0.86]], puits: [[0.94, 0.95, 1.04], [1.1, 1, 0.82]], rue: [[0.78, 0.94, 1.24], [1.1, 1, 0.84]], immeuble: [[0.88, 0.98, 1.05], [1.08, 1.01, 0.84]], marche: [[0.78, 0.94, 1.22], [1.1, 1, 0.84]] };
/** Là où l'on se relève : [mètre, écart, regard]. */
const REPRISES = { reveil: [0, 0, 0], abri: [56.6, -1.4, 0], sape: [31.6, 1.1, 0.6], front: [70.6, 1.2, 0], maison: [136.4, -0.4, 0], salon: [158, 0, 0], cour: [175, 0, 0], eglise: [189.5, 4.4, 0.4], crypte: [230.5, 0, 0], pouvoir: [303.4, -1.8, 0], tempete: [323.5, -1.4, 0], puits: [382.6, 2.6, 0], rue: [447.4, 1.2, 0], immeuble: [513.4, -0.95, 0], marche: [542.8, -0.95, 0] } as const;
export type Reprise = keyof typeof REPRISES;
interface Sac { balles: number; poche: number; stg: number; pansements: number; pile: number; aLampe: boolean; arme: NomArme | ''; miroir: boolean; pouvoir: boolean; cle: boolean; manivelle: boolean }
const NEUF: Sac = { balles: 0, poche: 0, stg: 0, pansements: 0, pile: 0, aLampe: false, arme: '', miroir: false, pouvoir: false, cle: false, manivelle: false };
/** Portes refermées derrière lui : le fait qui les ferme, et le mètre où il reste. De la dernière à la première. */
const SEUILS: [string, number][] = [['m_fin', 576.5], ['m_marche', 541.5], ['m_imm', 512.3], ['bas', 227.2], ['nef', 186.7], ['cour', 173.6], ['salon', 157.6], ['maison', 135.5], ['dansAbri', 53.5]];

/** Elle vient d'un autre dessin : on lui retire ses couleurs neuves, on la couvre de la même poussière que le reste. */
const terne = (n: string, c: THREE.Color) => {
  if (/lueur/.test(n)) return undefined; const g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11, rouge = c.r > 0.2 && c.g < c.r * 0.12, peau = /peau|joue|levre|bouche|ombre_p|^v\d|reflet/.test(n), poil = /cheveux/.test(n), k = rouge ? 0.34 : peau ? 0.5 : poil ? 0.8 : 0.66, m = rouge ? 0.46 : peau ? 0.46 : poil ? 0.27 : 0.46, q = new THREE.Color(c.r + (g - c.r) * k, c.g + (g - c.g) * k, c.b + (g * 0.94 - c.b) * k).multiplyScalar(m);
  const o = surface(/cuir|gomme|caout/.test(n) ? 'pierre' : peau ? 'platre' : 'toile', '#ffffff', { corps: true, e: peau ? 1.4 : poil ? 5 : 3.4, f: peau ? 0.16 : poil ? 0.5 : 0.9, rugueux: peau ? 0.62 : poil ? 0.6 : 0.96, c: peau ? 0.35 : 0.8, deux: true, boue: peau || poil ? undefined : [-0.86, 0.72], poudre: peau ? undefined : poil ? 0.25 : 0.45 }); o.color.copy(q); return o;
};

export class Arc1 {
  objets: Objet[] = []; actif = false; /** Vitesse du monde. */ allure = 1;
  readonly guide = new Guide(); readonly pierre = new Pierre(); readonly treize: Treizieme; readonly sereins = [new Serein(), new Serein(), new Serein()]; readonly reflet_ = new Serein(); readonly chemins: Chemins;
  sac: Sac = { ...NEUF }; private faits = new Set<string>(); private reprise: Reprise = 'reveil'; private memo = { sac: { ...NEUF }, faits: new Set<string>(), portes: {} as Record<string, number>, feux: [] as string[] };
  private habit = new Habit('brother'); private petite = new Habit('soeur', false, terne); private modele = new Personnage('nu'); private elle = { p: V(), but: V(), v: 0, va: 0, t: 0, phase: 0, on: false }; private mauser = new THREE.Group(); private stg = new THREE.Group(); private eclat: THREE.Mesh; private cle: THREE.Object3D; private manivelle: THREE.Object3D; private balles = new Map<string, THREE.Object3D>();
  cache: { p: THREE.Vector3; f: THREE.Vector3; t: number; lacet: number; geste: number } | null = null; private souffle = 1; private trahi = 0; private soin = 0; private tenu: { t: number } | null = null; private vu = 0; private treuil = 0; private bruitTreuil = 0; private ascenseur = -1; private chute = -1; private regards = 0; private pas_ = 0; private lacet0 = 0; private repos = 0; private salonT = -1; private pouvoirT = -1; private suivi = -1; private suiviVu = 0; private refletD = 0; private refletT = 0; private refletOn = false; private crainte = 0; private brume = NUIT.clone(); private dens = 0.02; private cineH = V(); private armeCine = new THREE.Group(); private voile: HTMLElement | null = document.getElementById('voile'); private dernierDit = 0;
  readonly gore = new Gore(); readonly prises: Prises; private lame = couteau(); /** Qui l'a touché en dernier. */ private tueur: 'clone' | 'serein' | 'pierre' | 'terre' | '' = ''; private bourreau: Serein | null = null; private reposLame = 0; /** Il apprend : le coup part au ralenti. */ private lent = 0; private lecons = 0; private guets = new Map<Serein, { t: number; n: number; a: number; dit: boolean }>(); private coupe: { t: number; fin: number } | null = null;
  constructor(private r: Regie, readonly d: Decor) {
    this.treize = new Treizieme(); this.chemins = new Chemins(r.obstacles); d.mouvant = (p) => [this.treize, ...this.sereins].some((m) => m.la && m.p.distanceToSquared(p) < 110) || Object.values(d.portes).some((q) => q.k !== q.but && q.g.position.distanceToSquared(p) < 70); const g = d.groupe; g.add(this.treize.habit.groupe, this.habit.groupe, this.petite.groupe, ...this.sereins.map((s) => s.groupe), this.reflet_.groupe); this.habit.groupe.visible = this.petite.groupe.visible = false; this.petite.k = 0.78; this.reflet_.reflet = true; this.reflet_.groupe.traverse((o) => o.layers.set(MIROIR));
    const main = this.habit.prise(0); this.armeCine.position.set(0, -0.09, 0.035); this.armeCine.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); this.armeCine.scale.setScalar(1.15); this.armeCine.add(construire('c96')); main.add(this.armeCine);
    this.mauser.add(construire('c96')); this.mauser.position.copy(d.repere.mauser); this.mauser.rotation.set(0.1, 0.5, 0.2); this.mauser.scale.setScalar(1.1); this.stg.add(construire('stg44')); this.stg.position.copy(d.repere.stg); this.stg.rotation.set(0.05, 1.3, 1.45); g.add(this.mauser, this.stg);
    { const s = new THREE.Shape([[-0.15, -0.08], [-0.17, 0.08], [-0.05, 0.14], [0.08, 0.11], [0.18, 0.12], [0.16, -0.05], [0.05, -0.1]].map(([x, y]) => new THREE.Vector2(x, y))); this.eclat = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a9bfff', emissive: '#4a6be0', emissiveIntensity: 1.4, metalness: 0.9, roughness: 0.05 })); this.eclat.position.copy(d.repere.eclat); this.eclat.rotation.y = 0.5; g.add(this.eclat); }
    const metal = new THREE.MeshStandardMaterial({ color: '#c9a45a', metalness: 0.7, roughness: 0.35, emissive: '#3a2a0c' }), piece = (l: [THREE.BufferGeometry, number, number, number, number?][]) => { const o = new THREE.Group(); for (const [q, x, y, z, rz] of l) { const m = new THREE.Mesh(q, metal); m.position.set(x, y, z); m.rotation.z = rz ?? 0; m.castShadow = true; o.add(m); } return o; };
    this.cle = piece([[new THREE.TorusGeometry(0.03, 0.008, 6, 16), 0, 0, 0], [new THREE.CylinderGeometry(0.007, 0.007, 0.11, 8), 0.085, 0, 0, Math.PI / 2], [new THREE.BoxGeometry(0.012, 0.035, 0.008), 0.125, -0.018, 0], [new THREE.BoxGeometry(0.012, 0.026, 0.008), 0.105, -0.014, 0]]); this.cle.position.copy(d.repere.cle); this.cle.rotation.set(-Math.PI / 2, 0, 0.6);
    this.manivelle = piece([[new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), 0, 0, 0, Math.PI / 2], [new THREE.CylinderGeometry(0.02, 0.02, 0.22, 10), 0.25, 0.1, 0], [new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), 0.32, 0.21, 0, Math.PI / 2]]); this.manivelle.position.copy(d.repere.manivelle); this.manivelle.rotation.set(-1.5, 0, 0.4); g.add(this.cle, this.manivelle);
    g.add(this.gore.groupe); this.habit.prise(0).add(this.lame); this.lame.visible = false; const chairs = new Map<THREE.MeshStandardMaterial, [THREE.Color, number]>(), gris = new THREE.Color('#625e56'); this.habit.groupe.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m && o.userData.nom && !/lueur/.test(o.userData.nom)) chairs.set(m, [m.color.clone(), m.roughness]); }); this.habit.desarmer(); this.habit.poing(0, 1); this.habit.poing(1, 0.75); this.petite.poing(0, 0.3); this.petite.poing(1, 0.35);
    this.prises = new Prises(r, this.gore, this.treize, this.habit, this.lame, (k) => { for (const [m, [c, q]] of chairs) { m.color.copy(c).lerp(gris, k); m.roughness = q + (0.95 - q) * k; } });
    this.galerie = new Galerie(d); this.brancher(); this.semer(); this.ensanglanter();
  }
  /** Ce qui s'est passé ici avant toi. */
  private ensanglanter() {
    const { d, gore: G } = this, L = d.lieux, dans = (n: number) => Object.values(L).find((s) => s.vu[0] <= n && s.vu[1] >= n)?.g ?? d.groupe, ray = new THREE.Raycaster(); ray.far = 9; d.groupe.updateMatrixWorld(true);
    const sol = (k: Tache, n: number, x: number, l: number, h = l, tour = 0) => G.poser(dans(n), k, lieu(n, x), l, h, HAUT, tour), mur = (k: Tache, n: number, x: number, y: number, dx: number, dn: number, l: number, h = l, tour = 0) => { const o = lieu(n, x, y); ray.set(o, V(dx, 0, -dn).normalize()); const m = ray.intersectObjects(d.cibles, false).find((q) => q.face); if (!m) return; const N = m.face!.normal.clone().transformDirection(m.object.matrixWorld); if (N.dot(ray.ray.direction) > 0) N.negate(); if (Math.abs(N.y) > 0.4) return; G.poser(dans(n), k, m.point, l, h, N.setY(0).normalize(), tour); };
    sol('mare', 57.6, -3.6, 1.1); sol('eclat', 58.6, -2.7, 0.9); // l'abri
    sol('mare', 147.4, -5.2, 1.5); sol('trainee', 148.4, -3.3, 0.7, 2.8, 1.25); mur('main', 147.6, -4.4, 1.25, 0, -1, 0.3, 0.3, 0.2); mur('eclat', 147.2, -5.4, 1.3, -1, 0, 1.3); mur('coulure', 147.2, -5.4, 1.05, -1, 0, 0.9, 1.2); sol('trainee', 151.6, 0.1, 0.62, 3.2, 0.06); mur('main', 153.2, 0, 1.15, 1, 0, 0.31, 0.31, 0.5); // la ferme
    sol('mare', 256.4, -3.2, 1.4); sol('trainee', 268.6, 4.2, 0.6, 3, 0); mur('main', 270, 4.2, 1.3, 1, 0, 0.31, 0.31, -0.3); mur('main', 271.2, 4.2, 1.05, 1, 0, 0.31, 0.31, -0.7); // la crypte
    sol('mare', 474, 2.2, 1.7); sol('eclat', 475.4, 1.2, 1.3); sol('trainee', 477, 2.4, 0.8, 3.4, 0.2); // la rue
    for (const [n, y, t] of [[516.2, 1.4, 0.1], [517.3, 1.28, 0.35], [518.5, 1.05, 0.6], [519.6, 0.72, 0.9]]) mur('main', n, -0.95, y, 1, 0, 0.31, 0.31, t); sol('trainee', 521.4, -0.95, 0.66, 3.2, 0.03); sol('trainee', 524.6, -0.9, 0.6, 3, -0.05); sol('mare', 527.4, -0.8, 1.2); mur('eclat', 527.4, -0.95, 1.2, 1, 0, 1.4); mur('coulure', 527.4, -0.95, 0.95, 1, 0, 0.8, 1.2); // l'immeuble
    sol('mare', 551.6, 3.1, 1.9); sol('eclat', 552.8, 2.3, 1.5); sol('trainee', 556, -3.4, 0.9, 3.4, 0.5); sol('mare', 563.4, -4.1, 1.7); sol('trainee', 571.5, 0.3, 0.8, 3.6, 0); sol('mare', 574.6, 0.6, 1.4); mur('main', 575.4, 0, 1.2, 1, 0, 0.28, 0.28, 0.3); // le marché
  }
  // ---------------------------------------------------------------- petites choses
  get n() { return avance(this.r.joueur.p.z); } get s() { return this.n; } get clos() { const l = lieuDe(this.n); return l !== 'front' && l !== 'cour' && l !== 'tempete' && l !== 'puits'; } get soigne() { return this.soin > 0; } get pouvoir() { return this.sac.pouvoir; }
  /** Ce que la situation ajoute à la peur. */ get menace() { return this.crainte; }
  /** Le sol se soulève sous les bottes. */ get poudreux() { const m = matiereSol(this.r.joueur.p.x, this.n); return m === 'sable' || m === 'terre'; } /** Des braises dans l'air. */ get braises() { const l = lieuDe(this.n); return l === 'front' || l === 'tranchee'; } /** Il a une lampe, et une pile. */ get eclairable() { return this.sac.aLampe && this.sac.pile > 0; }
  readonly intervalle: [number, number] = [1e6, 1e6]; frayeurs(): string[] { return []; } hud() { return ''; } lancer() { /* pas de fusées ici */ } /** Dans l'éclat, on voit un peu mieux qu'à l'œil. */ refleter(dedans: boolean) { const h = this.r.hemi, k = lieuDe(this.n) === 'crypte' ? 9 : 2.2; if (dedans) h.intensity *= k; else h.intensity /= k; }
  airs(): Airs { return this.ascenseur >= 0 && this.ascenseur < 90 ? { tenir: 0.55 } : {}; }
  foyers(): Foyer[] { return []; }
  /** Tours de clé dans la serrure du salon. */ private crans = 0; private cran = 0;
  /** Quelles portes laissent passer. */ private ouvertes = -1;
  private fait(k: string) { return this.faits.has(k); }
  /** Une seule fois. */ private passe(k: string, si = true) { if (!si || this.faits.has(k)) return false; this.faits.add(k); return true; }
  private o(p: THREE.Vector3, texte: string | (() => string), actif: () => boolean, faire: () => void, portee = 2.1) { this.objets.push({ p, portee, texte: typeof texte === 'string' ? () => texte : texte, actif: () => this.actif && !this.cache && this.soin <= 0 && this.r.joueur.p.distanceToSquared(p) < 16 && actif() && this.atteint(p), faire }); }
  /** Pas de main à travers les murs : rien entre l'œil et le devant de l'objet. */
  private atteint(p: THREE.Vector3) { const c = this.r.cam.position, d = p.clone().sub(c), l = d.length(); return l < 1 || !this.r.couvert(c, p.clone().addScaledVector(d, -0.85 / l)); }
  private son(p: THREE.Vector3, portee: number, nom: string, gain = 1, v = 1, echo = 0.12) { this.r.ici(p, portee, () => this.r.son.acte(nom, gain, v, echo)); }
  private porte(n: string) { return this.d.portes[n]; }
  private poussee = '';
  /** La main, le poids du corps, puis la porte. */
  private pousserPorte(k: string, f: () => void = () => {}) { const { r } = this, J = r.joueur, p = this.porte(k); this.poussee = k; J.geste = 0.95; J.arme.pousser(); J.attirer(p.g.position.clone().setY(J.p.y + 1.45), 1.1, 0.8, false); r.plusTard(0.42, () => { p.vite = 0.62; this.ouvrir(k); this.poussee = ''; f(); }); }
  private ouvrir(n: string, k = 1, bruit = 'porte', v = 1) { const p = this.porte(n); if (p.but === k) return; p.but = k; if (bruit) this.son(p.g.position.clone().setY(this.r.joueur.p.y + 1), 26, bruit, bruit === 'porte' ? 0.6 : 0.9, v); }
  private claquer(n: string) { const p = this.porte(n); p.vite = 5; p.but = 0; this.son(p.g.position.clone().setY(this.r.joueur.p.y + 1), 34, 'claque', 1); this.r.joueur.secousse = Math.max(this.r.joueur.secousse, 0.35); this.r.plusTard(0.6, () => { p.vite = 0.7; }); }
  private jet(p: THREE.Vector3, n: number, couleur: string, o: Partial<Jet> = {}) { this.r.part.jet(p, { n, couleur, taille: 0.08, vie: 1.2, vitesse: 2.4, etale: 0.8, poids: 5, ...o }); }

  // ---------------------------------------------------------------- ce qu'on ramasse, ce qu'on ouvre
  private semer() {
    const { r, d } = this, R = d.repere, J = r.joueur, S = () => this.sac;
    this.o(R.pile, 'Prendre la pile', () => !this.fait('pile'), () => { this.faits.add('pile'); S().pile = 1; S().aLampe = true; r.son.acte('allume', 0.4, 1.6); r.dire('Une pile. Sans elle, la lampe est morte.', 4); });
    this.o(R.caisse0, 'Fouiller la caisse', () => !this.fait('caisse0'), () => { this.faits.add('caisse0'); this.trouver('pansement', 1); });
    this.o(R.eclat, 'Prendre l’éclat de ciel', () => !S().miroir && this.fait('soigne'), () => this.prendreEclat(), 2.4);
    for (const [k, l] of Object.entries(d.feux)) this.o(l.p.clone().add(V(0, -0.5, 0)), 'Allumer le feu', () => !l.on, () => this.allumer(k), 2.3);
    this.o(R.mauser, 'Prendre l’arme', () => !this.fait('c96'), () => { this.faits.add('c96'); this.mauser.visible = false; S().arme = 'c96'; S().balles = 2; S().poche = 8; this.armer(); r.son.mecanique('manche'); this.son(R.mauser, 20, 'corde', 0.7); J.arme.jouer('sortie'); r.dire('Il l’a gardée pour toi.', 4); }, 2.6);
    const ouvre = (k: string, t: string, si: () => boolean, f: () => void = () => {}) => { const p = this.porte(k); this.o(p.g.position.clone().add(V(0, 1.15, 0)), t, () => p.but === 0 && this.poussee !== k && si(), () => this.pousserPorte(k, f), 2); };
    ouvre('abri', 'Ouvrir', () => this.fait('couru')); ouvre('escalier', 'Ouvrir', () => d.feux.abri.on && S().miroir); ouvre('ferme', 'Ouvrir', () => this.fait('cadenas') && !this.fait('maison')); ouvre('cuisine', 'Ouvrir', () => true); ouvre('repas', 'Ouvrir', () => true); ouvre('reduit', 'Ouvrir', () => true); ouvre('sacristie', 'Ouvrir', () => true); ouvre('eglise', 'Ouvrir', () => d.feux.cour.on);
    const salon = this.porte('salon').g.position.clone().add(V(0, 1.15, 0)); this.o(salon, () => (S().cle ? 'Tourner la clé' : 'C’est fermé à clé'), () => this.porte('salon').but === 0 && !this.fait('salon'), () => { if (!S().cle) { r.son.clic(); this.guide.but('Trouve la clé du salon.'); this.faits.add('ferme?'); this.guide.montrer('cle', R.cle, 'La clé'); return; } if (r.temps() < this.cran) return; this.cran = r.temps() + 0.75; r.son.mecanique('sec'); J.secousse = Math.max(J.secousse, 0.12); if (++this.crans < 4) { if (this.crans === 1) r.dire('La serrure est grippée. Encore.', 2.5); return; } this.pousserPorte('salon'); });
    this.o(this.porte('sortie').g.position.clone().add(V(0, 1.2, 0)), 'Ouvrir', () => this.porte('sortie').but === 0 && this.fait('salon') && !this.fait('coups'), () => { this.faits.add('coups'); this.commencerCache(); }, 2.2);
    this.o(R.cle, 'Prendre la clé', () => !S().cle, () => this.prendreCle(), 2.4);
    this.o(R.fouille1, 'Fouiller', () => !this.fait('f1'), () => { this.faits.add('f1'); this.trouver('balles', 4); }); this.o(R.fouille2, 'Fouiller la caisse', () => !this.fait('f2'), () => { this.faits.add('f2'); this.trouver('pansement', 1); }); this.o(R.fouille5, 'Fouiller la caisse', () => !this.fait('f5'), () => { this.faits.add('f5'); this.trouver('pile', 1); });
    this.o(R.fouille3, 'Fouiller l’armoire', () => !this.fait('f3'), () => { this.faits.add('f3'); this.trouver('balles', 5); }); this.o(R.fouille4, 'Fouiller le tombeau', () => !this.fait('f4'), () => { this.faits.add('f4'); this.trouver('balles', 5); this.trouver('pansement', 1, false); }); this.o(R.fouille6, 'Fouiller la caisse', () => !this.fait('f6'), () => { this.faits.add('f6'); this.trouver('pansement', 2); });
    this.o(R.manivelle, 'Prendre la manivelle', () => !S().manivelle, () => this.prendreManivelle(), 2.4);
    this.o(R.treuil, () => (S().manivelle ? 'Maintenir : tourner le treuil' : 'Il manque la manivelle'), () => this.treuil < 1, () => { if (!S().manivelle) { r.son.clic(); this.faits.add('treuil?'); this.guide.but('Trouve la manivelle du treuil.<small>Dans la sacristie.</small>'); this.guide.montrer('manivelle', R.manivelle, 'Manivelle', { loin: 60 }); } }, 2.3);
    this.o(R.ciel, 'Toucher le morceau de ciel', () => !S().pouvoir && this.pouvoirT < 0, () => this.recevoir(), 2.8);
    this.o(R.stg, 'Prendre le StG 44', () => !this.fait('stg'), () => { this.faits.add('stg'); this.stg.visible = false; S().arme = 'stg44'; S().stg = 30; this.armer(); r.son.mecanique('manche'); J.arme.jouer('sortie'); r.dire('Un seul chargeur. Trente balles.', 4); }, 2.6);
    this.o(R.levier, 'Appeler la cage', () => this.ascenseur < 0 && this.fait('stg'), () => { this.ascenseur = 0; this.son(R.levier, 30, 'treuil', 1); }, 2.4);
    // plus une balle : la crosse fera l'affaire, mais on l'entend de loin
    const coups = (p: THREE.Vector3, k: string, si: () => boolean, f: () => void) => { let c = 0; this.o(p, 'Frapper avec la crosse', () => si() && !this.fait(k) && S().arme === 'c96' && J.arme.balles + (J.arme.reserve?.c96 ?? 0) === 0, () => { J.arme.fouetter('revers'); r.plusTard(0.24, () => { r.son.acte('frappe', 0.8); J.secousse = 0.4; this.treize.alerter(J.p); if (++c > 2) { c = 0; f(); } }); }, 2.2); }; coups(R.cadenas, 'cadenas', () => this.fait('c96'), () => this.briserCadenas()); coups(R.cadenas2, 'm_cadenas', () => this.demo, () => this.briserVerrou());
    ouvre('rue1', 'Ouvrir', () => true); ouvre('chambre', 'Ouvrir', () => true); ouvre('evier', 'Ouvrir', () => true);
    { const a = this.porte('arriere'); this.o(a.g.position.clone().add(V(0, 1.15, 0)), () => (S().cle ? 'Tourner la clé' : 'C’est fermé à clé'), () => a.but === 0 && this.poussee !== 'arriere', () => { if (!S().cle) { r.son.clic(); if (this.passe('m_ferme')) { this.guide.but('Trouve la clé.<small>Dans la chambre des enfants.</small>'); this.guide.montrer('boite', R.boite, 'La chambre'); } return; } r.son.mecanique('sec'); this.pousserPorte('arriere'); }, 2.2); this.o(R.boite, 'Prendre la clé', () => !!this.demo && !S().cle, () => { S().cle = true; r.son.mecanique('sec'); this.guide.montrer('boite', null); this.enfants(); }, 2.2); this.o(R.balles2, 'Fouiller', () => !!this.demo && !this.fait('m_b2'), () => { this.faits.add('m_b2'); this.trouver('balles', 4); }); }
    for (const q of d.places) this.o(q.p.clone().add(V(0, 0.9, 0)), 'Se glisser sous le drap', () => this.repos <= 0 && !J.pris, () => this.prendrePlace(q.p, q.a), 2.6);
  }
  private trouver(quoi: 'balles' | 'pansement' | 'pile', n: number, dit = true) {
    const { r } = this, S = this.sac; if (quoi === 'balles') { S.poche += n; r.joueur.arme.reserve = { c96: S.poche, stg44: 0 }; r.son.douille(1.6); if (dit) r.dire(tr('Des balles :') + ' ' + n + '.', 3); } if (quoi === 'pansement') { S.pansements += n; r.son.mecanique('tissu'); if (dit) r.dire(n > 1 ? 'Deux pansements.' : 'Un pansement.', 3); } if (quoi === 'pile') { S.pile = Math.min(1, S.pile + 0.6); r.son.mecanique('sec'); if (dit) r.dire('Une pile de plus.', 3); }
  }
  private armer() { const { r } = this, S = this.sac, a = r.joueur.arme; a.desarmee = !S.arme; if (!S.arme) return; a.forcer(S.arme); a.reserve = { c96: S.poche, stg44: 0 }; a.charger('c96', S.balles); a.charger('stg44', S.stg); a.groupe.traverse((o) => { o.receiveShadow = true; }); }
  private compter() { const S = this.sac, a = this.r.joueur.arme; if (!S.arme) return; S.balles = a.engagees('c96'); S.stg = a.engagees('stg44'); S.poche = a.reserve?.c96 ?? 0; }
  choisir(i: number) { this.changer(i === 0 ? 'c96' : 'stg44'); } tourner() { this.changer(this.sac.arme === 'c96' ? 'stg44' : 'c96'); }
  private changer(n: NomArme) { if (!this.fait('stg') || this.sac.arme === n || this.r.joueur.arme.occupee) return; this.sac.arme = n; this.r.joueur.arme.changer(n); }
  soigner() { const { r } = this, S = this.sac; if (!this.actif || !r.jouable() || this.soin > 0 || this.cache || r.joueur.pris) return; if (!S.pansements) { r.dire('Plus de pansement.', 2); return; } if (r.vie() >= 10) { r.dire('Rien ne saigne.', 2); return; } S.pansements--; this.soin = 2.2; r.joueur.range = true; r.son.mecanique('tissu'); r.plusTard(1.1, () => r.son.mecanique('tissu')); this.faits.add('soigne'); }
  private allumer(k: string) { const { r, d } = this, l = d.feux[k]; l.on = true; if (l.flamme) l.flamme.visible = true; this.son(l.p, 20, 'allume', 0.9); this.jet(l.p.clone(), 16, '#ffb050', { taille: 0.03, vitesse: 1.6, poids: -1.4, eclat: 2 }); if (this.passe('feu1')) { r.dire('Une plaie se bande. La pierre ne craint que le feu.', 5); r.plusTard(5.6, () => r.dire('Si tu tombes, tu te relèveras ici.', 3.5)); } this.garder(k as Reprise); }

  // ---------------------------------------------------------------- se relever
  private garder(q: Reprise) { this.compter(); this.reprise = q; this.memo = { sac: { ...this.sac }, faits: new Set(this.faits), portes: Object.fromEntries(Object.entries(this.d.portes).map(([k, p]) => [k, p.but])), feux: Object.entries(this.d.feux).filter(([, l]) => l.on).map(([k]) => k) }; }
  commencer() {
    const { r } = this; this.demo = false; this.sac = { ...NEUF }; this.faits.clear(); for (const p of Object.values(this.d.portes)) p.poser(0); for (const l of Object.values(this.d.feux)) { l.on = false; if (l.flamme) l.flamme.visible = false; } this.garder('reveil'); this.pierre.vider(); this.reprendre(); r.changer('cine'); r.cine.jouer(this.reveil(), () => { r.paupieres(1); this.treize.vider(); this.replacer(); r.changer('jeu'); r.titre('Low Ruins', 'Arc I. Le sable', 5); this.lecon1(); });
  }
  /** Les monstres remodelés, à juger. */ readonly galerie: Galerie;
  visiter() { const { r } = this; this.sac = { ...NEUF }; this.faits = new Set(['galerie']); this.garder('reveil'); this.reprendre(); this.guide.vider(); r.joueur.replacer(ZA + 60, 9); r.joueur.arme.desarmee = true; r.changer('cine'); this.galerie.ouvrir(); r.paupieres(1); r.cine.jouer([{ duree: 1e9, image: (_k, _s, dt) => this.galerie.image(r.cam, dt) }], () => r.retour()); }
  /** La seconde démo : une rue, un immeuble, un marché. Le même jeu, ailleurs. */ demo = false;
  commencerDemo() {
    const { r } = this; this.sac = { ...NEUF, balles: 10, poche: 4, pansements: 1, pile: 1, aLampe: true, arme: 'c96', miroir: true, pouvoir: true }; this.faits = new Set(['m_demo']); this.demo = true; for (const k of ['rue1', 'chambre', 'evier', 'arriere', 'verrou']) this.porte(k).poser(0); for (const l of Object.values(this.d.feux)) { l.on = false; if (l.flamme) l.flamme.visible = false; }
    this.pierre.vider(); this.armer(); this.garder('rue'); this.reprendre(); const c = r.cam, p0 = V(1.2, 0.95, ZA - 446.9); r.changer('cine');
    r.cine.jouer([
      { duree: 3.2, debut: () => { r.paupieres(0); r.son.couper(); this.son(V(-4, 2, ZA - 470), 90, 'cloche', 0.7, 0.8); }, image: (k) => { r.paupieres(lisse(k, 0.35, 0.8) * 0.7); c.position.copy(p0); c.lookAt(0.55, 1.05, ZA - 448.6); c.rotation.z += 0.16; c.fov = 46; c.updateProjectionMatrix(); } },
      { duree: 5.4, image: (k, s) => { const e = doux(k); r.paupieres(s < 0.2 ? 0 : 1); c.position.copy(p0).add(V(Math.sin(s) * 0.01, e * 0.66, -e * 0.5)); c.lookAt(0.55 + 0.65 * e, 1.1 + 0.5 * e, ZA - 448.6 - e * 8); c.rotation.z += 0.16 * (1 - e); c.fov = 46 + 14 * e; c.updateProjectionMatrix(); } },
    ], () => { r.paupieres(1); this.replacer(); r.changer('jeu'); r.titre('Low Ruins', 'Remastered', 5); r.allumer(); this.butRue(); });
  }
  private butRue() { const G = this.guide; G.but('Remonte la rue.'); G.montrer('m_porte', this.porte('rue1').g.position.clone().add(V(0, 1.4, 0)), 'Une porte ouverte', { loin: 60 }); }
  private butImmeuble() { const G = this.guide; this.chemins.zone(-9, 5, 511, 543); G.montrer('m_porte', null); if (this.sac.cle) { G.but('Sors par le fond du couloir.'); G.montrer('m_arr', this.porte('arriere').g.position.clone().add(V(0, 1.3, 0)), 'La sortie', { loin: 60 }); } else { G.but('Traverse l’immeuble.'); if (this.fait('m_ferme')) G.montrer('boite', this.d.repere.boite, 'La chambre'); } }
  private butMarche() { const G = this.guide; this.chemins.zone(-9.4, 9.4, 541.2, 576); G.montrer('m_arr', null); G.but('Tire sur le verrou, au fond du marché.<small>Le bruit va l’attirer.</small>'); G.montrer('m_ver', this.d.repere.cadenas2, 'Le verrou', { loin: 60 }); this.treize.ronde(lieu(571, 5.8), [[5.8, 566], [2.4, 558], [-2.6, 550.6], [-6.4, 546.6], [-7.2, 555], [-2.8, 563], [2.8, 568.6]].map(([x, n]) => lieu(n, x))); }
  /** Il était dans le couloir depuis le début. */
  private enfants() { const { r } = this, S = this.sereins[0], p = lieu(534, -0.95); this.butImmeuble(); r.son.couper(0.2); r.panne(0.9); r.plusTard(1.1, () => this.son(lieu(526, -1, 1.5), 24, 'claque', 0.8)); r.plusTard(2.2, () => { S.poser(p, r.joueur.p, 'guette'); this.son(S.tete(), 26, 'rale', 1); }); this.faits.add('m_attend'); }
  private briserVerrou() { const { r, d } = this, p = d.repere.cadenas2; this.faits.add('m_cadenas'); d.cadenas2.visible = false; r.son.impact(); this.son(p, 30, 'verre', 0.3, 0.5); this.jet(p, 30, '#ffce8a', { taille: 0.03, vitesse: 5, eclat: 2.2 }); r.plusTard(0.5, () => { this.ouvrir('verrou', 1, 'porte', 0.8); }); this.guide.but('Cours vers la porte !'); this.guide.montrer('m_ver', null); this.guide.montrer('m_out', this.porte('verrou').g.position.clone().add(V(0, 1.4, 0)), 'Dehors', { loin: 60 }); const T = this.treize; if (T.la && T.p.distanceTo(r.joueur.p) > 5) { T.chasser(null, r.joueur.p); T.acharne = true; } }
  private rue(n: number) {
    const { r, d } = this, J = r.joueur, G = this.guide, T = this.treize, S = this.sereins;
    if (n < 512) {
      if (this.passe('m_oeil', n > 456.6)) { J.attirer(V(0, 34, ZA - 600), 4.4, 0.9); this.son(V(4, 3, ZA - 500), 200, 'plainte', 0.7, 0.8); }
      if (this.passe('m_pas', n > 468)) for (const k of [0, 1.1, 2.2]) r.plusTard(k, () => this.son(lieu(454, 0, 1), 60, 'pas13', 0.8)); if (this.passe('m_pose', n > 482)) { T.poser(lieu(463.6, -3.6), J.p); T.yeux(1.2); r.plusTard(0.6, () => this.son(T.p, 70, 'racle', 1)); }
      if (T.etat === 'pose' && this.fait('m_pose')) { const x = T.p.x - J.p.x, z = T.p.z - J.p.z, l = Math.hypot(x, z); if (this.vu < 50 && (x * r.regard.x + z * r.regard.z) / l > 0.86) { this.vu = 99; r.son.acte('frisson', 0.7); r.plusTard(1.2, () => { r.panne(0.5); r.plusTard(0.15, () => T.vider()); }); } }
      if (this.passe('m_rire', n > 497)) this.son(V(-4, 2, ZA - 520), 60, 'rire', 0.6);
    } else if (n < 541) {
      if (this.passe('m_imm', n > 513.2)) { this.claquer('rue1'); T.vider(); this.garder('immeuble'); this.butImmeuble(); r.son.couper(0.5); r.plusTard(3, () => this.son(J.p.clone().add(V(1, 3.2, -4)), 20, 'etage', 1)); }
      if (this.passe('m_chambre', J.p.x < -2.6)) J.attirer(lieu(523.6, -4.2, 1.3), 2.6, 0.7);
      if (this.fait('m_attend') && S[0].etat === 'guette' && J.p.x > -2.5) { S[0].passer('avance'); this.faits.delete('m_attend'); J.attirer(S[0].tete(), 1.6, 1); G.demander({ touches: ['Clic droit', '+', 'Clic gauche'], texte: 'Vise le visage. Il compte double', progres: () => (S[0].masque && S[0].la ? 0 : 1), urgent: true }); }
    } else {
      if (this.passe('m_marche', n > 542.4)) { this.claquer('arriere'); for (const s of S) s.vider(); this.garder('marche'); this.butMarche(); r.son.couper(0.6); J.attirer(lieu(562, 0, 2.2), 3.4, 0.7); r.plusTard(5, () => { if (!this.cache && this.n < 556) this.designer('Il est là. Une bougie veille près d’un drap vide'); }); }
      if (this.passe('m_fin', n > 577.6)) { this.claquer('verrou'); T.vider(); G.vider(); r.son.couper(1.2); const e = this.elle; Object.assign(e, { on: true, v: 0, t: 0 }); e.p.copy(lieu(590.4, 0)); e.but.copy(lieu(592, 0)); this.modele.groupe.rotation.y = 0; J.attirer(V(0, 30, ZA - 760), 5, 1); r.plusTard(5.2, () => this.finDemo()); }
    }
  }
  private finDemo() {
    const { r } = this, c = r.cam, p = c.position.clone(), q = c.quaternion.clone(), e = this.elle; r.changer('fin'); r.son.acte('monte', 0.5); r.cine.jouer([
      { duree: 7, image: (k) => { const b = doux(k); c.position.copy(p).lerp(V(0.7, 1.35, ZA - 588.2), b); c.quaternion.copy(q).slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(c.position, V(-0.1, 1.5 + 1.4 * b, e.p.z - 6), HAUT)), Math.min(1, k * 1.4)); c.fov = 62 - 18 * b; c.updateProjectionMatrix(); if (k > 0.72 && this.passe('m_tourne')) { this.modele.groupe.rotation.y = Math.PI * 0.0; this.modele.tete.rotation.y = 2.4; this.petite.suivre(this.modele); r.son.acte('rire', 0.6, 0.9); } } },
      { duree: 5.5, debut: () => { r.paupieres(0); r.titre('Low Ruins', 'Remastered', 5); }, image: () => r.paupieres(0) },
    ], () => r.retour()); r.changer('cine');
  }
  private replacer() { const { r } = this, [n, x, l] = REPRISES[this.reprise], J = r.joueur; J.replacer(ZA - n, x); J.lacet = l; J.p.y = solActe(x, ZA - n); }
  reprendre() {
    const { r, d } = this, m = this.memo, J = r.joueur, n = REPRISES[this.reprise][0]; this.sac = { ...m.sac }; this.faits = new Set(m.faits); for (const [k, v] of Object.entries(m.portes)) d.portes[k].poser(v); for (const [k, l] of Object.entries(d.feux)) { l.on = m.feux.includes(k); if (l.flamme) l.flamme.visible = l.on; }
    this.quitterPlace(true); this.guide.vider(); this.treize.vider(); for (const s of [...this.sereins, this.reflet_]) s.vider(); this.pierre.vider(Math.min(0.2, this.pierre.k)); this.tenu = null; J.pris = J.range = false; J.lie = false; this.soin = this.trahi = 0; this.crans = 0; this.poussee = ''; r.joueur.geste = 0; d.tournerArmee(false); if (this.fait('cadenas')) d.tournerArmee(true, lieu(127, 0)); this.souffle = 1; this.allure = 1; this.salonT = this.pouvoirT = this.suivi = this.chute = -1; this.refletOn = false; this.ascenseur = -1; this.treuil = this.fait('grille') ? 1 : 0; this.elle.on = false; this.petite.groupe.visible = false; this.crainte = 0; this.lent = 0; this.guets.clear(); this.coupe = null; this.tueur = ''; this.gore.vider(); r.peur.vider(); r.paupieres(1);
    d.cadenas2.visible = !this.fait('m_cadenas'); this.vu = 0; this.mauser.visible = !this.fait('c96'); this.stg.visible = !this.fait('stg'); this.eclat.visible = !this.sac.miroir; this.cle.visible = !this.sac.cle; this.manivelle.visible = !this.sac.manivelle; d.cadenas.visible = !this.fait('cadenas'); d.tourner(this.fait('tetes')); if (n < 311) d.remonterMur(); else { d.casserMur(); d.mur311.t = 3; for (const p of d.mur311.pierres) p.o.visible = false; } for (const c of d.chutes) { const b = this.fait('dansAbri'); c.m.poser(b ? 1 : 0); c.o.bas = b ? -1 : 900; c.o.haut = b ? 2.4 : 901; } for (const l of d.sape) { l.on = !this.fait('dansAbri'); l.f = 1; } d.cage.position.y = 2.4 - 14; d.fosse.bas = 1.4; d.fosse.haut = 5.4; (d.ciel.material as THREE.MeshStandardMaterial).emissiveIntensity = this.sac.pouvoir ? 0.1 : 1.1;
    J.aMiroir = this.sac.miroir; this.armer(); this.replacer(); this.brume.copy(this.but().c); this.dens = this.but().d; this.annoncer();
  }
  /** Au point de reprise, on redit le but. */
  private annoncer() {
    const G = this.guide, R = this.d.repere, k = this.reprise; if (k === 'sape') { G.but('Traverse la galerie.'); this.marche_ = 29; } if (k === 'abri') this.sortirAbri(); if (k === 'front') this.butFront(); if (k === 'maison') this.butMaison(); if (k === 'salon') { this.faits.delete('coups'); this.guide.but('Sors par le fond du salon.'); G.montrer('sortie', this.porte('sortie').g.position.clone().add(V(0, 1.4, 0)), 'La sortie'); }
    if (k === 'rue') this.butRue(); if (k === 'immeuble') this.butImmeuble(); if (k === 'marche') this.butMarche();
    if (k === 'cour') this.butEglise(); if (k === 'eglise') { this.zoneEglise(); if (this.sac.manivelle) this.lacherTreize(); else this.butTreuil(); } if (k === 'crypte') this.zoneCrypte(); if (k === 'pouvoir') this.butCiel(); if (k === 'tempete') { this.guide.but('Marche vers la lumière. Ne t’arrête pas.'); G.montrer('phare', R.phare, 'La lumière', { loin: 200 }); this.poursuivre(); } if (k === 'puits') this.butPuits();
  }
  quitter() {
    const { r } = this, J = r.joueur; this.actif = false; this.quitterPlace(true); this.guide.vider(); this.treize.vider(); for (const s of [...this.sereins, this.reflet_]) s.vider(); J.arme.reserve = null; J.arme.raideur = 1; J.arme.petrifier(0); J.entrave = 1; J.lie = J.range = false; this.allure = 1; J.arme.gantee(null); r.retro.pierre = 0; r.retro.neuf = false; r.son.sobre = false; r.son.couper(0.3); this.habit.groupe.visible = this.petite.groupe.visible = false; this.vetir(false);
  }
  /** Dans cet arc, le soldat porte son nouveau corps. */
  private vetir(oui: boolean) { const h = this.r.cine.heros.groupe; h.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Sprite).isSprite) { let p: THREE.Object3D | null = o; while (p && p !== this.r.cine.arme && p !== this.r.cine.lame && p !== h) p = p.parent; if (p === h) o.layers.set(oui ? 31 : 0); else o.layers.set(oui && p === this.r.cine.arme ? 31 : 0); } }); }
  entrer() { this.actif = true; this.r.son.sobre = true; this.r.retro.neuf = true; this.vetir(true); const d = this.mains ??= mainFP('R'), g = mainFP('L', 'pincee'), m = mainFP('L', 'pincee'); this.r.joueur.arme.gantee({ droite: d.g, gauche: g.g, miroir: m.g, peaux: d.peaux, draps: d.draps }); this.r.joueur.arme.prendreLame(mainFP('L', 'poing').g, couteau()); }
  private mains: MainFP | null = null;

  // ---------------------------------------------------------------- 1. le réveil
  private reveil(): Plan[] {
    const { r, d } = this, T = this.treize, c = r.cam, p0 = V(0, 0.34, ZA + 0.2), regarde = (x: number, y: number, n: number, f: number, k = 0) => { const t = r.temps(); c.position.set(p0.x + Math.sin(t * 1.1) * 0.006, p0.y + k + Math.sin(t * 1.7) * 0.008, p0.z); c.lookAt(x, y, ZA - n); c.rotation.z += 0.16 * (1 - Math.min(1, k)); c.fov = f; c.updateProjectionMatrix(); }; void d;
    return [
      { duree: 3.4, debut: () => { r.paupieres(0); r.son.couper(); r.son.fond('f_dehors', 0.16, 4); T.poser(V(0.12, 0, ZA - 0.95), p0); T.s.torse.rotation.x = 0.62; T.s.tete.rotation.set(0.42, 0.1, 0.22); T.s.epaules[0].rotation.set(-1.25, 0, 0.15); T.s.coudes[0].rotation.set(-0.2, 0, 0); T.rafraichir(); }, image: (k, s) => { r.paupieres(0); regarde(0.05, 1.5, 0.95, 62); if (s > 1.6 && this.passe('rev0')) { r.son.acte('masque', 0.55, 0.9); } } },
      { duree: 4.2, texte: '…', image: (k, s) => { r.paupieres(s < 1.6 ? 0.5 * lisse(s, 0, 1.3) : s < 2 ? 0.5 : s < 2.25 ? 0 : 0.95 * lisse(s, 2.4, 3)); regarde(0.05, 1.68, 0.95, 66 - k * 8); r.hemi.intensity = 2.1; T.yeux(s > 2.3 && s < 4 ? 1.6 : 0.2); } },
      { duree: 0.5, image: () => { r.paupieres(0); T.vider(); } },
      { duree: 3.2, debut: () => { r.son.acte('tourne', 0.35, 0.8); }, image: (k, s) => { r.paupieres(lisse(s, 0.2, 1.1)); regarde(0.05 - k * 0.4, 1.7 + k * 0.6, 1.2 + k * 3, 58 + k * 6); } },
      { duree: 3, image: (k) => { const e = doux(k); r.paupieres(1); regarde(0, 1.9 - e * 0.3, 4 + e * 6, 64 + e * 6, e * 1.28); } },
    ];
  }
  private lecon1() {
    const { r } = this, J = r.joueur, G = this.guide, R = this.d.repere; J.lie = true; this.regards = 0; this.lacet0 = J.lacet; this.pas_ = 0; G.but('Avance dans la tranchée.');
    G.demander({ touches: ['Souris'], texte: 'Regarde autour de toi', progres: () => this.regards / 2.4, fini: () => { J.lie = false; } }, { touches: ['marche'], texte: 'Marche', progres: () => this.pas_ / 3.5 });
    void R;
  }
  // ---------------------------------------------------------------- 2. l'abri
  private sortirAbri() { const G = this.guide, R = this.d.repere; if (!this.d.feux.abri.on) return; G.but('Sors de l’abri.'); G.montrer('sort', this.porte('escalier').g.position.clone().add(V(0, 1.4, 0)), 'La sortie'); void R; }
  private prendreEclat() {
    const { r } = this, J = r.joueur, G = this.guide; this.sac.miroir = J.aMiroir = true; this.eclat.visible = false; r.son.acte('eclat', 0.6); G.montrer('eclat', null); const p = J.p.clone().addScaledVector(r.regard, -1.45); p.z = Math.max(ZA - 62, Math.min(ZA - 54, p.z)); p.x = Math.max(-5.6, Math.min(1.8, p.x)); this.treize.poser(p, J.p, true); this.vu = 0; r.son.couper(0.4);
    G.demander({ touches: ['E'], texte: 'Maintiens : l’éclat montre ce qui est derrière toi', progres: () => this.vu / 0.9 }); r.plusTard(1.4, () => this.son(p.clone().setY(1.6), 12, 'masque', 0.8, 0.9));
  }
  // ---------------------------------------------------------------- 3. le front
  private butFront() { const G = this.guide, R = this.d.repere; if (!this.fait('c96')) { G.but('Suis les planches jusqu’à la ferme.'); G.montrer('arme', R.mauser, 'Une arme', { loin: 32 }); } else this.butCadenas(); this.suivi = 0; this.suiviVu = 0; }
  private butCadenas() { const G = this.guide, R = this.d.repere; G.montrer('arme', null); if (this.fait('cadenas')) { G.but('Entre dans la ferme.'); return; } G.but('Ouvre la porte de la ferme.'); G.montrer('cadenas', R.cadenas, 'Le cadenas', { loin: 45 }); }
  // ---------------------------------------------------------------- 4. la maison
  private butMaison() { this.guide.montrer('cadenas', null); this.guide.but('Traverse la maison.'); this.chemins.zone(-8, 8, 135, 176); }
  private prendreCle() {
    const { r, d } = this, G = this.guide; this.sac.cle = true; this.cle.visible = false; r.son.mecanique('sec'); G.montrer('cle', null); r.son.couper(0.2); r.panne(0.7); r.plusTard(0.35, () => { d.tourner(true); this.faits.add('tetes'); }); r.plusTard(0.9, () => { r.son.acte('frisson', 0.7); r.peur.choc(0.25); }); r.plusTard(4.5, () => this.son(r.joueur.p.clone().add(V(-3, 3, -2)), 20, 'etage', 1)); r.plusTard(7.2, () => { G.but('Retourne au salon.'); G.montrer('salon', this.porte('salon').g.position.clone().add(V(0, 1.4, 0)), 'Le salon'); });
    this.faits.add('visite?');
  }
  /** Le premier : il est dans l'entrée, entre toi et dehors. */
  private premierSerein() { const { r } = this, S = this.sereins[0], p = lieu(139.4, 0.2); S.poser(p, r.joueur.p, 'guette'); r.son.couper(0.1); r.plusTard(1.1, () => r.joueur.attirer(p.clone().setY(p.y + 1.7), 2, 1)); r.plusTard(0.7, () => this.son(p.clone().setY(4), 24, 'rale', 1)); r.plusTard(2.4, () => { if (S.etat === 'guette') { S.passer('avance'); this.guide.demander({ touches: ['Clic droit', '+', 'Clic gauche'], texte: 'Vise le visage. Il compte double', progres: () => (S.masque && S.la ? 0 : 1), urgent: true }); } }); }
  // ---------------------------------------------------------------- 5. le salon : apprendre à faire la statue
  private commencerCache() {
    const { r } = this, G = this.guide, P = this.porte('sortie').g.position.clone().setY(4); this.salonT = 0; r.son.couper(0.05); r.son.mecanique('sec'); G.montrer('sortie', null); G.but(''); this.porte('salon').vite = 5; this.claquer('salon');
    for (const [t, g] of [[1.2, 0.8], [2.3, 0.95], [3.4, 1.1]]) r.plusTard(t, () => { if (this.salonT < 0) return; this.son(P, 40, 'frappe', g); r.joueur.secousse = Math.max(r.joueur.secousse, 0.4 * g); this.jet(P.clone().add(V(0, 0.6, 0.3)), 12, '#8a7a64', { taille: 0.1, poids: 2 }); });
    r.plusTard(1.7, () => this.designer('Il vient. Glisse-toi sous le drap ouvert, près de la bougie'));
  }
  /** Une bougie veille près d'un drap vide : son regard y va tout seul. */
  private designer(texte: string) { const G = this.guide, J = this.r.joueur, l = this.d.places.filter((q) => Math.abs(avance(q.p.z) - this.n) < 26 && q.p.distanceTo(this.treize.la ? this.treize.p : V(1e4)) > 3.5).sort((a, b) => a.p.distanceTo(J.p) - b.p.distanceTo(J.p)), q = l[0]; if (q) { J.attirer(q.p.clone().add(V(0, 1.1, 0)), this.passe('bougie1') ? 2.6 : 1.3, 1.1); this.son(q.p.clone().setY(q.p.y + 1), 18, 'drap', 1); } G.taire(); G.demander({ touches: ['agir'], texte, progres: () => (this.cache ? 1 : 0), urgent: true }, { touches: ['Espace'], texte: 'Maintiens : ne respire plus. Ne bouge pas la tête', progres: () => (this.fait('compris') ? 1 : 0), urgent: true }); }
  private effacerPlaces() { this.r.joueur.stress += 0; }
  // ---------------------------------------------------------------- 6. la cour, l'église
  private butEglise() { const G = this.guide; G.montrer('sortie', null); if (!this.d.feux.cour.on) { G.but('Allume le feu.'); G.montrer('feu', this.d.feux.cour.p, 'Le feu'); } else { G.montrer('feu', null); G.but('Suis-la dans l’église.'); G.montrer('eglise', this.porte('eglise').g.position.clone().add(V(0, 1.6, 0)), 'L’église'); } }
  private zoneEglise() { this.chemins.zone(-8.2, 14.2, 186, 226.4); this.r.son.fond('f_nef', 0.4, 4); }
  private butTreuil() { const G = this.guide, R = this.d.repere; G.but('Ouvre la grille, derrière l’autel.'); G.montrer('treuil', R.treuil, 'Le treuil', { loin: 60 }); }
  private prendreManivelle() {
    const { r } = this, G = this.guide; this.sac.manivelle = true; this.manivelle.visible = false; r.son.mecanique('manche'); G.montrer('manivelle', null); G.montrer('treuil', null); r.son.couper(0.3); this.garder('eglise'); r.plusTard(1.6, () => { this.son(V(0, 14, ZA - 200), 90, 'cloche', 1.1); }); r.plusTard(5.2, () => this.lacherTreize());
  }
  private lacherTreize() {
    const { r } = this, G = this.guide, T = this.treize; this.zoneEglise(); if (T.la) return; const e = this.porte('eglise'); e.vite = 4; e.but = 0.55; this.son(lieu(187, 0, 2), 80, 'defonce', 1.2); r.joueur.secousse = 0.6; r.joueur.attirer(lieu(187, 0, 2), 2.2, 0.9); this.jet(lieu(187, 0, 1.5), 50, '#6b5a48', { taille: 0.12, vitesse: 4, dir: V(0, 0.2, -1) });
    T.ronde(lieu(187.5, 0), [[-5.9, 192], [-6.1, 204], [0, 213], [6, 205], [0, 199], [6, 194], [0, 211.5], [-5.8, 216]].map(([x, n]) => lieu(n, x))); G.but('Rejoins le treuil sans qu’il te voie.<small>S’il t’a vu, cours, puis cache-toi.</small>'); G.montrer('treuil', this.d.repere.treuil, 'Le treuil', { loin: 60 });
    G.demander({ touches: ['Ctrl', 'ou', 'L'], texte: 'Baisse-toi et éteins ta lampe : il te voit moins', progres: () => (r.joueur.accroupi || !r.lampe() ? 1 : 0) });
  }
  // ---------------------------------------------------------------- 7. la crypte
  private zoneCrypte() { const G = this.guide; this.chemins.zone(-7, 7, 236, 312); this.treize.vider(); G.montrer('treuil', null); this.effacerPlaces(); G.but('Traverse la crypte.'); }
  private butCiel() { const G = this.guide; this.chemins.zone(-7, 4, 282, 312); if (!this.sac.pouvoir) { G.but('Une impasse.'); G.montrer('ciel', this.d.repere.ciel, 'Un morceau de ciel'); this.r.joueur.attirer(this.d.repere.ciel, 2.6, 0.7); } else { this.pouvoirT = 100; this.attaquer(); } }
  /** Le verre entre dans son bras. Il devance le monde d'un pas. */
  private recevoir() {
    const { r } = this, J = r.joueur, R = this.d.repere, c = r.cam; this.guide.vider(); this.pouvoirT = 0; r.son.couper(0.3); r.changer('cine'); const de = c.position.clone(), q = c.quaternion.clone(), m = this.d.ciel.material as THREE.MeshStandardMaterial, vers = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(de, R.ciel, HAUT));
    r.son.acte('pouvoir', 1); r.cine.jouer([
      { duree: 3.05, image: (k, s) => { c.position.copy(de).lerp(R.ciel, 0.25 * doux(k)); c.quaternion.copy(q).slerp(vers, doux(Math.min(1, k * 2))); c.fov = 70 - 18 * k; c.updateProjectionMatrix(); m.emissiveIntensity = 1.1 + 9 * k * k; r.retro.bug = 0.5 * k; J.secousse = k; c.position.x += (Math.random() - 0.5) * 0.02 * k * k; void s; } },
      { duree: 0.5, debut: () => { r.retro.negatif = 0.3; r.retro.gel = 0.1; m.emissiveIntensity = 0.1; this.jet(R.ciel, 120, '#9db8ff', { taille: 0.06, vitesse: 7, etale: 1, eclat: 2.4, poids: 3 }); }, image: () => { /* blanc */ } },
      { duree: 3.4, texte: 'Le verre est entré. Tu as une seconde d’avance sur le monde.', image: (k) => { c.position.copy(de); c.quaternion.copy(vers).slerp(q, doux(k)); c.fov = 56 + 14 * k; c.updateProjectionMatrix(); } },
    ], () => { this.sac.pouvoir = true; J.lie = false; r.changer('jeu'); this.garder('pouvoir'); this.attaquer(); });
  }
  private attaquer() {
    const { r } = this, T = this.treize; this.pouvoirT = 100; this.chemins.zone(-7, 4, 282, 312); r.dire('', 0.1); r.plusTard(0.8, () => { this.son(lieu(299, -1.8, 1.4), 40, 'pas13', 1); }); r.plusTard(1.6, () => { T.chasser(lieu(300.5, -1.8), r.joueur.p); T.acharne = true; this.guide.but('Il t’a trouvé.'); });
    this.guide.demander({ touches: ['A', 'A', 'ou', 'D', 'D'].map((t) => t), texte: 'Deux appuis rapides sur une direction : tu passes à travers l’instant', progres: () => (this.fait('elan1') ? 1 : 0), urgent: true });
  }
  // ---------------------------------------------------------------- 8. la tempête, le puits
  private poursuivre() { const T = this.treize; this.chemins.zone(-10, 10, 311, 381); this.r.plusTard(2.2, () => { if (this.n < 372 && this.n > 311) { T.chasser(lieu(Math.max(312.5, this.n - 9), -1.6), this.r.joueur.p); T.acharne = true; } }); }
  private butPuits() { const G = this.guide, R = this.d.repere; this.chemins.zone(-14, 14, 378, 412); G.montrer('phare', null); if (!this.fait('stg')) { G.but('Prends l’arme dans la baraque.'); G.montrer('stg', R.stg, 'Une arme'); } else { G.montrer('stg', null); G.but('Appelle la cage.'); G.montrer('levier', R.levier, 'Le levier'); } }
  private descente(): Plan[] {
    const { r, d } = this, c = r.cam, T = this.treize; return [{ duree: 9.5, debut: () => { r.son.acte('treuil', 1); T.poser(lieu(398.05, 0.1), V(0, 0, ZA - 400)); T.yeux(2.8); T.s.torse.rotation.x = 0.55; T.s.tete.rotation.x = 0.35; T.rafraichir(); }, image: (k, s) => { const y = 2.4 - s * 1.25 - s * s * 0.05; d.cage.position.y = y; c.position.set(0.1 + Math.sin(s * 9) * 0.006, y + 1.6, ZA - 400.6); c.lookAt(0.1, 2.4 + 1.55 - k * 0.7, ZA - 398.3); c.rotation.z += Math.sin(s * 5) * 0.004; c.fov = 66 - k * 14; c.updateProjectionMatrix(); r.paupieres(1 - lisse(s, 8, 9.3)); if (s > 3 && this.passe('dern1')) r.son.acte('masque', 0.7, 0.85); if (s > 5.4 && this.passe('dern2')) this.son(V(0, y - 4, ZA - 400), 30, 'rire', 0.5, 0.9); } }];
  }

  // ---------------------------------------------------------------- faire la statue
  private prendrePlace(p: THREE.Vector3, a: number) { const { r } = this, J = r.joueur; this.cache = { p: p.clone(), f: p.clone().add(V(Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3)), t: 0, lacet: 0, geste: 0 }; const q = this.d.places.find((x) => x.p.distanceToSquared(p) < 0.01); if (q) q.o.visible = false; J.abord = p.clone().add(V(0, 0.05, 0)).add(V(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12)); J.range = true; J.accroupi = false; J.touches.clear(); J.lacet = this.cache.lacet = a + Math.PI; J.tangage = 0; r.couperLampe(); r.son.acte('drap', 0.9); this.souffle = 1; this.trahi = 0; }
  private quitterPlace(sec = false) { if (!this.cache) return; const J = this.r.joueur; J.p.copy(this.cache.f); this.cache = null; for (const q of this.d.places) q.o.visible = true; J.abord = null; J.range = false; this.repos = 0.8; if (!sec) this.r.son.acte('drap', 0.7); }
  /** Frapper de si près, c'est toucher la pierre. */
  cogner() { this.pierre.ajouter(0.08); }

  // ---------------------------------------------------------------- ce que font les monstres
  private brancher() {
    const { r } = this, T = this.treize, J = r.joueur; this.pierre.surSeuil = (n) => { if (!this.actif) return; r.son.acte('tourne', 0.8, 1.3); J.secousse = Math.max(J.secousse, 0.4); if (n === 3) { this.tueur = 'pierre'; r.mourir(); return; } if (this.passe('seuil' + n)) r.dire(n === 1 ? 'La peur te change en pierre. Trouve un feu.' : 'Ta jambe ne plie plus. Trouve un feu.', 4.5); };
    T.ev = {
      pas: (d, court) => { this.son(T.p, 48, 'pas13', court ? 1.15 : 0.95, court ? 1.15 : 1); J.secousse = Math.max(J.secousse, (court ? 0.46 : 0.36) * Math.max(0, 1 - d / 12)); this.jet(T.p, 5, '#a79c88', { taille: 0.07, vitesse: 0.8, poids: 1.2 }); }, vu: () => { r.son.acte('coup', 0.7); this.son(T.p.clone().setY(T.p.y + 1.8), 40, 'rage', 1.1); r.peur.choc(0.3); if (this.fait('salon') && lieuDe(this.n) === 'eglise') { this.guide.taire(); this.designer('Il t’a vu. Cours vers une bougie, et glisse-toi sous le drap'); } },
      perd: () => { this.effacerPlaces(); },
      arme: () => { this.son(T.p.clone().setY(T.p.y + 1.5), 16, 'fers', 0.4, 1.35); T.yeux(7); r.plusTard(0.22, () => { if (T.la) T.yeux(3); }); this.apprendre(); },
      rate: () => { this.son(T.p, 26, 'frappe', 1.1); J.secousse = Math.max(J.secousse, 0.55); this.jet(T.p.clone().add(V(Math.sin(T.cap) * 0.9, 0.9, Math.cos(T.cap) * 0.9)), 26, '#8a8478', { taille: 0.08, vitesse: 3.2 }); },
      cogne: (fort) => { this.son(T.p.clone().setY(T.p.y + 1.4), 44, 'frappe', fort ? 1.3 : 1); if (fort) this.son(T.p, 44, 'eboule', 0.4, 1.7); const d = T.p.distanceTo(J.p); J.secousse = Math.max(J.secousse, (fort ? 1 : 0.6) * Math.max(0, 1 - d / 9)); this.jet(T.p.clone().add(V(Math.sin(T.cap) * 0.95, 1.5, Math.cos(T.cap) * 0.95)), fort ? 44 : 22, '#8a8478', { taille: 0.09, vitesse: 3.4 }); if (this.cache && d < 2.6) { r.retro.negatif = 0.03; r.peur.choc(0.25); } },
      saisie: () => { this.quitterPlace(true); this.guide.taire(); this.lent = 0; this.tueur = 'clone'; const maison = lieuDe(this.n) === 'maison'; if (maison || r.mortel(TREIZE.degats)) { r.mourir(maison ? 'Il t’a trouvé. Cache-toi avant qu’il entre.' : ''); return; } this.prises.saisieT(() => { r.blesser(TREIZE.degats, 0, 0); this.pierre.ajouter(0.12); this.tueur = ''; if (this.fait('elan1') && this.passe('dit_saisi')) r.plusTard(0.6, () => this.guide.demander({ touches: ['F'], texte: 'Pare : la lame, quand son coup part', progres: () => (this.fait('pare') ? 1 : 0) })); }); },
      touche: (p) => { r.son.impact(); this.jet(p, 22, '#c3c1b8', { vitesse: 3.4, poids: 8 }); this.gore.gicler(p, r.regard.clone().multiplyScalar(-0.5).setY(0.3), 9, 0.7); if (this.passe('ebreche')) r.dire('Les balles l’ébrèchent. Trois d’affilée l’arrêtent un instant.', 5); }, tombe: () => { this.son(T.p, 40, 'eboule', 0.6, 1.2); J.secousse = Math.max(J.secousse, 0.4); },
      penche: () => { r.plusTard(1.2, () => { if (T.etat === 'inspecte') { r.son.acte('drap', 0.8, 0.8); J.secousse = Math.max(J.secousse, 0.22); } }); this.son(T.p.clone().setY(T.p.y + 1.7), 12, 'masque', 1, 0.95); r.plusTard(1.9, () => { if (T.etat === 'inspecte') this.son(T.p.clone().setY(T.p.y + 1.7), 12, 'tourne', 0.7); }); r.plusTard(3.4, () => { if (T.etat === 'inspecte') this.son(T.p.clone().setY(T.p.y + 1.7), 12, 'masque', 1, 0.85); }); },
      repart: () => { this.faits.add('compris'); if (this.salonT >= 0) { this.salonT = 200; this.ouvrir('salon', 1, 'porte'); T.marcher(null, lieu(158.4, 0), TREIZE.ronde, () => T.marcher(null, lieu(143, 0), TREIZE.ronde, () => { T.vider(); this.claquer('salon'); this.finSalon(); })); } else if (this.passe('compte')) r.dire('Il a compté les statues. Il ne sait pas compter les vivants.', 5); },
    };
    for (const S of this.sereins) S.ev = { rale: () => this.son(S.tete(), 26, 'rale', 0.9), cri: () => { this.son(S.tete(), 60, 'cri', 1); r.peur.choc(0.2); }, main: () => this.son(S.p, 18, 'main', 0.5), frappe: () => r.son.fend(), brise: (p) => { this.son(p, 40, 'verre', 0.5, 0.6); this.gore.eclater(p, r.regard.clone().setY(0.6), 40, '#a39d8f', 0.032); this.gore.gicler(p, r.regard.clone().setY(0.5), 20, 0.9); }, blesse: (p) => { this.gore.gicler(p, r.regard.clone().setY(0.35), 22, 0.95); this.son(p, 30, 'chair', 0.8, 0.9); }, meurt: () => { this.son(S.tete(), 50, 'meurt', 1); } };
  }
  private finSalon() { const { r } = this, G = this.guide; this.salonT = 300; const p = this.porte('sortie'); p.but = 1; G.but('Sors.'); G.montrer('sortie', p.g.position.clone().add(V(0, 1.4, 0)), 'La sortie'); r.dire('Il compte les statues. Il en manque toujours une.', 5); }
  /** Une balle : le poursuivant, un Serein, le cadenas, ou rien. */
  touche13(o: THREE.Vector3, d: THREE.Vector3, max: number, degats = 1) {
    let m = this.treize.viser(o, d, max), S: Serein | null = null; for (const q of this.sereins) { const l = q.viser(o, d, max); if (l >= 0 && (m < 0 || l < m)) { m = l; S = q; } } const c = this.d.repere.cadenas; if (!this.fait('cadenas') && this.fait('c96')) { const v = c.clone().sub(o), l = v.dot(d); if (l > 0 && l < 40 && v.lengthSq() - l * l < 0.05) { this.briserCadenas(); return true; } }
    const c2 = this.d.repere.cadenas2; if (this.demo && this.n > 541 && !this.fait('m_cadenas')) { const v = c2.clone().sub(o), l = v.dot(d); if (l > 0 && l < 30 && v.lengthSq() - l * l < 0.06) { this.briserVerrou(); return true; } }
    if (m < 0) return false; const p = o.clone().addScaledVector(d, m); if (S) { S.toucher(p, degats, d); } else this.treize.toucher(p, degats); return true;
  }
  private briserCadenas() { const { r, d } = this, p = d.repere.cadenas; this.faits.add('cadenas'); d.cadenas.visible = false; r.son.impact(); this.son(p, 30, 'verre', 0.3, 0.5); this.jet(p, 30, '#ffce8a', { taille: 0.03, vitesse: 5, eclat: 2.2 }); this.jet(p, 20, '#8a7a64'); this.guide.montrer('cadenas', null); this.guide.but('Entre dans la ferme.'); this.guide.montrer('ferme', this.porte('ferme').g.position.clone().add(V(0, 1.3, 0)), 'Entrer'); r.plusTard(1.3, () => { r.panne(1.5); this.son(lieu(this.n - 8, -4, 1), 60, 'tourne', 1, 0.8); }); r.plusTard(1.55, () => this.son(lieu(this.n - 14, 6, 1), 60, 'tourne', 1, 0.65)); r.plusTard(1.8, () => { d.tournerArmee(true, r.joueur.p); this.son(lieu(this.n - 5, 2, 1), 60, 'eboule', 0.5, 1.4); }); r.plusTard(3.2, () => { if (this.n < 134.6) { r.joueur.attirer(lieu(this.n - 14, 2.5, 1.5), 3, 1.3); r.son.acte('frisson', 0.7); } }); r.plusTard(6.4, () => { r.dire('Ils te regardent.', 3.5); this.son(lieu(96, -16, 3), 90, 'plainte', 0.9); }); this.vu = -1; }
  tirer(o: THREE.Vector3, d: THREE.Vector3, max: number) { void o; void d; void max; if (this.treize.etat === 'ronde') this.treize.alerter(this.r.joueur.p); }
  /** F, la lame. Au moment où le coup part, il le pare et entre dedans ; sinon, ce n'est qu'une entaille. */
  lamer() {
    const { r } = this, J = r.joueur, T = this.treize; if (!this.actif || !r.jouable() || this.cache || this.soin > 0 || J.pris || J.range || this.reposLame > 0) return; const devant = (p: THREE.Vector3, k = 0.25) => { const x = p.x - J.p.x, z = p.z - J.p.z, d = Math.hypot(x, z) || 1; return (x * r.regard.x + z * r.regard.z) / d > k ? d : 99; };
    const cran = () => { r.peur.defouler(1); this.pierre.vider(Math.max(0, this.pierre.k - 0.1)); this.faits.add('pare'); this.reposLame = 0.5; this.lent = 0; };
    if (T.parable && devant(T.p) < 3) { const fort = ++T.pares >= 2; this.guide.taire(); this.prises.clash(fort, (creve) => { T.sonner(creve ? 8.5 : fort ? 6 : 4.2); T.poursuite = 0; if (creve) T.pares = 0; cran(); if (this.passe('dit_pare13')) r.plusTard(0.8, () => r.dire('Tu ne le tueras pas. Mais il sait que tu mords.', 4)); }); return; }
    for (const S of this.sereins) if (S.la && S.parable && devant(S.p) < 3) { S.entailles++; S.pv -= 2; this.guide.taire(); this.guets.delete(S); if (S.entailles >= 2 || S.pv <= 0) { S.ev.meurt(); this.prises.tueS(S); } else this.prises.pareS(S); cran(); return; }
    this.reposLame = 0.72; J.arme.tailler(); r.son.fend(); J.secousse = Math.max(J.secousse, 0.16);
    r.plusTard(0.17, () => { for (const S of this.sereins) if (S.dangereux && devant(S.p, 0.45) < 2.1) { const p = S.tete().setY(S.p.y + 1.35), d = r.regard.clone(); r.son.acte('chair', 1); this.gore.gicler(p, d.clone().setY(0.4), 26, 0.9); S.toucher(p, 1, d); J.secousse = Math.max(J.secousse, 0.4); return; } if (T.la && T.etat !== 'pose' && devant(T.p, 0.45) < 2.1) { r.son.acte('fers', 0.8, 1.1); this.jet(T.p.clone().setY(T.p.y + 1.4), 20, '#ffce8a', { taille: 0.012, vie: 0.3, vitesse: 3, etale: 1, poids: 7, eclat: 3 }); } });
  }
  /** Les deux premières fois, le temps s'étire quand le coup part. */
  private apprendre() { if (this.fait('pare') || this.lecons >= 2 || (this.pouvoirT >= 100 && !this.fait('elan1'))) return; this.lecons++; this.lent = 1.7; this.guide.taire(); this.guide.demander({ touches: ['F'], texte: 'Maintenant ! La lame, quand son coup part', progres: () => (this.fait('pare') ? 1 : 0), urgent: true }); }
  /** Une poursuite qui dure n'effraie plus. Alors il disparaît ; et il revient de tout près. */
  private guetter(dt: number) {
    const { r } = this, J = r.joueur, T = this.treize; for (const S of this.sereins) {
      let q = this.guets.get(S); if (!S.la) { if (q) this.guets.delete(S); continue; } if (!q) this.guets.set(S, q = { t: 0, n: 0, a: 0, dit: false }); if (S.parable) { if (!q.dit) { q.dit = true; this.apprendre(); } } else q.dit = false;
      if (S.etat === 'dissipe') {
        const a = q.a; q.a -= dt; if (a > 1.1 && q.a <= 1.1) this.son(J.p.clone().addScaledVector(r.regard, q.n % 2 ? -1.1 : 2).setY(J.p.y + 1.6), 7, 'souffle', 1.2); if (q.a > 0) continue; const oeil = J.p.clone().setY(J.p.y + 1.6), a0 = Math.atan2(r.regard.x, r.regard.z) + (q.n % 2 ? Math.PI : 0); let ou: THREE.Vector3 | null = null;
        for (let k = 0; k < 50 && !ou; k++) { const w = a0 + (Math.random() - 0.5) * (0.7 + k * 0.05), d = (q.n % 2 ? 2.1 : 2.9) + Math.random() * 1.2, p = V(J.p.x + Math.sin(w) * d, 0, J.p.z + Math.cos(w) * d); p.y = solActe(p.x, p.z); if (Math.abs(p.y - J.p.y) < 0.8 && this.chemins.praticable(p) && !r.couvert(oeil, p.clone().setY(p.y + 1.4))) ou = p; }
        if (!ou) { q.a = 0.5; continue; } q.n++; q.t = 0; S.surgir(ou, J.p); r.panne(0.14); r.son.acte('coup', 0.9); r.peur.choc(0.3); r.plusTard(0.42, () => { if (S.etat === 'guette') { S.passer('fonce'); S.ev.cri(); } }); continue;
      }
      if (!S.poursuit) continue; q.t += dt * (J.vitesse > 2.4 ? 1.5 : 1); if (S.etat === 'avance' && q.t > Math.max(4, 8.5 - q.n * 1.8) && S.p.distanceTo(J.p) > 2.8 && this.ascenseur < 0) { S.disparaitre(); q.a = 2.3 + Math.random() * 1.6; r.panne(0.55); r.son.couper(0.06); }
    }
    // lui aussi sait couper la route : il se fige parmi les statues, là où l'on va passer
    if (T.etat === 'chasse' && !T.acharne && T.poursuite > 11 && T.p.distanceTo(J.p) > 4.2 && T.points.length) { T.vider(); this.coupe = { t: 1.7, fin: 17 }; r.panne(0.5); r.son.couper(0.06); }
    const c = this.coupe; if (c) { c.t -= dt; if (!T.la && c.t < 0) { const oeil = J.p.clone().setY(J.p.y + 1.6), l = T.points.filter((p) => { const d = p.distanceTo(J.p); return d > 4.5 && d < 18 && (r.couvert(oeil, p.clone().setY(p.y + 1.6)) || (p.x - J.p.x) * r.regard.x + (p.z - J.p.z) * r.regard.z < 0); }).sort((a, b) => a.distanceTo(J.p) - b.distanceTo(J.p)); if (l.length) { T.tapir(l[0], J.p); this.son(l[0].clone().setY(l[0].y + 1.7), 14, 'masque', 0.8); } else c.t = 0.4; } else if (T.la) { if (!T.tapi) this.coupe = null; else if ((c.fin -= dt) < 0) { this.coupe = null; T.ronde(T.p.clone(), T.points); } } }
  }
  /** Une mort se regarde jusqu'au bout. */
  agonie(mot: string, fin: () => void) {
    const { r } = this, q = this.tueur, T = this.treize, f = () => { r.paupieres(0); r.dire(mot || (q === 'pierre' ? 'La pierre te gagne.' : q === 'terre' ? 'La terre se referme.' : q === 'serein' ? 'Ton visage lui va bien.' : 'Il n’y a plus que lui.'), 2.6); fin(); }; this.quitterPlace(true); this.guide.vider(); this.tueur = ''; this.lent = 0; this.soin = 0;
    if (q === 'clone' && T.la) this.prises.mortT(f); else if (q === 'serein') { const S = this.bourreau ?? this.sereins[0]; if (!S.la) S.poser(r.joueur.p.clone().addScaledVector(r.regard, 1.4), r.joueur.p); this.prises.mortS(S, f); } else if (q === 'terre') this.prises.mortTerre(f); else this.prises.mortPierre(f);
  }
  /** Un Serein l'a touché. */
  private mordu(S: Serein, m: number, fin: () => void = () => {}) { const { r } = this; this.bourreau = S; this.tueur = 'serein'; this.guide.taire(); if (r.mortel(m)) { r.mourir(); return; } this.prises.saisieS(S, () => { r.blesser(m, 0, 0); this.pierre.ajouter(0.1); this.tueur = ''; const q = this.guets.get(S); if (q) q.t = 0; fin(); }); }
  marcherSur(course: boolean, bas: boolean) { const { r } = this, J = r.joueur, m = matiereSol(J.p.x, this.n); if (m === 'sable') { r.son.sable = true; r.son.pas(course, bas ? 0.4 : 1); r.son.sable = false; } else r.son.acte('pas_' + m, (course ? 0.62 : 0.34) * (bas ? 0.4 : 1), 0.94 + Math.random() * 0.12, this.clos ? 0.1 : 0.03); if (m === 'sable' || m === 'terre') this.d.marquer(J.p.x, J.p.z, J.lacet); }
  /** L'élan : après le pouvoir seulement. */
  elancer() { const { r } = this; r.son.acte('elan', 0.9); r.retro.bug = Math.max(r.retro.bug, 0.25); this.faits.add('elan1'); this.jet(r.joueur.p.clone().add(V(0, 1, 0)), 26, '#9db8ff', { taille: 0.04, vitesse: 1.6, etale: 1, poids: 0.4, eclat: 2 }); }

  // ---------------------------------------------------------------- la lumière et l'air de chaque lieu
  private but() {
    const n = this.n, l = lieuDe(n); if (this.galerie.ouverte) return { c: CLOS, d: 0.03, h: 0.26, x: 1.3 }; return { tranchee: { c: NUIT, d: n > 16 && n < 30 ? 0.05 : 0.026, h: n > 16.5 && n < 29.5 ? 0.12 : 0.55, x: 1.2 }, rue: { c: PLUIE, d: 0.03, h: 0.62, x: 1.2 }, immeuble: { c: CLOS, d: 0.024, h: 0.14, x: 1.3 }, marche: { c: PLUIE, d: n > 576 ? 0.006 : 0.028, h: n > 576 ? 0.9 : 0.42, x: 1.25 }, abri: { c: CLOS, d: 0.03, h: 0.17, x: 1.25 }, escalier: { c: NUIT, d: 0.02, h: 0.3, x: 1.2 }, front: { c: FRONT, d: 0.0125, h: 0.72, x: 1.15 }, maison: { c: CLOS, d: 0.024, h: n > 157 ? 0.42 : 0.15, x: 1.35 }, cour: { c: NUIT, d: 0.03, h: 0.75, x: 1.3 }, eglise: { c: CLOS, d: 0.017, h: 0.36, x: 1.35 }, descente: { c: CLOS, d: 0.04, h: 0.1, x: 1.25 }, crypte: { c: CLOS, d: 0.045, h: 0.11, x: 1.3 }, sortie: { c: TEMPETE, d: 0.05, h: 0.5, x: 1.15 }, tempete: { c: TEMPETE, d: 0.052, h: 0.85, x: 1.1 }, puits: { c: TEMPETE, d: 0.034, h: 0.75, x: 1.12 } }[l];
  }
  private ambiance(dt: number, t: number) {
    const { r } = this, b = this.but(), k = Math.min(1, dt * 1.1), f = r.scene.fog as THREE.FogExp2, l = lieuDe(this.n); this.brume.lerp(b.c, k); this.dens += (b.d - this.dens) * k; f.color.copy(this.brume); f.density = this.dens; r.hemi.color.set('#6f86c4'); r.hemi.groundColor.set('#2c2622'); r.hemi.intensity += (b.h - r.hemi.intensity) * k; r.soleil.color.set('#b9caff'); const q = l === 'tempete' || l === 'puits' || l === 'sortie' ? 1.1 : l === 'crypte' || l === 'descente' || l === 'abri' || l === 'immeuble' || (l === 'maison' && this.n < 155) ? 0 : l === 'eglise' ? 2.5 : l === 'rue' ? 2.4 : l === 'marche' ? 2.8 : 3.4; r.soleil.intensity += (q - r.soleil.intensity) * Math.min(1, dt * 2.2); const A = r.retro.acte; A.expo += (b.x - A.expo) * k; A.faisceau += ((r.lampe() ? 1 : 0) - A.faisceau) * Math.min(1, dt * 9); A.gris += ((l === 'tempete' ? 0.3 : 0.14) + 0.25 * r.peur.niveau - A.gris) * k;
    const s = l === 'tempete' || l === 'sortie' ? 1 : l === 'puits' ? 0.6 : 0; this.d.tempete.value += (s - this.d.tempete.value) * Math.min(1, dt * 0.7); r.ciel.teinter(this.brume, true, Math.min(1, this.d.tempete.value * 1.15)); r.part.brume(this.brume, this.dens);
    if (r.jouable()) { const S = r.son, chasse = this.treize.etat === 'chasse' || this.treize.etat === 'saisit' ? 1 : 0, ferme = this.salonT >= 0 && this.salonT < 100; S.fond('f_dehors', ferme || l === 'tempete' || l === 'puits' ? 0 : l === 'front' ? 0.5 : l === 'tranchee' ? 0.26 : l === 'cour' ? 0.4 : l === 'escalier' ? 0.3 : 0.03); S.fond('f_maison', (l === 'maison' && !ferme) || l === 'immeuble' ? 0.42 : l === 'abri' ? 0.2 : 0); S.fond('f_nef', l === 'eglise' ? 0.4 : 0); S.fond('f_crypte', l === 'crypte' || l === 'descente' ? 0.5 : 0); S.fond('f_pluie', l === 'rue' ? 0.6 : l === 'marche' ? 0.42 : l === 'immeuble' ? 0.14 : 0); S.fond('f_tempete', l === 'tempete' || l === 'sortie' ? 0.75 : l === 'puits' ? 0.45 : 0); S.fond('f_traque', chasse * 0.7 + (this.treize.etat === 'inspecte' ? 0.16 : 0), chasse ? 0.5 : 2.5); let feu = 0; for (const q_ of Object.values(this.d.feux)) if (q_.on) feu = Math.max(feu, 1 - q_.p.distanceTo(r.joueur.p) / 9); S.fond('f_feu', Math.max(0, feu) * 0.35, 0.8); }
    // l'objectif : le point, le flou, le drap, la couleur du lieu
    { const J = r.joueur, C = this.cache, T = this.treize, tt = TEINTES[l]; if (tt) { A.ombre.lerp(this.tmp.set(tt[0][0], tt[0][1], tt[0][2]), k); A.clair.lerp(this.tmp.set(tt[1][0], tt[1][1], tt[1][2]), k); } A.drap += ((C && r.jouable() ? 1 : 0) - A.drap) * Math.min(1, dt * (C ? 7 : 4)); A.flou_ += ((r.jouable() ? 0.6 + J.plan * 0.8 : 0.9) - A.flou_) * Math.min(1, dt * 3); A.pres = 1 - 0.8 * J.arme.visee; const e = r.cam.rotation, dy = Math.atan2(Math.sin(e.y - this.cam0.y), Math.cos(e.y - this.cam0.y)), dx = e.x - this.cam0.x; this.cam0.set(e.x, e.y); const L = 0.32; A.elan.set(Math.max(-0.03, Math.min(0.03, -dy * L)), Math.max(-0.03, Math.min(0.03, dx * L))); if (!r.jouable()) A.elan.set(0, 0); document.body.classList.toggle('plan', J.plan > 0.45 && r.jouable());
      this.d.eclairer(r.jouable() && r.lampe() ? 1 : 0); this.d.etouffe = T.la && T.etat !== 'pose' ? { p: T.p, k: 1 } : null; }
    void t;
  }
  private tmp = V(); private cam0 = new THREE.Vector2();

  // ---------------------------------------------------------------- à chaque image
  avancer(dt: number, t: number) {
    const { r, d } = this, J = r.joueur, jeu = r.jouable(), T = this.treize; d.avancer(dt, t, r.jouable() ? J.p : r.cam.position); this.ambiance(dt, t); this.guide.avancer(dt, r.cam, jeu);
    const h = r.cine.heros.groupe; this.habit.groupe.visible = h.visible; if (h.visible) { this.habit.suivre(r.cine.heros); this.armeCine.visible = r.cine.arme.visible; }
    this.gore.oeil.copy(r.cam.position); this.gore.avancer(dt); if (!jeu) return; if (this.lent > 0) { this.lent -= dt; if (!T.parable && !this.sereins.some((S) => S.parable)) this.lent = 0; } this.reposLame -= dt; const md = dt * this.allure * (this.lent > 0 ? 0.27 : 1), n = this.n;
    this.repos -= dt; const g = Math.abs(Math.atan2(Math.sin(J.lacet - this.lacet0), Math.cos(J.lacet - this.lacet0))); this.regards += g; this.lacet0 = J.lacet; this.pas_ += J.vitesse * dt; this.survivre(dt, t); this.scenario(dt, t, n); let q = 0, i = 0; for (const p of Object.values(d.portes)) q += p.libre ? 1 << i++ : (i++, 0); if (q !== this.ouvertes) { this.ouvertes = q; this.chemins.refaire(); }
    T.avancer(md, { t, j: J.p, yeux: J.yeux, cache: !!this.cache, devant: this.cache?.f ?? null, trahi: this.trahi > 1.1 || (!!this.cache && r.lampe()), bruit: J.bruit > 2 ? 40 : J.vitesse > 4.6 ? TREIZE.entend : J.accroupi || J.vitesse < 0.5 ? 0.9 : 3.6, lampe: r.lampe(), accroupi: J.accroupi, elan: J.elan > 0, regarde: (T.p.x - J.p.x) * r.regard.x + (T.p.z - J.p.z) * r.regard.z > 0.5 * T.p.distanceTo(J.p), chemins: this.chemins, couvert: r.couvert });
    let c = 0; for (const S of this.sereins) { const m = S.avancer(md, { t, j: J.p, yeux: J.yeux, regard: r.regard, chemins: this.chemins, treve: J.elan > 0 || J.pris || !!this.cache, lampe: r.lampe() }); if (m && r.jouable()) { this.mordu(S, m); break; } if (S.etat !== 'dissipe' && S.la) c = Math.max(c, S.etat === 'guette' ? 0.25 : 0.65 * Math.max(0, 1 - S.p.distanceTo(J.p) / 16) + 0.15); }
    if (T.traque) c = Math.max(c, 0.75 * Math.max(0.2, 1 - T.p.distanceTo(J.p) / 18)); else if (T.etat === 'ronde') c = Math.max(c, 0.35 * Math.max(0, 1 - T.p.distanceTo(J.p) / 14)); if (this.refletOn) c = Math.max(c, 0.55 * (1 - this.refletD / 14)); this.crainte += (c - this.crainte) * Math.min(1, dt * 1.4);
    if (r.jouable()) this.guetter(md); this.elleMarche(dt, t);
  }
  /** La petite sœur, au loin. */
  private elleMarche(dt: number, t: number) {
    const e = this.elle; if (!e.on) { this.petite.groupe.visible = false; return; } e.t += dt; const x = e.but.x - e.p.x, z = e.but.z - e.p.z, l = Math.hypot(x, z); if (e.v && l < 0.12) { e.on = false; }
    // elle prend le temps de partir, ralentit avant de s'arrêter, et ne tourne pas d'un bloc
    e.va += ((l > 0.1 ? Math.min(e.v, 0.35 + l * 1.4) : 0) - e.va) * Math.min(1, dt * 2.6); const m = this.modele, g = m.groupe; if (l > 0.05) { e.p.x += (x / l) * e.va * dt; e.p.z += (z / l) * e.va * dt; } e.p.y = solActe(e.p.x, e.p.z); g.position.copy(e.p); if (e.va > 0.1) { const w = Math.atan2(x, z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 3.4); }
    e.phase += e.va * cadence(Math.max(0.5, e.va), 0.78) * dt; const a = Math.min(1, e.va / 0.85), im = 1 - a, n = t * 0.7; foulee(m, { phase: e.phase, a, bras: 0.55, coude: 20, penche: 0.05, hanche: 1.35, t });
    // immobile, son poids passe d'une jambe à l'autre
    const q = Math.sin(n) * im; m.bassin.position.x += 0.018 * q; m.bassin.rotation.z += 0.05 * q; m.torse.rotation.z -= 0.055 * q; m.torse.rotation.y += 0.05 * Math.sin(n * 0.6) * im; m.tete.rotation.x += 0.1 + 0.03 * Math.sin(n * 1.3); m.tete.rotation.z += 0.05 * Math.sin(n * 0.9) + 0.06 * q; m.tete.rotation.y += 0.12 * Math.sin(n * 0.47) * im; m.genoux[q > 0 ? 0 : 1].rotation.x += 0.16 * Math.abs(q); m.hanches[q > 0 ? 0 : 1].rotation.x -= 0.09 * Math.abs(q); m.epaules[1].rotation.x -= 0.2; m.coudes[1].rotation.x -= 0.35;
    this.petite.groupe.visible = true; this.petite.dt = dt; this.petite.suivre(m);
  }
  private lueur = 0; private froisse = 0;
  private survivre(dt: number, t: number) {
    const { r } = this, J = r.joueur, S = this.sac, P = this.pierre, C = this.cache, T = this.treize; let feu = 99; for (const l of Object.values(this.d.feux)) if (l.on) feu = Math.min(feu, l.p.distanceTo(J.p)); if (feu < 3.4) { P.fondre(dt); if (r.vie() < 8 && this.r.temps() - this.dernierDit > 2.5) { this.dernierDit = r.temps(); r.soigner(1); } } else P.avancer(dt, r.peur.niveau * 0.8, false);
    J.arme.petrifier(P.k); J.arme.raideur = P.doigts; J.entrave = P.jambe * (this.soin > 0 ? 0.45 : 1); r.retro.pierre += ((P.k < 0.28 ? 0 : P.k * 0.92) - r.retro.pierre) * Math.min(1, dt * 2); if (this.soin > 0) { this.soin -= dt; if (this.soin <= 0) { J.range = false; r.soigner(5); r.dire('Ça tiendra.', 2); } }
    if (r.lampe()) S.pile = Math.max(0, S.pile - dt / 480); if (S.aLampe && r.lampe()) { if (S.pile <= 0) { r.couperLampe(); if (this.passe('vide')) r.dire('La pile est morte.', 3); } else if (S.pile < 0.1 && Math.random() < dt * 0.5) r.panne(0.2 + Math.random() * 0.6); }
    // la place vide : le souffle, et la tête qu'on tient droite
    if (C) { C.t += dt; const v = Math.abs(Math.atan2(Math.sin(J.lacet - C.lacet), Math.cos(J.lacet - C.lacet))) / Math.max(dt, 0.001); C.lacet = J.lacet; C.geste += (v - C.geste) * Math.min(1, dt * 6); const pres = T.etat === 'inspecte' && Math.hypot(T.p.x - J.p.x, T.p.z - J.p.z) < 2.6, tient = J.touches.has('Space') && this.souffle > 0; this.souffle = Math.max(0, Math.min(1, this.souffle + (tient ? -dt / 11 : dt / 3.5))); if (this.souffle <= 0) { J.touches.delete('Space'); r.son.respirer(true, 'peur', 0.9); } this.trahi = pres && (!tient || C.geste > 1.3) ? this.trahi + dt : Math.max(0, this.trahi - dt * 0.8); if (pres) { r.peur.niveau = Math.max(r.peur.niveau, 0.45); const h = T.habit.os('head').getWorldPosition(this.tmp); J.tangage += (Math.atan2(h.y - J.p.y - J.yeux, Math.hypot(h.x - J.p.x, h.z - J.p.z)) - J.tangage) * Math.min(1, dt * 2.4); }
      if (C.t > 0.6 && T.etat !== 'inspecte' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => J.touches.has(k)) && !(this.salonT >= 0 && this.salonT < 300)) this.quitterPlace(); }
    if (this.tenu) { this.tenu.t += dt; const k = 1 - Math.exp(-dt * 13), a = Math.atan2(-(T.p.x - J.p.x), -(T.p.z - J.p.z)); J.lacet += Math.atan2(Math.sin(a - J.lacet), Math.cos(a - J.lacet)) * k; J.tangage += (0.06 - J.tangage) * k; J.secousse = Math.max(J.secousse, 0.35); if (this.tenu.t > 2.4) { this.tenu = null; J.pris = false; } }
    const vie = r.vie(), p_ = P.k; this.guide.jauges((vie < 9.6 || S.pansements ? reste('Sang', 'sang', vie / 10, vie < 8 ? (S.pansements ? `<kbd>H</kbd> ${tr('Pansement')} × ${S.pansements}` : tr('Plus de pansement')) : S.pansements ? `${tr('Pansement')} × ${S.pansements}` : '') : '') + (p_ > 0.05 && this.fait('vu13') ? reste('Pierre', 'pierre', p_, p_ > 0.2 ? tr('Trouve un feu') : '') : '') + (S.aLampe ? barre('L', S.pile, S.pile < 0.15 ? 'bas' : '') : '') + (C ? barre(tr('Souffle'), this.souffle, 'grand' + (this.souffle < 0.25 ? ' bas' : '')) : this.treuil > 0 && this.treuil < 1 && this.n > 214 ? barre(tr('Grille'), this.treuil, 'grand') : this.ascenseur >= 0 && this.ascenseur < 42 ? barre(tr('La cage monte'), this.ascenseur / 42, 'grand') : '')); const br = !C && (T.etat === 'chasse' || (T.etat === 'ronde' && T.p.distanceTo(J.p) < 16) || (this.salonT >= 0 && this.salonT < 100)) ? 1 : 0; this.lueur += (br - this.lueur) * Math.min(1, dt * 2); this.d.briller(this.lueur, t); if (br && (this.froisse -= dt) < 0) { this.froisse = 2.6; const q = [...this.d.places].sort((a, b) => a.p.distanceTo(J.p) - b.p.distanceTo(J.p))[0]; this.son(q.p.clone().setY(q.p.y + 1), 14, 'drap', 0.8); }
    if (T.traque && !C && T.p.distanceTo(J.p) < 6 && Math.random() < dt * 1.4) r.panne(0.12 + Math.random() * 0.2);
  }

  // ---------------------------------------------------------------- le déroulé
  private scenario(dt: number, t: number, n: number) {
    const { r, d } = this, J = r.joueur, G = this.guide, R = d.repere, S = this.sac, T = this.treize;
    // une porte qui a claqué ne le laisse jamais du mauvais côté
    const seuil = SEUILS.find(([k]) => this.fait(k)); if (seuil && n < seuil[1]) J.p.z = ZA - seuil[1];
    // la tranchée
    if (n < 53) {
      if (this.passe('g_saut', n > 4.6)) G.demander({ touches: ['Espace'], texte: 'Saute par-dessus les sacs', progres: () => (this.n > 7.6 ? 1 : 0) });
      if (this.passe('g_pile', n > 11.5)) { G.but('Trouve de quoi t’éclairer.'); G.montrer('pile', R.pile, 'Une pile'); G.demander({ touches: ['agir'], texte: 'Prends la pile, sur la caisse', progres: () => (this.fait('pile') ? 1 : 0), fini: () => { G.montrer('pile', null); } }, { touches: ['L'], texte: 'Allume ta lampe. La pile s’use : éteins-la quand tu peux', progres: () => (r.lampe() ? 1 : 0), fini: () => { this.faits.add('lampe'); G.but('Traverse le passage.'); } }); }
      if (n > 17.2 && !this.fait('lampe')) { J.p.z = ZA - 17.2; if (this.passe('noir1')) r.dire('Trop noir. Il te faut une lumière.', 3); }
      if (this.passe('g_bas', n > 21.6)) { G.demander({ touches: ['Ctrl'], texte: 'Baisse-toi pour passer dessous', progres: () => (this.n > 25.6 ? 1 : J.accroupi ? 0.5 : 0) }); r.plusTard(1.6, () => this.son(lieu(12, 4, 1), 30, 'main', 0.8, 0.7)); }
      if (this.passe('debout', n > 26)) G.demander({ touches: ['Ctrl'], texte: 'Relève-toi', progres: () => (J.accroupi ? 0 : 1) }); if (this.passe('loin13', n > 29.8)) this.son(lieu(18, 5, 1), 60, 'pas13', 0.9, 0.9);
      this.sape(dt, n);
    }
    if (n > 430) this.rue(n);
    // l'abri
    if (n > 52.8 && this.chute >= 0) this.faits.add('couru');
    if (n > 53 && n < 63) {
      if (this.passe('dansAbri', n > 54.6)) { G.montrer('abri', null); this.claquer('abri'); this.chute = -1; for (const c of d.chutes) if (c.m.but === 0) { c.m.but = 1; this.son(V(-1.5, 1, ZA - c.n), 50, 'coule', 0.9); } r.plusTard(1.4, () => { if (r.vie() < 9 && !this.fait('soigne')) { G.but('Tu saignes.'); G.montrer('caisse', R.caisse0, 'Fouiller'); G.demander({ touches: ['agir'], texte: 'Fouille la caisse', progres: () => (this.fait('caisse0') ? 1 : 0), fini: () => G.montrer('caisse', null) }, { touches: ['H'], texte: 'Bande ta plaie', progres: () => (this.fait('soigne') ? (this.soin > 0 ? 1 - this.soin / 2.2 : 1) : 0) }); } else this.faits.add('soigne'); }); }
      if (this.passe('verEclat', this.fait('soigne') && this.soin <= 0 && this.fait('dansAbri') && !S.miroir)) { G.but('Quelque chose brille sur la table.'); G.montrer('eclat', R.eclat, 'L’éclat'); }
      if (S.miroir && !this.fait('vu13') && T.etat === 'pose') { if (J.arme.miroir > 0.7) this.vu += dt; const x = T.p.x - J.p.x, z = T.p.z - J.p.z, l = Math.hypot(x, z) || 1, face = (x * r.regard.x + z * r.regard.z) / l > 0.5; if (this.vu > 0.9 || (face && J.arme.miroir < 0.3)) { this.faits.add('vu13'); this.vu = 9; r.son.acte('coup', 1); r.sursaut(0.4); T.yeux(3); r.plusTard(0.55, () => { r.panne(1.6); d.lampes.forEach((q) => { if (Math.abs(avance(q.p.z) - 58) < 6) q.on = false; }); }); r.plusTard(0.8, () => T.vider()); r.plusTard(2.2, () => { d.lampes.forEach((q) => { if (Math.abs(avance(q.p.z) - 58) < 6 && !q.flamme) q.on = true; }); this.pierre.vider(0.5); r.son.acte('tourne', 0.7, 1.4); }); r.plusTard(3.2, () => r.dire('Il porte ton uniforme.', 4)); r.plusTard(7, () => { G.but('Ta main se change en pierre.'); G.montrer('feu', d.feux.abri.p, 'Le feu'); G.demander({ touches: ['agir'], texte: 'La peur te change en pierre. Le feu la défait : allume-le', progres: () => (d.feux.abri.on ? 1 : 0), fini: () => { G.montrer('feu', null); r.plusTard(4, () => this.sortirAbri()); } }); }); } }
    }
    // le front
    if (n > 64 && n < 136) {
      if (this.passe('front', n > 69.6)) { G.montrer('sort', null); this.garder('front'); this.butFront(); J.attirer(V(2, 16, ZA - 190), 4.2, 0.9); r.plusTard(2, () => this.son(V(20, 20, ZA - 190), 260, 'cloche', 0.8, 0.8)); }
      if (this.passe('g_vise', this.fait('c96'))) { this.butCadenas(); G.demander({ touches: ['R'], texte: 'Recharge', progres: () => (J.arme.balles > 2 ? 1 : J.arme.recharge ? 0.5 : 0) }, { touches: ['Clic droit'], texte: 'Maintiens pour viser', progres: () => J.arme.visee / 0.9 }, { touches: ['Clic gauche'], texte: 'Tire sur le cadenas de la porte. Dix balles, compte-les', progres: () => (this.fait('cadenas') ? 1 : 0) }); }
      this.suivre(dt);
      // après le coup de feu, l'un d'eux n'a plus le même visage
      if (this.fait('cadenas') && this.vu === -1) { const p = lieu(104, -7), s = this.sereins[2]; if (!s.la && r.regard.z < -0.3) s.poser(p, J.p, 'guette'); else if (s.la) { const x = p.x - J.p.x, z = p.z - J.p.z, l = Math.hypot(x, z); if ((x * r.regard.x + z * r.regard.z) / l > 0.9) { this.repos = 0; this.regards += 0; if (this.passe('visage')) { r.son.acte('frisson', 0.5); r.plusTard(1.3, () => { s.vider(); r.panne(0.3); }); this.vu = -2; } } } }
    }
    // la maison
    if (n > 135.4 && n < 173) {
      if (this.passe('maison', n > 136.2)) { this.sereins[2].vider(); this.garder('maison'); G.montrer('ferme', null); this.butMaison(); this.claquer('ferme'); T.vider(); }
      if (this.passe('couloir', n > 140.4)) { const s = this.sereins[1]; s.poser(lieu(156.2, 0.72), J.p, 'guette', -1); J.attirer(lieu(156.2, 0.5, 1.6), 2.6, 0.7); r.plusTard(0.2, () => { r.son.couper(0.3); }); r.plusTard(1.5, () => this.son(s.tete(), 30, 'souffle', 0.9)); }
      if (this.fait('couloir') && this.sereins[1].etat === 'guette' && this.sereins[1].e > 0 && (n > 145.6 || this.sereins[1].e > 7)) { const s = this.sereins[1]; if (this.passe('parti1')) { r.panne(1.1); r.son.acte('frisson', 0.55); r.plusTard(0.5, () => s.vider()); r.plusTard(1.3, () => this.son(lieu(157, 0, 1.4), 30, 'claque', 0.8)); r.plusTard(3, () => { G.montrer('salon', this.porte('salon').g.position.clone().add(V(0, 1.4, 0)), 'Le salon'); }); } }
      if (this.passe('tablee', J.p.x > 1.7 && n > 143 && n < 155)) J.attirer(R.famille, 3, 0.8); if (this.passe('etage1', n > 143 && this.fait('parti1') && !S.cle && J.p.x > 1.6)) r.plusTard(1.5, () => this.son(J.p.clone().add(V(2, 3, 3)), 20, 'parquet', 1));
      if (this.fait('ferme?')) G.montrer('salon', null); if (this.passe('retour', S.cle && this.fait('tetes') && J.p.x < 0.9 && n < 157)) this.premierSerein();
      if (this.passe('salon', n > 158.2)) { G.montrer('salon', null); for (const s of this.sereins) s.vider(); this.claquer('salon'); this.garder('salon'); this.annoncer(); J.attirer(V(0, 4.3, ZA - 171), 3.6, 0.7); r.son.couper(0.8); }
      if (this.salonT >= 0 && this.salonT < 100) { this.salonT += dt; const P = this.porte('sortie'); if (this.salonT > 11 && this.passe('entre')) { P.vite = 4; P.but = 0.9; this.son(P.g.position.clone().setY(4), 60, 'defonce', 1.25); J.secousse = 0.9; this.jet(P.g.position.clone().setY(4), 70, '#6b5a48', { taille: 0.13, vitesse: 5, dir: V(0, 0.1, 1) }); if (this.cache) T.marcher(lieu(174.4, 0), lieu(170.5, 0), TREIZE.ronde, () => { T.passer('inspecte'); }); else T.chasser(lieu(174.4, 0), J.p); T.acharne = true; } if (T.etat === 'chasse' && this.cache) { T.passer('inspecte'); } if (T.etat === 'marche' && !this.cache && this.salonT > 11) T.chasser(null, J.p); }
    }
    // la cour
    if (n > 173.6 && n < 186) { if (this.passe('cour', n > 174.4)) { this.salonT = -1; T.vider(); T.acharne = false; this.claquer('sortie'); this.garder('cour'); this.butEglise(); const e = this.elle; Object.assign(e, { on: true, v: 0, t: 0 }); e.p.copy(lieu(184.6, 0.3)); e.but.copy(lieu(187.8, 0)); J.attirer(e.p.clone().setY(3.4), 3, 0.9); this.modele.groupe.rotation.y = 0; r.plusTard(1.2, () => this.son(e.p.clone().setY(3.6), 40, 'rire', 0.75)); }
      if (this.fait('cour') && this.elle.on && !this.elle.v && n > 176.2) { this.ouvrir('eglise', 1); this.elle.v = 1.5; r.dire('Attends !', 2.5); r.plusTard(2.6, () => { this.claquer('eglise'); }); } if (this.passe('feuCour', d.feux.cour.on)) this.butEglise(); }
    // l'église
    if (n > 186.6 && n < 226) {
      if (this.passe('nef', n > 188.6)) { G.montrer('eglise', null); this.claquer('eglise'); this.zoneEglise(); this.garder('eglise'); this.butTreuil(); J.attirer(V(1.5, 8.4, ZA - 224), 4.6, 0.7); r.plusTard(2.4, () => this.son(V(0, 5, ZA - 224), 60, 'sanglot', 0.45)); }
      const pres = r.joueur.p.distanceTo(R.treuil) < 2.4, face = pres && J.touches.has('KeyQ') && S.manivelle && !this.cache; if (face && this.treuil < 1) { this.treuil = Math.min(1, this.treuil + dt / 19); this.bruitTreuil -= dt; if (this.bruitTreuil < 0) { this.bruitTreuil = 2.6; this.son(R.treuil, 40, 'treuil', 0.75); T.alerter(R.treuil.clone()); } this.porte('grille').but = this.treuil; if (this.treuil >= 1) { this.faits.add('grille'); G.montrer('treuil', null); G.but('Passe sous la grille !'); G.montrer('grille', lieu(227, 0, 1.4), 'Descendre'); r.son.acte('claque', 0.7); } }
      if (this.passe('g_treuil', pres && S.manivelle)) G.demander({ touches: ['agir'], texte: 'Maintiens pour tourner. Le bruit l’attire : lâche s’il approche', progres: () => this.treuil });
    }
    // la crypte
    if (n > 226 && n < 311) {
      if (this.passe('bas', n > 230)) { const q = this.porte('grille'); q.vite = 3; q.but = 0; this.son(lieu(226, 0, 1), 40, 'claque', 1.1, 0.8); G.montrer('grille', null); this.garder('crypte'); this.zoneCrypte(); }
      if (this.passe('oss', n > 250.6)) { r.son.couper(0.8); this.sereins[0].poser(lieu(262.4, -4.3), J.p, 'guette'); r.plusTard(2.2, () => r.dire('Trop de visages.', 3)); }
      if (this.passe('oss1', this.fait('oss') && (n > 256.4 || this.sereins[0].e > 12))) { const s = this.sereins[0]; s.passer('avance'); this.son(s.tete(), 30, 'rale', 1); r.son.acte('frisson', 0.5); } if (this.passe('oss2', this.fait('oss1') && (this.sereins[0].etat === 'mort' || this.sereins[0].etat === 'absent' || this.sereins[0].e > 40) && n < 264)) r.plusTard(3.4, () => { if (this.n < 270 && this.n > 245) { this.sereins[1].poser(lieu(241, 0), J.p, 'avance'); this.son(lieu(243, 0, 1), 40, 'rale', 1); } });
      if (this.passe('reflet', n > 267.4)) { for (const s of this.sereins) s.vider(); this.refletOn = true; this.refletD = 11; this.refletT = 0; r.son.couper(1); this.son(lieu(260, 4.2, 1.6), 30, 'souffle', 1); G.but('Ne le laisse pas te rattraper.'); G.demander({ touches: ['E'], texte: 'Il n’existe que dans l’éclat. Regarde-le : il recule', progres: () => this.refletT / 1.6, urgent: true }); }
      if (this.refletOn) this.reflet(dt, n); if (this.passe('pouvoir', n > 303)) { this.refletOn = false; this.reflet_.vider(); this.garder('pouvoir'); this.butCiel(); r.son.couper(0.8); }
      if (this.pouvoirT >= 100 && this.pouvoirT < 200) { const q = T.p.distanceTo(J.p); this.allure = (T.etat === 'chasse' || T.etat === 'arme') && q < 3.6 && !this.fait('elan1') ? 0.07 : 1; if (J.reposElan > 0.7 && this.fait('elan1')) this.pouvoirT = 101; if (this.pouvoirT >= 101 && J.elan <= 0) { this.pouvoirT += dt; if (this.pouvoirT > 101.5 && T.etat !== 'saisit' && this.passe('mur')) { T.marcher(null, lieu(310.2, -1.8), 4.6, () => { d.casserMur(); r.son.acte('defonce', 1.3); r.son.acte('eboule', 1); J.secousse = 1; this.jet(lieu(311, -1.8, 1.4), 120, '#7f7a72', { taille: 0.18, vitesse: 6, etale: 0.9 }); T.passer('sonne'); T.e = 0.4; G.but('Sors par la brèche !'); G.montrer('breche', lieu(313, -1.7, 1.5), 'Dehors'); }); } } }
    }
    // la tempête
    if (n > 312 && n < 380) {
      if (this.passe('tempete', n > 321)) { G.montrer('breche', null); this.garder('tempete'); this.annoncer(); J.attirer(R.phare, 3.4, 0.7); r.plusTard(1.2, () => this.son(V(10, 10, ZA - 390), 200, 'plainte', 0.8, 0.8)); }
      if (this.passe('g_faille', n > 328.6)) G.demander({ touches: ['avant', 'avant'], texte: 'Prends de la vitesse, puis deux appuis : franchis la faille', progres: () => (this.n > FAILLES[0][1] ? 1 : 0), urgent: true });
      if (dansFaille(n) && J.p.y < 0.2) { const f = FAILLES.find(([a, b]) => n > a && n < b)!; J.replacer(ZA - (f[0] - 3.4), J.p.x * 0.6); J.p.y = solActe(J.p.x, J.p.z); this.tueur = 'terre'; r.blesser(2, 0, 1); r.son.acte('sursaut', 0.01); r.retro.negatif = 0.08; if (this.passe('tombe')) r.dire('Tu n’es pas encore tombé. Une seconde d’avance.', 4); if (T.etat === 'chasse') T.p.copy(lieu(Math.max(312.5, f[0] - 12), -1.6)); }
      if (T.etat === 'chasse' && dansFaille(avance(T.p.z))) T.p.y = solActe(T.p.x, ZA - 333.8); if (n > 366 && this.passe('perdu13')) r.plusTard(1.5, () => { T.vider(); T.acharne = false; });
    }
    // le puits
    if (n > 379 && n < 430) {
      if (this.passe('puits', n > 381)) { T.vider(); this.butPuits(); G.montrer('feu', d.feux.puits.p, 'Le feu'); } if (this.passe('feuPuits', d.feux.puits.on)) G.montrer('feu', null); if (this.passe('butLevier', this.fait('stg') && this.ascenseur < 0)) { this.garder('puits'); this.butPuits(); }
      const a = this.ascenseur; if (a >= 0 && a < 90) {
        this.ascenseur += dt; const b = this.ascenseur, a_ = (k: number) => a < k && b >= k; if (a_(0.05)) { G.montrer('levier', null); G.but('Tiens jusqu’à ce que la cage arrive.'); r.son.acte('monte', 0.8); } d.cage.position.y = 2.4 - 14 * (1 - lisse(b, 2, 41)); if (Math.floor(b / 4.2) !== Math.floor(a / 4.2) && b < 41) this.son(V(0, 4, ZA - 400), 50, 'treuil', 0.5);
        const vient = (i: number, x: number, m: number) => { const s = this.sereins[i]; if (s.la || s.etat === 'mort') { r.plusTard(3, () => { if (!s.la) { s.poser(lieu(m, x), J.p, 'avance'); this.son(s.tete(), 60, 'rale', 1); } }); return; } s.poser(lieu(m, x), J.p, 'avance'); this.son(s.tete(), 60, 'rale', 1); }; if (a_(5)) vient(0, -9, 397); if (a_(16)) vient(1, 9.5, 382); if (a_(28)) vient(0, 3, 381);
        if (a_(42)) { this.porte('barriere').but = 1; d.fosse.bas = 900; d.fosse.haut = 901; r.son.acte('claque', 1); G.but('Monte dans la cage !'); G.montrer('cage', V(0, 3.6, ZA - 400), 'La cage', { loin: 80 }); r.plusTard(1.5, () => { T.chasser(lieu(381, 0), J.p); T.acharne = true; }); } if (b > 42 && b < 89) this.ascenseur = Math.max(43, Math.min(60, b));
        if (b > 42 && Math.abs(J.p.x) < 1.2 && n > 398.7 && n < 401.4) { this.ascenseur = 95; this.compter(); G.vider(); for (const s of this.sereins) s.vider(); T.vider(); r.changer('fin'); r.son.couper(1); r.cine.jouer(this.descente(), () => { r.paupieres(1); r.fin(); }); r.changer('cine'); }
      }
    }
    void t;
  }
  /** La galerie. On marche au-dessus de lui ; un étai casse ; tout cède derrière, jamais devant. */
  private front_ = 0; private marche_ = 0; private poudre = 0;
  private sape(dt: number, n: number) {
    const { r, d } = this, J = r.joueur, G = this.guide, plafond = (m: number, k: number, x = 0) => this.jet(V(-1.5 + x, 2.2, ZA - m), k, '#7a6853', { taille: 0.05, vitesse: 0.5, etale: 0.7, poids: 5, vie: 1.1 });
    if (this.passe('sape', n > 32.6)) { this.garder('sape'); this.marche_ = 29.5; G.but('Traverse la galerie.'); r.son.couper(1); }
    if (this.fait('sape') && !this.fait('g_cours') && n < 41) { // des pas, là-haut, qui le suivent puis le dépassent
      this.poudre -= dt; if (this.poudre < 0) { this.poudre = 0.92; this.marche_ += this.marche_ < n + 1.5 ? 1.9 : 0.5; const m = Math.min(this.marche_, 47); this.son(V(-1.5, 3.6, ZA - m), 26, 'pas13', 0.75, 0.8); J.secousse = Math.max(J.secousse, 0.16); if (m > 33.8) { plafond(m, 16); plafond(m + 0.8, 8, 0.6); } const l = d.sape.reduce((a, b) => (Math.abs(avance(a.p.z) - m) < Math.abs(avance(b.p.z) - m) ? a : b)); l.f = 0.35; r.plusTard(0.14, () => { l.f = 1; }); } }
    if (this.passe('etai', n > 36.4)) { this.son(V(-0.6, 1.6, ZA - 38), 20, 'craque', 0.8); plafond(38, 14); J.attirer(V(-1.5, 2.2, ZA - 38.4), 1.5, 0.8); }
    if (this.passe('g_cours', n > 38.8)) {
      this.son(V(-1.5, 2, ZA - n + 3), 40, 'craque', 1.3); this.son(V(-1.5, 2, ZA - n + 4), 60, 'eboule', 1.2); J.secousse = 1; this.chute = 0; this.front_ = n - 5.2; G.taire(); G.but('Cours !'); r.son.acte('coup', 0.6); if (r.vie() > 6) r.blesser(3, 0, 1);
      G.demander({ touches: ['Maj', '+', 'avant'], texte: 'Cours ! La galerie s’effondre', progres: () => (this.n > 51 ? 1 : Math.max(0, (this.n - 38.8) / 12.4)), urgent: true, fini: () => { this.faits.add('couru'); } });
    }
    if (this.chute >= 0) {
      this.chute += dt; this.front_ += dt * (this.chute < 0.7 ? 0 : 4.1 + Math.max(0, n - this.front_ - 6.5) * 0.9); J.secousse = Math.max(J.secousse, 0.3); this.poudre -= dt; if (this.poudre < 0) { this.poudre = 0.16; plafond(n + Math.random() * 3 - 0.5, 9, Math.random() * 1.6 - 0.8); }
      for (const c of d.chutes) if (c.m.but === 0 && c.n < this.front_ && c.n < n - 0.9) { c.m.but = 1; this.son(V(-1.5, 1.5, ZA - c.n), 44, 'craque', 0.9); this.son(V(-1.5, 0.8, ZA - c.n), 50, 'coule', 1); J.secousse = Math.max(J.secousse, 0.62); r.plusTard(0.3, () => { this.jet(V(-1.5, 0.9, ZA - c.n - 0.4), 60, '#6b5b4a', { taille: 0.3, vitesse: 3.4, dir: V(0, 0.2, -1), poids: 1.2, vie: 1.8 }); if (this.n > c.n + 0.8) { c.o.bas = -1; c.o.haut = 2.4; } }); for (const l of d.sape) if (Math.abs(avance(l.p.z) - c.n) < 1.6) l.on = false; }
      if (n - this.front_ < 0.7 && this.chute > 1) { // rattrapé : une poutre dans le dos, et on est jeté en avant
        this.front_ -= 2.6; this.tueur = 'terre'; r.blesser(3, 0, 1); J.p.z -= Math.min(1.5, Math.max(0, 51.6 - n)); J.secousse = 1; this.son(J.p.clone().setY(1.6), 20, 'claque', 1, 0.7); }
      if (this.passe('porte1', n > 50.2)) { const p = this.porte('abri'); p.vite = 7; this.ouvrir('abri', 1, 'defonce'); J.secousse = 0.8; }
    }
  }
  /** Une statue de l'armée te suit. Seulement quand tu ne la regardes pas. */
  private suivre(dt: number) {
    const { r } = this, T = this.treize, J = r.joueur, n = this.n; if (this.suivi < 0) return; this.suivi += dt; if (this.fait('cadenas') || n > 131) { if (T.etat === 'pose' && this.suivi > 1) { const x = T.p.x - J.p.x, z = T.p.z - J.p.z; if (x * r.regard.x + z * r.regard.z < 0) { T.vider(); this.suivi = -1; } } return; }
    if (T.etat !== 'pose') { if (n > 82 && r.regard.z < -0.5) { T.poser(lieu(74.5, this.d.chemin(74.5)), J.p); T.yeux(0); this.suiviVu = 0; } return; } const x = T.p.x - J.p.x, z = T.p.z - J.p.z, l = Math.hypot(x, z) || 1, vu = (x * r.regard.x + z * r.regard.z) / l > 0.35 || J.arme.miroir > 0.5; if (vu) { this.suiviVu += dt; if (this.passe('suivi1') ) r.plusTard(0.4, () => r.dire('Celle-ci n’était pas là.', 3.5)); this.suivi = 0; } else if (this.suivi > 3.2 && l > 6.5) { this.suivi = 0; const k = Math.min(l - 5.6, 5); T.poser(V(T.p.x - (x / l) * k, 0, T.p.z - (z / l) * k), J.p, l - k < 7); this.son(T.p, 40, 'pas13', 0.7); }
  }
  /** Celui qu'on ne voit que dans l'éclat. */
  private reflet(dt: number, n: number) {
    const { r } = this, J = r.joueur, S = this.reflet_, regarde = J.arme.miroir > 0.6; if (regarde) this.refletT += dt; this.refletD += dt * (regarde ? 3.2 : J.vitesse > 0.5 ? -0.62 : -1.25); this.refletD = Math.min(12, this.refletD); const chemin = (m: number) => (m < 279 ? lieu(m, 4.2) : m < 282 ? lieu(281.6, 4.2 - (m - 279) * 0.6) : m < 286.6 ? lieu(281.7, 2.4 - (m - 282) * 0.92) : lieu(m - 5, -1.8)), moi = n < 280 ? n : J.p.x > -0.4 ? 279 + Math.max(0, 4.2 - J.p.x) * 1.35 : n + 5, p = chemin(Math.max(262, moi - this.refletD)); if (S.etat === 'absent') { S.poser(p, J.p, 'guette'); } S.p.copy(p); S.passer('guette'); S.avancer(dt, { t: 0, j: J.p, yeux: 1.6, regard: r.regard, chemins: this.chemins, treve: true });
    const pas = Math.floor(r.temps() * (regarde ? 1.1 : 2.3)); if (pas !== this.suiviVu) { this.suiviVu = pas; this.son(p, 16, 'main', 0.8, 0.85); if (pas % 9 === 0) this.son(p.clone().setY(p.y + 1.8), 16, 'souffle', 0.9); } if (this.refletD < 3 && Math.random() < dt * 0.8) r.panne(0.25); if (this.refletD < 0.9) { this.refletD = 10; r.son.acte('coup', 1); const q = this.sereins[2]; q.poser(J.p.clone().addScaledVector(r.regard, -1.5), J.p); this.mordu(q, 3, () => q.vider()); }
  }
}
