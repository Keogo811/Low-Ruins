// Arc I, « Le sable » : ce qui se passe, dans l'ordre où l'on marche. Rien n'y est expliqué ; tout y est posé quelque part.
import * as THREE from 'three';
import { DIR_OEIL, type Ciel } from './ciel';
import type { Cinema, Plan } from './cine';
import { avance, DALLES, ici as lieu, LIEUX, type Desert } from './desert';
import { axe, OASIS, Z0 } from './dunes';
import { hauteur } from './monde';
import type { Joueur } from './joueur';
import type { Lointain } from './lointain';
import type { Objet, Poste } from './objets';
import type { Ombres } from './ombres';
import type { Particules, Jet } from './particules';
import type { Penchee } from './penchee';
import type { Personnage } from './perso';
import type { Peur } from './peur';
import type { Retro } from './retro';
import type { Son } from './son';
import { construire, type NomArme } from './arsenal';

export interface Regie {
  cam: THREE.PerspectiveCamera; scene: THREE.Scene; joueur: Joueur; desert: Desert; cine: Cinema; son: Son; peur: Peur; ombres: Ombres; penchee: Penchee; part: Particules; retro: Retro; ciel: Ciel; soeur: Personnage; lointain: Lointain; hemi: THREE.HemisphereLight; soleil: THREE.DirectionalLight; regard: THREE.Vector3; postes: Poste[];
  dire(m: string, d?: number): void; plusTard(d: number, f: () => void): void; ici(p: THREE.Vector3, portee: number, f: () => void): void; changer(e: 'jeu' | 'cine' | 'fin'): void; surgir(o: { courent?: number; cachees?: number; geants?: number }): void; rythmer(plafond: number, jetons: number): void; calmer(): void; sursaut(f: number): void; silhouette(d: number): void; traverser(z: number): void;
  blesser(d: number, dx: number, dz: number): void; titre(m: string, s: string, d: number): void; paupieres(k: number): void; fin(): void; jouable(): boolean; temps(): number;
}
const lisse = THREE.MathUtils.smoothstep, doux = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), SABLE = '#b9ab90';
const NUIT = new THREE.Color('#2b3554'), TEMPETE = new THREE.Color('#54463a');
/** Cap du chemin, en radians, pour un personnage. */
const cap = (s: number) => Math.atan2(axe(s + 1.5) - axe(s - 1.5), -3);

interface Station { s: number; u: number; pres?: number; assise?: boolean }
const STATIONS: Station[] = [{ s: 64, u: 2.5 }, { s: 126, u: -2 }, { s: 178, u: 3 }, { s: 240, u: -2 }, { s: 306, u: 5 }, { s: 412, u: 1 }, { s: 455, u: -2 }, { s: OASIS.s - 13.6, u: OASIS.u - 2, pres: 5.5, assise: true }, { s: 566, u: 2 }, { s: 612, u: -3 }, { s: 736, u: 1.5 }, { s: 838, u: -2, pres: 7 }, { s: 872, u: 3, pres: 7 }, { s: 908, u: 0, pres: 7 }, { s: 966, u: 0 }, { s: 997, u: 0, pres: 6 }];
const MOMENTS: Record<string, number> = { marche: 30, passeur: 138, ver0: 205, pyramides: 236, premiere: 286, silence: 340, apres: 392, encre: 416, oasis: 474, sortie: 556, mer: 596, ver: 640, camp: 742, maree: 786, tempete: 814, penchee: 846, dernieres: 890, abandon: 932, montagne: 950, puits: 993 };
type Tenue = 'rien' | 'c96' | 'stg44';

export class Arc1 {
  objets: Objet[] = []; tempete = 0;
  private vus = new Set<string>(); private lus = new Set<string>(); private reprise = 6; private tenue: Tenue = 'rien'; private couleur = NUIT.clone();
  private station = 0; private vision: { e: 0 | 1 | 2; t: number; p: THREE.Vector3 } = { e: 0, t: 0, p: V() };
  private sSuiveur = 0; private suit = false; private offre = false; private pMauser = V(0, -99, 0); private attenteSuiveur = 0;
  private verDans = 8; private ecoute = 0; private bosse = V(); private bosseA = 0; private bosseRepos = 0; private rafale = 0;
  private posee = new THREE.Group();

  constructor(private r: Regie) {
    const d = r.desert, voir = (n: string, s: number, u: number, h: number, invite: string, f: string | (() => void), portee = 2.4) => this.objets.push({ p: lieu(s, u, h), portee, texte: () => invite, actif: () => this.actif && !this.lus.has(n), faire: () => { this.lus.add(n); if (typeof f === 'string') r.dire(f, 5.5); else f(); } });
    voir('montre', 6.2, -1.9, 0.9, 'Regarder sa montre', '4 h 12. L’aiguille recule.');
    voir('char', 16, -7.3, 1.2, 'Toucher le blindage', 'Il roulait encore hier.', 3.2);
    voir('plaque', 19, -2.2, 1.2, 'Lire sa plaque', 'Vasseur. Dix-neuf ans. Il avait peur du noir.');
    voir('tombes', 100, -4.6, 0.9, 'Compter les casques', 'Douze casques. Vous étiez treize.', 3.6);
    voir('bus', 149, 7.6, 1.5, 'Regarder à l’intérieur', 'Toutes les places sont prises.', 3.6);
    voir('porte', 195.6, -2.2, 1.2, 'Frapper', () => { for (let i = 0; i < 3; i++) r.plusTard(i * 0.42, () => r.son.impact()); r.son.silence(5); for (let i = 0; i < 3; i++) r.plusTard(3.4 + i * 0.42, () => { r.son.impact(); if (i === 2) { r.peur.choc(0.18); r.joueur.secousse = 0.3; } }); }, 2.8);
    voir('dessin', 282, 5.2, 1.3, 'Regarder la gravure', 'Une maison, deux bonshommes, un soleil. C’est son dessin.', 2.8);
    voir('eau', OASIS.s - OASIS.r + 0.4, OASIS.u + 1.5, 0.1, 'Se pencher sur l’eau', 'Dans l’eau, il fait jour.', 3);
    voir('carnet', LIEUX.stg - 3, -3.6, 0.5, 'Lire le carnet', () => { r.dire('« Jour 61. Le sergent parle encore à sa sœur. »', 5); r.plusTard(5.4, () => r.dire('« Personne n’ose lui dire. »', 4.5)); });
    voir('ecriteau', 997, -1.5, 1.5, 'Lire l’écriteau', 'Puits 4. Descendus : 212. Remontés : 0.', 3);
    this.objets.push({ p: this.pMauser, portee: 2.6, texte: () => 'Prendre le pistolet', actif: () => this.actif && this.offre, faire: () => this.prendreMauser() });
    this.objets.push({ p: lieu(LIEUX.stg, 0, 0.55), portee: 2.6, texte: () => 'Prendre le StG 44', actif: () => this.actif && this.tenue === 'c96' && d.stg.visible, faire: () => { this.armer('stg44'); r.son.mecanique('manche'); r.dire('Encore tiède.', 3); r.plusTard(4, () => this.maree()); } });
    d.vers.forEach((v) => { v.surSable = (p) => this.gerbe(p, 26, 2.6, 15, 9); }); d.monstre.surSable = (p, f) => { this.gerbe(p, 34, 1.1, 11, 5); r.joueur.secousse = Math.max(r.joueur.secousse, 0.7 * f); };
    this.posee.visible = false; d.groupe.add(this.posee);
  }
  /** Vrai quand cet arc est à l'écran. */
  actif = false;
  get s() { return avance(this.r.joueur.p.z); }
  private gerbe(p: THREE.Vector3, n: number, taille: number, v: number, rayon: number, o: Partial<Jet> = {}) { this.r.part.jet(V(p.x, hauteur(p.x, p.z) + 0.5, p.z), { n, couleur: SABLE, taille, vie: 2.6, vitesse: v, etale: 0.35, dir: HAUT, poids: 7, frein: 0.4, rayon, ...o }); }
  private armer(n: Tenue) { const a = this.r.joueur.arme; this.tenue = n; a.desarmee = n === 'rien'; if (n !== 'rien') { if (a.nom === n) a.forcer(n); else a.changer(n); a.remplir(); this.r.cine.equiper(n); } this.r.desert.stg.visible = n !== 'stg44' && this.s < 930; }

  // ------------------------------------------------------------ début, mort, reprise
  commencer() { this.vus.clear(); this.lus.clear(); this.reprise = 6; this.remettre(); this.armer('rien'); this.r.changer('cine'); this.r.cine.jouer(this.reveil(), () => { this.r.paupieres(1); this.placer(6); this.r.changer('jeu'); this.r.dire('ZQSD pour marcher. Suis-la.', 4.5); }); }
  /** Après une mort : on se relève au dernier endroit sûr, avec l'arme qu'on y avait. */
  reprendre() { for (const [n, s] of Object.entries(MOMENTS)) if (s > this.reprise) this.vus.delete(n); this.remettre(); this.placer(this.reprise); const avait = this.tenue, a: Tenue = this.reprise < LIEUX.c96 + 2 || avait === 'rien' ? 'rien' : avait === 'stg44' && this.reprise > 800 && this.reprise < 932 ? 'stg44' : 'c96'; this.suit = a === 'rien' && this.reprise > 130; this.sSuiveur = this.reprise - 26; this.armer(a); if (a !== 'rien') this.r.joueur.arme.jouer('sortie'); }
  private placer(s: number, u = 0) { const j = this.r.joueur; j.replacer(Z0 - s, axe(s) + u); j.lacet = cap(s) + Math.PI; }
  remettre() { const r = this.r; this.station = Math.max(0, STATIONS.findIndex((q) => q.s > this.reprise + 8)); this.vision.e = 0; r.soeur.groupe.visible = false; r.desert.replacer(this.reprise); this.suit = this.offre = false; this.pMauser.y = -99; r.desert.suiveur.groupe.visible = false; r.desert.mauser.visible = false; this.ecoute = 0; this.bosseRepos = 0; this.posee.visible = false; this.sSuiveur = 0; }
  quitter() { this.actif = false; for (const c of ['pyramide', 'tempete', 'ver', 'oasis'] as const) this.r.son.couche(c, 0); }

  // ------------------------------------------------------------ scènes
  private heros(s: number, u: number, dt: number, v: number, pose?: 'marche' | 'vise' | 'genou' | 'arme', angle = cap(s)) { const p = lieu(s, u); this.r.cine.acteur(this.r.cine.heros, p.x, p.z, angle, this.r.temps(), dt, v, pose); return p; }
  private elle(s: number, u: number, dt: number, v: number, angle: number, pose?: 'marche' | 'genou') { const p = lieu(s, u); this.r.cine.acteur(this.r.cine.soeur, p.x, p.z, angle, this.r.temps(), dt, v, pose); return p; }
  private vue(a: THREE.Vector3, b: THREE.Vector3, fov: number, flot = 1) { const y = hauteur(a.x, a.z) + 0.22; this.r.cine.camera(a.x, Math.max(a.y, y), a.z, b.x, b.y, b.z, fov, this.r.temps(), flot); }
  private get arme_() { return this.tenue === 'rien' ? 'marche' as const : 'arme' as const; }
  private jouer(l: Plan[], s: number, apres?: () => void) { const r = this.r; r.calmer(); r.soeur.groupe.visible = false; r.changer('cine'); r.cine.jouer(l, () => { this.placer(s); r.changer('jeu'); r.joueur.arme.jouer('sortie'); apres?.(); }); }

  reveil(): Plan[] {
    const r = this.r, p = lieu(6, 0), son = r.son;
    return [
      { duree: 8, debut: () => { r.paupieres(0); son.silence(4); r.plusTard(1, () => son.respirer(true, 'peur', 0.4)); r.plusTard(2.6, () => son.respirer(false, 'marche', 0.35)); r.plusTard(5, () => son.enfant('fredon' as 'chant', 0.7)); }, image: (k, s) => { // des paupières, puis l'oeil
        r.paupieres(s < 1.6 ? 0 : s < 2.5 ? 0.35 * Math.sin((s - 1.6) * 3.5) : s < 3.2 ? 0 : s < 4.7 ? 0.7 * lisse(s, 3.2, 4) : s < 5 ? 0.15 : lisse(s, 5, 6.2)); const a = p.clone().add(V(0, 0.3, 0)), b = a.clone().addScaledVector(DIR_OEIL, 10).add(V(-1 + k * 1.2, 2.4 - k * 2.6, 0)); this.vue(a, b, 66); r.cam.rotation.z += 0.45 - k * 0.2; } },
      { duree: 6, debut: () => { son.respirer(true, 'marche', 0.3); r.plusTard(1.4, () => son.respirer(false, 'marche', 0.3)); }, image: (k) => { // il tourne la tête : quelqu'un est assis là
        r.paupieres(1); const a = p.clone().add(V(0, 0.32 + k * 0.1, 0)), e = doux(Math.min(1, k * 1.6)), ciel = a.clone().addScaledVector(DIR_OEIL, 4), b = lieu(6.2, -1.9, 0.75); this.vue(a, ciel.lerp(b, e), 58); r.cam.rotation.z += 0.25 + e * 0.35; } },
      { duree: 9.5, debut: () => { son.trompe(0.8); r.titre('Low Ruins', 'I. Le sable', 6.5); }, image: (k, s, dt) => { // il se relève, tout petit
        const e = doux(k); this.heros(6, 0, dt, 0, s < 3.4 ? 'genou' : 'marche'); this.vue(p.clone().add(V(1.6 - e * 4, 0.9 + e * 9.5, 2.6 + e * 13)), p.clone().add(V(0, 0.9 + e * 2.5, -e * 26)), 44 + e * 14); } },
      { duree: 6.5, debut: () => { r.plusTard(1, () => son.enfant('rire', 0.55)); }, image: (k, s, dt) => { // elle, en haut de la dune
        const h = this.heros(8, 0.5, dt, 0), va = s > 3.2, q = this.elle(22 + (va ? (s - 3.2) * 1.3 : 0), -0.4, dt, va ? 1.3 : 0, va ? cap(22) : cap(22) + Math.PI); r.cine.soeur.groupe.visible = s < 5.4 || (s < 5.9 && Math.floor(s * 22) % 3 === 0); if (s > 5.3 && s < 5.8) r.retro.bug = 0.4; if (!va) r.cine.soeur.tendreMain(lisse(s, 1, 1.8) * 0.9); this.vue(h.clone().add(V(0.75, 1.72, 1.6)), q.clone().add(V(0, 1.0, 0)), 40 - k * 8); } },
      { duree: 1.8, image: (k, s, dt) => { const e = doux(k), h = this.heros(8, 0, dt, 0); r.cine.heros.groupe.visible = e < 0.72; r.cine.soeur.groupe.visible = false; this.vue(h.clone().add(V(0.5 * (1 - e), 1.62 + 0.2 * (1 - e), 1.7 * (1 - e))), h.clone().add(V(0, 1.7, -14)), 48 + e * 22); } },
    ];
  }
  pyramides(): Plan[] {
    return [
      { duree: 7.5, debut: () => this.r.son.trompe(0.9), image: (k, s, dt) => { const e = doux(k), h = this.heros(238 + s * 0.9, 0, dt, 0.9); this.vue(h.clone().add(V(-1.2 - e * 7, 1.9 + e * 10, 3.2 + e * 9)), lieu(312, 25, 20 + e * 6).lerp(lieu(292, -20, 14), 0.35), 52 + e * 8); } },
      { duree: 5, image: (k, s, dt) => { this.heros(296 + s * 1.1, 13, dt, 1.1); this.vue(lieu(303, 17, 0.7), lieu(312, 25, 11 + k * 12), 74); } },
    ];
  }
  private prendreMauser() {
    const r = this.r, S = r.desert.suiveur, g = S.groupe.position.clone(), a = S.groupe.rotation.y, av = V(Math.sin(a), 0, Math.cos(a)), co = V(av.z, 0, -av.x), s = avance(g.z), main = this.pMauser.clone(); this.offre = this.suit = false; r.cine.equiper('c96');
    const poser = (dt: number) => { const p = g.clone().addScaledVector(av, 1.55); r.cine.acteur(r.cine.heros, p.x, p.z, a + Math.PI, r.temps(), dt, 0, 'marche'); return p; };
    this.jouer([
      { duree: 4.6, texte: 'Il porte ton uniforme.', image: (k, _s, dt) => { poser(dt); S.groupe.visible = true; this.vue(main.clone().addScaledVector(co, 0.85 - k * 0.25).addScaledVector(av, 0.25).add(V(0, 0.16, 0)), main.clone().add(V(0, 0.02 + k * 0.1, 0)), 40); } },
      { duree: 5.2, texte: 'Des balles dans ta poche. Il y en a toujours eu.', image: (k, q, dt) => { poser(dt); r.cine.heros.tendreMain(1.1); const pris = q > 1.1; r.cine.arme.visible = pris; r.desert.mauser.visible = !pris; if (pris && q - dt <= 1.1) r.son.mecanique('manche'); if (q > 2.3 && q - dt <= 2.3) { S.groupe.visible = false; r.son.pierre(3); r.part.jet(g.clone().add(V(0, 0.9, 0)), { n: 240, couleur: '#a9a69c', taille: 0.14, vie: 2.2, vitesse: 1.5, etale: 0.8, poids: 4, rayon: 0.9, frein: 1 }); } this.vue(g.clone().addScaledVector(co, 2.7 - k * 0.5).addScaledVector(av, 0.9).add(V(0, 1.45, 0)), g.clone().addScaledVector(av, 0.7).add(V(0, 1.2, 0)), 46); } },
    ], s - 1.4, () => { S.groupe.visible = false; this.armer('c96'); this.reprise = Math.max(this.reprise, LIEUX.c96 + 4); r.joueur.arme.jouer('sortie'); r.plusTard(2.5, () => r.dire('Clic pour tirer. R pour recharger.', 4)); r.plusTard(3.4, () => { r.rythmer(2, 1); r.surgir({ courent: 2, cachees: 1 }); }); });
  }
  oasis(): Plan[] {
    const c = lieu(OASIS.s, OASIS.u), a = this.r.desert.eauY;
    return [
      { duree: 8, debut: () => { this.r.son.notes([69, 73, 76, 81, 80, 76, 73, 76], 0.95); }, image: (k, s, dt) => { const e = doux(k), h = this.heros(477 + s * 0.8, 0, dt, 0.8, this.arme_); this.elle(OASIS.s - 13.6, OASIS.u - 2, dt, 0, cap(500), 'genou'); this.vue(h.clone().add(V(-0.9 - e * 3, 1.7 + e * 5.5, 2.4 - e * 9)), c.clone().setY(a + 1 - e), 50 + e * 8); } },
      { duree: 6, image: (k, _s, dt) => { this.elle(OASIS.s - 13.6, OASIS.u - 2, dt, 0, cap(500), 'genou'); const q = lieu(OASIS.s - 13.6, OASIS.u - 2); this.vue(q.clone().add(V(2.3 - k * 0.6, 1.35, 1.9)), q.clone().add(V(-0.3, 0.45, -1.6)), 44); } },
    ];
  }
  merRouge(): Plan[] { return [{ duree: 7.5, debut: () => this.r.son.trompe(1), image: (k, s, dt) => { const e = doux(k), h = this.heros(598 + s * 0.5, 1, dt, 0.5, this.arme_); this.vue(h.clone().add(V(-3.6 - e * 2.4, 1.9 + e * 3.2, 1.2)), lieu(636, 58, 2 - e * 5), 50 + e * 6); } }]; }
  bond(): Plan[] {
    const r = this.r; return [{ duree: 8.5, debut: () => { r.son.silence(3); r.plusTard(1.3, () => { r.desert.monstre.bondir(lieu(682, -44, 0), lieu(676, 48, 0), 22, 6.8, 7.5); r.son.ver(1); }); r.plusTard(4.6, () => r.son.ver(0.7)); }, image: (k, s, dt) => { const h = this.heros(644, 0, dt, 0, s > 1.2 ? 'genou' : this.arme_); r.joueur.secousse = 0; const tr = s > 1.2 ? 0.05 * Math.exp(-(s - 1.2) * 0.25) : 0; this.vue(h.clone().add(V(1.5 + Math.random() * tr, 0.85 + Math.random() * tr, 3.4)), lieu(676, 0, 5 + 11 * lisse(s, 1.6, 4)), 62); } }];
  }
  abandon(): Plan[] {
    const r = this.r, s0 = 932, h = lieu(s0, 0), e = lieu(s0 + 3.4, 0.25), A = cap(s0), nom: NomArme = r.joueur.arme.desarmee ? 'c96' : r.joueur.arme.nom, sol = lieu(s0 + 0.95, -0.35); this.posee.clear(); this.posee.add(construire(nom)); this.posee.rotation.set(0, A + 1.4, 1.5); this.posee.position.copy(sol).add(V(0, 0.09, 0));
    return [
      { duree: 5.5, texte: 'Tu lui fais peur, avec ça.', debut: () => { r.son.silence(12); this.posee.visible = false; }, image: (k, s, dt) => { r.cine.equiper(nom); this.heros(s0, 0, dt, 0, 'arme'); const re = 0.5 * lisse(s, 1.4, 2.4), q = this.elle(s0 + 3.4 + re, 0.25, dt, s > 1.4 && s < 2.4 ? 0.7 : 0, A + Math.PI); r.cine.soeur.tete.rotation.x = 0.16; this.vue(h.clone().add(V(0.62, 1.55, 0.95)), q.clone().add(V(0, 0.98, 0)), 36 - k * 6); } },
      { duree: 6, debut: () => { r.son.mecanique('tissu'); this.posee.visible = true; }, image: (k, s, dt) => { // le sable la boit
        this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; this.elle(s0 + 3.9, 0.25, dt, 0, A + Math.PI); this.posee.position.y = sol.y + 0.09 - 0.24 * lisse(s, 2.6, 5.8); if (s > 1.8 && Math.random() < dt * 14) r.part.jet(sol.clone().add(V(0, 0.05, 0)), { n: 3, couleur: SABLE, taille: 0.05, vie: 0.8, vitesse: 0.35, etale: 0.8, poids: 1, rayon: 0.7 }); if (s > 1.8 && s - dt <= 1.8) r.son.pierre(0.8); this.vue(sol.clone().add(V(0.85 - k * 0.2, 0.5, -0.75)), sol.clone().add(V(0, 0.04, 0)), 46); } },
      { duree: 6.5, debut: () => { this.posee.visible = false; r.son.notes([76, 73, 69, 73], 1.1); }, image: (k, s, dt) => { // elle tend la main
        this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; const d = 3.9 - 2.5 * lisse(s, 0.4, 3), q = this.elle(s0 + d, 0.1, dt, s > 0.4 && s < 3 ? 1 : 0, A + Math.PI); if (s > 2.6) r.cine.soeur.tendreMain(lisse(s, 2.6, 3.4) * 0.85); const la = s < 4.9 || (s < 5.4 && Math.floor(s * 24) % 3 === 0); r.cine.soeur.groupe.visible = la; if (s >= 4.9 && s - dt < 4.9) { r.son.parasite(0.35); this.gerbe(q, 150, 0.07, 1.1, 0.8, { poids: 3, etale: 0.9 }); } if (s > 4.8 && s < 5.4) r.retro.bug = 0.5; this.vue(h.clone().add(V(-0.95, 1.12, 0.55)), h.clone().lerp(q, 0.75).setY(q.y + 0.95), 40); } },
      { duree: 5, texte: 'Du sable.', image: (k, _s, dt) => { this.heros(s0, 0, dt, 0, 'genou'); r.cine.arme.visible = false; const c = doux(k); this.vue(h.clone().add(V(0.4, 1.7 + c * 7, 2.6 + c * 7)), h.clone().add(V(0, 0.8, -c * 6)), 46); } },
    ];
  }
  montagne(): Plan[] { return [{ duree: 8, debut: () => this.r.son.trompe(1.2), image: (k, s, dt) => { const e = doux(k), h = this.heros(951 + s * 0.7, 0, dt, 0.7, this.arme_); this.vue(h.clone().add(V(0.8, 1.2 + e * 3.5, 4 + e * 6)), lieu(1000, 0).add(V(0, 3 + e * 22 - lisse(k, 0.75, 1) * 10, 0)), 58 + e * 8); } }]; }
  entree(): Plan[] {
    const r = this.r, y0 = lieu(1000, 0).y, au = (s: number, h: number, u = 0) => { const p = lieu(s, u); p.y = (s > 998 ? y0 : p.y) + h; return p; }; let g = 0;
    const marcher = (s: number, dt: number, v: number) => { const p = au(s, 0); r.cine.acteur(r.cine.heros, p.x, p.z, cap(s), r.temps(), dt, v, this.arme_, p.y); return p; };
    return [
      { duree: 7, debut: () => r.son.enfant('chant', 0.8), image: (k, s, dt) => { marcher(989 + s * 1.45, dt, 1.45); r.cine.camera(au(1013, 0).x, y0 + 0.75, Z0 - 1013, au(985, 0).x, y0 + 2.7 + k * 0.5, Z0 - 985, 40, r.temps()); } }, // du noir, on regarde le ciel
      { duree: 7, texte: 'Attends-moi.', image: (k, s, dt) => { const h = marcher(1000.5 + s * 0.9, dt, 0.9), q = au(1007 + s * 1.5, 0); r.cine.acteur(r.cine.soeur, q.x, q.z, s < 1.8 ? Math.PI + cap(1007) : cap(1007), r.temps(), dt, 1.5, 'marche', y0); r.cine.soeur.groupe.visible = s < 5.6; r.cine.camera(h.x + 0.5, y0 + 1.66, h.z + 1.75, q.x, y0 + 1.05, q.z, 42 - k * 6, r.temps()); } },
      { duree: 11, debut: () => { r.son.trompe(1.3); r.plusTard(1.2, () => r.son.pierre(3)); r.plusTard(4.5, () => r.titre('Fin de l’arc I', 'Le puits', 9)); }, image: (k, s, dt) => { r.cine.heros.groupe.visible = r.cine.soeur.groupe.visible = false; g -= dt; if (g < 0 && s < 8) { g = 0.04; r.part.jet(au(998.6, 5.5).add(V(0, 0, 0.6)), { n: 16, couleur: SABLE, taille: 0.3, vie: 1.9, vitesse: 1.2, etale: 0.6, dir: V(0, -1, 0.4), poids: 7, rayon: 3.6 }); } const e = doux(Math.min(1, k * 1.25)), l = lisse(k, 0.45, 1); this.vue(au(984 - e * 38, 1.8 + e * 21), au(1000, 1.6).add(V(0, l * 62, -l * 60)), 50 + e * 14); } },
    ];
  }

  // ------------------------------------------------------------ rencontres
  private maree() { if (this.vus.has('maree')) return; this.vus.add('maree'); const r = this.r; r.son.silence(3); r.peur.choc(0.12); r.plusTard(2.6, () => { r.son.archet(1.6); r.rythmer(3, 2); r.surgir({ courent: 5, cachees: 1 }); r.surgir({ geants: 1 }); }); }
  private passe(n: string) { if (this.vus.has(n) || this.s < MOMENTS[n]) return false; this.vus.add(n); return true; }
  private scenario() {
    const r = this.r, { son } = r, s = this.s;
    if (this.passe('marche')) r.dire('A pour regarder de plus près.', 4);
    if (this.passe('passeur')) { this.reprise = 136; r.traverser(r.joueur.p.z - 170); this.suit = true; this.sSuiveur = s - 26; this.attenteSuiveur = 4; }
    if (this.passe('ver0')) this.verDans = 0;
    if (this.passe('pyramides')) { this.reprise = 237; this.jouer(this.pyramides(), 242); return; }
    if (this.passe('premiere')) { this.reprise = 285; son.silence(4); r.plusTard(2.8, () => { son.craque(); r.rythmer(1, 1); r.surgir({ courent: 1 }); r.dire('Pas d’arme. Ctrl derrière une pierre, L pour éteindre. Sinon, F.', 6.5); }); }
    if (this.passe('silence')) { this.reprise = 340; r.calmer(); son.silence(6); }
    if (this.passe('apres')) this.reprise = 391;
    if (this.passe('encre')) { r.calmer(); r.rythmer(2, 1); for (const [ds, u] of [[13, -1.5], [16, 2.2], [20, -0.4]]) { const p = lieu(s + ds, u), o = r.ombres.naitre(p.x, p.z, 'flaque'); if (o) o.chrono = 1.5; } } // des taches d'encre… qui se lèvent
    if (this.passe('oasis')) { this.reprise = 475; this.jouer(this.oasis(), 484); return; }
    if (this.passe('sortie')) { r.rythmer(1, 1); r.plusTard(3, () => { const p = r.joueur.p.clone().addScaledVector(r.regard, -13), o = r.ombres.naitre(p.x, p.z, 'traque'); if (o) o.chrono = 0; }); }
    if (this.passe('mer')) { this.reprise = 597; this.jouer(this.merRouge(), 602); return; }
    if (this.passe('ver')) { this.reprise = 642; this.jouer(this.bond(), 646, () => { r.dire('Il écoute. Ne cours pas. La pierre te cache.', 5.5); this.bosse.copy(lieu(690, 14)); this.bosseA = 0; }); return; }
    if (this.passe('camp')) { this.reprise = 743; this.ecoute = 0; son.silence(5); }
    if (!this.vus.has('maree') && s > MOMENTS.maree) this.maree();
    if (this.passe('tempete')) { this.reprise = 814; r.dire('Ne perds pas ses traces.', 4); }
    if (this.passe('penchee')) { r.calmer(); son.silence(3); r.plusTard(2, () => { const p = lieu(this.s + 15, 3); r.penchee.apparaitre(p.x, p.z); son.craque(); }); }
    if (this.passe('dernieres')) { r.rythmer(3, 2); r.surgir({ courent: 4 }); son.archet(1.3); }
    if (this.passe('abandon')) { this.reprise = 934; this.jouer(this.abandon(), 934, () => { this.posee.visible = false; this.armer('c96'); }); return; }
    if (this.passe('montagne')) { this.reprise = 951; this.jouer(this.montagne(), 956); return; }
    if (this.passe('puits')) { r.calmer(); r.changer('fin'); r.soeur.groupe.visible = false; r.cine.jouer(this.entree(), () => r.fin()); }
  }
  /** Frissons possibles, selon l'endroit : jamais pendant l'oasis, le ver ou la fin. */
  frayeurs() { const s = this.s; if (s < 22 || (s > 440 && s < 566) || (s > 630 && s < 745) || s > 925) return []; const l = ['rire', 'pas', 'pierre', 'vide', 'archet']; if (s > 110) l.push('appel', 'pleurs', 'silhouette', 'dents'); if (s > 290) l.push('diversion', 'suiveuse', 'lampe'); if (s > 570) l.push('apparition', 'guet'); return l; }

  /** L'hallucination : elle attend, sourit, repart, se brise. */
  private halluciner(dt: number, t: number) {
    const q = STATIONS[this.station], v = this.vision, g = this.r.soeur, j = this.r.joueur.p; if (!q) { g.groupe.visible = false; return; }
    if (v.e === 0) { if (this.s > q.s + 1) this.station++; else if (this.s > q.s - 74) { v.e = 1; v.t = 0; v.p.copy(lieu(q.s, q.u)); g.groupe.position.copy(v.p); if (Math.random() < 0.6) this.r.ici(v.p, 80, () => this.r.son.enfant('chant', 0.8)); } g.groupe.visible = v.e === 1; return; }
    v.t += dt; const dx = j.x - v.p.x, dz = j.z - v.p.z, d = Math.hypot(dx, dz), vers = Math.atan2(dx, dz); g.groupe.visible = true;
    if (v.e === 1) { g.groupe.rotation.y = q.assise ? cap(q.s) : vers; g.animer(t, { v: 0, phase: 0, vent: 1.3 + this.tempete * 2, pose: q.assise ? 'genou' : 'marche' }); if (!q.assise && d < 30 && Math.sin(t * 0.7) > 0.2) g.tendreMain(0.8); if (q.assise) g.tete.rotation.y = 0; if (d < (q.pres ?? 12) || this.s > q.s) { v.e = 2; v.t = 0; if (Math.random() < 0.5) this.r.ici(v.p, 40, () => this.r.son.enfant('rire', 0.7)); } }
    else { const n = q.assise ? 0.35 : 2.6, a = cap(this.s + 10); if (!q.assise) { v.p.x += Math.sin(a) * dt * 2.7; v.p.z += Math.cos(a) * dt * 2.7; v.p.y = hauteur(v.p.x, v.p.z); g.groupe.rotation.y = a; g.animer(t, { v: 2.7, phase: v.t * 1.5, vent: 1.6 }); } g.groupe.position.copy(v.p);
      if (v.t > n) { g.groupe.visible = Math.floor(t * 24) % 3 === 0; if (v.t - dt <= n) this.r.ici(v.p, 40, () => this.r.son.bug(0.8)); } if (v.t > n + 0.5) { v.e = 0; this.station++; g.groupe.visible = false; this.gerbe(v.p, 26, 0.06, 0.7, 0.6, { etale: 0.9, poids: 2 }); } }
  }
  /** Le soldat de pierre n'avance que lorsqu'on ne le regarde pas. Un jour, il est devant, la main tendue. */
  private suivre(dt: number) {
    const r = this.r, S = r.desert.suiveur, g = S.groupe; if (!this.suit) return; const j = r.joueur.p, vu = (p: THREE.Vector3) => { const x = p.x - j.x, z = p.z - j.z, d = Math.hypot(x, z) || 1; return (x * r.regard.x + z * r.regard.z) / d > 0.35 && d < 70; }; this.attenteSuiveur -= dt;
    if (this.s < 338) { if (!g.visible) { const p = lieu(this.sSuiveur, 1.2); g.position.copy(p); g.visible = !vu(p); r.desert.mauser.visible = false; S.animer(0, { v: 0, phase: 0, vent: 0 }); return; } const d = g.position.distanceTo(j); if (this.attenteSuiveur < 0 && d > 8.5 && !vu(g.position)) { const k = Math.min(1, (d - 7.5) / d) * (0.5 + Math.random() * 0.5), x = g.position.x + (j.x - g.position.x) * k, z = g.position.z + (j.z - g.position.z) * k; g.position.set(x, hauteur(x, z), z); g.rotation.y = Math.atan2(j.x - x, j.z - z); this.attenteSuiveur = 2.5 + Math.random() * 5; r.ici(g.position, 34, () => r.son.pierre(1.6)); } return; }
    const cible = Math.max(LIEUX.c96, this.offre ? avance(g.position.z) : 0); if (this.offre && this.s < cible + 7) return; const s = this.offre ? this.s + 13 : cible, p = lieu(s, 0.3); if ((g.visible && vu(g.position)) || (vu(p) && p.distanceTo(j) < 26)) { if (this.s < cible - 4 || this.offre) return; }
    g.position.copy(p); g.rotation.y = cap(s) + Math.PI; g.visible = true; S.animer(0, { v: 0, phase: 0, vent: 0, pose: 'vise' }); S.tete.rotation.x = 0.18; r.desert.mauser.visible = true; this.offre = true; g.updateMatrixWorld(true); S.mains[0].getWorldPosition(this.pMauser); }
  /** Sous le sable, quelque chose suit les pas. */
  private guetter(dt: number, t: number) {
    const r = this.r, j = r.joueur, s = this.s, zone = s > 648 && s < 741 && this.vus.has('ver'), o = r.desert.bosse; if (!zone) { this.ecoute = Math.max(0, this.ecoute - dt); o.visible = false; r.son.couche('ver', 0); return; }
    const pierre = DALLES.some(([a, u]) => { const p = lieu(a, u); return Math.hypot(p.x - j.p.x, p.z - j.p.z) < 2.9; }), bruit = pierre ? 0 : j.elan > 0 ? 1.6 : j.vitesse > 4.4 ? 0.62 : j.vitesse > 2.2 ? 0.2 : j.vitesse > 0.5 ? 0.05 : 0; this.bosseRepos -= dt; if (this.bosseRepos > 0) { o.visible = false; r.son.couche('ver', 0.1); this.ecoute = 0; return; }
    this.ecoute = Math.max(0, Math.min(1, this.ecoute + (bruit - 0.16 - (pierre ? 0.25 : 0)) * dt + (j.bruit > 2.8 ? dt * 3 : 0)));
    this.bosseA += dt * 0.35; const chasse = this.ecoute > 0.3, but = chasse ? j.p : lieu(Math.min(735, s + 12) + Math.cos(this.bosseA) * 17, Math.sin(this.bosseA) * 15), x = but.x - this.bosse.x, z = but.z - this.bosse.z, d = Math.hypot(x, z) || 1, v = Math.min(d / Math.max(dt, 0.001), chasse ? 3.5 + this.ecoute * 7.5 : 6); this.bosse.x += (x / d) * v * dt; this.bosse.z += (z / d) * v * dt; this.bosse.y = hauteur(this.bosse.x, this.bosse.z);
    const dj = Math.hypot(this.bosse.x - j.p.x, this.bosse.z - j.p.z); o.visible = true; o.position.copy(this.bosse).add(V(0, -0.75 + 0.18 * Math.sin(t * 9), 0)); r.son.couche('ver', 0.12 + 0.88 * Math.max(0, 1 - dj / 26)); j.secousse = Math.max(j.secousse, 0.42 * Math.max(0, 1 - dj / 14)); r.peur.niveau = Math.min(1, r.peur.niveau + dt * 0.1 * Math.max(0, 1 - dj / 12)); this.rafale -= dt; if (this.rafale < 0) { this.rafale = 0.07; this.gerbe(this.bosse, 5, 0.3, 2.4, 5, { vie: 1.2 }); }
    if (dj < 2.6 && this.ecoute > 0.55 && !pierre) { const a = lieu(s, 0), c = V(j.p.x - 9, 0, j.p.z + 3), b = V(j.p.x + 13, 0, j.p.z - 5); void a; r.desert.monstre.bondir(c.setY(hauteur(c.x, c.z)), b.setY(hauteur(b.x, b.z)), 11, 2.7, 3.6); r.son.ver(1.2); r.blesser(5, 0.95, 0.3); this.bosseRepos = 7; this.ecoute = 0; r.retro.bug = 0.5; }
  }

  // ------------------------------------------------------------ à chaque image
  ambiance(dt: number, t: number, but: number) {
    const r = this.r, k = this.tempete += (but - this.tempete) * Math.min(1, dt * 0.9), c = this.couleur.copy(NUIT).lerp(TEMPETE, Math.min(1, k * 1.3)), d = 0.0043 + 0.05 * k ** 1.4, f = r.scene.fog as THREE.FogExp2; f.color.copy(c); f.density = d; r.ciel.teinter(c, true, Math.min(1, k * 1.25)); r.part.brume(c, d * 1.15); const q = c.clone().convertLinearToSRGB(); (r.desert.merU.uB.value as THREE.Vector3).set(q.r, q.g, q.b); r.desert.merU.uD.value = d;
    r.retro.teinte.set(0.86 + 0.2 * k, 0.96 - 0.03 * k, 1.16 - 0.36 * k); r.retro.verse = 0.26; r.hemi.color.set('#8496cc').lerp(TEMPETE, k * 0.5); r.hemi.groundColor.set('#4b4741'); r.hemi.intensity = 1.5; r.soleil.color.set('#e9ecff'); r.soleil.intensity = 3.1 * (1 - 0.72 * k); void t;
  }
  avancer(dt: number, t: number) {
    const r = this.r, jeu = r.jouable(), s = this.s; this.ambiance(dt, t, lisse(s, 812, 842) * (1 - lisse(s, 926, 934)));
    r.desert.avancer(dt, t, r.cam.position, this.tempete, jeu);
    // vers au loin
    this.verDans -= dt; if (this.verDans < 0 && s > 100 && s < 925 && this.tempete < 0.2) { const v = r.desert.vers.find((x) => !x.actif), c = Math.random() < 0.5 ? -1 : 1; this.verDans = 16 + Math.random() * 22; if (v) { const p = r.cam.position, a = V(p.x + c * (120 + Math.random() * 90), 0, p.z - 90 - Math.random() * 130), b = V(a.x - c * (50 + Math.random() * 50), 0, a.z - 30 + Math.random() * 60); a.y = hauteur(a.x, a.z); b.y = hauteur(b.x, b.z); v.bondir(a, b, 34 + Math.random() * 14, 6.5, 10); r.ici(a, 460, () => r.son.ver(1)); } }
    r.son.couche('pyramide', Math.exp(-(((s - 312) / 48) ** 2))); r.son.couche('tempete', this.tempete); r.son.couche('oasis', Math.exp(-(((s - 520) / 34) ** 2)));
    if (!jeu) { r.son.couche('ver', 0); return; }
    this.halluciner(dt, t); this.suivre(dt); this.guetter(dt, t); this.scenario();
  }
}
