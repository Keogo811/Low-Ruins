// Arc II, « Le puits » : ce qui se passe, dans l'ordre où l'on descend. Le décor est dans mine.ts, le tracé dans galeries.ts.
import * as THREE from 'three';
import type { Regie } from './arc1';
import type { NomArme } from './arsenal';
import { CouCasse, pousser, Vitrier, type Bestiaire, type Mob, type NomMob } from './bestiaire';
import type { Plan } from './cine';
import { Tas } from './atelier';
import type { Foyer } from './feu';
import { axeM, avanceM, contenirMine, dansZone as dans, fond, large, limite, M0, RIVE, voute, ZONE } from './galeries';
import type { Lumiere } from './atelier';
import { capM, lieuM, type Mine } from './mine';
import { hauteur } from './monde';
import type { Airs } from './musique';
import type { Objet } from './objets';
import { creerBarque } from './ocean';
import type { Personnage } from './perso';

export interface Regie2 extends Regie { mine: Mine; betes: Bestiaire; eteindre(s: number): void }
const lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
const NOMS_ARMES: Partial<Record<NomArme, string>> = { c96: 'Mauser', pompe: 'Winchester', flammes: 'Flammenwerfer' };

/** Là où elle t'attend, sa torche à la main. */
const STATIONS: [number, number][] = [[17, -0.8], [31, 0.4], [48, 0], [65, 0], [77, 0], [91, 1.1], [105, 0], [125, 0], [147, 0], [168, 0], [190, 0], [213, 0], [231, 0], [280, 0.6], [299, 0], [313, 1.8], [337, 0], [361, 0], [389, 0], [411, 2.4], [440, -1.4], [462, 0], [486, 0], [510, 0], [534, 0], [558, -3]];
const SUITE: [number, number][] = [[830, 0], [852, 0], [874, 0], [897, 2.4], [918, 0], [944, 0], [966, 0], [990, 2], [1012, 0], [1024, 0], [1040, 0], [1056, 0]], RETOUR: [number, number][] = [[1166, 0], [1192, 0], [1214, 0], [1223, 0], [1248, 0], [RIVE - 5, 0]];
const MOMENTS: Record<string, number> = { premiers: 38, pendus: 75, quittePendus: 104, fils: 126, tailleurs: 153, couture: 184, silence: 208, carriere: 236, sortieC: 285, cristaux: 331, verre: 349, sansReflet: 368, geode: 408, sortieG: 447, noirci: 503, caverne: 536, retour: 818, meute: 840, dortoir: 880, relais: 928, fosse: 973, course: 1026, vide: 1069, porte: 1171, lueur: 1196, plage: 1230, fin: RIVE - 7 };
const REPRISES = [19, 73, 107, 151, 233, 286, 303, 324, 406, 448, 506, 541, 820, 877, 922, 967, 1013, 1057, 1180, 1231];
/** Elle compte, tu te caches. [seconde, ce qu'elle dit] */
const COMPTE: [number, string][] = [[1.5, '« On joue ? Je compte jusqu’à cent. »'], [6, '« Un. Deux. Trois. »'], [17, '« Dix-sept. Dix-huit. »'], [29, '« Trente. Tu respires trop fort. »'], [41, '« Quarante et un. »'], [52, '« Cinquante-deux. Elles jouent aussi. »'], [66, '« Soixante-six. Soixante-six. Soixante-six. »'], [79, '« Soixante-dix-neuf. J’avais neuf ans. »'], [90, '« Quatre-vingt-dix. »'], [96, '« Quatre-vingt-dix-neuf. »'], [101, '« Cent. »']];

export class Arc2 {
  actif = false; objets: Objet[] = []; private vus = new Set<string>(); private lus = new Set<string>(); private reprise = { s: 19, u: 0 }; private possede = new Set<NomArme>(['c96']);
  private torche = new THREE.Group(); private flamme!: THREE.Mesh; private lTorche: Lumiere = { p: V(), c: '#ffa35c', i: 20, r: 17, on: true }; private lScene: Lumiere = { p: V(), c: '#ffb27a', i: 20, r: 17, on: false }; private porte_ = true; private noir = 0;
  private elle_ = { s: 10, u: 0, p: V(), k: 0, liste: STATIONS, phase: 0, ici: false, chant: 6 }; private visites = new Set<string>(); private etapes = new Set<string>(); private calmeC = 0; private compte = -1; private dit = 0; private nes = 0; private dormis = new Set<number>(); private echo: Mob | null = null; private sonneur: Mob | null = null; private rumeur = 4; private fusees = 2; private projet: { p: THREE.Vector3; v: THREE.Vector3; t: number } | null = null; private feux: { l: Lumiere; f: Foyer; vie: number }[] = []; private min = 0; private bouge = 0; private sortie = false; private abandon = false; private vague = 12; private choc = 0;
  constructor(private r: Regie2) {
    const t = new Tas(); t.r(0.017, 0.022, 0.52, '#4a3626', 0, 0.1, 0, 0, 0, 0, 6).r(0.04, 0.032, 0.13, '#1d1714', 0, 0.38, 0, 0, 0, 0, 7); this.torche.add(t.fin()); this.flamme = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 7).scale(1, 2.1, 1), new THREE.MeshBasicMaterial({ color: '#ffd08a', fog: false })); this.flamme.position.y = 0.52; this.torche.add(this.flamme); this.torche.visible = false; r.mine.groupe.add(this.torche); r.mine.lumieres.unshift(this.lTorche, this.lScene);
    r.mine.groupe.add(this.barque.g); this.barque.g.visible = false; this.poserObjets(); const M = r.mine; M.surFrappe = (p) => { if (this.actif) r.ici(p, 34, () => r.son.cri_('pioche', 0.75, 0.92 + Math.random() * 0.16, 0.8)); }; M.surPose = (p) => { if (!this.actif || !r.jouable()) return; r.ici(p, 230, () => { r.son.pierre(3.2); r.son.seisme(0.55); }); r.joueur.secousse = Math.max(r.joueur.secousse, 0.42 * Math.max(0, 1 - p.distanceTo(r.joueur.p) / 130)); r.part.jet(p.clone().add(V(0, 0.2, 0)), { n: 34, couleur: '#cfc6b0', taille: 0.3, vie: 1.8, vitesse: 2.4, etale: 0.8, poids: 2, frein: 1.5, rayon: 1.4 }); };
    M.avantReflet = () => { const c = r.cine, h = c.heros, j = r.joueur; this.garde = [h.groupe.visible, j.corps.groupe.visible, j.arme.groupe.visible, r.soeur.groupe.visible, c.soeur.groupe.visible]; j.corps.groupe.visible = j.arme.groupe.visible = r.soeur.groupe.visible = c.soeur.groupe.visible = false; if (r.jouable()) { c.arme.visible = true; h.groupe.visible = true; h.groupe.position.copy(j.p); h.groupe.rotation.y = j.lacet + Math.PI; h.animer(r.temps(), { v: j.vitesse, phase: this.pasReflet, pose: j.arme.visee > 0.4 ? 'vise' : 'arme', vent: 0.3 }); } };
    M.apresReflet = () => { const c = r.cine, j = r.joueur; [c.heros.groupe.visible, j.corps.groupe.visible, j.arme.groupe.visible, r.soeur.groupe.visible, c.soeur.groupe.visible] = this.garde as [boolean, boolean, boolean, boolean, boolean]; };
  }
  /** La barque l'attend sur le rivage. */ private barque = creerBarque(); private echouee = false;
  private garde: boolean[] = []; private pasReflet = 0;

  get s() { return avanceM(this.r.joueur.p.z); }
  get clos() { return !dans(this.s, ZONE.caverne) && this.s < 1220; }
  /** Secondes de calme avant un frisson. */
  get intervalle(): [number, number] { const s = this.s; return s < 320 ? [15, 28] : dans(s, ZONE.cristaux) ? [24, 40] : [22, 40]; }
  /** La lumière vient du cristal géant, ou de l'oeil quand on ressort. */
  get jour() { return avanceM(this.r.cam.position.z) < 1220 ? this.r.mine.jour : undefined; }
  hud() { const l = this.armes; return (l.length > 1 ? l.map((n, i) => `${i + 1} ${NOMS_ARMES[n]}`).join('   ') : '') + (this.fusees ? `   ✶ ${this.fusees}` : ''); }
  foyers(): Foyer[] { return this.feux.map((f) => f.f); }
  get armes() { return (['c96', 'pompe', 'flammes'] as NomArme[]).filter((n) => this.possede.has(n)); }
  choisir(i: number) { const n = this.armes[i], a = this.r.joueur.arme; if (!n || n === a.nom) return; a.changer(n); this.r.cine.equiper(n); }
  tourner(d: number) { const l = this.armes; if (l.length > 1) this.choisir((l.indexOf(this.r.joueur.arme.nom) + d + l.length) % l.length); }
  private prendre(n: NomArme) { this.possede.add(n); const a = this.r.joueur.arme; a.changer(n); this.r.cine.equiper(n); this.r.son.mecanique('manche'); }
  tirer() {} refleter(_d: boolean) {}

  // ------------------------------------------------------------ ce qu'on trouve
  private poserObjets() {
    const r = this.r, M = r.mine.repere, voir = (n: string, p: THREE.Vector3, invite: string, dit: string, portee = 2.1, suite?: () => void) => this.objets.push({ p, portee, texte: () => invite, actif: () => this.actif && !this.lus.has(n), faire: () => { this.lus.add(n); r.dire(dit, 6); r.peur.defouler(0.3); suite?.(); } });
    voir('tableau', M.tableau, 'Lire le tableau', 'Deux cent douze plaques de mineurs. Et un clou de plus, tout en bas, à sa hauteur.'); voir('canari', M.canari, 'Regarder la cage', 'Le canari est en pierre. Le bec ouvert, au milieu d’une note.');
    voir('manteau', M.manteau, 'Toucher le petit manteau', 'Son manteau. Il est trempé. Il n’a jamais plu ici.', 2.1, () => r.plusTard(6.4, () => { r.son.enfant('rire', 0.6); r.dire('Dans la poche : du sable.', 4); }));
    voir('journal', M.journal, 'Lire le registre', '« Jour 12. Ils ne s’arrêtent plus pour manger. Ils disent qu’il y en a encore dessous. »', 2.2, () => r.plusTard(6.4, () => r.dire('« Ce ne sont pas des statues qu’ils taillent. Ils les sortent. »', 6))); voir('potence', M.potence, 'Regarder la corde', 'C’est ici que pendait la cloche. La corde est encore chaude.');
    this.objets.push({ p: M.garde, portee: 2.4, texte: () => 'Prendre la Winchester', actif: () => this.actif && !this.possede.has('pompe'), faire: () => { r.mine.fusil.visible = false; this.prendre('pompe'); r.dire('Onze cartouches vides. Toutes tirées sur son propre reflet.', 6); r.plusTard(6.5, () => r.dire('Molette, ou 1 et 2, pour changer d’arme.', 4)); this.surprendre(); } });
    voir('table', M.table, 'Regarder la table', 'Quatre assiettes. Quatre chaises. La nappe de ta mère.'); voir('toise', M.toise, 'Regarder l’encadrement', 'Deux colonnes de traits, d’année en année. La sienne s’arrête à neuf ans.'); voir('photo', M.photo, 'Regarder la photo', 'Une famille. Quelqu’un a gratté ton visage.');
    voir('barque', M.ponton, 'Regarder dans l’eau', 'Il y a des bouquets au fond. Certains sont encore frais.', 2.4); voir('fillette', M.fillette, 'Regarder les deux statues', 'Un soldat, une petite fille. Il les rapproche. Elle tombe. Il recommence.', 2.4);
    this.objets.push({ p: M.flammes, portee: 2.3, texte: () => 'Prendre le lance-flammes', actif: () => this.actif && dans(this.s, ZONE.caverne) && !this.possede.has('flammes'), faire: () => { r.mine.lanceflammes.visible = false; this.prendre('flammes'); this.visites.add('flammes'); r.dire('Le réservoir est plein. Elles ont peur du feu. Pas assez.', 4.5); if (!this.etapes.has('feu')) { this.etapes.add('feu'); r.plusTard(3, () => { r.son.cri_('tambour', 0.9); r.son.cri(); r.rythmer(11, 4); r.surgir({ courent: 12, toits: 3, tapies: 3 }); }); } } });
    this.objets.push({ p: this.pBarque, portee: 3.6, texte: () => 'Monter dans la barque', actif: () => this.actif && this.echouee, faire: () => { this.echouee = false; r.calmer(); r.changer('fin'); r.soeur.groupe.visible = false; r.cine.jouer(this.partir(), () => r.fin()); } });
    voir('torches', M.torches, 'Ramasser une torche éteinte', 'La même que la sienne. Il y en a des dizaines.', 2.6);
  }

  // ------------------------------------------------------------ début, mort, reprise
  private pBarque = V(0, -99, 0);
  private echouer() { const g = this.barque.g, p = lieuM(RIVE - 1.6, 2.2); this.echouee = true; g.visible = true; g.position.set(p.x, this.r.mine.repere.mer.y + 0.16, p.z); g.rotation.set(0.02, capM(RIVE) + Math.PI, 0.05, 'YXZ'); g.updateMatrixWorld(true); this.pBarque.copy(p).setY(g.position.y + 0.8); this.elle_.p.copy(p); this.porte_ = false; }
  /** Assise à la proue, elle attend. */
  private assise(q: Personnage, l: THREE.Vector3, a: number) { const k = q.groupe.scale.y, p = this.barque.g.localToWorld(l.clone()); q.animer(this.r.temps(), { v: 0, phase: 0, vent: 0.9 }); q.groupe.visible = true; q.groupe.position.copy(p).add(V(0, -0.86 * k, 0)); q.groupe.rotation.y = this.barque.g.rotation.y + Math.PI + a; for (const i of [0, 1]) { q.hanches[i].rotation.set(-1.42, 0, 0); q.genoux[i].rotation.x = 1.35; } }
  commencer() {
    const r = this.r, m = r.mine; this.echouee = false; this.barque.g.visible = false; this.vus.clear(); this.lus.clear(); this.visites.clear(); this.etapes.clear(); this.reprise = { s: 19, u: 0 }; this.possede = new Set<NomArme>(['c96']); this.fusees = 2; this.min = 0; this.sortie = this.abandon = false; this.dormis.clear(); m.fusil.visible = m.lanceflammes.visible = true; m.bouchon.position.copy(m.repere.bouchon); m.bouchon.rotation.set(0, 0, 0); m.murBouchon.bas = m.repere.bouchon.y - 1; r.joueur.aMiroir = true; r.peur.cran = 0.1; CouCasse.preparer(0);
    this.remettre(); r.joueur.arme.desarmee = false; r.joueur.arme.forcer('c96'); r.cine.equiper('c96'); r.changer('cine'); r.cine.jouer(this.descente(), () => { m.puits.visible = false; m.cage.position.copy(lieuM(3, 0, 0.05)); r.paupieres(1); this.placer(9); r.changer('jeu'); r.joueur.arme.jouer('sortie'); r.dire('Suis la lumière.', 4); });
  }
  reprendre() { const q = this.reprise; for (const [n, s] of Object.entries(MOMENTS)) if (s > q.s + 1) this.vus.delete(n); this.remettre(); this.placer(q.s, q.u); if (this.possede.has('flammes') && (q.s < 541 || q.s > 1056)) this.possede.delete('flammes'); const n = this.possede.has('flammes') ? 'flammes' : this.possede.has('pompe') ? 'pompe' : 'c96'; this.r.joueur.arme.forcer(n); this.r.joueur.arme.remplir(); this.r.cine.equiper(n); this.r.joueur.arme.jouer('sortie'); }
  private placer(s: number, u = 0) { const j = this.r.joueur; j.replacer(M0 - s, axeM(s) + u); j.lacet = capM(s) + Math.PI; }
  private atteindre(s: number, u = 0) { if (s > this.reprise.s) this.reprise = { s, u }; }
  private remettre() { this.assaut = 0; const r = this.r, e = this.elle_, s = this.reprise.s; this.echouee = false; this.barque.g.visible = false; if (s >= 1281) r.plusTard(0.01, () => this.echouer()); r.betes.vider(); this.echo = this.sonneur = null; this.compte = -1; this.dit = this.nes = 0; this.bouge = 0; this.noir = 0; this.porte_ = true; for (const f of this.feux) r.mine.lumieres.splice(r.mine.lumieres.indexOf(f.l), 1); this.feux = []; this.projet = null; this.dormis.clear(); r.mine.tailleurs.but = 0; r.mine.geste = null; e.liste = s < 800 ? STATIONS : s < 1060 ? SUITE : RETOUR; e.k = Math.max(0, e.liste.findIndex((q) => q[0] > s + 5)); if (e.k < 0) e.k = 0; if (dans(s, ZONE.caverne)) e.k = STATIONS.length - 1; const q = e.liste[e.k]; e.s = Math.min(q[0], s + 7); e.u = q[1] * 0.5; e.ici = false; r.soeur.groupe.visible = true; }
  quitter() { this.actif = false; this.echouee = false; this.r.ciel.saigner(0); for (const c of ['mine', 'cristaux', 'caverne', 'neant', 'ressac', 'angoisse', 'sourd'] as const) this.r.son.couche(c, 0); this.r.son.repertoire = null; this.torche.visible = false; this.r.ciel.groupe.visible = true; this.r.soeur.groupe.visible = false; }

  // ------------------------------------------------------------ scènes
  private vue(a: THREE.Vector3, b: THREE.Vector3, fov: number, flot = 1) { this.r.cine.camera(a.x, a.y, a.z, b.x, b.y, b.z, fov, this.r.temps(), flot); }
  private heros(s: number, u: number, dt: number, v: number, pose: 'marche' | 'vise' | 'genou' | 'arme' = 'arme', angle = capM(s)) { const p = lieuM(s, u); this.r.cine.acteur(this.r.cine.heros, p.x, p.z, angle, this.r.temps(), dt, v, pose); return p; }
  private petite(s: number, u: number, dt: number, v: number, angle = capM(s), pose?: 'marche' | 'genou') { const p = lieuM(s, u), q = this.r.cine.soeur; this.r.cine.acteur(q, p.x, p.z, angle, this.r.temps(), dt, v, pose); this.lever(q); return p; }
  private jouer(l: Plan[], s: number | null, apres?: () => void, u = 0) { const r = this.r, p = r.joueur.p.clone(), a = r.joueur.lacet; r.calmer(); r.soeur.groupe.visible = false; r.changer('cine'); r.cine.jouer(l, () => { this.lScene.on = false; if (s === null) { r.joueur.replacer(p.z, p.x); r.joueur.lacet = a; } else this.placer(s, u); r.soeur.groupe.visible = true; r.changer('jeu'); r.joueur.arme.jouer('sortie'); apres?.(); }); }

  /** Un projecteur, le temps d'un plan. */
  private lueur(p: THREE.Vector3, i = 20, c = '#ffb27a') { const l = this.lScene; l.p.copy(p); l.i = i; l.c = c; l.on = true; }
  descente(): Plan[] {
    const r = this.r, m = r.mine, X = 420, Z = M0, son = r.son; let y = 62; const cage = (v: number, dt: number) => { y -= v * dt; m.puits.visible = true; m.cage.position.set(X, y, Z); }, dedans = (x: number, z: number, a: number, dt: number, qui: Personnage, pose: 'arme' | 'marche') => { r.cine.acteur(qui, X + x, Z + z, a, r.temps(), dt, 0, pose, y + 0.05); };
    return [
      { duree: 8, texte: 'Elle est descendue la première.', debut: () => { r.paupieres(0); son.silence(1); son.cri_('treuil', 0.9, 0.9); r.plusTard(4.6, () => son.cri_('treuil', 0.8, 0.88)); }, image: (k, s, dt) => { r.paupieres(lisse(s, 0.6, 2.6)); cage(3.1, dt); r.cine.heros.groupe.visible = false; r.cine.camera(X + 0.15, y + 0.75, Z + 0.35, X - 0.1, y + 20, Z - 1.1, 62 - k * 8, r.temps()); r.cam.rotation.z += k * 0.5; } },
      { duree: 9, debut: () => { son.cri_('plainte', 0.6, 0.7); r.plusTard(3.4, () => son.cri_('treuil', 0.9, 0.85)); }, image: (k, s, dt) => { cage(4.4, dt); dedans(0, 0.1, 0.4, dt, r.cine.heros, 'arme'); const h = 12; r.cine.camera(X + 2.7, h - 1, Z + 2.5, X, Math.max(h - 26, Math.min(h + 20, y + 1.3)), Z, 60, r.temps()); void s; void k; } },
      { duree: 9, texte: 'Quarante mètres. Quatre-vingts. On ne compte plus.', image: (k, s, dt) => { cage(3.4, dt); dedans(-0.35, -0.15, 0.55, dt, r.cine.heros, 'arme'); r.cine.heros.tete.rotation.y = lisse(s, 4.6, 6) * -0.85; dedans(0.42, -0.2, 0.2, dt, r.cine.soeur, 'marche'); const la = Math.sin(y * 0.52) > 0.05 && s < 5.2; r.cine.soeur.groupe.visible = la; this.torche.visible = false; r.cine.camera(X + 0.5 + k * 0.25, y + 1.5, Z + 1.75, X - 0.05, y + 1.28, Z - 0.1, 44, r.temps()); if (s >= 5.2 && s - dt < 5.2) son.enfant('rire', 0.5, 0.9); } },
      { duree: 7, debut: () => { son.cri_('treuil', 0.6, 0.7); r.plusTard(2.3, () => { son.impact(); son.seisme(1); son.pierre(3); }); }, image: (k, s, dt) => { m.puits.visible = false; const e = lisse(s, 0, 2.4), p = lieuM(3, 0, 0.05 + (1 - e) * 3.4); m.cage.position.copy(p); r.cine.acteur(r.cine.heros, p.x, p.z, Math.PI, r.temps(), dt, 0, 'arme', p.y + 0.05); if (s >= 2.4 && s - dt < 2.4) { r.joueur.secousse = 1; r.part.jet(lieuM(3, 0, 0.1), { n: 160, couleur: '#8a7d6c', taille: 0.3, vie: 2.4, vitesse: 3.2, etale: 1, poids: 1, frein: 1.4, rayon: 1.6 }); } this.vue(lieuM(12.5 - k, -1.6, 0.55), lieuM(3, 0, 1.5), 46); if (s > 5) r.paupieres(1); } },
      { duree: 8.5, debut: () => { r.titre('Low Ruins', 'II. Le puits', 6.5); son.trompe(0.7); r.plusTard(2.4, () => son.enfant('chant', 0.6)); }, image: (k, s, dt) => { const h = this.heros(4.6 + s * 0.52, 0, dt, 0.6), q = 15 + Math.max(0, s - 5.2) * 2.6; this.petite(q, 0.2, dt, s > 5.2 ? 2.6 : 0, s > 5.2 ? capM(q) : capM(q) + Math.PI); this.vue(h.clone().add(V(0.75, 1.75 - k * 0.1, 2.1)), lieuM(17, 0, 1.0), 52 - k * 8); } },
    ];
  }
  pendus(): Plan[] { return [{ duree: 6.5, debut: () => { this.r.son.silence(2); this.r.son.cri_('boisage', 0.8, 0.8); }, image: (k, s, dt) => { const e = doux(k), h = this.heros(74.5 + s * 0.35, 0, dt, 0.4); void h; this.lueur(lieuM(84, 2, 1.6), 24); this.vue(lieuM(77 + e * 3.5, 0.5, 0.7 + e * 0.5), lieuM(89, -0.6, 0.6 + e * 4.2), 64); } }]; }
  tailleurs(): Plan[] {
    const m = this.r.mine; return [
      { duree: 6, debut: () => { m.tailleurs.but = 0; }, image: (k, s, dt) => { this.heros(154, 0, dt, 0); this.r.cine.heros.groupe.visible = false; this.lueur(lieuM(162 + s * 1.5, 0.3, 2.6)); this.vue(lieuM(158 + s * 1.5, -0.7, 1.35), lieuM(166 + s * 1.5, 2.3, 1.15), 50); void k; } },
      { duree: 5, texte: 'Ce qu’ils taillent leur ressemble.', image: (_k, s) => { this.lueur(lieuM(174.2, 0.4, 2.3), 16); this.vue(lieuM(174.4, -1.7, 1.5), lieuM(175.6, 2.4, 1.3), 48 - s * 2.2); } },
      { duree: 4.5, debut: () => { this.r.plusTard(1.1, () => { m.tailleurs.but = 1; this.r.son.silence(3); this.r.son.pierre(2.5); }); }, image: (k, s, dt) => { this.heros(155 + s * 0.3, 0, dt, 0.4); this.lueur(lieuM(171, 0, 2.7), 30); this.vue(lieuM(181, 0, 2.3), lieuM(160, 0, 1.2), 44 - k * 7); } }]; }
  sonne(): Plan[] {
    return [{ duree: 6.5, debut: () => { this.r.son.cri_('cloche', 1.1, 0.5); }, image: (k, s, dt) => { this.heros(235, 0, dt, 0); const p = this.sonneur?.p ?? lieuM(262, 2); this.lueur(p.clone().add(V(1.6, 2.6, 2.6)), 24); this.vue(p.clone().add(V(-2.5 + k * 1.2, 0.7, 5.2 - k)), p.clone().add(V(0, 1.35, 0)), 46 - k * 6); void s; } }]; }
  cristaux(): Plan[] {
    return [{ duree: 8, debut: () => { this.r.son.cri_('cristal', 1, 0.8, 1); this.r.plusTard(2.8, () => this.r.son.cri_('cristal', 0.8, 1.2, 1)); }, image: (k, s, dt) => { const e = doux(k), h = this.heros(327 + s * 0.85, 0, dt, 0.9), q = this.petite(338 + s * 1.2, 0.3, dt, 1.2); void q; this.vue(h.clone().add(V(-0.8 - e * 0.5, 1.9 + e * 0.9, 2.8)), lieuM(346, 0, 2.2 + e * 0.8), 56 + e * 12); } }]; }
  reflet(): Plan[] {
    const r = this.r, q = r.mine.reflets.find((x) => x.s === 425.5)!, n = V(Math.sin(q.ry), 0, Math.cos(q.ry)), c = V(n.z, 0, -n.x), a = Math.atan2(-n.x, -n.z), pos = (d: number, l = 0) => q.p.clone().addScaledVector(n, d).addScaledVector(c, l), h = (d: number, dt: number, v: number, pose: 'arme' | 'vise' | 'marche') => { const p = pos(d); p.y = hauteur(p.x, p.z); r.cine.acteur(r.cine.heros, p.x, p.z, a, r.temps(), dt, v, pose); return p; };
    return [
      { duree: 5, texte: 'Tu lèves la main. Il lève la sienne.', image: (k, s, dt) => { h(3.4 - lisse(s, 0, 2.5) * 0.8, dt, s < 2.5 ? 0.5 : 0, 'arme'); r.cine.heros.tendreMain(lisse(s, 2.4, 3.2) * 0.9); const e = pos(5.4, 1.5); this.vue(e.setY(q.p.y + 0.35), pos(0, -0.2).setY(q.p.y - 0.35), 44 - k * 5); } },
      { duree: 3.6, texte: 'Tu la baisses.', image: (k, s, dt) => { const p = h(2.6, dt, 0, 'arme'); r.cine.heros.tendreMain(1 - lisse(s, 0.3, 1.2)); this.vue(pos(0.5, 0.9).setY(p.y + 1.65), p.clone().add(V(0, 1.5, 0)), 40 - k * 4); } },
      { duree: 4.2, debut: () => { r.son.silence(3); r.plusTard(1.2, () => r.son.cri_('cristal', 0.9, 0.5, 1)); }, image: (k, s, dt) => { h(2.6, dt, 0, 'arme'); r.cine.heros.tendreMain(0.95); r.cine.heros.tete.rotation.z = 0.5 * lisse(s, 1.8, 2.6); r.cine.heros.tendre(); const e = pos(2.05, 0.75); this.vue(e.setY(q.p.y + 0.15), pos(0, 0.05).setY(q.p.y - 0.2), 34 - k * 8, 0.3); if (s > 3.6) r.retro.bug = 0.5; } },
    ];
  }
  revelation(): Plan[] {
    const r = this.r, J = r.mine.repere.geant;
    return [
      { duree: 6.5, debut: () => { r.son.silence(3); }, image: (k, s, dt) => { this.heros(530 + s * 1.15, 0, dt, 1.15); this.vue(lieuM(526 + s * 0.9, 0.5, 1.75), lieuM(546, 0, 1.6), 46); r.retro.eclair = Math.max(r.retro.eclair, lisse(k, 0.8, 1) * 0.35); } },
      { duree: 11, debut: () => { r.son.trompe(0.5); r.son.cri_('cristal', 1, 0.5, 1); r.son.notes([57, 61, 64, 69], 0.13); }, image: (k, s, dt) => { const e = doux(k); this.heros(546 + Math.min(3, s * 0.5), 0, dt, s < 6 ? 0.5 : 0); this.petite(553 + Math.max(0, s - 6.5) * 2.8, -1.4, dt, s > 6.5 ? 2.8 : 0, s > 6.5 ? capM(556) : capM(556) + 0.5); this.vue(lieuM(543 + e * 15, 1.2 + e * 5, 2 + e * 15), lieuM(690, -20, 12 + e * 14), 58 + e * 10); } },
      { duree: 8, texte: 'Il joue.', image: (k) => { const e = doux(k); this.vue(V(J.x + 15.5, J.y + 1.2 + e * 1.4, J.z - 1 - e * 3), V(J.x - 12, J.y + 15 + e * 11, J.z), 66); } },
      { duree: 7, image: (k, s, dt) => { const e = doux(k), q = this.petite(716 + s * 1.9, 52 + Math.sin(s * 1.2) * 1.6, dt, 2.2, capM(720) - Math.cos(s * 1.2) * 0.8); this.vue(q.clone().add(V(4.6 - e * 2, 0.85, 5.6)), q.clone().add(V(-4, 2.2 + e * 5, -16)), 52 + e * 6); } },
    ];
  }
  /** Il a besoin d'une maison de plus. Il ne sait même pas que tu voulais passer. */
  maison(): Plan[] {
    const r = this.r, m = r.mine, G = m.geant.groupe, g0 = G.position.clone(), B = m.bouchon, b0 = m.repere.bouchon, b1 = lieuM(728, -20), la = lieuM(772, -44), pris = V(); let fait = false;
    return [
      { duree: 6, debut: () => { r.son.seisme(0.8); r.son.cri_('colosse', 0.9, 0.35, 1); G.position.set(la.x, -34.4, la.z); G.rotation.y = 0.75; }, image: (k, s, dt) => { void dt; const e = lisse(s, 0.6, 4.6), M = b0.clone().add(V(-3, 9.5 + (1 - e) * 26, 4)), N = b0.clone().add(V(3.5, 9 + (1 - e) * 30, 4)); m.geste = { mains: [N, M], tete: b0.clone().add(V(0, 6, 0)) }; this.vue(lieuM(782, 9, 1.7), b0.clone().add(V(-4, 9 + (1 - k) * 12, 0)), 66); if (s >= 4.6 && s - dt < 4.6) { r.son.impact(); r.son.pierre(3); r.joueur.secousse = 0.8; } } },
      { duree: 7, texte: 'Il lui manquait une maison.', debut: () => { r.son.cri_('colosse', 0.8, 0.45, 1); r.son.cri_('eboulis', 1, 0.5); }, image: (k, s, dt) => { const e = doux(Math.min(1, k * 1.15)); pris.copy(b0).add(V(-14 * e, 34 * e, 16 * e)); B.position.copy(pris); B.rotation.set(0.12 * Math.sin(s * 1.4), 0.5 * e, 0.16 * Math.sin(s)); m.geste = { mains: [pris.clone().add(V(3.5, 9, 4)), pris.clone().add(V(-3, 9.5, 4))], tete: pris.clone().add(V(0, 6, 0)) }; if (Math.random() < dt * 24) r.part.jet(pris.clone().add(V((Math.random() - 0.5) * 8, 0, 0)), { n: 6, couleur: '#a99a80', taille: 0.22, vie: 2.2, vitesse: 1, etale: 0.6, poids: 6, rayon: 1.5 }); this.vue(lieuM(780, 11, 1.7), b0.clone().add(V(-5 * e, 6 + 16 * e, 0)), 68); if (!fait && k > 0.95) { fait = true; } } },
      { duree: 5.5, debut: () => { m.geste = null; G.position.copy(g0); G.rotation.y = 0; B.position.copy(b1); B.rotation.set(0, 0.9, 0); m.murBouchon.bas = 9e3; r.son.seisme(0.7); }, image: (k, s, dt) => { this.petite(799 + Math.max(0, s - 2.4) * 2.6, 0, dt, s > 2.4 ? 2.6 : 0, s > 2.4 ? capM(806) : capM(806) + Math.PI); this.vue(lieuM(789 + k * 2, -2.4, 1.6), lieuM(806, 0, 1.7), 50 - k * 6); } },
    ];
  }
  rivage(): Plan[] {
    const r = this.r, bord = RIVE - 5; return [
      { duree: 8, texte: 'La mer. La même.', debut: () => { r.son.trompe(1); }, image: (k, s, dt) => { const h = this.heros(1280 + s * 0.6, 0, dt, 0.6); this.vue(h.clone().add(V(1.1, 1.5 + k * 1.2, 3.4 + k * 3)), lieuM(1350, 0, 5), 56 + k * 8); } },
      { duree: 9, image: (k, s, dt) => { const e = Math.min(1, s / 6), h = this.heros(1284.5, -0.5, dt, 0); r.cine.arme.visible = false; const q = this.petite(bord + 1 + e * 9, 0.6, dt, s < 6 ? 1.5 : 0, s < 7 ? capM(1290) : capM(1290) + Math.PI * lisse(s, 7, 8)); const y = this.r.mine.repere.mer.y; if (s < 6 && Math.random() < dt * 8) r.part.jet(V(q.x, y, q.z), { n: 5, couleur: '#a8222a', taille: 0.05, vie: 0.6, vitesse: 1.3, etale: 0.5, dir: HAUT, poids: 7 }); this.vue(h.clone().add(V(-0.9, 1.25, 1.3)), q.clone().setY(y + 1.2), 44 - k * 10); } },
      { duree: 5, debut: () => { r.plusTard(1.6, () => { r.son.geste('gaz', 0.9); this.porte_ = false; }); }, texte: '« Tu m’as promis de compter avec moi. »', image: (k, s, dt) => { const q = this.petite(bord + 10, 0.6, dt, 0, capM(1290) + Math.PI); this.vue(q.clone().add(V(0.35, 1.05, 1.9)), q.clone().add(V(0, 0.95, 0)), 34 - k * 4); if (s > 1.6) { this.torche.visible = false; r.cine.soeur.groupe.visible = s < 2.2 || Math.floor(s * 20) % 4 === 0 && s < 2.8; } } },
      { duree: 9, texte: 'Autour de toi, des dizaines de torches. Toutes éteintes.', image: (k, s, dt) => { r.cine.soeur.groupe.visible = false; const e = doux(k), h = this.heros(1284.5, -0.5, dt, 0, 'genou'); r.cine.arme.visible = false; this.vue(h.clone().add(V(1 + e * 5, 1.6 + e * 19, 3 + e * 15)), h.clone().add(V(0, 0.5, -3 - e * 9)), 52 + e * 6); void s; } },
    ];
  }
  /** Il pousse sur les rames. La plage s'éloigne. */
  private partir(): Plan[] {
    const r = this.r, g = this.barque.g, x0 = g.position.clone(), a = g.rotation.y, f = V(-Math.sin(a), 0, -Math.cos(a)), y = x0.y, voguer = (d: number, t: number) => { g.position.copy(x0).addScaledVector(f, d); g.position.y = y + 0.05 * Math.sin(t * 1.1); g.rotation.set(0.02 * Math.sin(t * 0.9), a, 0.03 * Math.sin(t * 1.2), 'YXZ'); g.updateMatrixWorld(true); this.barque.rames.forEach((q, i) => { const c = i ? 1 : -1; q.rotation.y = c * Math.cos(t * 3.4) * 0.5; q.rotation.z = -c * (0.2 + 0.14 * Math.sin(t * 3.4)); }); const h = r.cine.heros; this.assise(h, V(0, 0.3, 0.72), 0); r.cine.arme.visible = false; for (const i of [0, 1]) { h.epaules[i].rotation.set(-1.05 - 0.35 * Math.sin(t * 3.4), 0, i ? 0.12 : -0.12); h.coudes[i].rotation.x = -0.7 + 0.4 * Math.sin(t * 3.4); } this.assise(r.cine.soeur, V(0, 0.34, -1.5), 0); r.cine.soeur.epaules[0].rotation.set(-1.5, 0, 0.05); return g.position.clone(); };
    let coup = 0; const rame = (s: number) => { const n = Math.floor((s * 3.4) / 6.283); if (n !== coup) { coup = n; r.son.cri_('rame', 0.5, 1, 0.1); } };
    return [
      { duree: 8, texte: 'Elle lève le doigt. Par là.', debut: () => { r.son.cri_('boisage', 0.7, 0.8); }, image: (k, s) => { rame(s); const p = voguer(1 + s * 0.9, s); this.vue(p.clone().add(V(1.3, 1.7 + k * 0.3, 2.6)), p.clone().addScaledVector(f, 9).add(V(0, 0.8, 0)), 48); } },
      { duree: 13, debut: () => { coup = 0; r.son.trompe(1.4); r.son.cri_('choeur', 0.8, 0.7, 1); r.plusTard(3, () => r.titre('Fin de l’arc II', 'Le rivage', 9)); }, image: (k, s) => { rame(s); const e = doux(k), p = voguer(9 + s * 1.5, s + 8); this.vue(x0.clone().addScaledVector(f, -6).add(V(-2 + e * 2, 1.4 + e * 9, e * 4)), p.clone().addScaledVector(f, 30).setY(y + 1.5 + e * 8), 38 + e * 10); r.ciel.saigner(0.45 + 0.3 * e); if (s > 11) r.paupieres(1 - (s - 11) / 2); } },
    ];
  }

  // ------------------------------------------------------------ la petite soeur, et sa torche
  /** Son bras se lève, la flamme suit sa main. */
  private lever(p: Personnage) { p.epaules[0].rotation.set(-1.95, 0.1, 0.32); p.coudes[0].rotation.set(-0.75, 0, 0); p.groupe.updateMatrixWorld(true); const m = p.mains[0].getWorldPosition(V()); this.torche.position.copy(m); this.torche.rotation.set(0.1 * Math.sin(this.r.temps() * 2.1), 0, -0.16); this.torche.visible = this.porte_ && p.groupe.visible; }
  private eclairer(dt: number, t: number) {
    const on = this.torche.visible && this.noir <= 0; this.noir -= dt; this.flamme.visible = on; this.lTorche.on = on; if (!on) return; const f = this.torche.localToWorld(V(0, 0.55, 0)); this.lTorche.p.copy(f).add(V(0, 0.25, 0)); this.lTorche.i = dans(this.s, ZONE.caverne) ? 8 : dans(this.s, ZONE.cristaux) ? 12 : 19; this.flamme.scale.set(1 + 0.16 * Math.sin(t * 17), 1 + 0.25 * Math.sin(t * 13 + 1), 1); if (Math.random() < dt * 26) this.r.part.jet(f, { n: 1, couleur: Math.random() < 0.7 ? '#ffb050' : '#ff7a32', taille: 0.035, vie: 0.7, vitesse: 0.7, etale: 0.3, dir: HAUT, poids: -1.5, eclat: 2.1 });
  }
  private guider(dt: number, t: number) {
    if (this.echouee) { this.torche.visible = false; this.assise(this.r.soeur, V(0, 0.34, -1.5), Math.PI * 0.9); this.r.soeur.tete.rotation.y = 0.15 * Math.sin(t * 0.5); return; }
    const e = this.elle_, g = this.r.soeur, j = this.r.joueur.p, s = this.s; if (this.compte >= 0 && this.compte < 101) { g.groupe.visible = false; this.torche.visible = false; return; } g.groupe.visible = true;
    const cav = dans(e.s, ZONE.caverne) && e.liste === STATIONS && e.k >= STATIONS.length - 1; let but = e.liste[Math.min(e.k, e.liste.length - 1)]; if (cav) { const n = !this.vus.has('caverne') ? null : !this.visites.has('etang') ? [610, 27] : !this.visites.has('flammes') ? [637, 60] : !this.visites.has('manege') ? [668, 75] : !this.visites.has('fleurs') ? [719, 55] : !this.visites.has('ecole') ? [594, -33] : [796, 0]; if (n) but = n as [number, number]; }
    const p = lieuM(e.s, e.u), d = Math.hypot(p.x - j.x, p.z - j.z), db = Math.hypot(but[0] - e.s, but[1] - e.u); const danger = this.r.betes.liste.some((b) => !(b instanceof Vitrier && b.dort) && b.p.distanceTo(j) < 12) || this.r.ombres.vivantes > 2; let v = 0;
    if (db > 0.5) { const pres = d < (cav ? 13 : 9) || s > e.s - 2; e.ici = false; if (pres || d < 16 && db < 3) { v = Math.min(6.2, s > e.s - 3 && !cav ? 6 : cav ? 4.4 : 3.1); const k = Math.min(1, (v * dt) / db); e.s += (but[0] - e.s) * k; e.u += (but[1] - e.u) * k; } } else { e.ici = true; if (!cav && e.k < e.liste.length - 1 && d < (s > 320 && s < 500 ? 9 : 7.5)) e.k++; }
    const lim = limite(e.s) - 0.3; e.u = Math.max(-lim, Math.min(lim, e.u)); const n = lieuM(e.s, e.u); pousser(n, 0.3, this.r.mine.obstacles); n.y = hauteur(n.x, n.z); const dep = n.clone().sub(e.p); if (dep.length() > 4) e.p.copy(n); else e.p.lerp(n, Math.min(1, dt * 14)); e.phase += v * dt * 0.75; g.groupe.position.copy(e.p);
    const a = v > 0.1 && dep.lengthSq() > 1e-6 ? Math.atan2(dep.x, dep.z) : Math.atan2(j.x - e.p.x, j.z - e.p.z), da = Math.atan2(Math.sin(a - g.groupe.rotation.y), Math.cos(a - g.groupe.rotation.y)); g.groupe.rotation.y += da * Math.min(1, dt * 7); g.animer(t, { v, phase: e.phase, vent: 0.5, pose: danger && v < 0.1 ? 'genou' : 'marche' }); if (v < 0.1) g.tete.rotation.y = 0.15 * Math.sin(t * 0.5); this.lever(g);
    e.chant -= dt; if (e.chant < 0 && !danger) { e.chant = 15 + Math.random() * 16; this.r.ici(e.p, 34, () => this.r.son.enfant(Math.random() < 0.6 ? 'chant' : 'rire', 0.55)); }
  }

  // ------------------------------------------------------------ rencontres
  private bete(n: NomMob, s: number, u = 0) { const p = lieuM(s, u); return this.r.betes.naitre(n, p.x, p.z, undefined as never); }
  private surprendre() { const r = this.r; r.plusTard(4.5, () => { r.eteindre(1.4); r.son.cri_('pattes', 1, 0.9); }); r.plusTard(6, () => { this.bete('couseuse', this.s - 13); this.bete('couseuse', Math.min(320, this.s + 11)); r.son.archet(1.2); }); }
  /** Dans les cristaux, certains éclats sourient. */
  private reveiller() { const r = this.r, j = r.joueur.p; r.mine.dormeurs.forEach((p, i) => { const d = p.distanceTo(j); if (d < 19 && !this.dormis.has(i) && avanceM(p.z) > this.s + 3) { this.dormis.add(i); const v = r.betes.naitre('vitrier', p.x, p.z, undefined as never) as Vitrier; v.dort = true; v.cap = Math.atan2(j.x - p.x, j.z - p.z) + 0.6; } }); for (const b of r.betes.liste) if (b instanceof Vitrier && this.s - avanceM(b.p.z) > 26) b.mort = true; }
  /** Secondes de musique de combat qui restent. */ private assaut = 0;
  /** La musique que réclame l'endroit. Dans les galeries et dans le noir : aucune. */
  airs(): Airs { const s = this.s; if (this.assaut > 0) return { tenir: 0.8 }; if (dans(s, [334, 442]) || dans(s, [548, 800])) return { montagne: 0.8 }; if (s > 1196) return { main: 0.7 }; return {}; }
  private passe(n: string) { if (this.vus.has(n) || this.s < MOMENTS[n]) return false; this.vus.add(n); return true; }
  private scenario() {
    const r = this.r, { son } = r, s = this.s; for (const q of REPRISES) if (s > q && q > this.reprise.s && !(q === 1057 && this.compte >= 0)) this.atteindre(q);
    if (this.passe('premiers')) { r.rythmer(1, 1); son.silence(4); r.plusTard(3, () => { r.surgir({ emmurees: 1 }); son.cri_('wagonnet', 0.7, 0.9); }); }
    if (this.passe('pendus')) { this.jouer(this.pendus(), 76, () => { r.dire('Chaque homme hisse ses vêtements avant de descendre. Personne n’est venu les reprendre.', 6); r.rythmer(3, 2); r.plusTard(9, () => { son.cri_('boisage', 1, 0.7); r.surgir({ toits: 3, murs: 1 }); }); }); return; }
    if (this.passe('quittePendus')) { son.silence(5); r.rythmer(2, 1); r.plusTard(5, () => r.surgir({ emmurees: 1 })); }
    if (this.passe('fils')) { son.cri_('pattes', 0.7, 0.8); r.peur.choc(0.12); r.plusTard(2.4, () => r.dire('Dans les murs, quelque chose court sur les mains.', 4.5)); }
    if (this.passe('tailleurs')) { this.jouer(this.tailleurs(), 156, () => { r.plusTard(2.5, () => { r.mine.tailleurs.but = 0; }); }); return; }
    if (this.passe('couture')) { son.silence(3); r.eteindre(1.6); r.plusTard(1.2, () => son.cri_('pattes', 1.1, 1)); r.plusTard(2.2, () => { this.bete('couseuse', this.s + 14); son.archet(1); r.dire('Garde-la dans ta lampe.', 4); }); }
    if (this.passe('silence')) { r.mine.tailleurs.but = 1; son.silence(6); r.plusTard(7.5, () => { r.mine.tailleurs.but = 0; r.surgir({ tapies: 1, murs: 1, emmurees: 1 }); }); }
    if (this.passe('carriere')) { r.calmer(); this.sonneur = this.bete('sonneur', 263, 1.5); this.jouer(this.sonne(), 239, () => { r.dire('Il n’a plus d’oreilles non plus. Il entend quand même. Accroupis-toi.', 5.5); }, 4.5); return; }
    if (this.passe('sortieC')) { son.silence(4); r.mine.tailleurs.but = 0; }
    if (this.passe('cristaux')) { r.calmer(); this.jouer(this.cristaux(), 335); return; }
    if (this.passe('verre')) { r.dire('Certains éclats sourient.', 3.5); }
    if (this.passe('sansReflet')) { r.dire('Dans le cristal, la torche avance toute seule.', 5); r.peur.choc(0.15); son.enfant('fredon' as 'chant', 0.5); }
    if (this.passe('geode')) { r.rythmer(2, 1); }
    if (this.vus.has('geode') && !this.etapes.has('echo') && s > 419 && s < 446) { this.etapes.add('echo'); const p = r.mine.reflets.find((x) => x.s === 425.5)!; this.jouer(this.reflet(), 423, () => { const n = V(Math.sin(p.ry), 0, Math.cos(p.ry)), q = p.p.clone().addScaledVector(n, 1); this.echo = r.betes.naitre('echo', q.x, q.z, undefined as never); son.verre_(); son.cri_('verre', 1.2, 0.6); r.part.jet(q.clone().setY(q.y - 0.5), { n: 160, couleur: '#a9c4ff', taille: 0.09, vie: 1.6, vitesse: 4, etale: 1, poids: 7, rayon: 1.2, eclat: 1.4 }); r.joueur.secousse = 0.7; r.dire('Ne reviens jamais sur tes pas.', 4); }); return; }
    if (this.passe('sortieG')) { r.plusTard(4, () => r.surgir({ murs: 1 })); }
    if (this.passe('noirci')) { r.calmer(); if (this.echo && !this.echo.mort) { this.echo.mort = true; r.part.jet(this.echo.p.clone().setY(this.echo.p.y + 1), { n: 160, couleur: '#a9a69c', taille: 0.12, vie: 1.6, vitesse: 2, etale: 1, poids: 5 }); r.ici(this.echo.p, 60, () => son.pierre(3)); } for (const b of r.betes.liste) b.mort = true; son.silence(8); }
    if (this.passe('caverne')) { this.jouer(this.revelation(), 549, () => { r.dire('Il ne te regarde pas. Tu es trop petit pour ça.', 5); this.calmeC = 0; }); return; }
    if (this.passe('retour')) { r.calmer(); this.min = 816; r.dire('Il reste du carburant. Les galeries, elles, sont pleines.', 4.5); son.silence(4); this.elle_.liste = SUITE; this.elle_.k = 0; this.elle_.s = Math.max(this.elle_.s, this.s + 6); this.elle_.u = 0; }
    if (this.passe('meute')) { this.assaut = 38; r.rythmer(8, 4); son.cri(); r.surgir({ courent: 8, murs: 3, emmurees: 3 }); }
    if (this.passe('dortoir')) { son.silence(3); r.dire('Des couchettes. Quelqu’un a bordé chaque lit.', 4.5); r.plusTard(6, () => { son.cri_('nourrisson', 0.8, 0.9); r.eteindre(1.2); r.rythmer(10, 4); r.surgir({ tapies: 6, cachees: 3, courent: 5 }); }); }
    if (this.passe('relais')) { r.rythmer(8, 4); r.surgir({ murs: 3, emmurees: 3, courent: 5 }); }
    if (this.passe('fosse')) { son.silence(3); r.dire('Elles attendaient que tu aies de la place.', 4); r.plusTard(4, () => { son.cri_('tambour', 1); son.cri(); son.archet(1.4); this.assaut = 60; r.rythmer(13, 5); r.surgir({ courent: 14, toits: 3, tapies: 4 }); r.surgir({ geants: 2, courent: 6 }); }); }
    if (this.passe('course')) { son.cri_('pattes', 1.2, 1.1); r.eteindre(1); r.plusTard(1.2, () => { this.bete('couseuse', this.s - 14); r.dire('Derrière.', 2); }); r.plusTard(7, () => { if (this.s < 1056) this.bete('couseuse', Math.min(1056, this.s + 13)); }); }
    if (this.passe('vide')) { r.calmer(); if (this.possede.has('flammes')) { this.possede.delete('flammes'); this.prendre('pompe'); r.dire('La flamme s’étouffe. Il n’y a plus d’air pour elle, ici.', 3.5); } r.betes.vider(); this.min = 1067; this.compte = 0; this.dit = 0; this.nes = 0; this.porte_ = false; son.silence(3); r.son.geste('gaz', 0.7); CouCasse.preparer(3); }
    if (this.passe('porte')) { this.min = 1171; r.betes.vider(); son.silence(6); }
    if (this.passe('lueur')) r.dire('De l’air. Il sent le fer.', 4);
    if (this.passe('plage')) { this.min = 1228; son.trompe(0.8); }
    if (this.passe('fin')) { r.calmer(); r.changer('fin'); r.soeur.groupe.visible = false; r.cine.jouer(this.rivage(), () => { this.reprise = { s: 1281, u: 0 }; this.min = 1262; this.placer(1281); this.echouer(); r.soeur.groupe.visible = true; r.changer('jeu'); r.joueur.arme.jouer('sortie'); r.dire('Une barque. Deux rames. Elle est déjà assise.', 5.5); }); }
  }
  /** La grande caverne : trois endroits à voir, dans l'ordre que l'on veut, puis il range sa maison. */
  private explorer(dt: number) {
    const r = this.r, s = this.s; if (!this.vus.has('caverne') || !dans(s, [545, 812]) || this.sortie) return; const j = r.joueur.p, a = (u: number, v: number, d: number) => { const p = lieuM(u, v); return Math.hypot(p.x - j.x, p.z - j.z) < d; }; this.calmeC += dt;
    if (!this.visites.has('etang') && a(612, 31, 11)) { this.visites.add('etang'); this.atteindre(600, 30); r.dire('L’eau est tiède. On dirait qu’il fait beau.', 4.5); r.son.enfant('rire', 0.7); r.plusTard(7, () => { r.rythmer(4, 2); r.surgir({ cachees: 2, courent: 7 }); }); }
    if (!this.visites.has('fleurs') && a(721, 57, 14)) { this.visites.add('fleurs'); this.atteindre(712, 46); r.dire('Elle en a cueilli une. Elle te la tend. Tes doigts passent à travers.', 5.5); r.peur.niveau = 0; r.plusTard(9, () => { r.son.cri(); r.son.cri_('sirene', 0.5, 0.7); r.rythmer(13, 5); r.surgir({ geants: 3, courent: 13, toits: 2 }); }); }
    if (!this.visites.has('manege') && a(664, 84, 12)) { this.visites.add('manege'); this.atteindre(660, 72); r.dire('Le manège tourne. Sur les chevaux, il y a des formes assises.', 5); r.son.cri_('chant', 0.8, 0.7); r.plusTard(6, () => { r.son.silence(2); r.rythmer(12, 4); r.surgir({ courent: 11, tapies: 2 }); }); }
    if (!this.visites.has('ecole') && a(586, -40, 9)) { this.visites.add('ecole'); this.atteindre(588, -30); r.dire('Au tableau, elle a compté. Il manque le dernier nombre.', 5); r.plusTard(6, () => { r.son.enfant('ouEsTu', 0.8); r.rythmer(12, 4); r.surgir({ toits: 3, cachees: 3, courent: 8 }); }); }
    // tant qu'il a le feu, elles ne le lâchent plus
    if (this.possede.has('flammes')) { this.vague -= dt; if (this.vague < 0 && r.ombres.vivantes < 6) { this.vague = 17 + Math.random() * 10; r.rythmer(12, 4); r.surgir({ courent: 6 + Math.floor(Math.random() * 5), geants: Math.random() < 0.22 ? 1 : 0, toits: 1 }); } }
    { const B = r.mine.balle, v = r.mine.vBalle; if (v > 2) { for (const o of r.ombres.liste) if (o.vivante && Math.hypot(o.p.x - B.position.x, o.p.z - B.position.z) < 5) { o.vivante = false; o.mort = 0.001; r.ombres.ev.mort(o); } const x = j.x - B.position.x, z = j.z - B.position.z, d = Math.hypot(x, z) || 1; r.joueur.secousse = Math.max(r.joueur.secousse, 0.4 * Math.max(0, 1 - d / 40)); if (Math.random() < dt * 5) r.ici(B.position, 90, () => r.son.pierre(2)); if (d < 5.2 && this.choc < 0) { this.choc = 1.5; r.blesser(3, -x / d, -z / d); j.x += (x / d) * 2.4; j.z += (z / d) * 2.4; if (!this.lus.has('balle')) { this.lus.add('balle'); r.dire('Il a lancé sa balle. Il ne sait pas que tu es là.', 4.5); } } } this.choc -= dt; }
    if (this.visites.has('flammes') && !this.etapes.has('geante') && this.calmeC > 70) { this.etapes.add('geante'); r.surgir({ geants: 1, courent: 2 }); }
    if (['etang', 'fleurs', 'flammes', 'ecole', 'manege'].every((n) => this.visites.has(n)) && s > 742 && a(790, 0, 40) && this.etapes.has('feu')) { this.sortie = true; this.atteindre(770); r.betes.vider(); this.jouer(this.maison(), 786, () => { r.soigner(3); r.dire('Le passage est ouvert.', 3.5); }); }
    else if (s > 772 && a(790, 0, 30) && !this.lus.has('bouche')) { this.lus.add('bouche'); r.dire('Une maison bouche la sortie. Il l’a posée là. Elle t’attend ailleurs.', 6); r.plusTard(25, () => this.lus.delete('bouche')); }
  }
  /** Le noir complet. Elle compte jusqu'à cent ; il faut durer aussi longtemps. */
  private durer(dt: number) {
    if (this.compte < 0 || this.compte > 130) return; const r = this.r, a = this.compte; this.compte += dt; const b = this.compte; while (this.dit < COMPTE.length && COMPTE[this.dit][0] <= b) { const [, m] = COMPTE[this.dit++]; r.dire(m, 4); r.son.enfant(this.dit % 3 ? 'fredon' as 'chant' : 'chant', 0.45, 0.8); }
    const C: [number, NomMob | 'cou'][] = ([7,12,-16,22,27,-31,36,41,-45,50,54,58,-62,66,70,74,-78,82,86,90] as number[]).map((x) => [Math.abs(x), x < 0 ? 'cou' : 'couseuse']); /* négatif : un cou cassé */ const viv = r.betes.liste.length, plafond = b < 24 ? 2 : b < 50 ? 3 : b < 74 ? 4 : 5;
    if (b < 95 && this.nes < C.length && C[this.nes][0] <= b && viv < plafond) { const n = C[this.nes++][1], an = Math.atan2(r.regard.x, r.regard.z) + Math.PI + (Math.random() - 0.5) * (n === 'cou' ? 5 : 3.4), p = r.joueur.p.clone().add(V(Math.sin(an) * 17, 0, Math.cos(an) * 17)); contenirMine(p); r.ici(p, 40, () => r.son.cri_(n === 'cou' ? 'os' : 'pattes', 1.1, 0.8)); if (n === 'cou') { if (r.betes.liste.filter((m) => m instanceof CouCasse).length < 3) r.betes.ajouter(new CouCasse(p.x, p.z)); } else r.betes.naitre(n, p.x, p.z, undefined as never); }
    if (a < 96 && b >= 96) { for (const m of r.betes.liste) { r.part.jet(m.p.clone().setY(m.p.y + 1), { n: 90, couleur: '#050507', taille: 0.12, vie: 1.8, vitesse: 1.6, etale: 1, poids: 1.5, rayon: 0.8 }); } r.betes.vider(); r.son.silence(5); }
    if (a < 101 && b >= 101) { const e = this.elle_; this.porte_ = true; e.liste = RETOUR; e.k = 0; e.s = Math.min(1158, this.s + 12); e.u = 0; e.p.copy(lieuM(e.s, 0)); r.son.notes([57, 64, 69], 0.14); this.atteindre(this.s); this.compte = 200; r.soigner(4); r.plusTard(4.5, () => r.dire('« Trouvé. »', 3)); }
  }
  frayeurs() { const s = this.s; if (s < 24 || dans(s, ZONE.caverne) || this.compte >= 0 && this.compte < 101 || s > 1174 || dans(s, [234, 286]) || s > 500 && s < 540) return []; const l = ['pas', 'pierre', 'vide', 'halete', 'course', 'lampe']; if (s > 60) l.push('appel', 'dents', 'mur', 'emmuree', 'suiveuse'); if (s > 108) l.push('foule', 'rire', 'tapie'); if (dans(s, ZONE.cristaux)) return ['vide', 'halete', 'rire', 'suiveuse', 'mur', 'appel']; return l; }

  /** Les fusées rouges, comme à la surface. */
  lancer() { const r = this.r; if (!r.jouable()) return; if (!this.fusees) { r.son.clic(); return; } this.fusees--; const d = r.cam.getWorldDirection(V()); this.projet = { p: r.cam.position.clone().addScaledVector(d, 0.5), v: d.multiplyScalar(11).add(V(0, 2.6, 0)), t: 0 }; r.son.fend(); r.son.geste('gaz', 0.8); }
  private bruler(dt: number) {
    const r = this.r, q = this.projet; if (q) { q.t += dt; q.v.y -= 11 * dt; q.p.addScaledVector(q.v, dt); if (contenirMine(q.p)) q.v.set(-q.v.x * 0.2, q.v.y, -q.v.z * 0.2); r.part.jet(q.p, { n: 3, couleur: '#ff4a2a', taille: 0.09, vie: 0.5, vitesse: 1, etale: 0.8, poids: 0, eclat: 2.4 }); const y = hauteur(q.p.x, q.p.z); if (q.p.y < y + 0.08) { q.p.y = y + 0.05; const l: Lumiere = { p: q.p.clone().add(V(0, 0.7, 0)), c: '#ff3018', i: 34, r: 26, on: true }; r.mine.lumieres.push(l); this.feux.push({ l, f: { x: q.p.x, z: q.p.z, r: 2.4 }, vie: 17 }); r.ombres.effaroucher(q.p.x, q.p.z, 9, 3); for (const b of r.betes.liste) if (b.p.distanceTo(q.p) < 7) b.sonne = Math.max(b.sonne, 2.5); this.projet = null; } }
    for (const f of this.feux) { f.vie -= dt; f.l.i = 34 * Math.min(1, Math.max(0, f.vie / 3)); if (Math.random() < dt * 40) r.part.jet(f.l.p.clone().add(V(0, -0.6, 0)), { n: 2, couleur: Math.random() < 0.6 ? '#ff5a30' : '#5a2a2a', taille: 0.1, vie: 1.1, vitesse: 1.8, etale: 0.35, dir: HAUT, poids: -1, eclat: 2.2 }); if (f.vie <= 0) r.mine.lumieres.splice(r.mine.lumieres.indexOf(f.l), 1); } this.feux = this.feux.filter((f) => f.vie > 0);
  }

  // ------------------------------------------------------------ l'air du lieu
  private teinte = { c: new THREE.Color(), h: new THREE.Color(), g: new THREE.Color(), a: new THREE.Color() };
  ambiance() {
    const r = this.r, x = r.cam.position.x > axeM(3) + 200, s = x ? 10 : avanceM(r.cam.position.z); // [mètre, brume, densité, ciel, sol, force, jour, couleur du jour, teinte r g b, versement]
    const A: [number, string, number, string, string, number, number, string, number, number, number, number][] = [[0, '#080707', 0.05, '#7d7468', '#3a332c', 0.27, 0, '#ffe6b8', 1.02, 0.98, 0.92, 0.2], [230, '#070708', 0.044, '#77747c', '#36322f', 0.24, 0, '#ffe6b8', 1, 0.98, 0.98, 0.22], [318, '#0a0c16', 0.04, '#7a86b0', '#343858', 0.32, 0, '#ffe6b8', 0.95, 1, 1.12, 0.16], [342, '#141c42', 0.021, '#8ea6ff', '#4a3f7a', 1.05, 0, '#ffe6b8', 0.98, 1, 1.18, 0.08], [410, '#231a46', 0.018, '#b39cff', '#5a3a78', 1.15, 0, '#ffe6b8', 1.05, 0.96, 1.18, 0.08], [446, '#16264a', 0.021, '#8ec8ff', '#3a5a6a', 1.05, 0, '#ffe6b8', 0.96, 1.04, 1.12, 0.08], [500, '#08090e', 0.045, '#6a7090', '#33343f', 0.26, 0, '#ffe6b8', 1, 1, 1.04, 0.2], [534, '#1a1814', 0.03, '#a89878', '#4a443a', 0.6, 0, '#ffe6b8', 1.05, 1, 0.92, 0.15], [552, '#8fb3a8', 0.005, '#e2f0e2', '#7f9a70', 2.2, 3.3, '#ffdf9e', 1.08, 1.02, 0.86, 0.06], [800, '#84a59c', 0.0054, '#d6e6da', '#74906a', 2, 2.9, '#ffdf9e', 1.07, 1.02, 0.88, 0.07], [816, '#0b0c0e', 0.05, '#6a7078', '#2e3034', 0.35, 0, '#ffe2ae', 0.95, 1, 1.02, 0.25], [1056, '#050506', 0.055, '#50545c', '#1c1d20', 0.2, 0, '#ffe2ae', 0.92, 1, 1.04, 0.3], [1070, '#010102', 0.062, '#3a3e48', '#0c0c10', 0.1, 0, '#ffe2ae', 0.92, 1, 1.06, 0.3], [1170, '#020203', 0.06, '#4a4a50', '#141416', 0.14, 0, '#ffd9cc', 0.95, 1, 1.02, 0.3], [1206, '#1a1214', 0.034, '#8a6a68', '#3c302e', 0.5, 0, '#ffd9cc', 1.05, 0.95, 0.95, 0.22], [1232, '#3a2a3c', 0.0062, '#9c90c0', '#5a4440', 1.4, 3, '#ffe0dc', 1.02, 0.94, 1.04, 0.22], [1390, '#3a2a3c', 0.0052, '#9c90c0', '#5a4440', 1.4, 3, '#ffe0dc', 1.02, 0.94, 1.04, 0.22]];
    let i = 0; while (i < A.length - 2 && s > A[i + 1][0]) i++; const a = A[i], b = A[i + 1], k = lisse(s, a[0], b[0]), m = (n: 2 | 5 | 6 | 8 | 9 | 10 | 11) => a[n] + (b[n] - a[n]) * k, T = this.teinte, f = r.scene.fog as THREE.FogExp2, u = new THREE.Color(); T.c.set(a[1]).lerp(u.set(b[1]), k); T.h.set(a[3]).lerp(u.set(b[3]), k); T.g.set(a[4]).lerp(u.set(b[4]), k); T.a.set(a[7]).lerp(u.set(b[7]), k);
    f.color.copy(T.c); f.density = x ? 0.014 : m(2); r.part.brume(T.c, f.density * 1.1); r.mine.brume(T.c, f.density); r.hemi.color.copy(T.h); r.hemi.groundColor.copy(T.g); r.hemi.intensity = m(5); r.soleil.color.copy(T.a); r.soleil.intensity = m(6); r.retro.teinte.set(m(8), m(9), m(10)); r.retro.verse = m(11); const dehors = s > 1212 && !x; r.ciel.groupe.visible = dehors; if (dehors) { r.ciel.teinter(T.c, true, 0); if (r.jouable()) r.ciel.saigner(0.45 * lisse(s, 1236, 1290)); } /* la mer commence à déteindre sur le ciel */
  }
  private sonner(dt: number, jeu: boolean) {
    const r = this.r, s = this.s, { son } = r, cr = lisse(s, 326, 345) * (1 - lisse(s, 490, 506)), ca = lisse(s, 536, 556) * (1 - lisse(s, 800, 816)), vi = lisse(s, 1058, 1072) * (1 - lisse(s, 1170, 1180)); son.couche('mine', (1 - cr) * (1 - ca) * (1 - vi) * (s < 1220 ? 1 : 0)); son.couche('cristaux', cr); son.couche('caverne', ca); son.couche('neant', vi); son.couche('ressac', lisse(s, 1192, 1250)); son.couche('angoisse', jeu && !ca && s < 1190 ? Math.min(1, 0.06 + r.peur.niveau * 0.5 + (this.compte >= 0 && this.compte < 100 ? 0.3 : 0)) : 0); son.sable = s > 1230;
    const Z: [string, number, number, number][] = s < 230 ? [['boisage', 0.4, 0.7, 1], ['goutte', 0.35, 0.8, 1.2], ['eboulis', 0.35, 0.5, 0.8], ['wagonnet', 0.3, 0.7, 0.9]] : s < 325 ? [['goutte', 0.35, 0.8, 1.2], ['plainte', 0.3, 0.6, 0.8]] : cr > 0.3 ? [['cristal', 0.35, 0.7, 1.4]] : ca > 0.3 ? [['cristal', 0.14, 0.5, 0.8], ['colosse', 0.3, 0.3, 0.4], ['fredon', 0.12, 0.7, 0.9]] : vi > 0.3 ? [['pattes', 0.35, 0.7, 0.9], ['murmure', 0.25, 0.5, 0.7], ['os', 0.35, 0.5, 0.7]] : s > 1220 ? [['sifflement', 0.12, 0.25, 0.4]] : [['goutte', 0.35, 0.8, 1.2], ['boisage', 0.35, 0.7, 0.9]]; son.repertoire = Z; son.cadence = vi > 0.3 ? [7, 15] : ca > 0.3 ? [14, 26] : [8, 18];
    this.rumeur -= dt; if (jeu && this.rumeur < 0) { this.rumeur = 2.5 + Math.random() * 5; if (s < 320 || s > 500 && s < 536) { const p = r.joueur.p.clone().add(V((Math.random() - 0.5) * 9, 0, (Math.random() - 0.5) * 16)); r.ici(p, 18, () => son.cri_('goutte', 0.5, 0.8 + Math.random() * 0.5, 0.9)); } }
  }
  avancer(dt: number, t: number) { this.assaut -= dt;
    const r = this.r, jeu = r.jouable(), s = this.s; this.pasReflet += r.joueur.vitesse * dt * 0.56; this.ambiance(); this.sonner(dt, jeu); r.mine.avancer(dt, t, r.cam.position, avanceM(r.cam.position.z)); this.eclairer(dt, t);
    if (dans(avanceM(r.cam.position.z), ZONE.caverne) && Math.random() < dt * 30) { const p = r.cam.position; r.part.jet(V(p.x + (Math.random() - 0.5) * 34, p.y + (Math.random() - 0.35) * 9, p.z + (Math.random() - 0.5) * 34), { n: 1, couleur: Math.random() < 0.5 ? '#fff0b8' : '#9ff2e0', taille: 0.05, vie: 6, vitesse: 0.4, etale: 1, poids: -0.03, frein: 0.1, eclat: 1.9 }); }
    if (!jeu) return; if (this.min && s < this.min) { r.joueur.p.z = M0 - this.min; r.joueur.p.x = axeM(this.min) + Math.max(-limite(this.min), Math.min(limite(this.min), r.joueur.p.x - axeM(s))); }
    this.guider(dt, t); this.bruler(dt); if (dans(s, ZONE.cristaux)) this.reveiller(); this.explorer(dt); this.durer(dt);
    if (this.sonneur && !this.sonneur.mort && dans(s, [230, 300])) { const p = this.sonneur.p, u = p.x - axeM(avanceM(p.z)); if (avanceM(p.z) < 242) p.z = M0 - 242; if (avanceM(p.z) > 279) p.z = M0 - 279; void u; }
    if (s > 300 && this.sonneur) { this.sonneur.mort = true; this.sonneur = null; }
    this.scenario(); void voute; void fond; void large; void RIVE;
  }
}
