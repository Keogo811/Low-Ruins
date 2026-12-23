// Arc V, « L'oeil » : ce qui se passe, dans l'ordre où l'on marche. Le tracé est dans iles.ts, le décor dans cieux.ts, les statues dans doubles.ts.
// Règle : ici, on est derrière le miroir. Ce qui s'y reflète est un reflet. Ce qui n'a pas de reflet est réel. Personne ne le dit au joueur.
import * as THREE from 'three';
import type { Regie } from './arc1';
import type { NomArme } from './arsenal';
import { CouCasse, Veilleur, type Bestiaire, type Couloir, type Mob, type Scene } from './bestiaire';
import { Crieur, Epingleuse, Guetteuse, Tireur } from './bestiaire2';
import { DIR_OEIL } from './ciel';
import { MIROIR, statuaire, VRAI, type Cieux } from './cieux';
import type { Plan } from './cine';
import { Chair, mouler, salle } from './doubles';
import type { Foyer } from './feu';
import { avance5, C0, contenirCieux, debut5, ile, ileEn, ILES, lieu5, LONG5, local, solCieux, solPieds, type Ile } from './iles';
import { garder } from './langue';
import type { Airs } from './musique';
import type { Obstacle } from './monde';
import type { Objet } from './objets';
import { gribouillis } from './ombres';
import { Personnage } from './perso';

export interface Regie5 extends Regie { cieux: Cieux; betes: Bestiaire; eteindre(s: number): void; scene_(): Scene; /** Montre le désert de l'arc I, le temps d'un plan ; faux : on revient. */ ailleurs(on: boolean): void; /** Pose quelque chose au début de l'arc I. */ desertLieu(o: THREE.Object3D): void; ajouterObstacles(l: Obstacle[]): void; /** Une image fixe de chaque arc passé, pour les éclats. */ souvenirs(): THREE.Texture[] }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1), dans = (s: number, a: number, b: number) => s > a && s < b, hz = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const NOMS_ARMES: Partial<Record<NomArme, string>> = { c96: 'Mauser', pompe: 'Winchester', mosin: 'Mosin', stg44: 'StG 44', mg42: 'MG 42' }, ORDRE: NomArme[] = ['c96', 'pompe', 'mosin', 'stg44', 'mg42'];
/** Le temps retenu : durée, repos, et ce qu'il reste de vitesse au monde. */
export const TEMPS = { duree: 7, repos: 40, lent: 0.2 };
const AILLEURS: Couloir = { a: V(0, -90, 9000), b: V(0, -90, 8980), l: 2, h: 3 }, D = debut5, CLAIR = '#cfc6b4';
/** Au mètre du chemin où cela se déclenche. */
export const MOMENTS5: Record<string, number> = {
  pas: 9, portail: D('portail') + 3, narthex: D('narthex') + 4, narthex2: D('narthex') + 30, fourche: D('narthex') + 52, jonction: D('jonction') + 6, pont0: D('pont0') + 4, calvaire: D('calvaire') + 5, vers: D('vers0') + 1, cloitre: D('cloitre') + 3, cloitre2: D('cloitre') + 27, clocher: D('clocher') + 3, marches1: D('marches1') + 4, vue: D('palier1') + 5, gue: D('gue0') + 1, nef: D('nef') + 4,
  marches2: D('marches2') + 3, palier2: D('palier2') + 3, horloge: D('horloge') + 4, marches4: D('marches4') + 3, palier3: D('palier3') + 3, pont4: D('pont4') + 4, girouette: D('girouette') + 4, pont5: D('pont5') + 5, vent: D('vent0'), jardin: D('jardin') + 4, jardin2: D('jardin') + 28, terrasse: D('terrasse') + 4,
  lac: D('lac') + 4, lac2: D('lac') + 34, lac3: D('lac') + 66, lac4: D('lac') + 98, greve: D('greve') + 5, marches7: D('marches7') + 5, campanile1: D('campanile1') + 4, pont6: D('pont6') + 6, campanile2: D('campanile2') + 4, parvis: D('parvis') + 1, nefG: D('cathedrale') + 6, nefG2: D('cathedrale') + 24, transept: D('cathedrale') + 44, choeur: D('choeur') + 1,
  eclats: D('eclat0') + 1, souvenir1: D('souvenir1') + 4, pont2: D('pont2') + 4, souvenir2: D('souvenir2') + 4, eclats2: D('eclat_0') + 1, souvenir3: D('souvenir3') + 4, pont7: D('pont7') + 5, souvenir4: D('souvenir4') + 4, fin0: D('fin0') + 1, autel: D('autel') + 9, marches6: D('marches6') + 3, doubles: D('doubles') + 3, doubles2: D('doubles') + 46, dernier: D('dernier') + 2, pupille: D('pupille') + 4,
};
/** Là où l'on se relève. */
const REPRISES = [3, D('portail') + 4, D('narthex') + 5, D('jonction') + 5, D('calvaire') + 4, D('cloitre') + 4, D('clocher') + 4, D('palier1') + 4, D('nef') + 3, D('palier2') + 3, D('horloge') + 3, D('palier3') + 4, D('girouette') + 4, D('palier4') + 4, D('jardin') + 5, D('terrasse') + 4, D('lac') + 5, D('greve') + 5, D('campanile1') + 5, D('campanile2') + 5, D('parvis') + 3, D('cathedrale') + 24, D('choeur') + 4, D('souvenir1') + 5, D('souvenir2') + 5, D('souvenir3') + 5, D('souvenir4') + 5, D('autel') + 6, D('doubles') + 4, D('pupille') + 3];
/** Le guide : là où elle t'attend. Elle se reflète, elle. */
const GUIDE: [string, number, number][] = [['portail', 0, 3], ['narthex', 1.5, 6], ['jonction', 0, 8], ['calvaire', 0, 8], ['cloitre', 3, 16], ['clocher', 3, 5], ['palier1', 0, 4], ['nef', 2, 20], ['palier2', 1, 3], ['horloge', 6, 3], ['palier3', -2, 4], ['girouette', 0, 7], ['palier4', 1, 4], ['jardin', 3, 18], ['terrasse', 0, 3], ['greve', 0, 4], ['campanile1', -2, 6], ['campanile2', 1, 8], ['souvenir1', 0, 6], ['souvenir2', 1, 7], ['souvenir3', 1, 6], ['souvenir4', 0, 6]];
interface Siege { t: number; duree: number; vagues: [number, () => void][]; fin: () => void; n: number }

export class Arc5 {
  actif = false; objets: Objet[] = []; /** Pour le miroir d'un plan : d'où il voit, et vers où. */ reflet: { p: THREE.Vector3; vers: THREE.Vector3; fov: number } | null = null;
  private vus = new Set<string>(); private lus = new Set<string>(); private faits = new Set<string>(); private reprise = 3; private possede = new Set<NomArme>(['c96', 'pompe', 'mosin', 'stg44']);
  private siege: Siege | null = null; private flottants: { v: Veilleur; s0: number; s1: number }[] = []; private libres = new Set<string>(); private faux: Record<string, string> = {}; private casse: { g: THREE.Object3D; t: number; l: THREE.Mesh[] }[] = [];
  private sur: Ile | null = null; private appui = V(); private chute = 0; private yAvant = 0; private boucle = 0; private guide = 0; private guideT = 0; private pouvoir = false; /** Secondes restantes, puis repos. */ private retenu = 0; private repos = 0; private poussiere = 0; private torche = 0;
  private salle: { g: THREE.Group } | null = null; private statue: Personnage; private autre: Personnage; private cs: Chair; private ch: Chair; private choisi: 'vraie' | 'fausse' | null = null; private cote = 1; private seul = 0;
  private lui = new THREE.Group(); private foule = new THREE.Group(); private tournees = new THREE.Group(); private baton = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.62, 6).translate(0, -0.22, 0.02), new THREE.MeshLambertMaterial({ color: '#4a3524' })); private eclat = new THREE.Group(); private figure = new THREE.Group(); private gele: THREE.Mesh | null = null;
  constructor(private r: Regie5) {
    const c = r.cieux; this.statue = new Personnage('soeur'); this.autre = new Personnage('soeur'); this.cs = new Chair(this.statue); this.ch = new Chair(r.cine.heros); for (const p of [this.statue, this.autre]) { p.groupe.visible = false; c.groupe.add(p.groupe); } this.statue.groupe.traverse((o) => o.layers.set(VRAI));
    // sous le lac : quelqu'un marche sous tes pieds, et une foule regarde. On ne les voit que dans la glace.
    const N = new THREE.MeshBasicMaterial({ color: '#020304', side: THREE.DoubleSide, fog: false }), oeilB = new THREE.MeshBasicMaterial({ color: '#f4efe0', fog: false, side: THREE.DoubleSide }); for (let i = 0; i < 26; i++) { const g = new THREE.Group(), e = 3.2 + hz(i) * 4.4; for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(gribouillis(i * 3 + k + 1), N); m.scale.set(e * 0.72, e, 1); m.position.z = k * 0.05; g.add(m); } for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.022 * e, 8), oeilB); m.position.set(s * 0.045 * e, e * 0.905, 0.1); g.add(m); } const q = local(ile('lac'), Math.cos(i * 2.4) * (12 + hz(i + 7) * 40), Math.sin(i * 2.4) * (12 + hz(i + 7) * 40)); g.position.set(q.x, ile('lac').y, C0 - q.n); g.userData.e = e; this.foule.add(g); } this.foule.traverse((o) => o.layers.set(MIROIR)); this.foule.visible = false; c.groupe.add(this.foule);
    this.lui.visible = false; c.groupe.add(this.lui); // le cloître : les statues, dans le miroir, te regardent
    { const g = r.cine.heros; void g; } this.tournees.visible = false; c.groupe.add(this.tournees);
    // l'éclat de miroir, tenu devant soi
    { const P: [number, number][] = [[-0.5, -0.32], [-0.12, -0.54], [0.44, -0.36], [0.56, 0.14], [0.16, 0.6], [-0.38, 0.36]], pos: number[] = [], uv: number[] = []; for (let i = 1; i < P.length - 1; i++) for (const q of [P[0], P[i], P[i + 1]]) { pos.push(q[0], q[1], 0); uv.push(0.5 - q[0] * 0.86, 0.5 + q[1] * 0.8); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.eclat.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }))); const b = new THREE.Mesh(g.clone().scale(1.07, 1.07, 1).translate(0, 0, -0.012), new THREE.MeshBasicMaterial({ color: '#dfe9e6', side: THREE.DoubleSide, fog: false })); this.eclat.add(b); this.eclat.traverse((q) => q.layers.set(VRAI)); this.eclat.visible = false; c.groupe.add(this.eclat); }
    this.poserObjets();
  }
  /** La texture du miroir en main sert aussi aux plans. */
  glace(t: THREE.Texture) { ((this.eclat.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).map = t; }
  get s() { const p = this.r.joueur.p; return avance5(p.x, p.z); }
  get clos() { const i = ileEn(this.r.joueur.p.x, this.r.joueur.p.z); return i?.nom === 'chapelle'; }
  get intervalle(): [number, number] { return this.siege || this.s > D('marches6') ? [40, 60] : [13, 26]; }
  /** Ce qu'il reste de vitesse au monde : 1, ou presque rien quand tu retiens le temps. */
  get allure() { return this.retenu > 0 ? 1 - (1 - TEMPS.lent) * Math.min(1, this.retenu * 2.5, (TEMPS.duree - this.retenu) * 5 + 0.15) : 1; }
  hud() { const l = this.armes.map((n, i) => `${i + 1} ${NOMS_ARMES[n]}`).join('   '); return !this.pouvoir ? l : l + '      C ' + (this.retenu > 0 ? '◉ ' + Math.ceil(this.retenu) : this.repos > 0 ? '◔ ' + Math.ceil(this.repos) : '◉'); }
  foyers(): Foyer[] { return []; } get armes() { return ORDRE.filter((n) => this.possede.has(n)); }
  choisir(i: number) { const n = this.armes[i], a = this.r.joueur.arme; if (!n || n === a.nom) return; a.changer(n); this.r.cine.equiper(n); }
  tourner(d: number) { const l = this.armes; if (l.length > 1) this.choisir((l.indexOf(this.r.joueur.arme.nom) + d + l.length) % l.length); }
  lancer() {} refleter(_d: boolean) {} tirer() {}
  /** Retient le temps : le monde rampe, pas toi. */
  ralentir() { const r = this.r; if (!this.pouvoir || !r.jouable()) return; if (this.retenu > 0 || this.repos > 0) { r.son.clic(); return; } this.retenu = TEMPS.duree; r.son.cri_('rebours', 1, 0.7, 0.6); r.son.silence(TEMPS.duree - 1); r.retro.restes = 0.5; r.retro.bug = 0.25; }

  // ------------------------------------------------------------ ce qu'on trouve
  private poserObjets() {
    const r = this.r, c = r.cieux, voir = (n: string, p: THREE.Vector3, invite: string, dit: string, suite?: () => void, portee = 2.8) => this.objets.push({ p, portee, texte: () => invite, actif: () => this.actif && !this.lus.has(n), faire: () => { this.lus.add(n); r.dire(dit, 6); r.peur.defouler(0.3); suite?.(); } });
    voir('envers', c.pt('seuil', 3, 4, 1), 'Ramasser un éclat', 'C’est le dos d’un miroir. Tu es passé de l’autre côté.');
    voir('fresque1', c.pt('narthex', -6.6, 11, 1.4), 'Regarder la fresque', 'Une mère tient son enfant devant un miroir. Le peintre a oublié l’enfant dans le miroir.', undefined, 3.4);
    voir('banniere', c.pt('calvaire', -8.6, 1, 1), 'Lire les noms gravés', 'Des milliers de noms, dans toutes les langues. Le dernier est encore frais.', undefined, 4);
    voir('tombe', c.pt('cloitre', 1.8, 1.4, 0.8), 'Souffler le cierge', 'Il se rallume tout seul. Quelqu’un veille.', () => r.plusTard(3, () => r.son.cri_('cantique', 0.8, 0.9, 1)));
    voir('ciergeN', c.pt('nef', -3.4, 27.6, 1), 'Lire l’ex-voto', '« Merci de nous avoir regardés jusqu’au bout. »', undefined, 3);
    voir('stupa', c.pt('jardin', -8, 2, 1), 'Toucher la pierre', 'Elle est tiède. Tout est tiède ici, comme sous une paupière.', undefined, 4.4);
    voir('fresque2', c.pt('terrasse', -14, 5.8, 1.4), 'Regarder la fresque', 'Deux soeurs, un miroir. Dans le miroir, il n’y en a qu’une. Elle sourit.', undefined, 3.6);
    voir('priere', c.pt('cathedrale', 3.7, -10, 0.9), 'Ouvrir le missel', '« Donne-leur la pierre, pour qu’ils cessent d’avoir peur. »', undefined, 3);
    voir('autelC', c.pt('choeur', 0, -4, 1.3), 'Lire le retable', '« Ce que le verre retient, il ne le rend pas. Ce qu’il ignore est à toi. »', () => r.son.notes([57, 64, 69], 0.5, 0.7), 3.4);
    for (const [n, i, m] of [['t1', 'souvenir1', 'Le désert. On t’y voit de dos, debout dans le sable. Tu n’avances pas.'], ['t2', 'souvenir2', 'La mer rouge. La barque est vide.'], ['t3', 'souvenir3', 'La ville. Personne ne court dans la rue.'], ['t4', 'souvenir4', 'Encore le désert. Le sable t’arrive aux genoux.']] as const) voir(n, c.pt(i, 0, 1, 1), 'Regarder dans l’éclat', m, () => { r.son.parasite(0.3); r.retro.parasites = 0.1; }, 4.5);
    voir('double', c.pt('doubles', 2.2, -20, 1.2), 'Toucher son casque', 'C’est ta plaque. C’est ton numéro.', () => r.son.coeur(1.2), 3.6);
    voir('double2', c.pt('doubles', -2.2, 22, 1.2), 'Regarder son visage', 'Il regarde par-dessus ton épaule. Ils regardent tous par-dessus ton épaule.', () => r.plusTard(1.5, () => r.son.pasDeTrop()), 3.6);
    this.objets.push({ p: c.repere.mg, portee: 3.2, texte: () => 'Prendre la MG 42', actif: () => this.actif && !this.possede.has('mg42'), faire: () => this.prendre() });
    this.objets.push({ p: c.pt('horloge', 0, 4.6, 1.2), portee: 3, texte: () => 'Prendre la montre arrêtée', actif: () => this.actif && !this.pouvoir, faire: () => this.recevoir() });
    // à la fin, deux mains. Les mots sont les mêmes.
    this.objets.push({ p: this.pMain('vraie'), portee: 2, texte: () => 'Prendre sa main', actif: () => this.actif && !this.choisi && this.vus.has('pupille'), faire: () => this.choix('vraie') }, { p: this.pMain('fausse'), portee: 2, texte: () => 'Prendre sa main', actif: () => this.actif && !this.choisi && this.vus.has('pupille'), faire: () => this.choix('fausse') });
  }
  private mains: Record<string, THREE.Vector3> = {}; private pMain(q: string) { return (this.mains[q] ??= V()); }
  private prendre() {
    const r = this.r; r.cieux.mg.visible = false; this.possede.add('mg42'); r.joueur.arme.changer('mg42'); r.cine.equiper('mg42'); r.son.mecanique('capot'); r.dire('Elle est lourde. Elle est encore chaude.', 5); this.reprise = D('nef') + 3; r.calmer(); r.betes.vider(); r.son.silence(3); const n = (u: number, v: number) => r.cieux.pt('nef', u, v);
    r.plusTard(4.6, () => this.tenir('siege1', 98, [[0, () => { r.son.trompe(1.2); r.dire('Les bancs grincent. Ils se lèvent.', 4); r.rythmer(7, 2); r.surgir({ courent: 7, murs: 2 }); }], [13, () => { this.tireur('nid3', 2.6); r.surgir({ courent: 3 }); }], [24, () => { this.geante(6, n(0, -28)); r.son.trompe(1.3); }], [38, () => { r.rythmer(8, 3); r.surgir({ courent: 8, murs: 2 }); this.tireur('nid4', 2.6); }], [52, () => { this.gros('couseuse', n(-6, -20), 2.6); r.eteindre(0.8); }], [66, () => { this.geante(5, n(-5, -28)); this.geante(6, n(6, -26)); r.surgir({ courent: 4 }); }], [82, () => { r.son.archet(1.6); r.surgir({ courent: 9, murs: 2 }); }]], () => { this.ouvrir('marches2'); r.dire('Au-dessus, l’escalier se reconstruit.', 5); }));
  }
  private recevoir() { const r = this.r, p = r.joueur.p.clone(), a = r.joueur.lacet; this.pouvoir = true; r.cieux.montre.visible = false; this.repos = 0; r.son.silence(5); this.jouer(this.montreArretee(), () => { r.joueur.replacer(p.z, p.x); r.joueur.p.y = p.y; r.joueur.lacet = a; r.dire('C : retenir le temps. Puis quarante secondes pour qu’il te revienne.', 7); r.plusTard(4, () => { r.rythmer(6, 3); r.surgir({ courent: 7 }); this.tireur('nid5', 2.4); r.son.trompe(1); }); r.plusTard(13, () => { const q = r.cieux.pt('horloge', -7, -6); this.gros('vitrier', q, 2.4); }); }); }

  // ------------------------------------------------------------ début, mort, reprise
  commencer() {
    const r = this.r, c = r.cieux; this.vus.clear(); this.lus.clear(); this.faits.clear(); this.possede = new Set<NomArme>(['c96', 'pompe', 'mosin', 'stg44']); this.pouvoir = false; this.reprise = 3; this.guide = 0; this.choisi = null; this.cote = Math.random() < 0.5 ? -1 : 1; for (const n of ['fork1', 'fork2']) this.faux[n] = n + (Math.random() < 0.5 ? 'a' : 'b'); c.mg.visible = c.montre.visible = true; r.joueur.aMiroir = true; r.peur.cran = 0.12; r.joueur.arme.desarmee = false; r.joueur.arme.forcer('c96'); r.cine.equiper('c96');
    c.tableaux.forEach((q, i, l) => { if (!q.mat.map) { const t = r.souvenirs(); l.forEach((w, k) => { w.mat.map = t[k % t.length]; w.mat.needsUpdate = true; }); } void i; }); this.preparer(); this.remettre(); r.joueur.replacer(C0 - 2, 0); r.changer('cine');
    r.cine.jouer(this.ouverture(), () => { r.paupieres(1); r.joueur.replacer(C0 - 2, 0); r.joueur.arme.jouer('sortie'); r.changer('jeu'); r.titre('Arc V', 'L’oeil', 6); r.plusTard(7, () => r.dire('Il n’y a plus de sol. Il y a encore elle.', 5)); });
  }
  /** Ce qui demande du temps à sculpter : une seule fois, avant d'entrer. */
  private preparer() { if (this.salle) return; const r = this.r, q = salle(r.betes, r.scene_()); this.salle = q; r.cieux.groupe.add(q.g); r.cieux.obstacles.push(...q.obstacles); r.ajouterObstacles(q.obstacles); CouCasse.preparer(3); const h = r.cine.heros; h.animer(0.5, { v: 0, phase: 0, pose: 'arme', vent: 0.4 }); r.cine.arme.visible = false; const g = mouler(h.groupe, 0.03), N = new THREE.MeshBasicMaterial({ color: '#030405', fog: false }); const m = new THREE.Mesh(g, N); m.scale.setScalar(3.4); m.layers.set(MIROIR); this.lui.add(m); }
  reprendre() {
    const r = this.r, a = r.joueur.arme, rendre = this.possede.has('mg42') && !this.faits.has('siege1'); if (rendre) this.reprise = D('nef') + 3;
    for (const [n, s] of Object.entries(MOMENTS5)) if (s > this.reprise - 6) this.vus.delete(n); this.remettre(); this.placer(this.reprise); a.forcer(a.nom); a.remplir(); a.jouer('sortie'); if (rendre) { this.possede.delete('mg42'); r.cieux.mg.visible = true; a.forcer('stg44'); r.cine.equiper('stg44'); } this.retenu = 0; this.repos = Math.min(this.repos, 6);
  }
  private placer(s: number) { const r = this.r, p = lieu5(s), q = { x: p.x, z: p.z }; contenirCieux(q); r.joueur.replacer(q.z, q.x); r.joueur.lacet = Math.atan2(-p.dx, p.dn); this.appui.copy(r.joueur.p); this.chute = 0; this.sur = null; r.cieux.lever(0, r.joueur.p); }
  quitter() { this.actif = false; this.remettre(); this.retenu = 0; const { son, ombres, ciel, ailleurs } = this.r; this.r.ailleurs(false); void ailleurs; ombres.carrure = 1; for (const c of ['large', 'oasis', 'angoisse', 'sourd', 'tempete', 'caverne', 'neant'] as const) son.couche(c, 0); son.repertoire = null; ciel.approcher(1); this.cs.rendre(); this.ch.rendre(); this.reflet = null; for (const p of [this.statue, this.autre]) p.groupe.visible = false; this.r.soeur.groupe.visible = false; this.baton.removeFromParent(); this.eclat.visible = this.figure.visible = false; if (this.gele) this.gele.visible = false; }
  private remettre() {
    const r = this.r, c = r.cieux; r.betes.vider(); r.calmer(); this.siege = null; for (const f of this.flottants) c.groupe.remove(f.v.groupe); this.flottants = []; for (const q of this.casse) c.groupe.remove(q.g); this.casse = []; this.foule.visible = this.lui.visible = false; r.soeur.groupe.visible = false; this.guideT = 0; this.eclat.visible = false; c.baisser(); this.libres.clear(); if (this.faits.has('siege1')) this.libres.add('marches2'); if (this.faits.has('epingle')) this.libres.add('eclat0'); if (this.faits.has('siege2')) this.libres.add('marches6'); c.tenir_(this.libres);
    for (const n of ['fork1', 'fork2']) for (const k of ['a', 'b']) { const i = ile(n + k), g = c.ponts[n + k], f = this.faux[n] === n + k, brise = f && this.faits.has('brise' + n); i.k = brise ? 0 : 1; g.visible = !brise; g.userData.cache = brise; g.traverse((o) => o.layers.set(f ? 0 : VRAI)); } while (this.guide > 0 && D(GUIDE[this.guide - 1][0]) > this.reprise) this.guide--;
    this.choisi = null; this.cs.rendre(); this.ch.rendre(); this.reflet = null; this.disposer();
  }
  /** Les deux soeurs, face à l'oeil. */
  private disposer() {
    const c = this.r.cieux, y = ile('pupille').y, a = c.pt('pupille', this.cote * 2.6, 6), b = c.pt('pupille', -this.cote * 2.6, 6); this.statue.groupe.position.copy(a).setY(y); this.statue.groupe.rotation.set(0, 0.06, 0); this.statue.animer(0.8, { v: 0, phase: 0, vent: 0.3 }); this.statue.tete.rotation.set(-0.12, 0, 0.06); this.statue.tendreMain(0.86); this.statue.groupe.visible = true; this.statue.groupe.updateMatrixWorld(true); const m = this.statue.mains[0].getWorldPosition(V()); this.cs.mesurer(m, this.statue.mains[0]); this.cs.chair(0.005); this.statue.groupe.traverse((o) => o.layers.set(VRAI));
    this.autre.groupe.position.copy(b).setY(y); this.autre.groupe.rotation.set(0, -0.06, 0); this.autre.groupe.visible = true; this.pMain('vraie').copy(m); this.pMain('fausse').copy(b).add(V(0, 0.7, 0.3)); if (this.gele) this.gele.visible = false; this.figure.visible = false;
  }
  private atteindre(s: number) { if (this.siege || this.chute || this.choisi) return; for (const q of REPRISES) if (q > this.reprise && s >= q && s < q + 30) this.reprise = q; }
  /** Un passage qui manquait se reconstruit. */
  private ouvrir(n: string) { const r = this.r; this.libres.add(n); r.cieux.tenir_(this.libres); r.son.cri_('rebours', 1.2, 1.2, 0.7); r.son.cri_('effondre', 0.8, 1.4, 0.5); r.retro.parasites = 0.08; }

  // ------------------------------------------------------------ outils de scène
  private jouer(l: Plan[], apres?: () => void) { const r = this.r, a = r.joueur.lacet, p = r.joueur.p.clone(); r.calmer(); r.soeur.groupe.visible = false; r.changer('cine'); r.cine.jouer(l, () => { r.changer('jeu'); r.joueur.replacer(p.z, p.x); r.joueur.p.y = p.y; r.joueur.lacet = a; r.joueur.arme.jouer('sortie'); apres?.(); }); }
  private vue(a: THREE.Vector3, b: THREE.Vector3, fov: number, flot = 1) { this.r.cine.camera(a.x, a.y, a.z, b.x, b.y, b.z, fov, this.r.temps(), flot); }
  private passe(n: string) { if (this.vus.has(n) || this.s < MOMENTS5[n] || this.s > MOMENTS5[n] + 70 || this.chute) return false; this.vus.add(n); return true; }
  /** Un monstre, `T` fois sa taille. Il encaisse plus, il n'est pas plus lent. */
  private gros<M extends Mob = Mob>(n: string, p: THREE.Vector3, T: number, k = AILLEURS) { const m = this.r.betes.naitre(n, p.x, p.z, k) as M; m.f = { ...m.f, taille: T * (n === 'crieur' ? 1.3 : 1), vitesse: m.f.vitesse * (1 + (T - 1) * 0.14), portee: n === 'tireur' || n === 'veilleur' || n === 'epingleuse' || n === 'crieur' ? m.f.portee * 1.3 : m.f.portee }; m.pv *= 1 + (T - 1) * 0.62; return m; }
  private tireur(nid: string, T: number) { const i = ile(nid), m = this.gros<Tireur>('tireur', V(i.x, 0, C0 - i.n), T); m.poste = V(i.x, i.y, C0 - i.n); m.p.copy(m.poste); m.f.portee = 90; return m; }
  private cou(p: THREE.Vector3, T: number) { const m = this.r.betes.ajouter(new CouCasse(p.x, p.z)); m.grandir(T); m.pv *= 1.5; return m; }
  private geante(g: number, p: THREE.Vector3) { const o = this.r.ombres.naitre(p.x, p.z); if (o) this.r.ombres.grandir(o, g); return o; }
  /** Une roue d'yeux qui fait sa ronde. */
  private ronde(p: THREE.Vector3, T: number, l: THREE.Vector3[]) { const v = this.gros<Veilleur>('veilleur', p, T); v.f = { ...v.f, vitesse: 3.4, degats: 2 }; v.pv = 20 + T * 14; v.ronde = l; return v; }
  private sept(n: string, l: [number, number][]) { return l.map(([u, v]) => this.r.cieux.pt(n, u, v)); }
  private tenir(nom: string, duree: number, vagues: Siege['vagues'], fin: () => void) { this.siege = { t: 0, duree, vagues, n: 0, fin: () => { this.faits.add(nom); fin(); } }; }
  private fumee(p: THREE.Vector3, n: number, e: number) { this.r.part.jet(p, { n, couleur: Math.random() < 0.5 ? CLAIR : '#a9a79c', taille: 0.2 + 0.12 * e, vie: 2.8, vitesse: 3 * e, etale: 0.9, dir: HAUT, poids: 0.8, frein: 1.4, rayon: 1.2 * e }); }

  // ------------------------------------------------------------ scènes
  private ouverture(): Plan[] {
    const r = this.r, h = r.cine.heros, c = r.cine, z0 = C0 - 2;
    return [
      { duree: 6, texte: 'De l’autre côté, il fait jour.', debut: () => { r.paupieres(0); r.son.silence(3); r.plusTard(1.4, () => r.son.verre_()); }, image: (k, s, dt) => { r.paupieres(lisse(s, 0.8, 2.8)); c.acteur(h, 0, z0 + 5 - s * 0.9, Math.PI, r.temps(), dt, 0.9, 'arme'); const p = h.groupe.position; this.vue(V(p.x + 0.9, p.y + 0.35 + k * 0.2, p.z - 2.3), V(p.x - 0.1, p.y + 1.35, p.z), 44); } },
      { duree: 8.5, texte: 'Il ne se cache plus derrière le ciel.', debut: () => { r.son.trompe(1.5); r.son.cri_('choeur', 1, 0.6, 1); }, image: (k, s, dt) => { void s; c.acteur(h, 0, z0, Math.PI, r.temps(), dt, 0, 'arme'); h.tete.rotation.x = -0.35; const e = doux(k); this.vue(V(1.1 + e * 1.6, 0.9 + e * 3.4, z0 + 2.6 + e * 15), V(4 + e * 6, 3 + e * 17, z0 - 40), 50 + e * 14); } },
      { duree: 8, texte: 'Quelqu’un a bâti jusqu’ici. Puis quelqu’un a cassé.', debut: () => { h.groupe.visible = false; }, image: (k) => { const e = doux(k), i = ile('narthex'); this.vue(V(-34 + e * 30, 26 + e * 12, C0 - 24 - e * 60), V(i.x + 4, 12 + e * 16, C0 - i.n - 60 - e * 60), 62); } },
      { duree: 4.5, texte: 'Elle est passée la première.', debut: () => r.son.notes([69, 72, 76], 0.7), image: (k, s, dt) => { const g = r.soeur, q = r.cieux.pt('portail', 0, 3); g.groupe.visible = s > 0.2; g.groupe.position.copy(q); g.groupe.rotation.y = Math.PI + 0.2; g.animer(r.temps(), { v: 0, phase: 0, vent: 1.4 }); void dt; this.vue(q.clone().add(V(-1.6 + k * 0.5, 0.9, 7.5 - k)), q.clone().add(V(0.5, 2.2, -8)), 46); } },
    ];
  }
  private panorama(): Plan[] {
    const r = this.r, c = r.cieux, p = c.pt('palier1', 0, -3), G = c.geants[0];
    return [{ duree: 8, texte: 'Ils marchent dans les nuages. Ils n’arrivent jamais.', debut: () => { r.cine.heros.groupe.visible = false; r.son.trompe(1.3); G.k = 0.42; }, image: (k) => { const q = G.g.groupe.position.clone().add(V(0, 130, 0)); this.vue(p.clone().add(V(3 - k * 3, 2 + k * 5, 6)), q, 58 - k * 12); } }, { duree: 6.5, debut: () => { r.son.cri_('hurle', 0.8, 0.35, 1); }, image: (k) => { const v = this.flottants[0]?.v.corps.position ?? c.pt('nef', 0, 60, 60); this.vue(p.clone().add(V(-3 + k, 3 + k * 2, 5)), v.clone(), 60 - k * 18); } }];
  }
  private montreArretee(): Plan[] {
    const r = this.r, c = r.cieux, p = c.pt('horloge', 0, 4.6, 1.3), h = r.cine.heros; let a = 0;
    return [{ duree: 5, texte: '4 h 12. La trotteuse attend quelqu’un.', image: (k, s, dt) => { const q = c.pt('horloge', 0.2, 2.6); r.cine.acteur(h, q.x, q.z, Math.atan2(p.x - q.x, p.z - q.z), r.temps(), dt, 0, 'marche', q.y); h.epaules[0].rotation.set(-1.2, 0, 0.1); h.coudes[0].rotation.x = -0.5; h.tendre(); this.vue(c.pt('horloge', 2.1 - k * 0.5, 3.2 - k * 0.2, 1.75), p.clone().add(V(0, 0.15 + k * 0.5, 0)), 50 - k * 8); void s; } },
      { duree: 5.5, debut: () => { r.son.cri_('rebours', 1.4, 0.5, 0.8); }, image: (k, s) => { h.groupe.visible = true; if (s > 1.2 && !a) { a = 1; r.retro.negatif = 0.12; r.retro.gel = 0.2; r.son.cri_('cloche', 1.5, 0.35, 1); r.joueur.secousse = 0.7; } const o = c.pt('horloge', 0, 7, 6.2); this.vue(c.pt('horloge', -5 + k * 3, -9, 2.2 + k * 1.4), o, 62 - k * 8); } }];
  }
  private entreeCathedrale(): Plan[] { const r = this.r, c = r.cieux; return [{ duree: 8.5, texte: 'Ils priaient pour qu’il ferme les yeux. Rien qu’une fois.', debut: () => { r.cine.heros.groupe.visible = false; r.son.cri_('cantique', 1.1, 0.8, 1); r.son.cri_('cloche', 1, 0.5, 1); }, image: (k) => { const e = doux(k); this.vue(c.pt('cathedrale', -3 + e * 3, -46 + e * 40, 3 + e * 7), c.pt('choeur', 0, 8, 15), 66 - e * 10); } }]; }
  private entreeDoubles(): Plan[] {
    const r = this.r, c = r.cieux, h = r.cine.heros;
    return [{ duree: 7, texte: 'Ce ne sont pas des soldats.', debut: () => { r.son.silence(6); }, image: (k) => { h.groupe.visible = false; const e = doux(k); this.vue(c.pt('doubles', -9 + e * 5, -38 + e * 16, 1 + e * 0.6), c.pt('doubles', 3, -22 + e * 12, 1.2), 50); } }, { duree: 5, texte: 'C’est toi. À chaque fois.', debut: () => r.son.coeur(1.2), image: (k, s, dt) => { void s; const q = c.pt('doubles', 0, -42); r.cine.acteur(h, q.x, q.z, Math.PI, r.temps(), dt, 0, 'arme', q.y); this.vue(V(q.x + 1.1, q.y + 1.7, q.z + 2.4 - k * 0.5), V(q.x - 0.5, q.y + 1.5, q.z - 8), 44); } }];
  }
  private deuxSoeurs(): Plan[] {
    const r = this.r, c = r.cieux, h = r.cine.heros, S = this.statue.groupe.position, A = this.autre.groupe.position;
    return [{ duree: 6.5, texte: 'Elles sont deux.', debut: () => { r.son.silence(8); }, image: (k, s, dt) => { void s; const q = c.pt('pupille', 0, -9); r.cine.acteur(h, q.x, q.z, Math.PI, r.temps(), dt, 0, 'arme', q.y); this.vue(V(q.x + 0.4, q.y + 1.2 + k * 1.2, q.z + 4 + k * 2), V(q.x, q.y + 5 + k * 3, q.z - 26), 58); } },
      { duree: 5, texte: 'La pierre ne s’est arrêtée qu’à sa main.', image: (k) => { h.groupe.visible = false; const m = this.pMain('vraie'); this.vue(m.clone().add(V(-this.cote * (0.9 - k * 0.2), 0.12, 0.85)), m.clone().lerp(S.clone().add(V(0, 0.95, 0)), 0.3 * k), 36); } },
      { duree: 5, texte: 'Celle qui t’a guidé attend, elle aussi.', debut: () => r.son.notes([69, 72, 76, 74], 0.7, 0.6), image: (k) => { this.vue(A.clone().add(V(this.cote * (0.9 - k * 0.3), 0.95, 1.9 - k * 0.4)), A.clone().add(V(0, 0.88, 0)), 38); } }];
  }

  // ------------------------------------------------------------ le choix, et ses deux fins
  private choix(q: 'vraie' | 'fausse') { const r = this.r; if (this.choisi) return; this.choisi = q; r.calmer(); r.betes.vider(); r.son.silence(6); r.joueur.arme.jouer('sortie'); r.changer('cine'); if (q === 'vraie') r.cine.jouer(this.finBonne(), () => this.terminer('bonne')); else r.cine.jouer(this.finMauvaise(), () => this.terminer('mauvaise')); }
  private terminer(f: 'bonne' | 'mauvaise') { const r = this.r; garder('fin', f); r.changer('fin'); r.paupieres(0); r.titre('Low Ruins', f === 'bonne' ? 'Fin. Tu lui tiens encore la main.' : 'Fin. Tu n’as jamais bougé.', 8); r.plusTard(9.5, () => { r.ailleurs(false); if (this.gele) this.gele.visible = false; r.paupieres(1); this.ch.rendre(); r.fin(); }); }
  /** Il est à genoux, les bras autour de quelqu'un. `k` : 0 bras ouverts, 1 refermés. */
  private etreindre(h: Personnage, p: THREE.Vector3, ry: number, k: number) { h.groupe.visible = true; h.animer(this.r.temps(), { v: 0, phase: 0, pose: 'genou', vent: 0.5 }); h.groupe.position.copy(p); h.groupe.rotation.set(0, ry, 0); h.torse.rotation.set(0.12 + 0.2 * k, 0, 0); h.tete.rotation.set(0.15 + 0.12 * k, 0.32 * k, 0.12 * k); for (const [i, s] of [[0, -1], [1, 1]] as const) { h.epaules[i].rotation.set(-1.32 - 0.05 * i, s * -0.62 * k + s * 0.25 * (1 - k), s * 0.12); h.coudes[i].rotation.set(-0.25 - 0.75 * k, 0, s * -0.55 * k); } h.tendre(); }
  private blottir(q: Personnage, k: number) { q.animer(this.r.temps(), { v: 0, phase: 0, vent: 0.7 }); q.torse.rotation.set(0.14 * k, 0, 0); q.tete.rotation.set(0.1 * k, -0.5 * k, 0.16 * k); for (const [i, s] of [[0, -1], [1, 1]] as const) { q.epaules[i].rotation.set(-1.75 * k, s * -0.45 * k, s * 0.1); q.coudes[i].rotation.set(-0.7 * k, 0, 0); } }
  private finBonne(): Plan[] {
    const r = this.r, c = r.cieux, h = r.cine.heros, S = this.statue, p = S.groupe.position.clone(), o = this.autre, y = p.y, devant = (d: number, u = 0) => p.clone().add(V(u, 0, d)); let a = 0, b = 0; const cl = this.cote;
    const main = this.pMain('vraie').clone(), bruit = (q: THREE.Vector3, n: number) => { r.part.jet(q, { n, couleur: '#cfc9bb', taille: 0.05, vie: 1.4, vitesse: 1.1, etale: 1, poids: 5, rayon: 0.12 }); };
    /** Il glisse jusqu'à ce que sa main droite soit dans la sienne. */
    const joindre = () => { h.groupe.updateMatrixWorld(true); const m = h.mains[0].localToWorld(V(0, -0.075, 0)); h.groupe.position.x += main.x - m.x; h.groupe.position.z += main.z + 0.03 - m.z; };
    const cote = (dt: number, d = 0) => { // côte à côte, main dans la main, face à lui
      void dt; h.animer(r.temps(), { v: 0, phase: 0, pose: 'marche', vent: 0.8 }); r.cine.arme.visible = false; h.groupe.visible = true; h.groupe.position.set(p.x - 0.32, y, p.z - 3 - d); h.groupe.rotation.set(0, Math.PI, 0); h.tete.rotation.x = -0.28; h.epaules[0].rotation.set(0.04, 0, -0.2); h.coudes[0].rotation.set(-0.12, 0, 0); h.tendre(); S.animer(r.temps() + 2, { v: 0, phase: 0, vent: 1.1 }); S.groupe.visible = true; S.groupe.position.set(p.x + 0.26, y, p.z - 3 - d); S.groupe.rotation.set(0, Math.PI, 0); S.tete.rotation.x = -0.34; S.epaules[1].rotation.set(0.05, 0, 0.98); S.coudes[1].rotation.set(-0.12, 0, 0.62); };
    /** L'éclat, dans l'autre main. */
    const lever = (e: number) => { h.epaules[1].rotation.set(-0.62 * e, -0.35 * e, 0.1); h.coudes[1].rotation.set(-1.25 * e, 0, 0); h.tete.rotation.set(0.14 * e - 0.28 * (1 - e), -0.12 * e, 0); h.tendre(); };
    return [
      { duree: 5.5, texte: 'Elle est chaude.', debut: () => { r.son.coeur(1); }, image: (k, s, dt) => { r.cine.acteur(h, p.x + 0.12, p.z + 0.98, Math.PI, r.temps(), dt, 0, 'genou', y); r.cine.arme.visible = false; h.epaules[0].rotation.set(-1.25, 0.1, 0.18); h.coudes[0].rotation.set(-0.3, 0, 0); h.tete.rotation.set(0.05, 0, 0); h.tendre(); joindre(); o.animer(r.temps(), { v: 0, phase: 0, vent: 1 }); this.vue(main.clone().add(V(-cl * (0.8 - k * 0.15), 0.1, 0.35)), main.clone().add(V(0, 0.02, 0.05)), 34 - k * 4); if (s > 3.4) { const w = lisse(s, 3.4, 5.5) * 0.24; if (this.cs.chair(w)) { bruit(main, 24); r.son.pierre(1.6); r.son.craque(); } } } },
      { duree: 7.5, debut: () => { r.son.notes([57, 64, 69, 72, 76], 0.5); r.son.cri_('choeur', 0.8, 0.9, 1); }, image: (k, s, dt) => { r.cine.acteur(h, p.x + 0.12, p.z + 0.98, Math.PI, r.temps(), dt, 0, 'genou', y); r.cine.arme.visible = false; h.epaules[0].rotation.set(-1.25, 0.1, 0.18); h.coudes[0].rotation.set(-0.3, 0, 0); h.tendre(); joindre(); if (this.cs.chair(0.24 + 0.78 * lisse(s, 0.2, 5.2))) { bruit(p.clone().add(V(0, 0.4 + Math.random() * 0.6, 0.1)), 46); this.fumee(p.clone().setY(y + 0.4), 10, 0.5); r.son.pierre(2); if (Math.random() < 0.5) r.son.craque(); r.joueur.secousse = 0.2; } S.tete.rotation.x = -0.12 + 0.2 * lisse(s, 4.6, 6.4); if (s > 5 && !a) { a = 1; r.son.respirer(true, 'peur', 0.5); } this.vue(p.clone().add(V(-cl * (1.7 - k * 0.7), 1.05 - k * 0.1, 1.5 - k * 0.55)), p.clone().add(V(0, 0.78, 0.1)), 42 - k * 8); } },
      { duree: 5, texte: 'L’autre n’a jamais été qu’une image.', debut: () => { const q = o.groupe.position; this.vue(q, q, 40); }, image: (k, s) => { S.groupe.visible = true; h.groupe.visible = true; const q = o.groupe.position; o.animer(r.temps(), { v: 0, phase: 0, vent: 0.2 }); if (s > 1.8 && !b) { b = 1; r.son.cri_('verre', 1.6, 0.7, 0.8); r.son.verre_(); r.retro.eclair = 0.5; o.groupe.visible = false; r.part.jet(q.clone().add(V(0, 0.6, 0)), { n: 170, couleur: '#cfe4e6', taille: 0.09, vie: 2.4, vitesse: 1.7, etale: 1, poids: 2.4, rayon: 0.32, eclat: 1.5 }); r.part.jet(q.clone().add(V(0, 0.6, 0)), { n: 60, couleur: '#2b4a52', taille: 0.12, vie: 2, vitesse: 1.2, etale: 1, poids: 3, rayon: 0.3 }); } this.vue(q.clone().add(V(cl * 1.1, 1, 2 - k * 0.5)), q.clone().add(V(0, 0.75, 0)), 42); } },
      { duree: 9, texte: 'Tu ne la lâches plus.', debut: () => { r.son.notes([69, 72, 76, 74, 69, 67, 69], 0.85, 0.9); this.cs.chair(1); }, image: (k, s) => { const e = lisse(s, 0.2, 2.2); this.etreindre(h, devant(0.62 - 0.27 * e), Math.PI, e); r.cine.arme.visible = false; S.groupe.position.copy(p); S.groupe.rotation.y = 0; this.blottir(S, e); const w = cl * (2.15 - k * 1.05); this.vue(p.clone().add(V(Math.sin(w) * 2.1, 0.95 + k * 0.35, 0.2 + Math.cos(w) * 2.1)), p.clone().add(V(0, 0.82, 0.18)), 38 - k * 5); } },
      { duree: 10, texte: 'Pour une fois, c’est vous qui le regardez.', debut: () => { r.son.trompe(1.2); }, image: (k, s, dt) => { void s; cote(dt); const e = doux(k); this.vue(V(p.x + 0.1, y + 0.75 + e * 2.6, p.z - 0.6 + e * 10), V(p.x + 0.3 + e * 1.5, y + 1.6 + e * 7, p.z - 14), 40 + e * 20); } },
      { duree: 9, texte: 'L’éclat est encore dans ta poche.', debut: () => { r.son.silence(6); this.eclat.visible = true; }, image: (k, s, dt) => { // on ne voit qu'une moitié de l'image
        cote(dt); const e = lisse(s, 0.4, 2); lever(e); const m = V(p.x - 0.2, y + 1.3 - 0.4 * (1 - e), p.z - 3.6); this.eclat.position.copy(m); this.eclat.scale.setScalar(0.44); this.eclat.lookAt(p.x + 0.12, y + 1.66, p.z - 2.5); this.reflet = { p: V(p.x - 0.03, y + 1.3, p.z - 5), vers: V(p.x - 0.03, y + 1.08, p.z - 3), fov: 46 }; this.vue(V(p.x + 0.16 - k * 0.03, y + 1.66 - k * 0.05, p.z - 2.3 - k * 0.35), m.clone().add(V(0.04, -0.02, 0)), 42 - k * 8); } },
      { duree: 5.5, texte: 'Il est seul, dans le verre.', image: (k, s, dt) => { cote(dt); lever(1); this.vue(V(p.x + 0.13, y + 1.61, p.z - 2.65 - k * 0.1), this.eclat.position.clone().add(V(0.02, 0, 0)), 32 - k * 5); void s; } },
      { duree: 9, debut: () => { this.reflet = null; this.eclat.visible = false; r.son.verre_(); r.son.notes([69, 67, 64, 69], 1.1, 0.8); }, image: (k, s, dt) => { // il range l'éclat. Elle serre plus fort.
        cote(dt); S.tete.rotation.set(-0.16, 0.75 * lisse(s, 1, 2.6), 0); h.tete.rotation.set(0.16, -0.6 * lisse(s, 2.4, 4), 0); const e = doux(k); this.vue(V(p.x - 0.4 + e * 0.6, y + 0.85 + e * 0.3, p.z - 4.9 - e * 3.4), V(p.x - 0.02, y + 0.98, p.z - 3), 40 + e * 6); r.paupieres(1 - lisse(s, 7.4, 8.8)); void s; } },
    ];
  }
  private finMauvaise(): Plan[] {
    const r = this.r, c = r.cieux, h = r.cine.heros, S = this.statue, p = S.groupe.position.clone(), y = p.y, o = this.autre, q = o.groupe.position.clone(), main = this.pMain('vraie').clone(); let a = 0, b = 0, w0 = 0; const cl = this.cote; void c;
    return [
      { duree: 6, texte: 'Sa main est froide. Lisse.', debut: () => r.son.silence(9), image: (k, s, dt) => { r.cine.acteur(h, q.x, q.z + 0.95, Math.PI, r.temps(), dt, 0, 'genou', y); r.cine.arme.visible = false; h.epaules[0].rotation.set(-1.2, 0.1, 0.2); h.coudes[0].rotation.set(-0.35, 0, 0); h.tendre(); o.animer(r.temps(), { v: 0, phase: 0, vent: 0.4 }); o.tendreMain(lisse(s, 0.2, 1.4)); o.tete.rotation.set(0.05, 0, 0.35 * lisse(s, 3, 5)); this.vue(q.clone().add(V(cl * (1.2 - k * 0.5), 0.95, 1.5 - k * 0.4)), q.clone().add(V(0, 0.82, 0.3)), 40 - k * 6); } },
      { duree: 3.2, debut: () => { r.son.cri_('verre', 1.8, 0.6, 1); r.son.cri_('rire', 0.9, 0.7, 1); r.retro.negatif = 0.08; r.retro.bug = 0.5; o.groupe.visible = false; r.part.jet(q.clone().add(V(0, 0.6, 0)), { n: 220, couleur: '#cfe4e6', taille: 0.09, vie: 2.4, vitesse: 2.4, etale: 1, poids: 3, rayon: 0.34, eclat: 1.5 }); }, image: (k, s, dt) => { void s; r.cine.acteur(h, q.x, q.z + 0.95, Math.PI, r.temps(), dt, 0, 'genou', y); r.cine.arme.visible = false; h.epaules[0].rotation.set(-1.2, 0.1, 0.2); h.coudes[0].rotation.set(-0.35, 0, 0); h.tete.rotation.y = -cl * 1.1 * lisse(k, 0.5, 0.9); h.tendre(); this.vue(q.clone().add(V(cl * 0.6, 1.4, 2.6)), q.clone().add(V(0, 0.8, 0.4)), 48); } },
      { duree: 6.5, texte: 'Elle t’a vu choisir.', debut: () => { r.son.enfant('pleurs', 0.7, 0.9); }, image: (k, s) => { h.groupe.visible = false; if (s > 1.6 && !a) { a = 1; this.cs.chair(-1); r.son.pierre(3); r.son.craque(); r.son.coeur(1.2); r.part.jet(main, { n: 20, couleur: '#cfc9bb', taille: 0.04, vie: 1, vitesse: 0.6, etale: 1, poids: 4, rayon: 0.08 }); } this.vue(main.clone().add(V(-cl * 0.7, 0.14, 0.5 + k * 0.4)), main.clone().lerp(p.clone().add(V(0, 0.95, 0)), lisse(s, 2.6, 5.5)), 32 + k * 6); } },
      { duree: 8.5, texte: 'Non. Non, non, non.', debut: () => { r.son.respirer(true, 'peur', 1); r.son.cri_('plainte', 0.9, 0.7, 1); }, image: (k, s) => { const e = lisse(s, 1.4, 3.6), f = lisse(s, 0, 1.8); r.cine.arme.visible = false; this.etreindre(h, V(THREE.MathUtils.lerp(q.x, p.x, f), y, THREE.MathUtils.lerp(q.z + 0.95, p.z + 0.62 - 0.27 * e, f)), Math.PI, e); this.vue(p.clone().add(V(-cl * (2.2 - k * 0.9), 0.75 + k * 0.4, 1.7 - k * 0.7)), p.clone().add(V(0, 0.75, 0.25)), 44 - k * 8); } },
      { duree: 9.5, debut: () => { r.son.cri_('colosse', 0.7, 0.5, 1); this.etreindre(h, p.clone().add(V(0, 0, 0.35)), Math.PI, 1); h.groupe.updateMatrixWorld(true); this.ch.mesurer(p.clone().add(V(0, 0.8, 0.1))); }, image: (k, s) => { r.cine.arme.visible = false; const f = Math.max(0, 1 - s / 7.5); void f; const w = lisse(s, 0.6, 7.6) * 1.05; if (w > w0 + 0.02) { w0 = w; if (this.ch.pierre(w)) { r.son.pierre(2.2); if (Math.random() < 0.6) r.son.craque(); r.part.jet(p.clone().add(V((Math.random() - 0.5) * 0.4, 0.5 + Math.random(), 0.5)), { n: 22, couleur: '#cfc9bb', taille: 0.05, vie: 1.3, vitesse: 0.5, etale: 1, poids: 3, rayon: 0.2 }); } } if (s > 7.7 && !b) { b = 1; r.son.coeur(1.4); r.son.silence(8); } const an = 2.15 - k * 1.45; this.vue(p.clone().add(V(Math.sin(an) * -cl * 2.3, 1.15, 0.3 + Math.cos(an) * 2.3)), p.clone().add(V(0, 0.85, 0.25)), 42 - k * 4); } },
      { duree: 9, texte: 'Il observe. Il n’a jamais rien fait d’autre.', debut: () => r.son.trompe(1.2), image: (k) => { r.cine.arme.visible = false; h.groupe.visible = true; const e = doux(k); this.vue(p.clone().add(V(0.4 + e * 1.5, 1.1 + e * 5, 3 + e * 17)), p.clone().add(V(0.5 + e * 2, 1 + e * 9, -12)), 44 + e * 18); r.paupieres(1 - lisse(k, 0.86, 1)); } },
      { duree: 10, debut: () => { h.groupe.visible = false; S.groupe.visible = false; r.ailleurs(true); this.figer(); r.son.silence(1); r.son.cri_('sifflement', 0.7, 0.3, 1); }, image: (k, s) => { r.paupieres(lisse(s, 0.4, 2.6)); const g = this.gele!.position; this.vue(g.clone().add(V(1.7 - k * 0.5, 0.75 + k * 0.1, 2.1 - k * 0.3)), g.clone().add(V(0, 0.85, -0.1)), 42 - k * 4); } },
      { duree: 12, texte: 'Le sable est monté. Personne n’est jamais parti d’ici.', debut: () => r.son.notes([57, 60, 64, 57], 1.6, 0.8), image: (k, s) => { const g = this.gele!.position, e = doux(k); this.vue(g.clone().add(V(1.2 + e * 9, 1.1 + e * 9.5, 2.4 + e * 22)), g.clone().add(V(-e * 2, 0.8 + e * 3.5, -e * 16)), 44 + e * 14); r.paupieres(1 - lisse(s, 10, 11.7)); } },
    ];
  }
  /** Ta statue, dans le désert du premier arc : les bras refermés sur rien. */
  private figer() { const r = this.r, h = r.cine.heros; if (!this.gele) { this.ch.rendre(); this.etreindre(h, V(), 0, 1); r.cine.arme.visible = false; const p = h.groupe.position.clone(); h.groupe.position.set(0, 0, 0); h.groupe.rotation.set(0, 0, 0); this.gele = new THREE.Mesh(mouler(h.groupe, 0.016), statuaire); this.gele.castShadow = this.gele.receiveShadow = true; h.groupe.position.copy(p); r.scene.add(this.gele); } h.groupe.visible = false; r.desertLieu(this.gele); this.gele.visible = true; }

  // ------------------------------------------------------------ au fil du chemin
  private scenario() {
    const r = this.r, { son } = r, c = r.cieux, j = r.joueur, S = (n: string, l: [number, number][]) => this.sept(n, l);
    // I. le parvis
    if (this.passe('pas')) r.dire('Les pierres viennent à toi. Espace pour sauter.', 5);
    if (this.passe('portail')) { this.flotter('jonction', -110, 40, 60, 11, 0, 420); son.cri_('cloche', 0.7, 0.45, 1); }
    if (this.passe('narthex')) { r.rythmer(3, 2); r.surgir({ courent: 3, cachees: 1 }); r.dire('Ici, même les ombres ont grandi.', 4.5); }
    if (this.passe('narthex2')) { this.tireur('nid1', 2.4); r.rythmer(4, 2); r.surgir({ courent: 3 }); }
    if (this.passe('fourche')) { r.dire('Deux ponts. Elle est déjà de l’autre côté.', 5); son.enfant('ouEsTu', 0.9); }
    if (this.passe('jonction')) { son.silence(3); this.ronde(c.pt('jonction', 9, 4), 3, S('jonction', [[9, 4], [0, 12], [-10, 2], [0, -10]])); r.dire('Son regard pèse. Un pas de côté, ou vise la prunelle.', 5); }
    if (this.passe('pont0')) { this.flotter('calvaire', 60, 60, 46, 15, 210, 520); son.cri_('hurle', 0.9, 0.3, 1); r.plusTard(3, () => r.dire('Celui-là est grand comme une église.', 4)); }
    if (this.passe('calvaire')) { r.betes.vider(); this.gros('ronde', c.pt('calvaire', 0, 0), 2.1); r.plusTard(9, () => { r.rythmer(2, 1); r.surgir({ courent: 2 }); }); }
    // II. le cloître, le clocher, la nef brisée
    if (this.passe('vers')) { r.betes.vider(); r.calmer(); son.silence(5); }
    if (this.passe('cloitre')) { const g = this.gros<Guetteuse>('guetteuse', c.pt('cloitre', -14, 6), 2.5); g.appel = c.pt('cloitre', -14, 10); r.dire('Des chants, derrière les colonnes. Trop hauts pour des enfants.', 5); son.cri_('cantique', 0.8, 0.85, 1); }
    if (this.passe('cloitre2')) { this.gros('sonneur', c.pt('cloitre', 6, 12), 2.6); r.plusTard(7, () => { r.rythmer(3, 1); r.surgir({ cachees: 2, courent: 2 }); }); }
    if (this.passe('clocher')) { r.betes.vider(); son.cri_('cloche', 1.3, 0.55, 1); this.gros('vitrier', c.pt('clocher', 6, 8), 2.5); r.rythmer(3, 1); r.surgir({ courent: 2 }); }
    if (this.passe('marches1')) { this.flotter('nef', 90, 30, 70, 16, 380, 700); r.rythmer(3, 2); r.surgir({ courent: 4 }); }
    if (this.passe('vue') && !this.lus.has('vue')) { this.lus.add('vue'); r.betes.vider(); this.jouer(this.panorama()); return; }
    if (this.passe('gue')) { son.silence(6); }
    if (this.passe('nef') && !this.possede.has('mg42')) { r.betes.vider(); r.calmer(); r.dire('Sur l’autel, il n’y a pas de dieu. Il y a une mitrailleuse.', 5.5); }
    // III. les marches, l'horloge, le jardin
    if (this.passe('marches2')) { r.rythmer(4, 2); r.surgir({ courent: 5 }); }
    if (this.passe('palier2')) { son.silence(3); r.plusTard(1.8, () => { this.cou(c.pt('marches3', 0, 2), 2.1); son.craque(); r.dire('Ne la quitte pas des yeux.', 4); }); }
    if (this.passe('horloge')) { r.betes.vider(); r.calmer(); son.silence(8); r.dire('Une seule montre, pour tout le monde.', 4.5); }
    if (this.passe('marches4')) { this.geante(5, c.pt('marches4', 0, 9)); r.rythmer(4, 2); r.surgir({ courent: 3 }); }
    if (this.passe('palier3')) { r.betes.vider(); this.gros<Crieur>('crieur', c.pt('palier3', 1, 6), 2.3); this.tireur('nid6', 2.4); r.dire('Tire quand il ouvre la bouche.', 4); }
    if (this.passe('pont4')) { r.betes.vider(); this.ronde(c.pt('girouette', 0, 4), 4, S('girouette', [[4, 6], [-6, 2], [0, -12], [0, -28]])); this.flotter('palier4', -100, 10, 50, 14, 690, 1000); }
    if (this.passe('girouette')) { r.rythmer(3, 2); r.surgir({ courent: 3 }); }
    if (this.passe('pont5')) { this.geante(6, c.pt('palier4', 0, 3)); son.trompe(1.2); }
    if (this.passe('vent')) { r.betes.vider(); r.calmer(); son.silence(5); son.cri_('sifflement', 0.6, 0.3, 1); }
    if (this.passe('jardin')) { r.dire('Des morceaux de ciel, plantés comme des arbres. L’un d’eux respire.', 5.5); for (const [u, v, T] of [[-9, 8, 2.4], [10, 14, 2.8], [-4, 21, 2.2]]) this.gros('vitrier', c.pt('jardin', u, v), T); }
    if (this.passe('jardin2')) { const g = this.gros<Guetteuse>('guetteuse', c.pt('jardin', 10, 14), 2.6); g.appel = c.pt('jardin', 12, 20); r.rythmer(3, 1); r.surgir({ cachees: 2, courent: 2 }); }
    if (this.passe('terrasse')) { r.betes.vider(); r.calmer(); r.soigner(4); son.silence(4); }
    // IV. le lac
    if (this.passe('lac')) { son.silence(3); this.foule.visible = this.lui.visible = true; r.dire('Il est tombé d’un bloc. On y voit tout le ciel. On s’y voit moins.', 6); }
    if (this.passe('lac2')) { son.cri_('foule', 0.7, 0.4, 1); r.plusTard(2, () => r.dire('Il y a du monde, dessous.', 4)); }
    if (this.passe('lac3')) { son.cri_('verre', 1.4, 0.5, 1); j.secousse = 0.5; this.lui.visible = false; const p = j.p.clone().add(V(0, 0, 7)); this.gros('echo', p, 2.6); r.dire('Ce qui marchait sous toi est remonté.', 4.5); r.plusTard(6, () => { r.rythmer(6, 3); r.surgir({ courent: 8 }); this.foule.visible = false; }); r.plusTard(18, () => this.ronde(c.pt('lac', 26, 40), 5, S('lac', [[26, 40], [-20, 46], [-30, 10], [18, 6]]))); }
    if (this.passe('lac4')) { this.gros('maree', c.pt('lac', 3, 56), 2.8); r.rythmer(5, 2); r.surgir({ courent: 5 }); son.trompe(1.2); }
    // les campaniles
    if (this.passe('greve')) { r.betes.vider(); r.calmer(); son.silence(4); this.flotter('campanile2', 100, 40, 60, 18, 1080, 1420); }
    if (this.passe('marches7')) { this.tireur('nid10', 2.6); r.rythmer(3, 2); r.surgir({ courent: 3 }); }
    if (this.passe('campanile1')) { this.gros('sonneur', c.pt('campanile1', 2, 6), 3); son.cri_('cloche', 1.5, 0.4, 1); r.dire('Il a trouvé une cloche à sa taille. Marche doucement.', 5); }
    if (this.passe('pont6')) { r.betes.vider(); this.geante(6, c.pt('campanile2', 0, -4)); r.rythmer(5, 2); r.surgir({ courent: 5 }); }
    if (this.passe('campanile2')) { this.cou(c.pt('campanile2', 3, 8), 2.3); r.rythmer(3, 1); r.surgir({ cachees: 1, courent: 2 }); }
    // V. la cathédrale
    if (this.passe('parvis') && !this.lus.has('vueC')) { this.lus.add('vueC'); r.betes.vider(); this.jouer(this.entreeCathedrale()); return; }
    if (this.passe('nefG')) { r.betes.vider(); r.calmer(); son.silence(3); this.gros('appat', c.repere.chapelleB, 1.5, { a: c.repere.chapelleA, b: c.repere.chapelleB, l: 1.9, h: 3.3 }); r.dire('Un vieux disque, dans la chapelle de gauche. Et quelqu’un qui chantonne.', 5.5); }
    if (this.passe('nefG2')) { r.rythmer(4, 2); r.surgir({ murs: 2, courent: 2 }); }
    if (this.passe('transept') && !this.faits.has('epingle')) { r.betes.vider(); r.calmer(); son.silence(4); this.reprise = D('cathedrale') + 24; r.plusTard(2.4, () => { son.cri_('ongles', 1.4, 0.5, 1); this.gros<Epingleuse>('epingleuse', c.pt('cathedrale', 0, 22), 1.9); this.faits.add('epingle?'); r.dire('Elle recoud la cathédrale. Coupe les fils.', 5); }); r.plusTard(18, () => { if (!this.faits.has('epingle')) { r.rythmer(4, 2); r.surgir({ murs: 1, courent: 3 }); } }); r.plusTard(34, () => { if (!this.faits.has('epingle')) this.gros('couseuse', c.pt('transept', 20, 0), 2.4); }); }
    if (this.passe('choeur')) { son.silence(6); }
    // VI. le chemin des éclats
    if (this.passe('eclats')) { r.betes.vider(); r.calmer(); this.flotter('souvenir3', 90, 0, 40, 17, 1390, 1690); }
    if (this.passe('souvenir1')) { r.dire('Les éclats se souviennent de toi. Pas de la même façon.', 5); }
    if (this.passe('pont2')) { this.tireur('nid7', 2.6); r.rythmer(4, 2); r.surgir({ courent: 4 }); }
    if (this.passe('souvenir2')) { r.betes.vider(); r.eteindre(1); this.gros('couseuse', c.pt('souvenir2', -2, 8), 3); }
    if (this.passe('eclats2')) { r.calmer(); son.silence(4); r.plusTard(2, () => r.ici(j.p.clone().add(V(4, 0, 6)), 50, () => son.enfant('rire', 0.9))); }
    if (this.passe('souvenir3')) { this.gros('vitrier', c.pt('souvenir3', 4, 7), 3); this.gros('vitrier', c.pt('souvenir3', -4, 7), 2.4); }
    if (this.passe('pont7')) { r.betes.vider(); this.ronde(c.pt('souvenir4', 0, 4), 5, S('souvenir4', [[4, 6], [-6, 4], [0, -14], [0, -30]])); r.dire('Ne cours pas en ligne droite.', 4); }
    if (this.passe('souvenir4')) { this.tireur('nid11', 2.6); r.rythmer(3, 2); r.surgir({ courent: 3 }); }
    if (this.passe('fin0')) { r.betes.vider(); r.calmer(); son.silence(5); r.dire('Devant, plus rien ne bouge. C’est qu’ils attendent.', 5); }
    if (this.passe('autel') && !this.faits.has('siege2')) {
      this.reprise = D('autel') + 6; const p = (u: number, v: number) => c.pt('autel', u, v); r.dire('Tous. Ils sont tous là.', 4); son.cri_('tambour', 1.3); son.trompe(1.5);
      this.tenir('siege2', 128, [[1, () => { r.rythmer(8, 3); r.surgir({ courent: 8 }); this.gros('sonneur', p(-14, 14), 2.8); }], [14, () => { this.tireur('nid8', 2.8); this.gros('vitrier', p(16, 6), 2.6); }], [26, () => { this.geante(7, p(4, 24)); son.trompe(1.4); }], [38, () => { r.surgir({ courent: 6 }); this.gros('couseuse', p(-18, -4), 2.6); }], [50, () => { this.ronde(p(0, 22), 5, S('autel', [[0, 22], [20, 2], [0, -18], [-20, 2]])); }], [64, () => { this.gros<Crieur>('crieur', p(10, 18), 2.4); this.tireur('nid9', 2.8); }], [78, () => { r.rythmer(9, 3); r.surgir({ courent: 10 }); this.gros('echo', j.p.clone().add(V(0, 0, 6)), 2.6); }], [94, () => { this.geante(8, p(-8, 24)); this.geante(5, p(14, 14)); son.archet(1.8); }], [108, () => { this.gros('sonneur', p(12, 16), 3); r.surgir({ courent: 6 }); }]], () => { r.betes.vider(); this.ouvrir('marches6'); r.dire('D’un coup, plus personne. Même le vent s’est tu.', 5.5); son.silence(9); });
    }
    // VII. les doubles, et elles
    if (this.passe('marches6')) { son.silence(9); r.betes.vider(); r.calmer(); }
    if (this.passe('doubles') && !this.lus.has('vueD')) { this.lus.add('vueD'); this.jouer(this.entreeDoubles()); return; }
    if (this.passe('doubles2')) { r.plusTard(1, () => son.pasDeTrop()); r.plusTard(7, () => r.dire('Aucun n’est arrivé au bout de la salle.', 4.5)); }
    if (this.passe('dernier')) { son.silence(9); }
    if (this.passe('pupille')) { this.seul = 0; if (!this.lus.has('vueS')) { this.lus.add('vueS'); this.jouer(this.deuxSoeurs()); return; } }
    if (this.faits.has('epingle?') && !this.faits.has('epingle') && !r.betes.liste.some((m) => m instanceof Epingleuse)) { this.faits.add('epingle'); this.faits.delete('epingle?'); r.calmer(); r.betes.vider(); son.silence(4); r.soigner(5); r.plusTard(1.6, () => { this.ouvrir('eclat0'); r.dire('Les fils tombent des voûtes. Derrière l’autel, le chemin revient.', 5); }); }
  }
  /** Un Veilleur grand comme un quartier, aveugle, au large. */
  private flotter(n: string, u: number, v: number, h: number, T: number, s0: number, s1: number) { const p = this.r.cieux.pt(n, u, v, h), w = new Veilleur(p.x, p.z); w.aveugle = true; w.f = { ...w.f, taille: T, vitesse: 1.8 }; w.ronde = [0, 1, 2].map((i) => V(p.x + Math.cos(i * 2.1) * 30, 0, p.z + Math.sin(i * 2.1) * 30)); w.groupe.userData.y = p.y; this.r.cieux.groupe.add(w.groupe); this.flottants.push({ v: w, s0, s1 }); }

  // ------------------------------------------------------------ le vide
  private tomber(dt: number) {
    const r = this.r, j = r.joueur, i = ileEn(j.p.x, j.p.z), pose = this.chute > 0 && Math.abs(j.p.y - this.yAvant) < 1e-3, dessus = i && (pose || solPieds(j.p.x, j.p.z, j.p.y) > j.p.y - 0.12); this.yAvant = j.p.y; if (dessus) {
      if (this.chute) { // la pierre, enfin
        this.chute = 0; r.son.tombe(); r.son.impact(); j.secousse = 1; this.fumee(j.p.clone(), 60, 1.4); r.blesser(1, 0, 1); if (!this.lus.has('chute')) { this.lus.add('chute'); r.dire('On ne tombe pas, ici. On revient.', 5); } }
      this.sur = i; if (i.nom !== this.faux.fork1 && i.nom !== this.faux.fork2 && !i.leve) this.appui.copy(j.p);
    }
    // le pont qui se reflète ne porte pas
    for (const n of ['fork1', 'fork2']) if (dessus && this.sur?.nom === this.faux[n] && !this.faits.has('brise' + n)) { const q = this.sur, v = (j.p.x - q.x) * Math.sin(q.a) + (C0 - j.p.z - q.n) * Math.cos(q.a) + q.p; if (v > q.p * 0.95) this.briser(n); else if (v > q.p * 0.5 && Math.random() < dt * 3) { r.son.cri_('verre', 0.5, 1.6, 0.3); j.secousse = 0.15; } }
    const bas = this.appui.y - 40; if (j.p.y < this.appui.y - 5 && !this.chute) { this.chute = 1; r.son.cri_('sifflement', 0.9, 0.5, 0.6); } if (j.p.y < bas) { // il ressort par le haut
      this.boucle++; const p = { x: this.appui.x, z: this.appui.z }; contenirCieux(p); j.p.set(p.x, this.appui.y + 42, p.z); r.retro.parasites = 0.12; r.retro.restes = 0.5; r.son.parasite(0.3); r.son.verre_(); }
    if (this.chute) { r.retro.restes = Math.max(r.retro.restes, 0.12); if (Math.random() < dt * 30) r.part.jet(r.cam.position.clone().add(V((Math.random() - 0.5) * 5, -5, (Math.random() - 0.5) * 5)), { n: 1, couleur: '#e6ecea', taille: 0.05, vie: 0.6, vitesse: 20, etale: 0.05, dir: HAUT, poids: 0 }); }
  }
  /** Il casse comme ce qu'il est : du verre. */
  private briser(n: string) {
    const r = this.r, c = r.cieux, nom = this.faux[n], i = ile(nom), g = c.ponts[nom]; this.faits.add('brise' + n); i.k = 0; g.visible = false; g.userData.cache = true; r.son.cri_('verre', 1.8, 0.6, 1); r.son.verre_(); r.son.craque(); r.joueur.secousse = 1; r.retro.bug = 0.4; const G = new THREE.Group(), l: THREE.Mesh[] = [], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.6, 0, -0.1, 0.05, 0, 0.8, -0.5, 0, -0.3, 0.05, 0, 0.8, -0.6, 0, 0.4], 3)); geo.computeVertexNormals();
    for (let k = 0; k < 64; k++) { const m = new THREE.Mesh(geo, c.eclatsM), v = (hz(k) * 2 - 1) * i.p, p = c.pt(i, (hz(k + 70) * 2 - 1) * i.l, v); m.position.copy(p); m.rotation.y = hz(k + 9) * 6; m.scale.setScalar(0.7 + hz(k + 30) * 1.7); m.userData = { v: V((hz(k + 11) - 0.5) * 3, -hz(k + 12) * 3, (hz(k + 13) - 0.5) * 3), w: V(hz(k + 14) * 4, hz(k + 15) * 4, hz(k + 16) * 4) }; G.add(m); l.push(m); } c.groupe.add(G); this.casse.push({ g: G, t: 0, l }); r.plusTard(5.5, () => { if (this.actif) r.dire(n === 'fork1' ? 'Il t’avait pourtant l’air plus solide que l’autre.' : 'Elle, elle est passée. Elle ne pèse rien.', 5); });
  }

  // ------------------------------------------------------------ le guide
  private mener(dt: number) {
    const r = this.r, g = r.soeur, j = r.joueur, q = GUIDE[this.guide]; if (!q || r.piege()) return; if (this.siege || this.s > D('autel') - 10) { if (!r.piege()) g.groupe.visible = false; return; } let p = r.cieux.pt(q[0], q[1], q[2]); if (q[0] === 'jonction' && !this.faits.has('brisefork1')) { const f = ile(this.faux.fork1); p = r.cieux.pt(f, 0, f.p + 2.4); p.y = solCieux(p.x, p.z); } if (q[0] === 'terrasse' && !this.faits.has('brisefork2')) { const f = ile(this.faux.fork2); p = r.cieux.pt(f, 0, f.p + 2); p.y = solCieux(p.x, p.z); }
    const d = Math.hypot(p.x - j.p.x, p.z - j.p.z), i = ile(q[0]); if (this.s > avance5(p.x, p.z) + 4) { this.guide++; g.groupe.visible = false; return; } if (i.k < 0.9 || d > 75) { g.groupe.visible = false; return; }
    if (this.guideT > 0) { this.guideT -= dt; g.groupe.visible = Math.floor(this.guideT * 22) % 3 > 0; if (this.guideT <= 0) { this.guide++; g.groupe.visible = false; r.son.parasite(0.15); } return; }
    if (!g.groupe.visible) { g.groupe.position.copy(p); g.groupe.visible = true; } g.groupe.rotation.y = angle(Math.atan2(j.p.x - p.x, j.p.z - p.z) + (d > 24 ? Math.PI : 0)); g.animer(r.temps(), { v: 0, phase: 0, vent: 1.2 }); if (d < 7.5) { this.guideT = 0.45; if (Math.random() < 0.4) r.ici(p, 40, () => r.son.enfant('rire', 0.7)); }
  }

  // ------------------------------------------------------------ le reste
  /** La musique que réclame l'endroit. Ailleurs : le vent, les cloches, et rien. */
  airs(): Airs {
    const s = this.s; if (this.choisi === 'vraie') return { main: 1 }; if (this.choisi) return this.gele?.visible ? { sables: 0.8 } : {}; if (this.siege && this.siege.t > 1) return { tenir: 0.85 }; if (s > D('marches6')) return {}; const p = this.r.joueur.p, d = this.r.cieux.repere.chapelleB ? Math.hypot(p.x - this.r.cieux.repere.chapelleB.x, p.z - this.r.cieux.repere.chapelleB.z) : 99; if (dans(s, D('parvis'), D('cathedrale') + 50) && !this.faits.has('epingle?')) return { bal: 0.8 * Math.max(0, 1 - d / 42) };
    if (s < D('narthex') + 2) return { montagne: 0.85 }; if (dans(s, D('palier1') - 2, D('nef') + 14)) return { ville: 0.7 }; if (dans(s, D('rampe'), D('lac') + 64)) return { oeil: 0.9 }; if (dans(s, D('souvenir1') - 4, D('souvenir4') + 6)) return { route: 0.7 }; return {};
  }
  frayeurs() { const s = this.s; if (this.siege || this.chute || s > D('marches6') || dans(s, D('horloge'), D('horloge') + 20)) return []; return ['rire', 'pas', 'pierre', 'pleurs', 'silhouette', 'appel', 'archet', 'suiveuse', 'apparition', 'gel', 'homme', 'foule', 'course']; }
  private teinte = { c: new THREE.Color(), h: new THREE.Color(), g: new THREE.Color(), a: new THREE.Color(), u: new THREE.Color() };
  private ambiance() {
    const r = this.r, p = r.cam.position, s = avance5(p.x, p.z);
    // [mètre, brume, densité, ciel, sol, force, jour, couleur du jour, taille de l'oeil]
    const A: [number, string, number, string, string, number, number, string, number][] = [[0, '#8fb0b2', 0.0031, '#cfe6e6', '#8f8d80', 1.75, 3.1, '#fff0d2', 2.55], [D('cloitre'), '#a7b6a8', 0.0036, '#dfe6d2', '#8f8a74', 1.8, 3.1, '#ffe9bd', 2.62], [D('nef'), '#b3b19a', 0.0034, '#e6dfc6', '#8f846c', 1.75, 3.2, '#ffdfa8', 2.7], [D('horloge'), '#8facb8', 0.0028, '#cfe2ee', '#868c8c', 1.8, 3.1, '#f6f1e2', 2.78], [D('jardin'), '#7fa5a8', 0.0034, '#c4e2e0', '#7f8c84', 1.8, 2.9, '#eaf6ec', 2.85], [D('lac') + 30, '#9db9c0', 0.0021, '#d8ebf0', '#8f979a', 1.9, 3.2, '#fff4dc', 2.95], [D('campanile1'), '#a9b7b6', 0.0029, '#dde8e6', '#8f8f84', 1.8, 3.1, '#fff0cf', 3], [D('cathedrale'), '#b0a98f', 0.0034, '#e4d9ba', '#8a7e66', 1.75, 3.2, '#ffd998', 3.06], [D('souvenir1'), '#93a9ae', 0.0029, '#d2e2e6', '#878a86', 1.8, 3, '#f8efdc', 3.12], [D('autel'), '#b5ab98', 0.0027, '#e8dcc6', '#8f8470', 1.8, 3.2, '#ffe0ac', 3.2], [D('doubles'), '#a9b3b2', 0.0036, '#dfe6e4', '#8f8f8a', 1.85, 2.8, '#fbf6ea', 3.28], [LONG5 + 40, '#a3b4b4', 0.0018, '#dfeae8', '#94958c', 1.9, 3.2, '#fff0d0', 3.42]];
    let i = 0; while (i < A.length - 2 && s > A[i + 1][0]) i++; const a = A[i], b = A[i + 1], k = lisse(s, a[0], b[0]), m = (n: number) => (a[n] as number) + ((b[n] as number) - (a[n] as number)) * k, T = this.teinte, u = T.u, f = r.scene.fog as THREE.FogExp2; T.c.set(a[1]).lerp(u.set(b[1]), k); T.h.set(a[3]).lerp(u.set(b[3]), k); T.g.set(a[4]).lerp(u.set(b[4]), k); T.a.set(a[7]).lerp(u.set(b[7]), k); const L = this.retenu > 0 ? 1 - this.allure : 0;
    f.color.copy(T.c); f.density = m(2); r.part.brume(T.c, m(2) * 1.1); r.hemi.color.copy(T.h); r.hemi.groundColor.copy(T.g); r.hemi.intensity = m(5) * 0.86; r.soleil.color.copy(T.a); r.soleil.intensity = m(6); r.retro.teinte.set(1 - 0.22 * L, 1, 0.99 + 0.14 * L); r.retro.verse = 0.1 + 0.3 * L; r.ciel.teinter(T.c, false, 0); r.ciel.saigner(0); r.ciel.approcher(m(8), 2.3);
  }
  private sonner(jeu: boolean) { const r = this.r, { son } = r, s = this.s, B = !!this.siege, haut = dans(s, D('marches2'), D('jardin')) || dans(s, D('marches7'), D('campanile2')) ? 1 : 0, fin = s > D('marches6') ? 1 : 0; son.couche('large', (0.5 + 0.35 * haut) * (1 - 0.7 * fin)); son.couche('oasis', dans(s, D('lac'), D('lac') + 70) ? 0.8 : fin ? 0.5 : 0.3); son.couche('caverne', dans(s, D('parvis'), D('choeur') + 20) || dans(s, D('nef') - 6, D('nef') + 70) ? 0.7 : 0); son.couche('tempete', 0.16 * haut + (this.chute ? 0.8 : 0)); son.couche('angoisse', jeu ? Math.min(1, 0.03 + r.peur.niveau * 0.5 + (B ? 0.25 : 0)) : 0); son.couche('sourd', B ? 0.45 : 0); son.couche('neant', this.retenu > 0 ? 0.8 : fin ? 0.4 : 0); son.repertoire = fin ? [['fredon', 0.1, 0.6, 0.8]] : [['cloche', 0.3, 0.4, 0.7], ['cantique', 0.2, 0.7, 0.9], ['choeur', 0.16, 0.6, 0.9], ['plainte', 0.2, 0.5, 0.8], ['colosse', 0.2, 0.3, 0.4], ['sifflement', 0.1, 0.25, 0.4]]; son.cadence = B ? [18, 30] : [9, 19]; }

  /** `dt` : le temps du joueur. Le reste du monde va au rythme de `allure`. */
  avancer(dt0: number, t: number) {
    const r = this.r, c = r.cieux, j = r.joueur, jeu = r.jouable(), s = this.s; if (jeu) { if (this.retenu > 0) { this.retenu -= dt0; if (this.retenu <= 0) { this.retenu = 0; this.repos = TEMPS.repos; r.son.cri_('rebours', 0.8, 1.6, 0.4); r.retro.bug = 0.2; } } else if (this.repos > 0) { this.repos -= dt0; if (this.repos <= 0) r.son.notes([81], 0.1, 0.4); } } const dt = dt0 * this.allure;
    r.ombres.carrure = 2.15; if (!this.gele?.visible) this.ambiance(); this.sonner(jeu); c.lever(dt0, jeu ? j.p : r.cam.position, !jeu && !this.chute && this.vus.size > 0 && s > D('marches6'), (p) => r.ici(p, 40, () => { r.son.pierre(1.4); r.son.cri_('rebours', 0.25, 2, 0.2); })); c.avancer(dt, t, r.cam.position, s, (r.scene.fog as THREE.FogExp2).color); this.salle && (this.salle.g.visible = s > D('autel'));
    if (this.flottants.length) { const S = r.scene_(); S.son = () => {}; for (const f of this.flottants) { f.v.avancer(dt, S); f.v.corps.position.y = (f.v.groupe.userData.y as number) + Math.sin(t * 0.3 + f.s0) * 5; const d = f.v.corps.position.distanceTo(r.cam.position); f.v.groupe.visible = d < 420; } for (const f of this.flottants.filter((q) => s > q.s1 || s < q.s0 - 60)) c.groupe.remove(f.v.groupe); this.flottants = this.flottants.filter((q) => s <= q.s1 && s >= q.s0 - 60); }
    for (const q of this.casse) { q.t += dt; for (const m of q.l) { const u = m.userData as { v: THREE.Vector3; w: THREE.Vector3 }; u.v.y -= 9 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt; m.rotation.z += u.w.z * dt; } if (q.t > 6) c.groupe.remove(q.g); } this.casse = this.casse.filter((q) => q.t <= 6);
    // sous le lac
    if (this.lui.visible) { this.lui.position.set(j.p.x, ile('lac').y, j.p.z); this.lui.rotation.y = j.lacet + Math.PI + 0.5 * Math.sin(t * 0.3); } if (this.foule.visible) for (const g of this.foule.children) { g.rotation.y = Math.atan2(r.cam.position.x - g.position.x, r.cam.position.z - g.position.z); g.scale.set(1 + 0.05 * Math.sin(t * 9 + g.position.x), 1, 1); }
    // pollen d'or, poussière de verre
    this.poussiere += dt * 26; while (this.poussiere > 1) { this.poussiere--; const p = r.cam.position; if (this.gele?.visible) break; r.part.jet(V(p.x + (Math.random() - 0.5) * 30, p.y - 3 + Math.random() * 9, p.z + (Math.random() - 0.5) * 30), { n: 1, couleur: Math.random() < 0.35 ? '#f0c878' : '#e9efec', taille: 0.03, vie: 6, vitesse: 0.4, etale: 0.8, dir: V(0.5, 0.35, 0.3), poids: -0.05, frein: 0.1, eclat: 1.5 }); }
    if (this.autre.groupe.visible && !this.choisi) { this.autre.animer(t, { v: 0, phase: 0, vent: 1 }); const d = V().subVectors(j.p, this.autre.groupe.position); if (jeu && d.length() < 14) { const w = angle(Math.atan2(d.x, d.z) - this.autre.groupe.rotation.y); this.autre.tete.rotation.y = Math.max(-0.7, Math.min(0.7, w)); } }
    if (!jeu) return; this.tomber(dt0); this.mener(dt);
    if (this.vus.has('pupille') && !this.choisi) { this.seul += dt0; if (this.seul > 38 && !this.lus.has('aide1')) { this.lus.add('aide1'); r.dire('Une seule des deux est vraie. Tu n’auras pas d’autre main à prendre.', 6); } if (this.seul > 80 && !this.lus.has('aide2')) { this.lus.add('aide2'); r.dire('Tes yeux t’ont menti pendant tout le voyage. Pas le verre.', 6); } r.son.couche('angoisse', 0.3); }
    if (this.siege) { const q = this.siege; q.t += dt; while (q.n < q.vagues.length && q.t >= q.vagues[q.n][0]) q.vagues[q.n++][1](); const vifs = r.ombres.liste.filter((o) => o.vivante && !o.irreelle).length + r.betes.liste.length; if (q.t > q.duree && (vifs < 3 || q.t > q.duree + 20)) { this.siege = null; r.calmer(); r.soigner(6); q.fin(); } }
    this.atteindre(s); this.scenario();
  }
}
void ILES; void DIR_OEIL; void (null as unknown as Tireur);
