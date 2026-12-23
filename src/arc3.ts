// Arc III, « Le large » : ce qui se passe, dans l'ordre où l'on rame. Le décor est dans ocean.ts, la route dans large.ts.
// Règle : elle montre du doigt où passer. Tout le reste ment.
import * as THREE from 'three';
import type { Regie } from './arc1';
import type { NomArme } from './arsenal';
import { chair, main_, relier, type Bestiaire, type Mob } from './bestiaire';
import { Guetteuse, Maree } from './bestiaire2';
import type { Plan } from './cine';
import { Atelier } from './costumes';
import type { Foyer } from './feu';
import { avanceO, axeO, contenirMer, dedans, enMer, force, LAME, O0, PONTS, PORT, pontSous, signe, type Pont } from './large';
import { capO, DESSOUS, surMer, type Ocean } from './ocean';
import type { Airs } from './musique';
import type { Objet } from './objets';
import { Personnage } from './perso';
import { matiere } from './retro';

export interface Regie3 extends Regie { ocean: Ocean; betes: Bestiaire; eteindre(s: number): void }
const lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), dans = (s: number, a: number, b: number) => s > a && s < b, borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const NOMS_ARMES: Partial<Record<NomArme, string>> = { c96: 'Mauser', pompe: 'Winchester', mosin: 'Mosin' };
const SANG = '#a8222a';

// ------------------------------------------------------------------ réglages
/** Mètres par seconde : à la rame, puis en forçant (Maj). */ const RAME = 5.5, FORCE = 7.8;
/** Ce qui se déclenche en mer, au mètre où passe la barque. */
export const MOMENTS: Record<string, number> = { mirage0: 235, mirage1: 392, mirage2: 560, mirage3: 765, mirage4: 925, mirage5: 1105, mirage6: 1270, noir: 1462, ombre: 1545, anguilles: 1640, foret: 1790, marcheur: 1950, visages: 2090, ombre2: 2215, calme: 2432, dos: 2490, gueule: 2600, flotte: 2772, sonar: 3085, double1: 3180, chaine: 3300, apres: 3610, coule: 3715, double2: 3935, ile: 4110, sang: 4560, foret2: 4650, anguilles2: 4790, marcheur2: 4900, grande: 5060, poursuite: 5130, silence: 5420, ville: 5480, fin: PORT - 17 };
/** Là où l'on se réveille, en mer. */
const REPRISES = [12, 380, 750, 1090, 1440, 1625, 1780, 1940, 2085, 2300, 2478, 2592, 2765, 3075, 3290, 3605, 3925, 4100, 4545, 4780, 5050, 5270, 5475];
/** Bras qui sortent de l'eau : [mètre, écart, hauteur, rayon, penchant]. Entre eux, il y a toujours une passe. */
const BRAS: [number, number, number, number, number][] = [[1800, -9, 17, 1.2, 0.3], [1822, 12, 22, 1.4, -0.3], [1845, -3, 14, 1, 0.5], [1862, 15, 26, 1.7, -0.2], [1880, -14, 30, 1.9, 0.3], [1896, 5, 18, 1.1, -0.6], [1918, -6, 20, 1.3, 0.2], [1936, 13, 24, 1.5, -0.4],
  [4660, 8, 24, 1.5, -0.3], [4682, -8, 28, 1.7, 0.3], [4706, 3, 18, 1.2, 0.6], [4728, -15, 34, 2.1, 0.3], [4746, 11, 26, 1.6, -0.4], [5150, -6, 22, 1.4, 0.3], [5172, 9, 28, 1.7, -0.3], [5196, -1, 19, 1.2, 0.5], [5216, 16, 36, 2.2, -0.2], [5236, -12, 30, 1.8, 0.3], [5262, 4, 20, 1.3, -0.5], [5286, -8, 24, 1.5, 0.3], [5312, 10, 30, 1.8, -0.3], [5338, -2, 18, 1.2, 0.4]];

type Lieu = 'cuirasse' | 'paquebot';
interface Poigne { g: THREE.Group; bras: THREE.Mesh; cote: number; z: number; k: number; but: number; t: number; pv: number }

export class Arc3 {
  actif = false; objets: Objet[] = [];
  /** La barque. `a` : son cap, comme le regard du joueur. */ b = { x: 0, y: 0, z: O0, a: 0, v: 0, w: 0, tang: 0, roul: 0, ph: 0, rame: 0, sens: 1 }; private derive = V();
  lieu: Lieu | null = null; private fait = new Set<Lieu>(); private vus = new Set<string>(); private lus = new Set<string>(); private reprise: { s: number; lieu: Lieu | null; k: string } = { s: 12, lieu: null, k: '' }; private possede = new Set<NomArme>(['c96', 'pompe']);
  private avantBras: { m: THREE.Mesh; g: THREE.Group }[] = []; private assise = V(); private sortie = 0; private souffle = 1; private choc = 0; private poignes: Poigne[] = []; private mainsDans = 12; private rumeur = 6; private furtif = 9; private chant = 10; private bruitBaleine = 7; private feuilles = 0;
  private double = new Personnage('soeur'); private doubleS = -1; private doubleU = 0; private plonge = -1;
  private vers_: { s: number; cote: number }[] = []; private versDans = 0; private ombreT = -1; private marche = -1; private marcheZ = 0; private vuT = 0; private colere = 0; private dos = -1; private oeilT = -1; private gueuleT = -1; private pGueule = V(); private couleT = -1; private grandeT = -1; private ileT = -1; private chaineT = -1; private interieur = 0; private hv = 0; private dernier = 0; private plongee = false; private etape = '';
  /** Vers où elle tend le doigt. */ cap = V();
  constructor(private r: Regie3) {
    const o = r.ocean, B = o.barque, laine = matiere('#4b4a40'), cuir = matiere('#2a2320');
    for (const i of [0, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.062, 1, 8).translate(0, 0.5, 0), laine), g = new THREE.Group(), k = new Atelier(); k.m(g, new THREE.BoxGeometry(0.085, 0.052, 0.082, 2, 2, 2), cuir, 0, 0.012, 0.028); for (let f = 0; f < 4; f++) k.m(g, new THREE.CapsuleGeometry(0.0125, 0.03, 3, 7).rotateX(0.5), cuir, -0.032 + f * 0.0215, 0.006 - Math.abs(f - 1.5) * 0.003, -0.024); k.m(g, new THREE.CapsuleGeometry(0.0135, 0.035, 3, 7).rotateZ(1.3), cuir, i ? 0.03 : -0.03, -0.022, 0.0).m(g, new THREE.CylinderGeometry(0.047, 0.05, 0.05, 10).rotateX(1.35), matiere('#3a322a'), 0, 0.02, 0.09); k.finir(); B.g.add(m, g); this.avantBras.push({ m, g }); }
    const P = chair('#a99c92', '#6f5a62', '#2a1424', { echelle: 11, mouille: 2.4 }); for (const c of [-1, 1]) for (const z of [-0.75, 0.1, 0.95]) { const g = new THREE.Group(), k = new Atelier(); main_(k, g, P, matiere('#6a5f54'), 0, 0, 0, 1.05); k.finir(); const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 1, 7).translate(0, 0.5, 0), P); B.g.add(g, bras); g.visible = bras.visible = false; this.poignes.push({ g, bras, cote: c, z, k: 0, but: 0, t: 0, pv: 1 }); }
    this.double.groupe.visible = false; o.groupe.add(this.double.groupe); BRAS.forEach(([s, u, h, q, p], i) => { const w = surMer(s, u); o.bras.poser(i, w.x, w.z, h, q, p); }); for (let i = 0; i < 18; i++) o.brasLoin.poser(i, 0, 0, 40, 3, 0.2);
    o.ver.surSable = (p, f) => { if (!this.actif) return; r.part.jet(V(p.x, 0.3, p.z), { n: 60, couleur: SANG, taille: 0.45, vie: 1.8, vitesse: 11 * f, etale: 0.5, dir: HAUT, poids: 11, rayon: o.ver.R }); if (Math.random() < 0.25) r.ici(p, 160, () => r.son.cri_('rame', 1.6, 0.4, 0.6)); };
    this.poserObjets();
  }
  get s() { return this.lieu ? avanceO(this.r.joueur.p.z) : avanceO(this.b.z); }
  get clos() { return !!this.lieu && this.interieur > 0.5; }
  get intervalle(): [number, number] { return this.lieu ? [14, 26] : [20, 36]; }
  hud() { const l = this.armes; return this.r.joueur.abord && this.r.joueur.range ? '' : l.map((n, i) => `${i + 1} ${NOMS_ARMES[n]}`).join('   '); }
  foyers(): Foyer[] { return []; } get armes() { return (['c96', 'pompe', 'mosin'] as NomArme[]).filter((n) => this.possede.has(n)); }
  choisir(i: number) { const n = this.armes[i], a = this.r.joueur.arme; if (!n || n === a.nom) return; if (this.r.joueur.abord) this.sortie = 3; a.changer(n); this.r.cine.equiper(n); }
  tourner(d: number) { const l = this.armes; if (l.length > 1) this.choisir((l.indexOf(this.r.joueur.arme.nom) + d + l.length) % l.length); }
  lancer() {} refleter(_d: boolean) {}
  /** Dans la barque, il faut lâcher les rames pour tirer. Vrai si l'arme est déjà en main. */
  degainer() { if (!this.r.joueur.abord) return true; const pret = !this.r.joueur.range; this.sortie = 2.6; if (!pret) { this.r.joueur.range = false; this.r.joueur.arme.jouer('sortie'); } return pret; }
  /** À coups de rame sur les doigts. */
  cogner() { const r = this.r, l = this.poignes.filter((q) => q.but && q.k > 0.4).sort((a, b) => Math.abs(this.regardVers(a)) - Math.abs(this.regardVers(b))); r.son.fend(); r.joueur.secousse = 0.4; if (l[0] && Math.abs(this.regardVers(l[0])) < 1.2) { this.lacher(l[0]); r.son.heurte('crosse'); } }
  private regardVers(q: Poigne) { const p = q.g.getWorldPosition(V()), j = this.r.cam.position; return angle(Math.atan2(-(p.x - j.x), -(p.z - j.z)) - this.r.joueur.lacet); }
  private lacher(q: Poigne) { q.but = 0; q.t = 0; const p = q.g.getWorldPosition(V()); this.r.part.jet(p, { n: 26, couleur: '#4a0a10', taille: 0.05, vie: 0.8, vitesse: 2.6, etale: 0.8, dir: HAUT, poids: 7 }); this.r.ici(p, 12, () => { this.r.son.craque(); this.r.son.eau(true); }); }

  // ------------------------------------------------------------ ce qu'on trouve
  private poserObjets() {
    const r = this.r, R = r.ocean.repere, voir = (n: string, p: THREE.Vector3, invite: string, dit: string, suite?: () => void, portee = 2.3) => this.objets.push({ p: p.clone().add(V(0, 0.9, 0)), portee, texte: () => invite, actif: () => this.actif && !!this.lieu && !this.lus.has(n), faire: () => { this.lus.add(n); r.dire(dit, 6); r.peur.defouler(0.3); suite?.(); } });
    for (const p of PONTS) { const n = p.nom as Lieu; this.objets.push({ p: R[n + 'monte'], portee: 8, texte: () => 'Monter à bord', actif: () => this.actif && !this.lieu && !this.fait.has(n), faire: () => this.monter(n) }, { p: R[n + 'borddescend'], portee: 3.4, texte: () => 'Descendre dans la barque', actif: () => this.actif && this.lieu === n && this.fait.has(n), faire: () => this.redescendre(p) }); }
    voir('bordC', R.cuirasseB, 'Lire le journal de bord', '« Jour 9. L’homme de quart a vu une fillette marcher sur l’eau. Il l’a suivie. »', () => r.plusTard(6.4, () => r.dire('« Jour 10. Elle est dans la coursive. Elle appelle chacun par son prénom. »', 6)));
    voir('table', R.cuirasseA, 'Regarder les assiettes', 'Le repas est servi. Tout l’équipage s’est levé en même temps.');
    this.objets.push({ p: R.mosin, portee: 2.4, texte: () => 'Prendre le Mosin', actif: () => this.actif && this.lieu === 'cuirasse' && !this.possede.has('mosin'), faire: () => { r.ocean.mosin.visible = false; this.possede.add('mosin'); r.joueur.arme.changer('mosin'); r.cine.equiper('mosin'); r.son.mecanique('manche'); r.dire('Sur la crosse, des encoches. Toutes de la taille d’un enfant.', 5.5); r.plusTard(6, () => { r.son.enfant('rire', 0.8); r.surgir({ cachees: 2, murs: 2 }); }); } });
    this.objets.push({ p: R.treuil, portee: 2.8, texte: () => 'Actionner le treuil', actif: () => this.actif && this.lieu === 'cuirasse' && !this.fait.has('cuirasse'), faire: () => this.treuil() });
    voir('danse', R.paquebotB, 'Regarder les danseurs', 'Ils dansaient encore quand ça les a pris. Certains sourient.');
    voir('piscine', R.paquebotE, 'Lire l’affichette', '« Baignade interdite aux enfants non accompagnés. » Quelqu’un a rayé « non ».');
    voir('salon', R.paquebotF, 'Lire la liste des passagers', 'Deux mille noms. Le sien est là. Le tien aussi. Même cabine.', () => r.plusTard(6.4, () => r.dire('Vous n’avez jamais pris ce bateau.', 4)));
    this.objets.push({ p: R.corne, portee: 2.6, texte: () => 'Tirer la corne de brume', actif: () => this.actif && this.lieu === 'paquebot' && !this.fait.has('paquebot'), faire: () => this.corne() });
  }

  // ------------------------------------------------------------ début, mort, reprise
  commencer() {
    const r = this.r, o = r.ocean; this.vus.clear(); this.lus.clear(); this.fait.clear(); this.reprise = { s: 12, lieu: null, k: '' }; this.possede = new Set<NomArme>(['c96', 'pompe']); for (const m of o.mirages) { m.parti = false; m.k.value = 1; } o.mosin.visible = true; o.chaine.position.y = 0; o.ile.position.y = -2; this.colere = 0; r.joueur.aMiroir = true; r.peur.cran = 0.15; r.joueur.arme.desarmee = false; r.joueur.arme.forcer('c96'); r.cine.equiper('c96'); if (o.coule) { o.coule.y = -1; o.coule.o!.position.y = -1; o.coule.o!.rotation.set(0, o.coule.ry, o.coule.roulis, 'YXZ'); }
    this.remettre(); this.placer(12); r.changer('cine'); r.cine.jouer(this.depart(), () => { r.paupieres(1); this.placer(26); r.changer('jeu'); r.dire('ZQSD pour ramer. Elle montre la route.', 5); r.plusTard(6, () => r.dire('Maj pour forcer. Clic pour lâcher les rames et sortir l’arme.', 5)); });
  }
  reprendre() { const q = this.reprise; for (const [n, s] of Object.entries(MOMENTS)) if (s > q.s + 1) this.vus.delete(n); this.remettre(); const a = this.r.joueur.arme; if (q.lieu) { const p = PONTS.find((x) => x.nom === q.lieu)!; for (const n of [...this.vus]) if (n.startsWith(q.lieu + ':') && this.ordre(n) >= this.ordre(q.lieu + ':' + q.k)) this.vus.delete(n); this.bord(p, q.k); } else { this.placer(q.s); a.forcer(a.nom); a.remplir(); } }
  private ordre(n: string) { return ['1', '2', 'A', 'B', 'D', 'C', 'E', 'F', 'G', 'H', '3', '4'].indexOf(n.split(':')[1]); }
  /** La barque, sur la route, au repos. */
  private placer(s: number, u = 0) { const b = this.b, j = this.r.joueur, p = surMer(s, u); this.lieu = null; Object.assign(b, { x: p.x, z: p.z, v: 0, w: 0, a: capO(s) + Math.PI }); this.derive.set(0, 0, 0); this.tenir(0.016, 0); j.replacer(p.z, p.x); j.lacet = b.a; j.tangage = -0.05; j.abord = this.assise; j.range = true; this.sortie = 0; }
  private remettre() { this.assaut = 0; const r = this.r, o = r.ocean; r.betes.vider(); this.vers_ = []; o.ver.arreter(); for (const l of [o.bras.l, o.brasLoin.l]) for (const q of l) { q.but = 0; q.sort = 0; } for (const q of o.ecueils) { q.y = q.but = q.haut ? -11 : 0; } for (const q of this.poignes) { q.but = q.k = 0; } this.doubleS = this.plonge = this.ombreT = this.marche = this.dos = this.oeilT = this.gueuleT = this.couleT = this.grandeT = -1; this.vuT = 0; this.choc = 2; this.mainsDans = 14; this.lameT = -1; this.lameDans = 22; LAME.h = 0; for (const q of this.nageurs) { q.but = 0; q.f = 0; } o.marcheur.groupe.visible = o.grandOeil.visible = o.gueule.visible = o.derriere.visible = o.passant.visible = o.grande.visible = false; o.ouvert = 0; this.double.groupe.visible = false; if (this.reprise.s < 3715 && o.coule) { o.coule.y = -1; o.coule.o!.position.y = -1; } o.chaine.position.y = this.fait.has('cuirasse') ? -14 : 0; o.ile.position.y = this.fait.has('paquebot') ? -60 : -2; for (const e of o.ile.children) if (e.name === 'oeil') e.visible = false; if (this.reprise.s > 5100) this.grandeT = 30; r.soeur.groupe.visible = true; }
  quitter() { const j = this.r.joueur; this.actif = false; j.abord = null; j.range = false; for (const c of ['large', 'abysse', 'orage', 'ressac', 'angoisse', 'sourd', 'caverne', 'oasis'] as const) this.r.son.couche(c, 0); this.r.son.repertoire = null; this.r.ciel.saigner(0); this.r.soeur.groupe.visible = false; }
  private atteindre(s: number) { if (s > this.reprise.s) this.reprise = { s, lieu: null, k: '' }; }

  // ------------------------------------------------------------ monter, descendre
  /** Sur un pont, à un repère donné. */
  private bord(p: Pont, k: string) { const r = this.r, j = r.joueur, q = r.ocean.repere[p.nom + k]; this.lieu = p.nom as Lieu; j.abord = null; j.range = false; j.replacer(q.z, q.x); j.lacet = 0; j.arme.remplir(); j.arme.jouer('sortie'); this.b.v = 0; const e = r.ocean.repere[p.nom + (this.fait.has(p.nom as Lieu) ? 'descend' : 'monte')]; Object.assign(this.b, { x: e.x + 2.6, z: e.z, a: 0, v: 0 }); }
  private monter(n: Lieu) {
    const r = this.r, p = PONTS.find((x) => x.nom === n)!, e = r.ocean.repere[n + 'monte']; this.reprise = { s: avanceO(this.b.z), lieu: n, k: '1' }; for (const q of this.poignes) q.but = q.k = 0; Object.assign(this.b, { x: e.x + 2.6, z: e.z, a: 0, v: 0 }); this.lameT = -1; LAME.h = 0;
    this.jouer([{ duree: 5.5, debut: () => { r.son.cri_('coque', 0.9, 0.8, 1); }, image: (k, s, dt) => { const y = 0.3 + s * 1.15, h = r.cine.heros; r.cine.acteur(h, e.x + 0.42, e.z, -Math.PI / 2, r.temps(), dt, 1.2, 'marche', y); r.cine.arme.visible = false; for (const i of [0, 1]) { const w = Math.sin(s * 5 + i * Math.PI); h.epaules[i].rotation.x = -2.5 + w * 0.35; h.coudes[i].rotation.x = -0.5; h.hanches[i].rotation.x = -0.9 + w * 0.4; h.genoux[i].rotation.x = 1.3 - w * 0.4; } this.vue(V(e.x + 7 + k * 3, 2.2 + k * 1.5, e.z + 6), V(e.x, y + 2 + k * 3, e.z - 1), 58); } }], () => { this.bord(p, '1'); r.dire('Elle ne monte pas. Elle garde la barque.', 5); });
  }
  private redescendre(p: Pont) { const r = this.r, e = r.ocean.repere[p.nom + 'descend']; r.betes.vider(); r.calmer(); const s = avanceO(e.z); r.son.pas(true); this.lieu = null; const j = r.joueur, b = this.b; Object.assign(b, { x: e.x + 3.4, z: e.z, a: capO(s) + Math.PI, v: 0, w: 0 }); this.tenir(0.016, r.temps()); j.replacer(b.z, b.x); j.lacet = b.a; j.abord = this.assise; j.range = true; this.sortie = 0; this.reprise = { s: s + 1, lieu: null, k: '' }; this.choc = 3; r.son.eau(true); r.soigner(3); r.dire(p.nom === 'cuirasse' ? 'Elle a compté jusqu’à cent en t’attendant.' : 'Elle te demande si tu as dansé.', 4.5); }
  private jouer(l: Plan[], apres?: () => void) { const r = this.r, a = r.joueur.lacet, p = r.joueur.p.clone(), en = !!this.lieu; r.calmer(); r.soeur.groupe.visible = true; r.changer('cine'); r.cine.jouer(l, () => { r.changer('jeu'); if (en) r.joueur.replacer(p.z, p.x); r.joueur.lacet = a; if (en) r.joueur.arme.jouer('sortie'); this.plongee = false; this.choc = 2; apres?.(); }); }
  private treuil() {
    const r = this.r, c = r.ocean.chaine, p = c.position, w = r.ocean.repere.treuil; this.fait.add('cuirasse'); const j = r.joueur.p.clone();
    this.jouer([{ duree: 4, debut: () => { r.son.cri_('treuil', 1.1, 0.8); }, image: (k, s, dt) => { r.cine.acteur(r.cine.heros, w.x + 0.2, w.z + 1.25, Math.PI, r.temps(), dt, 0, 'marche'); r.cine.arme.visible = false; for (const i of [0, 1]) r.cine.heros.epaules[i].rotation.x = -1.2 + 0.4 * Math.sin(s * 6 + i); this.vue(V(w.x + 3.6 - k, w.y + 1.2, w.z + 3.2), V(w.x, w.y + 0.2, w.z), 52); void dt; } },
      { duree: 6.5, debut: () => { r.son.cri_('coque', 1.2, 0.6, 1); r.plusTard(1.5, () => { r.son.impact(); r.son.pierre(3); r.son.seisme(1); }); }, image: (k, s) => { p.y = -14 * lisse(s, 1.2, 3.4); c.rotation.z = 0.12 * lisse(s, 0.6, 1.4); if (s > 1.4 && s < 3.6) { r.joueur.secousse = 0.3; for (let i = 0; i < 3; i++) r.part.jet(V(p.x + (Math.random() - 0.5) * 60, 0.4, p.z), { n: 12, couleur: SANG, taille: 0.4, vie: 1.5, vitesse: 8, etale: 0.5, dir: HAUT, poids: 10, rayon: 1.5 }); } this.vue(V(p.x - 14 + k * 4, 8 + k * 4, p.z + 40), V(p.x, 1, p.z), 60); } }],
    () => { Object.assign(this.b, { x: r.ocean.repere.cuirassedescend.x + 2.6, z: r.ocean.repere.cuirassedescend.z }); r.joueur.replacer(j.z, j.x); r.dire('Le bruit est descendu très bas. Quelque chose l’a entendu.', 5); r.plusTard(2.5, () => { r.son.cri_('abysse', 1.2); r.son.cri_('tambour', 0.9); this.assaut = 46; r.rythmer(6, 3); r.surgir({ courent: 9, cachees: 2 }); }); r.plusTard(14, () => r.dire('L’échelle, à droite. Elle a amené la barque.', 4)); });
  }
  private corne() {
    const r = this.r, i = r.ocean.ile, y0 = -2, g = i.position, j = r.joueur.p.clone(); this.fait.add('paquebot'); const yeux = i.children.filter((e) => e.name === 'oeil');
    this.jouer([{ duree: 5.5, debut: () => { r.son.cri_('corne', 1.5, 0.8, 1); }, image: (k, s) => { r.cine.heros.groupe.visible = false; r.joueur.secousse = 0.25 * (1 - k); this.vue(V(j.x + 2, j.y + 3, j.z + 6 - k * 3), V(g.x, 8, g.z), 58 - k * 14); void s; } },
      { duree: 8, texte: 'Ce n’était pas une île.', debut: () => { r.son.silence(2); r.plusTard(1.4, () => r.son.cri_('abysse', 1.6, 1.2, 1)); }, image: (k, s) => { yeux.forEach((e, n) => { e.visible = s > 1.2 + n * 0.16; }); g.y = y0 + 9 * lisse(s, 1, 3.4) - 70 * lisse(s, 4.2, 8); i.rotation.z = 0.06 * Math.sin(s); if (s > 3.6 && Math.random() < 0.8) { r.joueur.secousse = 0.35; const a = Math.random() * 6.28; r.part.jet(V(g.x + Math.cos(a) * 58, 0.5, g.z + Math.sin(a) * 42), { n: 50, couleur: SANG, taille: 0.9, vie: 2, vitesse: 13, etale: 0.5, dir: HAUT, poids: 11, rayon: 5 }); } this.vue(V(g.x + 30 - k * 8, 7 + k * 5, g.z + 96), V(g.x, 6, g.z), 62); } },
      { duree: 4.5, debut: () => r.son.cri_('baleine', 1, 0.5, 1), image: (k) => { g.y = -80; this.vue(V(g.x - 30, 30 + k * 6, g.z + 70), V(g.x, 0, g.z), 60); } }],
    () => { g.y = -80; Object.assign(this.b, { x: r.ocean.repere.paquebotdescend.x + 2.6, z: r.ocean.repere.paquebotdescend.z }); r.joueur.replacer(j.z, j.x); r.dire('La passe est libre. Tout le navire a entendu.', 4.5); r.plusTard(2.4, () => { r.son.cri(); r.son.archet(1.4); r.rythmer(7, 3); r.surgir({ geants: 1, courent: 9, toits: 1 }); }); r.plusTard(14, () => r.dire('L’échelle, à droite. Elle a amené la barque.', 4)); });
  }

  // ------------------------------------------------------------ scènes
  private vue(a: THREE.Vector3, b: THREE.Vector3, fov: number, flot = 1) { this.r.cine.camera(a.x, a.y, a.z, b.x, b.y, b.z, fov, this.r.temps(), flot); }
  /** La barque avance toute seule, le temps d'un plan. Renvoie sa position. */
  private voguer(s: number, u: number, dt: number, v = 3) { const b = this.b, p = surMer(s, u); b.x = p.x; b.z = p.z; b.a = capO(s) + Math.PI; b.v = v; b.rame = v ? 1 : 0; b.ph += dt * 0.55; const h = this.r.cine.heros; this.tenir(dt, this.r.temps()); h.groupe.visible = true; this.asseoir(h, V(0, 0.3, 0.72), 0, dt); this.r.cine.arme.visible = false; for (const i of [0, 1]) { const w = Math.sin(b.ph * 6.283); h.epaules[i].rotation.set(-1.05 - w * 0.35, 0, i ? 0.12 : -0.12); h.coudes[i].rotation.x = -0.7 + w * 0.4; } h.torse.rotation.x = 0.12 - Math.sin(b.ph * 6.283) * 0.16; return V(b.x, b.y, b.z); }
  private asseoir(q: Personnage, l: THREE.Vector3, lacet: number, dt: number) { const g = this.r.ocean.barque.g, k = q.groupe.scale.y, p = g.localToWorld(l.clone()); q.animer(this.r.temps(), { v: 0, phase: 0, vent: 0.9 }); q.groupe.position.copy(p).add(V(0, -0.86 * k, 0)); q.groupe.rotation.y = this.b.a + Math.PI + lacet; for (const i of [0, 1]) { q.hanches[i].rotation.set(-1.42, 0, i ? -0.12 : 0.12); q.genoux[i].rotation.x = 1.35; } void dt; }
  depart(): Plan[] {
    const r = this.r; return [
      { duree: 7, texte: 'Elle n’a rien dit depuis la plage.', debut: () => { r.paupieres(0); r.son.silence(1); }, image: (k, s, dt) => { r.paupieres(lisse(s, 0.5, 2.4)); const p = this.voguer(6 + s * 1.4, 0, dt); this.vue(p.clone().add(V(0.7, 1.5, 1.9 - k * 0.5)), p.clone().add(V(0, 0.9, -2)), 44); } },
      { duree: 7, image: (k, s, dt) => { const p = this.voguer(16 + s * 2, 0, dt); this.vue(p.clone().add(V(5.5 - k * 2, 0.75, -3.5)), p.clone().add(V(0, 0.75, 0)), 40); } },
      { duree: 10.5, debut: () => { r.titre('Low Ruins', 'III. Le large', 7.5); r.son.trompe(0.8); r.plusTard(3, () => r.son.cri_('baleine', 0.5, 0.7, 1)); }, image: (k, s, dt) => { const e = doux(k), p = this.voguer(30 + s * 2.4, 0, dt); this.vue(p.clone().add(V(3 + e * 6, 3 + e * 74, 9 + e * 60)), p.clone().add(V(0, 0, -4 - e * 40)), 50 + e * 14); } } ];
  }
  /** Vu d'en dessous. */
  dessous(): Plan[] {
    const r = this.r, o = r.ocean; return [
      { duree: 5, debut: () => { r.son.silence(3); r.son.cri_('abysse', 1, 0.8); }, texte: 'Ici, la mer n’imite plus rien.', image: (k, s, dt) => { const p = this.voguer(1470 + s * 2.2, 0, dt); this.vue(p.clone().add(V(2.6, 1.1 - k * 0.5, 2.4)), p.clone().add(V(-0.4, 0.1, -1.6)), 44); } },
      { duree: 9, debut: () => { r.plusTard(2.6, () => r.son.cri_('abysse', 1.5, 0.6, 1)); }, image: (k, s, dt) => { const p = this.voguer(1481 + s * 1.6, 0, dt, 2); this.plongee = true; const q = o.passant; q.visible = true; q.renderOrder = 3; q.position.set(p.x - 34 + s * 7.6, -11, p.z - 3); q.rotation.y = -Math.PI / 2 + 0.25; q.scale.setScalar(0.5); this.vue(p.clone().add(V(4, -34 - k * 8, 10)), p.clone().add(V(0, 0, -2)), 58); } },
      { duree: 3.5, debut: () => { this.plongee = false; o.passant.visible = false; o.passant.renderOrder = 1; }, image: (k, s, dt) => { const p = this.voguer(1496 + s * 1.6, 0, dt); this.vue(p.clone().add(V(-0.9, 1.3, 2)), p.clone().add(V(0.4, 0.8, -3)), 50 - k * 6); } } ];
  }
  flotte(): Plan[] {
    const r = this.r; return [
      { duree: 7, debut: () => { r.son.cri_('coque', 1, 0.7, 1); r.son.trompe(0.7); }, image: (k, s, dt) => { const e = doux(k), p = this.voguer(2776 + s * 3, 0, dt); this.vue(p.clone().add(V(-2, 1.6 + e * 2, 6 + e * 6)), surMer(2950 + e * 60, 8, 14 + e * 14), 58); } },
      { duree: 8, texte: 'Toutes les marines du monde sont venues mourir au même endroit.', image: (k, s, dt) => { const e = doux(k), p = this.voguer(2990 + s * 3, 0, dt); this.vue(p.clone().add(V(26 - e * 10, 58 - e * 22, 60 - e * 20)), p.clone().add(V(-6, 4 + e * 8, -70)), 64); } },
      { duree: 8, debut: () => r.son.cri_('baleine', 1.1, 0.8, 1), image: (k, s, dt) => { const w = r.ocean.baleines[1].b.groupe.position, p = this.voguer(3000 + s * 3, 0, dt); this.vue(p.clone().add(V(0.6, 0.9, 3)), V(p.x + (w.x - p.x) * 0.15, 46 + k * 16, p.z - 70), 66); } } ];
  }
  grande(): Plan[] {
    const r = this.r, G = r.ocean.grande; return [
      { duree: 5, debut: () => { r.son.silence(4); this.grandeT = 0; }, image: (k, s, dt) => { const p = this.voguer(5068 + s * 1.5, 0, dt, 0); this.vue(p.clone().add(V(0.5, 1.5, 2.2)), p.clone().add(V(-6, 1.6 + k, -14)), 50); } },
      { duree: 10, debut: () => { r.son.cri_('abysse', 1.8, 0.5, 1); r.son.trompe(1.5); r.plusTard(4, () => { r.son.cri_('colosse', 1.4, 0.28, 1); r.son.seisme(1); }); }, texte: 'L’horizon se lève.', image: (k, s, dt) => { const p = this.voguer(5076, 0, dt, 0); r.joueur.secousse = 0.3 * lisse(k, 0.2, 0.6); this.vue(p.clone().add(V(9 - k * 3, 2.4 + k * 2, 12)), V(G.position.x, 40 + 130 * lisse(k, 0.1, 0.9), G.position.z), 60 + k * 8); } },
      { duree: 5, texte: 'Rame.', debut: () => { r.retro.bug = 0.6; r.son.cri_('foule', 1, 0.6); }, image: (k, s, dt) => { const p = this.voguer(5077 + s, 0, dt); this.vue(p.clone().add(V(1.5, 1.2, -3.4)), p.clone().add(V(-1, 1.2, 1.5)), 46 - k * 8); } } ];
  }
  port(): Plan[] {
    const r = this.r, Q = r.ocean.repere.quai, sur = (dt: number, x: number, z: number, a: number, q: Personnage, v = 0) => { r.cine.acteur(q, Q.x + x, Q.z + z, a, r.temps(), dt, v, 'marche', 1.85); if (q === r.cine.heros) r.cine.arme.visible = false; }, quai = () => { const p = surMer(PORT - 5, 3.5); Object.assign(this.b, { x: Q.x + 1.5, z: p.z, a: 0, v: 0, rame: 0 }); this.r.soeur.groupe.visible = false; };
    return [
      { duree: 9, debut: () => { r.son.silence(2); r.son.cri_('coque', 0.6, 0.9, 1); }, image: (k, s, dt) => { const p = this.voguer(PORT - 34 + Math.min(24, s * 2.9), 4 - k * 1.5, dt, k < 0.8 ? 2.6 : 0); this.vue(p.clone().add(V(1.6, 1.8 + k * 1.4, 5.5 + k * 3)), V(Q.x, 16 + k * 26, Q.z - 90), 58 + k * 6); } },
      { duree: 7, texte: 'Quelqu’un a laissé la lumière allumée.', image: (k, s, dt) => { quai(); sur(dt, 1, -4 - s * 0.7, Math.PI, r.cine.heros, 0.7); sur(dt, 3 - Math.min(1, s * 0.2), -8 - s * 1.1, Math.PI, r.cine.soeur, 1.1); this.vue(V(Q.x - 2.4, 3.2, Q.z + 0.5), V(Q.x + 1.6, 5 + k * 4, Q.z - 26), 56); } },
      { duree: 7, texte: '« C’est ici que j’ai lâché ta main. »', image: (k, s, dt) => { quai(); sur(dt, 1, -9, Math.PI, r.cine.heros); sur(dt, 2, -16, Math.PI * (1 - lisse(s, 2.2, 3.2)) , r.cine.soeur); this.vue(V(Q.x + 1.9 - k * 0.2, 3.0, Q.z - 13.2 - k * 0.6), V(Q.x + 2, 2.85, Q.z - 16), 40 - k * 6); if (s > 6.2) r.retro.bug = 0.5; } },
      { duree: 13, debut: () => { r.son.trompe(1.3); r.son.cri_('choeur', 0.9, 0.7, 1); r.plusTard(3, () => r.titre('Fin de l’arc III', 'Le port', 9)); }, image: (k, s, dt) => { quai(); const e = doux(k); sur(dt, 1, -9, Math.PI, r.cine.heros); r.cine.soeur.groupe.visible = false; this.vue(V(Q.x + 3 - e * 8, 3.4 + e * 34, Q.z - 4 + e * 46), V(Q.x, 10 + e * 44, Q.z - 130), 54 + e * 12); void s; } } ];
  }

  // ------------------------------------------------------------ la barque
  /** Pose la barque sur la houle, et tout ce qui est dedans. */
  private tenir(dt: number, t: number) {
    const b = this.b, o = this.r.ocean, g = o.barque.g, f = V(-Math.sin(b.a), 0, -Math.cos(b.a)), c = V(-f.z, 0, f.x), h = (d: THREE.Vector3, l: number) => o.hauteur(b.x + d.x * l, b.z + d.z * l, t), y = o.hauteur(b.x, b.z, t), k = Math.min(1, dt * 5); b.y += (y + 0.12 - b.y) * (dt > 0.01 ? Math.min(1, dt * 7) : 1); b.tang += (Math.atan2(h(f, 2) - h(f, -2), 4) * 1.1 + 0.012 * Math.sin(t * 1.7) - b.tang) * k; b.roul += (Math.atan2(h(c, 1.4) - h(c, -1.4), 2.8) * 1.2 + 0.02 * Math.sin(t * 1.25 + 1) - b.w * 0.09 - b.roul) * k;
    g.position.set(b.x, b.y, b.z); g.rotation.set(b.tang, b.a, b.roul, 'YXZ'); g.updateMatrixWorld(true); this.assise.copy(g.localToWorld(V(0, 0.32, 0.62))).add(V(0, -0.78, 0));
    // les rames
    const u = b.ph * 6.283, tire = Math.max(0, Math.sin(u)) * b.rame; o.barque.rames.forEach((r, i) => { const c = i ? 1 : -1, act = b.rame * (b.w * c > 0.25 ? 0.35 : 1); r.rotation.y = c * Math.cos(u) * 0.52 * act * b.sens; r.rotation.z = -c * (0.2 + 0.15 * (tire > 0 ? Math.min(1, tire * 3) : -0.9 * b.rame)); r.updateMatrixWorld(true); const m = g.worldToLocal(r.localToWorld(V(-c * 0.42, 0.015, 0))), q = this.avantBras[i]; q.g.visible = q.m.visible = this.r.jouable() && !this.lieu && this.r.joueur.range; q.g.position.copy(m).add(V(0, 0.028, 0)); q.g.rotation.set(0.1, c * -0.25, 0); relier(q.m, V(c * 0.33, 0.66, 1.0), m.clone().add(V(c * 0.02, 0.045, 0.1)), 1); });
    o.barque.flamme.scale.set(1 + 0.16 * Math.sin(t * 17), 1 + 0.25 * Math.sin(t * 13 + 1), 1); const F = o.barque.flamme.visible; if (F && Math.random() < dt * 22) this.r.part.jet(o.barque.flamme.getWorldPosition(V()), { n: 1, couleur: Math.random() < 0.7 ? '#ffb050' : '#ff7a32', taille: 0.035, vie: 0.7, vitesse: 0.7, etale: 0.3, dir: HAUT, poids: -1.5, eclat: 2.1 });
  }
  private ramer(dt: number, t: number) {
    const r = this.r, j = r.joueur, b = this.b, T = j.touches, k = (...c: string[]) => c.some((x) => T.has(x)) ? 1 : 0; j.accroupi = false;
    this.sortie -= dt; if (j.vise || j.miroir) this.sortie = Math.max(this.sortie, 0.8); const arme = this.sortie > 0; if (arme && j.range) { j.range = false; j.arme.jouer('sortie'); } if (!arme && !j.range) j.range = true;
    const av = arme ? 0 : k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') * 0.6, to = arme ? 0 : k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight'), forcer = !!k('ShiftLeft', 'ShiftRight') && av > 0 && this.souffle > 0.02; this.souffle = borne(this.souffle + dt * (forcer ? -0.19 : 0.085), 0, 1); const act = Math.min(1, Math.abs(av) + Math.abs(to) * 0.8);
    b.rame += (act - b.rame) * Math.min(1, dt * 5); b.sens = av < 0 ? -1 : 1; const a0 = b.ph; b.ph += dt * act * (forcer ? 0.78 : 0.56); if (act && Math.floor(b.ph) !== Math.floor(a0)) { r.son.cri_('rame', forcer ? 0.55 : 0.38, 0.92 + Math.random() * 0.16, 0.12); j.bruit = Math.max(j.bruit, 0.4); for (const c of [-1, 1]) { const p = r.ocean.barque.g.localToWorld(V(c * 2.7, 0, 0.1)); r.part.jet(p, { n: 7, couleur: SANG, taille: 0.05, vie: 0.7, vitesse: 1.7, etale: 0.5, dir: HAUT, poids: 7, rayon: 0.2 }); } }
    const prises = this.poignes.filter((q) => q.but && q.k > 0.6).length, vit = av * (forcer ? FORCE : RAME) * (1 - 0.13 * prises) * (0.86 + 0.28 * Math.max(0, Math.sin(b.ph * 6.283)) * b.rame); b.v += (vit - b.v) * Math.min(1, dt * (av ? 1.05 : 0.32)); b.w += (to * (0.52 + 0.12 * Math.min(1, Math.abs(b.v) / 3)) - b.w) * Math.min(1, dt * 2.2);
    const da = b.w * dt; b.a += da; j.lacet += da; this.derive.multiplyScalar(Math.exp(-dt * 1.1)); b.x += (-Math.sin(b.a) * b.v + this.derive.x) * dt; b.z += (-Math.cos(b.a) * b.v + this.derive.z) * dt;
    // le courant ramène vers la route ; on ne sort pas du monde
    const s = avanceO(b.z), u = b.x - axeO(s), L = dans(s, 3300, 3560) ? 60 : 62; if (Math.abs(u) > L) { this.derive.x -= Math.sign(u) * dt * (3 + (Math.abs(u) - L) * 0.8); if (t > this.hv) { this.hv = t + 14; r.dire('Plus loin, il n’y a rien. Elle montre l’autre côté.', 3.5); } } if (s < 4) b.z = O0 - 4;
    if (!this.fait.has('cuirasse') && s > 3553) { b.z = O0 - 3553; b.v = Math.min(b.v, 0); if (t > this.hv) { this.hv = t + 12; r.son.cri_('coque', 0.7, 1.2); r.dire('Une chaîne barre la passe. Le treuil est sur le cuirassé.', 5); } }
    this.choc -= dt; const h = r.ocean.heurt(b.x, b.z); if (h) { b.x += h.x * Math.min(h.f, 0.6); b.z += h.z * Math.min(h.f, 0.6); const f = Math.abs(b.v); b.v *= 0.35; if (f > 1.4 || h.e) this.frappe(h.x, h.z, h.e ? 2 : 1, h.e?.g === 4 ? 'mine' : ''); if (h.e?.g === 4) { h.e.but = h.e.y = -30; h.e.haut = 0; } }
    this.tenir(dt, t); j.p.copy(this.assise);
  }
  /** La barque est touchée. */
  private frappe(x: number, z: number, d: number, quoi = '') {
    const r = this.r; if (this.choc > 0) return; this.choc = 2.4; this.derive.set(x * (quoi === 'mine' ? 9 : 4.5), 0, z * (quoi === 'mine' ? 9 : 4.5)); r.joueur.secousse = 1; r.son.impact(); r.son.cri_('boisage', 1, 0.8); this.b.roul += (Math.random() < 0.5 ? -1 : 1) * 0.35; this.b.tang += 0.15; const p = V(this.b.x - x, 0.4, this.b.z - z); r.part.jet(p, { n: 90, couleur: SANG, taille: 0.16, vie: 1.2, vitesse: 5, etale: 0.7, dir: HAUT, poids: 9, rayon: 1 });
    if (quoi === 'mine') { r.son.impact(); r.son.cri_('eboulis', 1.6, 0.8, 1); r.son.seisme(1); r.part.jet(p, { n: 160, couleur: '#ffb050', taille: 0.4, vie: 0.7, vitesse: 14, etale: 0.8, dir: HAUT, poids: 6, eclat: 2.2 }); d = 4; } if (d) r.blesser(d, -x, -z);
  }

  // ------------------------------------------------------------ elle montre la route
  /** Où passer, d'ici à une trentaine de mètres : la passe la moins dangereuse. C'est ce que montre son doigt. */
  guide() {
    const o = this.r.ocean, b = this.b, s = avanceO(b.z), R = o.repere; if (dans(s, 3310, 3560) && !this.fait.has('cuirasse')) return s > 3420 ? R.cuirassemonte.clone().add(V(9, 0, 0)) : s > 3378 ? R.cuirassemonte.clone().add(V(3, 0, 0)) : surMer(Math.min(s + 24, 3386), 0).setX(Math.max(R.cuirassemonte.x + 5, b.x * 0.5 + (R.cuirassemonte.x + 5) * 0.5)); if (dans(s, 4120, 4400) && !this.fait.has('paquebot')) return R.paquebotmonte.clone().add(V(s > 4197 && s < 4320 && b.x < R.paquebotmonte.x + 8 && Math.abs(s - 4193) > 9 ? 9 : 3, 0, 0));
    if (this.lameT > 1.2 && !this.lameVue) { const q = b.x * LAME.dx + b.z * LAME.dz - LAME.p; if (q < 72) return V(b.x - LAME.dx * 30, 0, b.z - LAME.dz * 30); }
    if (this.gueuleT >= 0 && b.z > this.pGueule.z - 14) { const k = Math.sign(b.x - this.pGueule.x) || 1; return V(this.pGueule.x + k * 41, 0, Math.max(b.z - 20, this.pGueule.z - 40)); }
    let mieux = 1e9, but = surMer(s + 26); for (let u = -40; u <= 40; u += 2.5) { let c = Math.abs(u) * 0.12; const w = surMer(s + 26, u); c += Math.abs(w.x - this.cap.x) * 0.05; const gene = (x: number, z: number, q: number, poids = 1) => { const dx = w.x - b.x, dz = w.z - b.z, L = dx * dx + dz * dz, k = borne(((x - b.x) * dx + (z - b.z) * dz) / L, 0, 1.5), d = Math.hypot(x - b.x - dx * k, z - b.z - dz * k); if (d < q) c += poids * (6 + (q - d) * 3); }; for (const q of o.ecueils) if (Math.abs(q.z - b.z) < 48 && (q.y > -4 || q.haut)) gene(q.x, q.z, q.r + 3.4); for (const q of o.bras.l) if ((q.but || q.sort > 0.15) && Math.abs(q.z - b.z) < 48) gene(q.x, q.z, q.r + 4.6); if (this.gueuleT >= 0) gene(this.pGueule.x, this.pGueule.z, 33, 3); for (const n of o.navires) if (Math.abs(n.z - w.z) < n.L / 2 + 8 && Math.abs(w.x - n.x) < n.B / 2 + 6) c += 30; if (this.doubleS > 0) { const p = surMer(this.doubleS, this.doubleU); gene(p.x, p.z, 13); } if (c < mieux) { mieux = c; but = w; } } return but;
  }
  private montrer(dt: number, t: number) {
    const r = this.r, q = r.soeur, b = this.b; if (r.cine.enCours && this.etape === 'port') return; const g = this.guide(); if (g.distanceTo(this.cap) > 60) this.cap.copy(g); else this.cap.lerp(g, Math.min(1, dt * 2.4)); const a = this.dos >= 0 && !this.lieu ? Math.PI : angle(Math.atan2(-(this.cap.x - b.x), -(this.cap.z - b.z)) - b.a), regarde = this.lieu || (Math.sin(t * 0.21) > 0.93 && this.dos < 0), l = regarde ? Math.PI : this.dos >= 0 ? Math.PI : borne(a, -1.5, 1.5), v = angle(l - this.lacetElle); this.lacetElle += v * Math.min(1, dt * 3.2);
    q.groupe.visible = true; this.asseoir(q, V(0, 0.34, -1.5), this.lacetElle, dt); if (this.dos >= 0) { q.tete.rotation.set(-0.1, 0, 0); q.epaules[0].rotation.set(-0.7, 0, 0.35); q.epaules[1].rotation.set(-0.7, 0, -0.35); q.coudes[0].rotation.x = q.coudes[1].rotation.x = -1.9; } else if (!regarde) { q.epaules[0].rotation.set(-2.15 + 0.03 * Math.sin(t * 1.1), 0, 0.34); q.coudes[0].rotation.set(-0.04, 0, 0); q.tete.rotation.y = 0.1 * Math.sin(t * 0.4); } else q.tete.rotation.x = -0.15;
  }
  private lacetElle = 0;

  // ------------------------------------------------------------ ce qui sort de l'eau
  private gerbe(p: THREE.Vector3, n: number, v: number, R: number, e = 0.4) { this.r.part.jet(V(p.x, 0.3, p.z), { n, couleur: SANG, taille: e, vie: 1.8, vitesse: v, etale: 0.5, dir: HAUT, poids: 10, rayon: R }); }
  private agripper(n: number) { const l = this.poignes.filter((q) => !q.but).sort(() => Math.random() - 0.5).slice(0, n); l.forEach((q, i) => this.r.plusTard(i * 0.5 + 0.05, () => { if (!this.r.jouable() || this.lieu) return; q.but = 1; q.t = 0; q.pv = 1; this.r.ici(q.g.getWorldPosition(V()), 14, () => { this.r.son.eau(true); this.r.son.cri_('ongles', 0.7, 1.1, 0.1); }); })); }
  private vivre(dt: number, t: number) {
    const r = this.r, o = r.ocean, b = this.b, s = avanceO(b.z), P = V(b.x, 0, b.z), { son } = r;
    // des mains prennent le bord
    for (const q of this.poignes) { q.k += (q.but - q.k) * Math.min(1, dt * (q.but ? 7 : 4)); const on = q.k > 0.03; q.g.visible = q.bras.visible = on; if (!on) continue; const x = q.cote * 0.79, y = 0.55 - (1 - q.k) * 0.9; q.g.position.set(x + q.cote * 0.03, y, q.z); q.g.quaternion.setFromUnitVectors(HAUT, V(-q.cote, -0.12 + 0.1 * Math.sin(t * 5 + q.z * 9), 0.1).normalize()); relier(q.bras, V(x + q.cote * 0.3, y - 0.85, q.z + 0.12), V(x + q.cote * 0.07, y, q.z), 1); if (q.but) { q.t += dt; b.roul += q.cote * -0.012 * dt * 8; if (q.t > 9) { q.t = 5; r.blesser(1, -q.cote, 0); son.craque(); } } }
    const prof = dans(s, 1520, 2430) || dans(s, 4560, 5420); this.mainsDans -= dt; if (this.mainsDans < 0 && (prof || dans(s, 2800, 4300)) && this.dos < 0 && this.marche < 0) { this.mainsDans = (prof ? 24 : 38) + Math.random() * 18; this.agripper(prof ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2)); if (!this.lus.has('mains')) { this.lus.add('mains'); r.dire('Des mains. Elles freinent la barque. Tire, ou F pour cogner.', 5); } }
    // les bras
    for (const q of o.bras.l) { const d = Math.hypot(q.x - b.x, q.z - b.z), av = (b.z - q.z); if (!q.but && q.sort < 0.02 && av > 6 && av < 58 && this.brasVivants(q)) { q.but = 1; this.gerbe(V(q.x, 0, q.z), 70, 10, q.r * 1.6, 0.4); r.ici(V(q.x, 0, q.z), 90, () => { son.cri_('abysse', 0.6, 1.7); son.eau(true); }); } if (q.but && av < -26) q.but = 0; if (q.sort > 0.35 && d < q.r + 1.3) this.frappe((b.x - q.x) / (d || 1), (b.z - q.z) / (d || 1), 2); if (q.sort > 0.9 && d < 9) { this.pres += dt; if (this.pres > 3.2) { this.pres = 0; son.fend(); son.cri_('grogne', 0.9, 0.6); this.frappe((b.x - q.x) / d, (b.z - q.z) / d, 2); } } if (q.sort > 0.1 && Math.random() < dt * 5) this.gerbe(V(q.x, 0, q.z), 4, 2.4, q.r * 1.3, 0.12); }
    this.pres = Math.max(0, this.pres - dt * 0.4);
    // les anguilles passent d'un bord à l'autre ; la barque passe dessous
    this.versDans -= dt; if (this.vers_.length && !o.ver.actif && this.versDans < 0) { const q = this.vers_.shift()!; this.versDans = 1.2; const S = s + q.s, a = surMer(S, q.cote * 17), c = surMer(S + 7, -q.cote * 18); o.ver.bondir(a, c, 13 + Math.random() * 9, 2.3 + Math.random() * 1.2, 2.6); r.ici(a, 150, () => { son.cri_('colosse', 1, 0.55, 1); son.cri_('rame', 1.4, 0.4); }); r.joueur.secousse = Math.max(r.joueur.secousse, 0.4); }
    if (o.ver.actif) { const w = V(), pas = (o.ver.R * 1.12) / o.ver.L; for (let i = 0; i < o.ver.N; i += 2) { const k = o.ver.t - i * pas; if (k < 0 || k > 1) continue; o.ver.ou(k, w); if (w.y < 2.6 && Math.hypot(w.x - b.x, w.z - b.z) < o.ver.R + 0.9) { this.frappe(Math.sign(b.x - w.x) || 1, 0.4, 2); break; } } }
    // une forme passe sous la coque
    if (this.ombreT >= 0) { const q = o.passant; this.ombreT += dt; const k = this.ombreT; q.visible = k < 13; q.position.set(b.x + Math.sin(k * 0.4) * 5, -4.6 - 1.2 * Math.sin(k * 0.5), b.z + 74 - k * 13); q.rotation.y = 0.12 * Math.sin(k); q.scale.setScalar(0.62); if (k > 4 && k - dt <= 4) { son.cri_('abysse', 1.1, 0.8); r.peur.choc(0.2); } if (k > 5 && k < 7.5) b.roul += Math.sin(k * 6) * 0.01; if (k > 13) this.ombreT = -1; }
    this.deferler(dt); this.embruns(dt); this.marcher(dt, t); this.derriereToi(dt, t); this.regarder(dt); this.avaler(dt, t); this.engloutir(dt); this.lever(dt, t); this.leurrer(dt, t, P);
    // au loin, des choses se montrent à peine
    this.furtif -= dt; if (this.furtif < 0 && (dans(s, 1500, 2420) || s > 4500 && s < 5400)) { this.furtif = 11 + Math.random() * 12; const a = Math.atan2(r.regard.x, r.regard.z) + (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.5), d = 110 + Math.random() * 70, i = Math.floor(Math.random() * 9); for (let k = 0; k < 1 + Math.floor(Math.random() * 3); k++) { const j = (i + k) % 18; o.brasLoin.poser(j, b.x + Math.sin(a) * d + k * 9, b.z + Math.cos(a) * d - k * 5, 34 + Math.random() * 46, 2.4 + Math.random() * 3, (Math.random() - 0.5) * 0.8); o.brasLoin.l[j].but = 1; r.plusTard(8 + k, () => { o.brasLoin.l[j].but = 0; }); } r.ici(V(b.x + Math.sin(a) * 30, 0, b.z + Math.cos(a) * 30), 60, () => son.cri_('abysse', 0.7, 0.9 + Math.random() * 0.5)); }
    this.rumeur -= dt; if (this.rumeur < 0) { this.rumeur = 6 + Math.random() * 9; const a = Math.random() * 6.28, p = V(b.x + Math.sin(a) * 12, 0, b.z + Math.cos(a) * 12), n = s < 1450 ? ['fredon', 'chant'][Math.floor(Math.random() * 2)] : dans(s, 2760, 4420) ? 'coque' : Math.random() < 0.5 ? 'eau' : 'gorge'; if (n === 'eau') { this.gerbe(p, 24, 4, 0.6, 0.12); r.ici(p, 40, () => son.eau(true)); } else r.ici(p, 40, () => son.cri_(n, n === 'coque' ? 0.6 : 0.35, 0.7 + Math.random() * 0.3, 0.9)); }
    this.bruitBaleine -= dt; if (this.bruitBaleine < 0 && s > 2700 && s < 5000) { this.bruitBaleine = 15 + Math.random() * 16; const w = o.baleines.map((q) => q.b.groupe.position).sort((x, y) => x.distanceTo(P) - y.distanceTo(P))[0]; r.ici(w.clone().setY(w.y * 0.3), 420, () => son.cri_('baleine', 1, 0.7 + Math.random() * 0.4, 1)); }
  }
  private pres = 0;
  // ---- ce qui nage dessous. On n'est jamais sûr de l'avoir vu.
  private nageurs = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, a: 0, e: 30, k: 0, f: 0, but: 0, t: 0, d: 0, v: 0, ph: 0, suit: false })); private nageDans = 9;
  private nager(dt: number) {
    const r = this.r, b = this.b, s = avanceO(b.z), jeu = r.jouable() && !this.lieu; this.nageDans -= dt * (dans(s, 1480, 2440) || s > 4450 ? 1.7 : 1);
    if (jeu && this.nageDans < 0 && s > 210 && s < 5440 && this.dos < 0) { const q = this.nageurs.find((n) => !n.but && n.f < 0.01); this.nageDans = 6 + Math.random() * 9; if (q) { const c = Math.random() < 0.5 ? 1 : -1, h = Math.random(); q.k = Math.floor(Math.random() * 4); q.e = [24, 30, 38, 20][q.k] * (0.8 + Math.random() * 0.9); q.t = 0; q.d = 11 + Math.random() * 9; q.but = 1; q.ph = Math.random() * 6; q.suit = h < 0.4;
      if (q.suit) { q.a = b.a; q.x = b.x + Math.sin(b.a) * (q.e + 20) + c * 6; q.z = b.z + Math.cos(b.a) * (q.e + 20); q.v = Math.max(3, b.v) + 3; } else { const d = 34 + Math.random() * 40, w = b.a + c * (1.1 + Math.random() * 0.9); q.x = b.x - Math.sin(b.a) * d - Math.sin(w) * -48; q.z = b.z - Math.cos(b.a) * d - Math.cos(w) * -48; q.a = w; q.v = 5 + Math.random() * 5; }
      if (Math.random() < 0.55) r.plusTard(1.5 + Math.random() * 2, () => r.ici(V(q.x, 0, q.z), 130, () => r.son.cri_('abysse', 0.6, 0.6 + Math.random() * 0.5, 1))); } }
    this.nageurs.forEach((q, i) => { q.t += dt; if (q.t > q.d || !jeu) q.but = 0; q.f += (q.but * (s < 1450 ? 0.5 : 0.68) - q.f) * Math.min(1, dt * (q.but ? 0.35 : 0.7)); if (q.suit && q.t > 5) q.a += angle(b.a - q.a) * Math.min(1, dt * 0.4); if (q.suit && q.t > 7) q.v += (Math.max(2, b.v) - q.v) * Math.min(1, dt); q.x -= Math.sin(q.a) * q.v * dt; q.z -= Math.cos(q.a) * q.v * dt; q.ph += dt * (q.k === 1 ? 1.5 : 1.1); const m = DESSOUS.uOm.value[i], o = DESSOUS.uOk.value[i]; m.set(q.x, q.z, q.a, q.e); o.set(q.k, q.f < 0.012 ? 0 : q.f, q.ph, 0);
      if (jeu && q.f > 0.2 && Math.hypot(q.x - b.x, q.z - b.z) < q.e * 0.4) { this.r.peur.niveau = Math.min(1, this.r.peur.niveau + dt * 0.05); b.roul += Math.sin(q.t * 4) * dt * 0.05; } });
  }
  // ---- la lame de fond : la prendre de face, ou la prendre dans la figure
  private lameT = -1; private lameDans = 26; private lameVue = false;
  private deferler(dt: number) {
    const r = this.r, b = this.b, s = avanceO(b.z), libre = this.dos < 0 && this.marche < 0 && this.gueuleT < 0 && this.oeilT < 0 && this.couleT < 0 && (dans(s, 1530, 2380) || dans(s, 2830, 3230) || dans(s, 3640, 4080) || dans(s, 4580, 5340) || dans(s, 560, 1380));
    if (this.lameT < 0) { LAME.h = 0; if (libre) this.lameDans -= dt; if (this.lameDans < 0) { const c = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.75), w = capO(s) + c; this.lameT = 0; this.lameVue = false; this.lameDans = (s > 4500 ? 24 : 36) + Math.random() * 20; LAME.dx = -Math.sin(w); LAME.dz = -Math.cos(w); LAME.p = b.x * LAME.dx + b.z * LAME.dz - 135; r.son.cri_('abysse', 1.1, 0.5, 1); if (!this.lus.has('lame')) { this.lus.add('lame'); r.dire('Une lame. Prends-la de face.', 4.5); } } return; }
    this.lameT += dt; LAME.p += dt * 14.5; const H = s < 1500 ? 3.4 : s > 4500 ? 7.2 : 5.4, q = b.x * LAME.dx + b.z * LAME.dz - LAME.p; LAME.h = H * lisse(this.lameT, 0, 2.5) * (1 - lisse(-q, 40, 110)); r.joueur.secousse = Math.max(r.joueur.secousse, 0.3 * lisse(q, 60, 6) * (q > 0 ? 1 : 0)); if (q < 30 && q + dt * 14.5 >= 30) r.son.cri_('eboulis', 0.9, 0.45, 1);
    if (!this.lameVue && q < 2.5) { this.lameVue = true; const e = Math.abs(angle(b.a - Math.atan2(LAME.dx, LAME.dz))); r.son.eau(true); r.son.impact(); r.joueur.secousse = 1; const n = V(b.x, 0, b.z); for (let i = 0; i < 5; i++) r.part.jet(V(n.x - LAME.dx * 2.5 + LAME.dz * (i - 2) * 1.4, b.y + 0.6, n.z - LAME.dz * 2.5 - LAME.dx * (i - 2) * 1.4), { n: 46, couleur: i % 2 ? SANG : '#e0877c', taille: 0.13, vie: 1.5, vitesse: 7, etale: 0.7, dir: V(LAME.dx * 0.5, 1, LAME.dz * 0.5), poids: 10, rayon: 0.8 }); if (e > 0.8) { this.choc = 0; this.frappe(LAME.dx, LAME.dz, e > 1.5 ? 3 : 2); b.roul += 0.7 * Math.sign(angle(b.a - Math.atan2(LAME.dx, LAME.dz)) || 1); } else { b.v *= 0.5; r.peur.defouler(0.4); } }
    if (q < -115) { this.lameT = -1; LAME.h = 0; }
  }
  /** Embruns : ils volent en travers, d'autant plus que la mer est forte. */
  private embruns(dt: number) { const r = this.r, b = this.b, A = r.ocean.amp; this.bave += dt * Math.max(0, A - 0.35) * 26; while (this.bave > 1) { this.bave--; const p = r.cam.position; r.part.jet(V(p.x + (Math.random() - 0.7) * 16, b.y + 0.2 + Math.random() * 2.4, p.z - Math.random() * 14), { n: 1, couleur: Math.random() < 0.5 ? '#d98a80' : SANG, taille: 0.03 + Math.random() * 0.03, vie: 0.8, vitesse: 9, etale: 0.12, dir: V(1, 0.05, 0.35), poids: 4 }); } const pl = b.tang - this.tangAvant; this.tangAvant = b.tang; if (pl < -0.25 * dt && A > 0.7 && b.tang < -0.06 && this.plaque < 0) { this.plaque = 0.9; const n = r.ocean.barque.g.localToWorld(V(0, 0.2, -2.3)); r.part.jet(n, { n: 34, couleur: '#d98a80', taille: 0.09, vie: 0.9, vitesse: 4.6, etale: 0.8, dir: HAUT, poids: 9, rayon: 0.5 }); r.son.eau(true); r.joueur.secousse = Math.max(r.joueur.secousse, 0.22); } this.plaque -= dt; }
  private bave = 0; private tangAvant = 0; private plaque = 0;
  private brasVivants(q: { z: number }) { const s = avanceO(q.z); return s < 2000 ? this.vus.has('foret') : s < 4800 ? this.vus.has('foret2') : this.vus.has('poursuite'); }

  /** Il traverse la mer à pied. S'il t'entend ramer, il frappe l'eau. */
  private marcher(dt: number, t: number) {
    if (this.marche < 0) return; const r = this.r, M = r.ocean.marcheur, g = M.groupe, b = this.b; this.marche += dt; const k = this.marche, a = lisse(k, 13, 16) * (1 - lisse(k, 31, 34)), v = 0.21 * (1 - a); g.visible = true; g.position.x += dt * v * 24 * 3.4 * 0.9; M.marcher(dt, v, a, V(b.x, 0, b.z)); g.position.y = -150; g.position.z = this.marcheZ;
    if (k > 12.5 && k - dt <= 12.5) { r.son.silence(5); r.son.cri_('colosse', 1.2, 0.3, 1); r.dire('Il s’arrête. Il écoute. Ne rame plus.', 5); } const ecoute = k > 16.5 && k < 31; if (ecoute) { r.peur.niveau = Math.max(r.peur.niveau, 0.45); if (this.b.rame > 0.35) { this.vuT += dt; if (this.vuT > 0.9) { this.vuT = 0; this.colere++; r.son.cri_('colosse', 1.5, 0.4, 1); r.son.trompe(1.3); r.plusTard(1.1, () => { r.son.seisme(1); r.son.impact(); this.gerbe(V(b.x, 0, b.z - 16), 240, 18, 12, 0.9); this.choc = 0; this.frappe(0, 1, 4); }); } } else this.vuT = Math.max(0, this.vuT - dt * 0.4); }
    if (k > 31.5 && k - dt <= 31.5) { r.son.cri_('colosse', 1, 0.4, 1); r.dire(this.colere ? 'Il repart. Cette fois.' : 'Il ne t’a pas entendu.', 4); r.peur.defouler(0.6); } if (k > 62) { this.marche = -1; g.visible = false; } void t;
  }
  /** Le jeu du silence : la chose est derrière. Tant qu'on ne la regarde pas, elle n'est pas là. Le miroir, lui, a le droit. */
  private derriereToi(dt: number, t: number) {
    if (this.dos < 0) return; const r = this.r, D = r.ocean.derriere, b = this.b, k = (this.dos += dt), loin = 74 - 34 * lisse(k, 6, 26), a = b.a; D.visible = true; D.position.set(b.x + Math.sin(a) * loin, -34 + 27 * lisse(k, 3, 16) - 40 * lisse(k, 28, 32) + Math.sin(t * 0.7) * 0.7, b.z + Math.cos(a) * loin); D.rotation.y = a + Math.PI; const e = Math.abs(angle(r.joueur.lacet - a));
    if (k > 4 && k < 28) { r.peur.niveau = Math.max(r.peur.niveau, 0.35); if (Math.floor(k / 4) !== Math.floor((k - dt) / 4)) { r.son.halete(Math.random() < 0.5 ? 0.6 : -0.6); r.son.cri_('abysse', 0.5, 1.3); } if (e > 1.85 && !r.joueur.miroir) this.vuT += dt; else this.vuT = Math.max(0, this.vuT - dt); if (this.vuT > 0.45) { this.vuT = 0; this.dos = 100; r.son.cri(false); r.son.cri_('hurle', 1.4, 0.4); r.retro.bug = 0.9; r.retro.negatif = 0.07; this.choc = 0; this.frappe(-Math.sin(a), -Math.cos(a), 4); r.plusTard(0.5, () => { D.visible = false; if (r.jouable()) this.dos = 5; }); } }
    if (k > 32 && k < 90) { D.visible = false; this.dos = -1; r.son.enfant('rire', 0.4); r.dire('« Tu peux regarder, maintenant. »', 4); r.peur.defouler(1); this.atteindre(avanceO(b.z)); }
  }
  /** L'oeil s'ouvre sous la barque. */
  private regarder(dt: number) { if (this.oeilT < 0) return; const r = this.r, o = r.ocean, k = (this.oeilT += dt), b = this.b; o.grandOeil.visible = true; o.grandOeil.position.set(b.x, -21 + 5 * lisse(k, 0, 4), b.z - 13); o.ouvert = lisse(k, 1.6, 3.4) * (1 - lisse(k, 5.2, 5.35) + lisse(k, 5.5, 5.7)) * (1 - lisse(k, 10, 11.4)); if (k > 1.6 && k - dt <= 1.6) { r.son.cri_('abysse', 1.5, 0.7, 1); r.peur.choc(0.3); } if (k > 12.5) { this.oeilT = -1; o.grandOeil.visible = false; } }
  /** La bouche monte, la mer descend dedans. */
  private avaler(dt: number, t: number) {
    if (this.gueuleT < 0) return; const r = this.r, G = r.ocean.gueule, b = this.b, k = (this.gueuleT += dt), P = this.pGueule, x = b.x - P.x, z = b.z - P.z, d = Math.hypot(x, z) || 1, ouvert = lisse(k, 0.5, 5) * (1 - lisse(k, 34, 38)); G.visible = true; G.position.set(P.x, -11 + 12.5 * ouvert, P.z); G.rotation.y = t * 0.12; if (Math.random() < dt * 26 * ouvert) { const a = Math.random() * 6.28; this.gerbe(V(P.x + Math.cos(a) * 25, 0, P.z + Math.sin(a) * 25), 14, 5, 2, 0.35); }
    if (d < 78) { const f = ouvert * 1.15 * (1 - d / 95); this.derive.x -= (x / d) * f * dt * 1.6; this.derive.z -= (z / d) * f * dt * 1.6; r.joueur.secousse = Math.max(r.joueur.secousse, 0.22 * ouvert * (1 - d / 90)); } if (Math.floor(k / 3) !== Math.floor((k - dt) / 3)) r.ici(P, 130, () => r.son.cri_('grogne', 1.3, 0.3, 1)); if (d < 26.5 && ouvert > 0.5) { this.choc = 0; b.x = P.x + (x / d) * 31; b.z = P.z + (z / d) * 31; this.frappe(x / d, z / d, 5); r.son.cri_('machoire', 1.5, 0.4); } if (k > 38) { this.gueuleT = -1; G.visible = false; }
  }
  /** Un cargo de cent soixante mètres, et ce qui le prend. */
  private engloutir(dt: number) {
    if (this.couleT < 0) return; const r = this.r, o = r.ocean, N = o.coule!, q = N.o!, k = (this.couleT += dt); if (k < 24) { const e = lisse(k, 5, 22); N.y = -1 - 62 * e * e; q.position.y = N.y; q.rotation.set(0.55 * e, N.ry, N.roulis + 0.5 * e, 'YXZ'); r.joueur.secousse = Math.max(r.joueur.secousse, 0.18 * lisse(k, 4, 9) * (1 - lisse(k, 20, 24))); if (Math.random() < dt * 14 && k > 4) this.gerbe(V(N.x + (Math.random() - 0.5) * 34, 0, N.z + (Math.random() - 0.5) * 150), 60, 13, 5, 0.8); if (Math.floor(k / 2.6) !== Math.floor((k - dt) / 2.6)) r.son.cri_(Math.random() < 0.6 ? 'coque' : 'eboulis', 1.2, 0.6, 1); }
    if (k > 19 && k - dt <= 19) for (let i = 9; i < 18; i++) o.brasLoin.l[i].but = 0; if (k > 26) { this.couleT = -1; q.visible = false; r.dire('Il restait de la lumière dans les hublots.', 4.5); }
  }
  /** La Grande reste là, et suit la barque du regard. */
  private lever(dt: number, t: number) { if (this.grandeT < 0) return; const G = this.r.ocean.grande, b = this.b, s = avanceO(b.z); this.grandeT += dt; const k = this.grandeT; G.visible = true; const p = surMer(5560, -620); G.position.set(p.x, -470 + 440 * lisse(k, 2, 15) - 460 * lisse(s, 5380, 5470) + Math.sin(t * 0.3) * 3, p.z); G.rotation.y = Math.atan2(b.x - p.x, b.z - p.z); if (s > 5472) { this.grandeT = -1; G.visible = false; } }
  /** Ta soeur t'appelle, debout sur une épave. Ta soeur est assise devant toi. */
  private leurrer(dt: number, t: number, P: THREE.Vector3) {
    if (this.doubleS < 0) return; const r = this.r, D = this.double, p = surMer(this.doubleS, this.doubleU), d = Math.hypot(p.x - P.x, p.z - P.z), g = D.groupe; if (this.plonge < 0) { g.visible = true; g.position.set(p.x, r.ocean.hauteur(p.x, p.z, t) + 0.1, p.z); g.rotation.y = Math.atan2(P.x - p.x, P.z - p.z); D.animer(t, { v: 0, phase: 0, vent: 1.5 }); D.epaules[0].rotation.set(-2.7 + 0.35 * Math.sin(t * 4), 0, 0.3); this.chant -= dt; if (this.chant < 0) { this.chant = 3.6; r.ici(p, 90, () => r.son.enfant('ouEsTu', 1.1)); } if (d < 11) { this.plonge = 0; r.son.cri(false); r.retro.bug = 0.6; this.gerbe(p, 120, 8, 1.4, 0.2); this.agripper(5); r.peur.choc(0.3); r.dire('Elle n’avait pas de torche.', 3.5); } else if (avanceO(P.z) > this.doubleS + 24) { this.doubleS = -1; g.visible = false; } }
    else { this.plonge += dt; D.tete.rotation.z = 1.4 * lisse(this.plonge, 0, 0.3); g.position.y -= dt * 7; if (this.plonge > 0.6) { g.visible = false; this.doubleS = -1; this.plonge = -1; } }
  }
  /** Une balle part de la barque ou d'un pont. */
  tirer(o: THREE.Vector3, d: THREE.Vector3, dist: number) {
    const r = this.r; for (const q of this.poignes) if (q.but) { const p = q.g.getWorldPosition(V()).sub(o), l = p.dot(d); if (l > 0 && p.addScaledVector(d, -l).length() < 0.3) { this.lacher(q); return; } }
    let m = Math.min(dist, 120), c: { but: number; h: number; pv?: number } | null = null; const h = Math.hypot(d.x, d.z) || 1; for (const q of [...r.ocean.bras.l, ...r.ocean.brasLoin.l]) { if (q.sort < 0.3) continue; const x = q.x - o.x, z = q.z - o.z, l = (x * d.x + z * d.z) / h, e = Math.abs(x * d.z - z * d.x) / h, y = o.y + (d.y / h) * l; if (l > 0 && l < m && e < q.r * 1.3 + 0.7 + y * 0.12 && y > -1 && y < q.h * 0.9) { m = l; c = q; } }
    if (c) { const p = o.clone().addScaledVector(d, m / h); r.part.jet(p, { n: 50, couleur: '#3a0a10', taille: 0.2, vie: 1.2, vitesse: 5, etale: 1, poids: 8 }); c.pv = (c.pv ?? 3) - r.joueur.arme.fiche.degats; r.ici(p, 90, () => r.son.cri_('gorge', 1, 0.6)); if (c.pv <= 0) { c.but = 0; c.pv = 3; r.ici(p, 120, () => r.son.cri_('grogne', 1.2, 0.5, 1)); r.peur.defouler(0.5); } }
  }

  // ------------------------------------------------------------ le déroulé en mer
  private passe(n: string) { if (this.vus.has(n) || this.lieu || avanceO(this.b.z) < MOMENTS[n]) return false; this.vus.add(n); return true; }
  private scenario() {
    const r = this.r, { son } = r, s = avanceO(this.b.z), o = r.ocean; for (const q of REPRISES) if (s > q && q > this.reprise.s) this.atteindre(q);
    const M = ['Une maison. La nappe de ta mère. Il manque deux assiettes.', 'Des fleurs. Il en pousse où elle est passée.', 'La rue où tu lui tenais la main.', 'Le train est à l’heure. Personne n’en descend.', 'Ils prient, debout sur l’eau. Aucun ne s’enfonce.', 'Ils se sont tous tournés vers toi.', 'Un port. Quelqu’un agite une torche.'];
    for (let i = 0; i < 7; i++) if (this.passe('mirage' + i)) { r.dire(M[i], 5); if (i === 0) son.notes([57, 61, 64, 69], 0.13); else if (i === 1) son.cri_('cristal', 0.6, 0.9, 1); else if (i === 2) son.enfant('rire', 0.7); else if (i === 3) son.cri_('wagonnet', 0.7, 0.7, 1); else if (i === 4) son.cri_('choeur', 0.8, 0.9, 1); else if (i === 5) { son.silence(5); r.peur.choc(0.2); } else { son.enfant('ouEsTu', 0.9); r.plusTard(7, () => r.dire('C’est elle, sur la jetée. Mais elle est dans la barque.', 5)); } }
    if (this.passe('noir')) { this.jouer(this.dessous(), () => { this.placer(1500); r.dire('Ne regarde pas l’eau trop longtemps.', 4.5); }); return; }
    if (this.passe('ombre') || this.passe('ombre2')) this.ombreT = 0;
    if (this.passe('anguilles')) { son.cri_('abysse', 1.2); r.dire('Reste au milieu. Passe dessous.', 4); this.vers_ = [{ s: 74, cote: 1 }, { s: 62, cote: -1 }, { s: 54, cote: 1 }, { s: 60, cote: -1 }]; this.versDans = 1.5; }
    if (this.passe('foret')) r.dire('Suis son doigt.', 3.5);
    if (this.passe('marcheur')) { this.marche = 0; this.vuT = 0; this.marcheZ = this.b.z - 330; o.marcheur.phase = 0; o.marcheur.groupe.position.set(this.b.x - 330, -150, this.marcheZ); o.marcheur.groupe.rotation.y = 0; son.trompe(1.2); r.dire('Il marche au fond. L’eau lui arrive à la taille.', 5); }
    if (this.passe('visages')) r.dire('Des visages. Ils boivent la mer depuis le début.', 4.5);
    if (this.passe('calme')) { son.silence(9); this.oeilT = 0; r.dire('Plus un souffle de vent.', 3.5); }
    if (this.passe('dos')) { this.dos = 0; this.vuT = 0; son.silence(6); r.dire('« Ne te retourne pas. »', 4.5); r.plusTard(7, () => { if (this.dos >= 0) r.dire('Le miroir a le droit. Pas toi.', 4); }); }
    if (this.passe('gueule')) { this.dos = -1; o.derriere.visible = false; this.gueuleT = 0; this.pGueule = surMer(s + 74, 0); son.cri_('abysse', 1.6, 0.6, 1); son.seisme(0.8); r.dire('Contourne-la. Force.', 4); }
    if (this.passe('flotte')) { this.gueuleT = -1; o.gueule.visible = false; this.jouer(this.flotte(), () => { this.placer(2790); }); return; }
    if (this.passe('sonar')) { for (let i = 0; i < 4; i++) r.plusTard(i * 4.2, () => r.ici(surMer(3130, -30), 140, () => son.cri_('sonar', 0.8, 1, 0.9))); r.dire('Quelqu’un cherche encore, en dessous.', 4.5); }
    if (this.passe('double1')) { this.doubleS = 3252; this.doubleU = 14; this.plonge = -1; } if (this.passe('double2')) { this.doubleS = 4010; this.doubleU = -13; this.plonge = -1; }
    if (this.passe('chaine')) { r.dire('Une chaîne barre la passe. Le treuil est sur le cuirassé.', 5.5); son.cri_('coque', 1, 0.6, 1); }
    if (this.passe('apres')) this.agripper(3);
    if (this.passe('coule')) { const N = o.coule!; N.o!.visible = true; this.couleT = 0; for (let i = 0; i < 9; i++) { const j = 9 + i, c = i % 2 ? 1 : -1; o.brasLoin.poser(j, N.x + c * 17, N.z - 66 + i * 16, 34 + (i % 3) * 13, 2.6 + (i % 3), -c * 1.1); o.brasLoin.l[j].but = 1; } son.cri_('coque', 1.5, 0.5, 1); son.cri_('colosse', 1.2, 0.3, 1); r.dire('Le cargo. Quelque chose le tient.', 4); }
    if (this.passe('ile') && !this.fait.has('paquebot')) { r.dire('Une île bouche la passe. Elle n’est sur aucune carte.', 5); r.plusTard(5.6, () => r.dire('Sur le paquebot, une corne de brume.', 4)); }
    if (this.passe('sang')) { son.cri_('tambour', 1); son.trompe(1); r.dire('Il pleut. Ce n’est pas de l’eau.', 4.5); }
    if (this.passe('foret2')) this.agripper(2);
    if (this.passe('anguilles2')) { this.vers_ = [{ s: 66, cote: -1 }, { s: 56, cote: 1 }, { s: 60, cote: -1 }, { s: 52, cote: 1 }, { s: 58, cote: -1 }]; this.versDans = 0.5; r.dire('Dessous. Encore.', 3); }
    if (this.passe('marcheur2') && this.marche < 0) { this.ombreT = 0; o.brasLoin.l.slice(0, 9).forEach((q, i) => { o.brasLoin.poser(i, this.b.x + (i - 4) * 46, this.b.z - 190 - (i % 3) * 30, 60 + (i % 4) * 16, 4.5, 0.3 * (i % 2 ? 1 : -1)); o.brasLoin.l[i].but = 1; r.plusTard(16 + i, () => { o.brasLoin.l[i].but = 0; }); void q; }); }
    if (this.passe('grande')) { this.jouer(this.grande(), () => { this.placer(5080); r.dire('Rame. Ne le regarde pas.', 4); }); return; }
    if (this.passe('poursuite')) { son.cri_('tambour', 1.1); this.agripper(2); }
    if (this.passe('silence')) { son.silence(8); r.dire('La pluie s’arrête. Il t’a laissé passer.', 5); for (const q of this.poignes) q.but = 0; }
    if (this.passe('ville')) { r.dire('Des lumières. Elles ne vacillent pas.', 5); son.notes([57, 64, 69, 76], 0.13); }
    if (this.passe('fin')) { r.calmer(); r.changer('fin'); this.etape = 'port'; r.cine.jouer(this.port(), () => { this.etape = ''; r.fin(); }); }
  }

  // ------------------------------------------------------------ le déroulé à bord
  private au(k: string, d: number) { const n = this.lieu + ':' + k; if (this.vus.has(n)) return false; const q = this.r.ocean.repere[this.lieu + k], j = this.r.joueur.p; if (!q || Math.hypot(q.x - j.x, q.z - j.z) > d) return false; this.vus.add(n); if (!this.fait.has(this.lieu!) && 'AEFGH3'.includes(k)) this.reprise = { s: this.reprise.s, lieu: this.lieu, k: k === '3' ? '3' : k }; return true; }
  private guetteuse(k: string, n = 1) { const q = this.r.ocean.repere[this.lieu + k]; for (let i = 0; i < n; i++) { const m = this.r.betes.naitre('guetteuse', q.x, q.z, undefined as never) as Guetteuse; m.appel = q.clone(); } }
  private maree(k: string) { const q = this.r.ocean.repere[this.lieu + k]; return this.r.betes.naitre('maree', q.x, q.z, undefined as never) as Maree; }
  private visiter() {
    const r = this.r, { son } = r, R = r.ocean.repere;
    if (this.lieu === 'cuirasse') {
      if (this.au('1', 4)) { son.silence(3); r.plusTard(4, () => son.cri_('coque', 0.8, 0.7, 1)); }
      if (this.au('2', 5)) { r.dire('La porte est ouverte de l’intérieur.', 4); r.rythmer(3, 1); r.surgir({ cachees: 1 }); }
      if (this.au('A', 7)) { this.guetteuse('B'); r.plusTard(3, () => r.dire('Une tête a dépassé du mur. Elle t’a souri.', 4)); }
      if (this.au('D', 9)) { r.dire('Au fond de la coursive, elle t’appelle.', 4.5); const a = R.cuirasseD.clone(), c = R.cuirasseC.clone(); a.x = c.x = (a.x + c.x) / 2 - 1; a.x = c.x = PONTS[0].x + (1.5 - 6.5) * 2; c.z -= 0.6; r.betes.naitre('appat', a.x, a.z, { a, b: c, l: 1.9, h: 3.2 }); }
      if (this.au('E', 5)) { r.eteindre(1.3); r.rythmer(4, 2); r.surgir({ murs: 2, courent: 3 }); }
      if (this.au('F', 7)) { son.silence(3); this.guetteuse('F'); }
      if (this.au('G', 8)) { const g = R.cuirasseG; r.betes.naitre('sonneur', g.x + 2, g.z - 5, undefined as never); r.dire('Il sonnait le quart. Il le sonne encore. Accroupis-toi.', 5); r.plusTard(9, () => r.surgir({ emmurees: 1, tapies: 2 })); }
      if (this.au('H', 11)) { const m = this.maree('H'); m.f.taille = 1; r.dire('Ça a poussé d’un poisson. Coupe les branches. Ou tue la carcasse.', 5.5); }
      if (this.au('3', 5)) { r.dire('Le treuil est à la poupe.', 3.5); r.rythmer(4, 2); r.surgir({ cachees: 2, courent: 2 }); }
    } else {
      if (this.au('1', 4)) { son.notes([69, 72, 76, 74, 69], 0.8); r.dire('De la musique. Ils n’ont pas arrêté le bal.', 5); }
      if (this.au('A', 7)) { son.cri_('sonnerie', 0.5, 0.7); r.plusTard(7, () => { r.eteindre(1.8); son.silence(2); son.pierre(1.6); r.plusTard(1.9, () => { r.dire('Les danseurs n’étaient pas tournés de ce côté.', 4.5); son.cri(false); r.rythmer(5, 2); r.surgir({ tapies: 4, toits: 2, courent: 2 }); }); }); }
      if (this.au('B', 4)) this.guetteuse('B');
      if (this.lieu && !this.vus.has('paquebot:cabines') && this.s > 4240 - 14 && this.s < 4240 - 4) { this.vus.add('paquebot:cabines'); r.betes.vider(); this.guetteuse('C', 2); r.dire('Des portes entrouvertes. Dans chacune, elle.', 4.5); r.plusTard(10, () => { r.rythmer(3, 2); r.surgir({ emmurees: 2, courent: 2 }); }); }
      if (this.au('C', 6)) { r.betes.vider(); this.maree('D').eveil = 13; r.dire('Le bassin est plein. Quelque chose de gros y a pourri.', 5); }
      if (this.au('E', 4)) { son.cri_('gorge', 1, 0.5); r.surgir({ murs: 2 }); }
      if (this.au('F', 7)) { r.betes.vider(); this.guetteuse('F'); r.plusTard(5, () => r.surgir({ tapies: 2, courent: 2 })); }
      if (this.au('3', 5)) { r.betes.vider(); r.dire('La corne, à la poupe.', 3.5); r.rythmer(4, 2); r.surgir({ cachees: 2 }); }
    }
    // tomber à la mer n'est pas prévu : le bastingage tient
  }
  private assaut = 0;
  /** La musique que réclame l'endroit. Au-dessus des fonds : aucune. */
  airs(): Airs {
    const s = this.s, p = this.r.cam.position, a: Airs = {}; if (this.assaut > 0 && this.lieu === 'cuirasse') a.tenir = 0.8;
    if (!this.fait.has('paquebot') && dans(s, 4000, 4420)) { const b = this.r.ocean.repere.paquebotB, d = p.distanceTo(b); a.bal = this.lieu === 'paquebot' ? 0.18 + 0.77 * lisse(d, 62, 7) : 0.34 * lisse(d, 190, 40); } // le disque tourne tout seul
    if (!this.lieu && dans(s, 200, 1335)) a.route = 0.75; if (!this.lieu && s > 5425 || this.etape === 'port') a.main = 0.75;
    return a;
  }
  frayeurs() { const s = this.s; if (!this.lieu) return dans(s, 1500, 2400) || dans(s, 2800, 5000) ? ['vide', 'halete', 'rire', 'appel', 'dents', 'archet'] : []; return this.interieur > 0.5 ? ['pas', 'vide', 'halete', 'lampe', 'mur', 'emmuree', 'rire', 'appel', 'course', 'suiveuse', 'foule'] : ['vide', 'halete', 'rire', 'appel', 'guet']; }

  // ------------------------------------------------------------ l'air du lieu
  private teinte = { c: new THREE.Color(), h: new THREE.Color(), g: new THREE.Color(), a: new THREE.Color() };
  private ambiance(dt: number) {
    const r = this.r, p = r.cam.position, s = avanceO(p.z), k0 = pontSous(p.x, p.z), dd = k0 && p.y < k0.y + 7 && p.y > k0.y - 1 && dedans(signe(k0, p.x, p.z)) ? 1 : 0; this.interieur += (dd - this.interieur) * Math.min(1, dt * 3); const I = this.interieur, sous = p.y < -0.6;
    // [mètre, brume, densité, ciel, sol, force, jour, couleur du jour, teinte r g b, versement, sang du ciel, pluie]
    const A: [number, string, number, string, string, number, number, string, number, number, number, number, number, number][] = [[0, '#3c2028', 0.0058, '#b494a0', '#4e2a2e', 1.4, 2.8, '#ffd9cc', 1.02, 0.95, 1.02, 0.18, 0.75, 0], [220, '#8c5a56', 0.0052, '#ffdcc8', '#7a4a44', 1.9, 3.2, '#ffe2c4', 1.05, 0.98, 0.95, 0.08, 0.6, 0], [1080, '#94626a', 0.0056, '#ffd6d0', '#7a4a50', 1.8, 3, '#ffdcd0', 1.05, 0.96, 1, 0.1, 0.65, 0], [1330, '#5a343c', 0.0075, '#d0a8a8', '#5a3236', 1.4, 2.4, '#ffd0c4', 1.03, 0.95, 1, 0.16, 0.8, 0], [1470, '#1e0c11', 0.0115, '#a48a90', '#5a2a2e', 1.15, 1.7, '#ffb8a8', 1, 0.95, 1, 0.24, 0.95, 0], [1940, '#2a121c', 0.0062, '#aa8e9c', '#5c2c34', 1.2, 1.9, '#ffc0b0', 1, 0.95, 1.02, 0.22, 0.95, 0], [2380, '#1c0c13', 0.01, '#a08890', '#54262c', 1.1, 1.6, '#ffb8a8', 1, 0.95, 1, 0.24, 0.95, 0], [2480, '#12070b', 0.0125, '#8a747c', '#40181e', 0.9, 1.1, '#ffb0a0', 0.98, 0.95, 1.02, 0.28, 1, 0], [2640, '#220e15', 0.008, '#a48c98', '#582a30', 1.15, 1.8, '#ffb8a8', 1, 0.95, 1.02, 0.22, 0.95, 0], [2790, '#43242a', 0.0036, '#c0a0a4', '#54302e', 1.35, 2.5, '#ffd2c0', 1.03, 0.96, 0.98, 0.16, 0.9, 0], [4360, '#43222a', 0.004, '#b8969c', '#542c2c', 1.25, 2.3, '#ffcab8', 1.03, 0.95, 0.98, 0.18, 0.95, 0], [4560, '#30090d', 0.0066, '#c08480', '#5a1a1c', 1.25, 1.9, '#ff9a80', 1.08, 0.88, 0.88, 0.22, 1, 1], [5060, '#2a070a', 0.0052, '#c07c76', '#5a181a', 1.25, 1.9, '#ff8a70', 1.1, 0.86, 0.86, 0.22, 1, 1], [5400, '#1c0a12', 0.0056, '#8a6a78', '#3a1a22', 0.9, 1.3, '#ffb0a8', 1.02, 0.94, 1, 0.22, 0.9, 0.2], [5500, '#130c1a', 0.0036, '#7a6a98', '#33203a', 1, 1.1, '#d8b8ff', 1, 0.96, 1.1, 0.18, 0.7, 0], [7000, '#130c1a', 0.0032, '#7a6a98', '#33203a', 1.05, 1.1, '#d8b8ff', 1, 0.96, 1.1, 0.18, 0.7, 0]];
    let i = 0; while (i < A.length - 2 && s > A[i + 1][0]) i++; const a = A[i], b = A[i + 1], k = lisse(s, a[0], b[0]), m = (n: number) => (a[n] as number) + ((b[n] as number) - (a[n] as number)) * k, T = this.teinte, u = new THREE.Color(), f = r.scene.fog as THREE.FogExp2; T.c.set(a[1]).lerp(u.set(b[1]), k); T.h.set(a[3]).lerp(u.set(b[3]), k); T.g.set(a[4]).lerp(u.set(b[4]), k); T.a.set(a[7]).lerp(u.set(b[7]), k); let D = m(2); if (I > 0.01) { T.c.lerp(u.set('#0a0809'), I * 0.8); D += I * 0.03; } if (sous) { T.c.set('#3a060a'); D = 0.017; }
    f.color.copy(T.c); f.density = D; r.part.brume(T.c, D * 1.1); r.ocean.brume(T.c, D); r.hemi.color.copy(T.h); r.hemi.groundColor.copy(T.g); r.hemi.intensity = m(5) * (1 - 0.45 * I) * (sous ? 0.3 : 1); r.soleil.color.copy(T.a); r.soleil.intensity = m(6) * (1 - 0.6 * I) * (sous ? 0.2 : 1); r.retro.teinte.set(m(8), m(9), m(10)); r.retro.verse = m(11); r.ciel.teinter(T.c, true, sous ? 0.55 : 0); r.ciel.saigner(m(12)); const pluie = m(13) * (1 - I); if (pluie > 0.05) { this.feuilles += dt * 130 * pluie; while (this.feuilles > 1) { this.feuilles--; r.part.jet(V(p.x + (Math.random() - 0.5) * 26, p.y + 5 + Math.random() * 4, p.z + (Math.random() - 0.5) * 26), { n: 1, couleur: '#b01c22', taille: 0.035, vie: 0.8, vitesse: 13, etale: 0.05, dir: V(0.12, -1, 0.05), poids: 5 }); } }
  }
  private sonner(dt: number, jeu: boolean) {
    const r = this.r, s = this.s, { son } = r, I = this.interieur, mi = lisse(s, 170, 260) * (1 - lisse(s, 1300, 1460)), fo = lisse(s, 1440, 1520) * (1 - lisse(s, 2700, 2790)), or = lisse(s, 4480, 4640) * (1 - lisse(s, 5380, 5440)); son.couche('large', (1 - 0.8 * I) * (1 - lisse(s, 2430, 2470) * (1 - lisse(s, 2590, 2640))) * (0.6 + 0.4 * (1 - mi))); son.couche('abysse', Math.max(fo, lisse(s, 5040, 5080) * (1 - lisse(s, 5400, 5440)), I * 0.4)); son.couche('orage', or * (1 - 0.7 * I)); son.couche('oasis', mi); son.couche('ressac', lisse(s, 5480, 5570)); son.couche('angoisse', jeu ? Math.min(1, 0.05 + r.peur.niveau * 0.55 + (this.dos >= 0 || this.marche > 12 && this.marche < 34 ? 0.35 : 0)) : 0); son.couche('sourd', this.grandeT > 3 ? 0.7 : 0);
    son.repertoire = I > 0.5 ? [['coque', 0.5, 0.6, 1], ['goutte', 0.35, 0.8, 1.2], ['plainte', 0.3, 0.6, 0.8]] : mi > 0.4 ? [['cristal', 0.12, 0.6, 0.9], ['fredon', 0.12, 0.7, 0.9]] : s < 2760 ? [['abysse', 0.4, 0.8, 1.3], ['sifflement', 0.12, 0.25, 0.4]] : s < 4480 ? [['coque', 0.4, 0.6, 1], ['sifflement', 0.1, 0.25, 0.4]] : s < 5400 ? [['tambour', 0.5, 0.6, 0.8], ['foule', 0.25, 0.5, 0.7]] : [['sifflement', 0.12, 0.25, 0.4]]; son.cadence = [9, 20]; void dt;
  }
  avancer(dt: number, t: number) {
    this.assaut -= dt;
    const r = this.r, o = r.ocean, jeu = r.jouable(), b = this.b, s = avanceO(r.cam.position.z), calme = lisse(s, 2436, 2470) * (1 - lisse(s, 2590, 2640));
    if (jeu) { if (this.lieu) this.tenir(dt, t); else this.ramer(dt, t); } this.ambiance(dt); this.sonner(dt, jeu); if (this.etape !== 'port' || r.cine.enCours && this.b.v > 0) this.montrer(dt, t);
    if (jeu && !this.lieu) { this.vivre(dt, t); r.cam.rotation.z += b.roul * 0.72; r.cam.rotation.x += b.tang * 0.62; r.cam.position.y += 0.012 * Math.sin(b.ph * 6.283) * b.rame; r.cam.position.addScaledVector(V(-Math.sin(b.a), 0, -Math.cos(b.a)), -0.05 * Math.sin(b.ph * 6.283) * b.rame); }
    if (!jeu && this.grandeT >= 0) this.lever(dt, t); if (!jeu && this.oeilT >= 0) this.regarder(0);
    this.nager(dt); if (!jeu || this.lieu) { this.lameT = -1; LAME.h = 0; }
    // les hublots s'éteignent sur ton passage
    this.dernier -= dt; if (this.dernier < 0) { this.dernier = 0.25; for (const n of o.navires) for (const f of n.feux) if (f.visible && f.position.z > b.z - 26 && f.position.z < b.z + 30 && Math.abs(f.position.x - b.x) < 70) { f.visible = false; if (Math.random() < 0.25) r.ici(f.position, 60, () => r.son.clic()); } }
    const T = o.barque.flamme.getWorldPosition(V()); o.avancer(dt, t, r.cam.position, s, { amp: Math.max(0.05, force(s) * (1 - 0.8 * calme)), calme, torche: T, barque: V(b.x, 0, b.z) }); if (jeu) { if (this.lieu) this.visiter(); else this.scenario(); }
  }
}
void contenirMer; void enMer; void (null as unknown as Mob);
