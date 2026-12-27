// Le Treizième. Douze casques, treize hommes : celui qui manque porte ton uniforme, et il est en pierre.
// On ne le tue pas. On le ralentit, on s'enfuit, ou l'on prend la place d'une statue en espérant qu'il ne compte pas.
import * as THREE from 'three';
import { avance, ici as lieu } from './desert';
import { axe, contenir, Z0 } from './dunes';
import { hauteur, type Obstacle } from './monde';
import type { Personnage } from './perso';

export type EtatT = 'absent' | 'suit' | 'chasse' | 'cherche' | 'saisit' | 'sonne' | 'repart';
/** Marche du joueur : 3,6 m/s. Il ne court jamais ; il n'en a pas besoin. */
export const TREIZE = { vitesse: 2.95, /** Secondes à terre après trois balles. */ sonne: 4.5, degats: 3, pierre: 0.18, /** Une traque dure au plus. */ duree: 80, vue: 24 };
export interface VuT { t: number; j: THREE.Vector3; yeux: number; regard: THREE.Vector3; /** Il fait la statue. */ cache: boolean; /** Où se planter pour dévisager la place prise. */ devant: THREE.Vector3 | null; /** Il s'est trahi : souffle, lampe, geste. */ trahi: boolean; bruit: number; lampe: boolean; course: boolean; feux: { x: number; z: number; r: number }[] }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Treizieme {
  etat: EtatT = 'absent'; p = V(); /** Secondes dans cet état. */ e = 0; private total = 0; private su = V(); private aSuVoir = false; private pas = 0; private balles = 0; private bloque = 0; private passe = 0; private av = V(); private fuite = 1; private a = V(); private b = V();
  ev: { pas(d: number): void; vu(): void; saisie(): void; lache(): void; touche(p: THREE.Vector3): void; passe(p: THREE.Vector3): void; penche(): void; parti(): void } = { pas() {}, vu() {}, saisie() {}, lache() {}, touche() {}, passe() {}, penche() {}, parti() {} };
  private lueurs: THREE.Object3D[] = [];
  constructor(readonly S: Personnage, private obstacles: Obstacle[], private couvert: (a: THREE.Vector3, b: THREE.Vector3) => boolean) { S.groupe.traverse((o) => { if ((o as THREE.Sprite).isSprite) this.lueurs.push(o); }); }
  get traque() { return this.etat === 'chasse' || this.etat === 'cherche' || this.etat === 'saisit' || this.etat === 'sonne'; }
  private passer(e: EtatT) { this.etat = e; this.e = 0; this.pas_ = 0; for (const l of this.lueurs) l.visible = e === 'chasse' || e === 'saisit' || e === 'cherche'; }
  vider() { this.passer('absent'); this.S.groupe.visible = false; }
  /** Il se tient là, en pierre, et n'en bouge pas tant qu'on le regarde. */
  poser(p: THREE.Vector3, vers: THREE.Vector3) { this.p.copy(p); this.p.y = hauteur(p.x, p.z); this.S.animer(0, { v: 0, phase: 0, vent: 0 }); this.S.groupe.position.copy(this.p); this.S.groupe.rotation.set(0, Math.atan2(vers.x - p.x, vers.z - p.z), 0); this.S.groupe.visible = true; this.passer('suit'); }
  traquer(p: THREE.Vector3, j: THREE.Vector3) { this.poser(p, j); this.su.copy(j); this.total = 0; this.balles = 0; this.bloque = this.passe = 0; this.passer('chasse'); this.ev.vu(); }
  /** Il perd la trace : il s'éloigne, puis n'est plus là. */
  lacher(sens = 1) { if (this.etat === 'absent') return; this.fuite = sens; this.passer('repart'); }
  /** Une balle : rend la distance, ou -1. */
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) { if (this.etat === 'absent') return -1; let m = -1; for (const [h, r] of [[1.62, 0.2], [1.2, 0.33], [0.8, 0.3], [0.4, 0.26]]) { this.a.copy(this.p).add(this.b.set(0, h, 0)).sub(o); const l = this.a.dot(d); if (l < 0 || l > max + 0.3 || this.a.lengthSq() - l * l > r * r) continue; if (m < 0 || l < m) m = l; } return m; }
  toucher(p: THREE.Vector3) { this.ev.touche(p); if (this.etat === 'chasse' || this.etat === 'cherche') { this.balles++; if (this.etat === 'cherche') this.passer('chasse'); if (this.balles >= 3) { this.balles = 0; this.passer('sonne'); } } }

  avancer(dt: number, q: VuT) {
    if (this.etat === 'absent' || this.etat === 'suit') return; const { j } = q, S = this.S, g = S.groupe; this.e += dt; this.total += dt; let v = 0, bras = 0; const dx = j.x - this.p.x, dz = j.z - this.p.z, d = Math.hypot(dx, dz) || 1;
    this.a.set(this.p.x, this.p.y + 1.6, this.p.z); this.b.set(j.x, j.y + q.yeux, j.z); const voit = !q.cache && d < (q.lampe ? TREIZE.vue * 1.4 : TREIZE.vue) && (d < 2.5 || !this.couvert(this.a, this.b)); if (voit || (q.bruit > 0 && !q.cache) || (q.course && d < 16)) this.su.copy(j);
    if (voit) this.aSuVoir = true; const feu = q.feux.some((f) => Math.hypot(f.x - this.p.x, f.z - this.p.z) < f.r + 1.6);
    if (this.etat === 'chasse') {
      if (q.cache) { if (this.aSuVoir && d < 6.5 && !this.couvert(this.a, this.b)) this.su.copy(j); else this.passer('cherche'); this.aSuVoir = false; }
      const but = q.cache && this.su.distanceTo(j) < 0.5 ? j : this.su; if (!voit && this.p.distanceTo(but) < 1.4 && !q.cache) this.su.copy(lieu(avance(this.p.z) + 6 * (avance(j.z) > avance(this.p.z) ? 1 : -1), 0));
      v = feu ? 0 : TREIZE.vitesse * (1 + Math.min(0.12, this.total / 400)); this.marcher(dt, but, v); bras = d < 4 ? 1 - d / 5 : 0;
      if (d < 1.2 && (voit || q.cache) && Math.abs(j.y - this.p.y) < 1.8) { this.passer('saisit'); this.ev.saisie(); }
      if (this.total > TREIZE.duree && d > 9) this.lacher(-1);
    } else if (this.etat === 'cherche') { // il vient devant la place vide, se penche, et compte
      if (!q.cache) { this.passer('chasse'); this.su.copy(j); } else { const f = q.devant ?? V(j.x + (this.p.x - j.x) / d * 1.25, 0, j.z + (this.p.z - j.z) / d * 1.25), df = Math.hypot(f.x - this.p.x, f.z - this.p.z); if (df > 0.3 && this.e < 26 && !(this.pas_ > 0)) { v = TREIZE.vitesse * 0.72; this.marcher(dt, f, v); this.pas_ = 0; } else { if (this.pas_ === 0) this.ev.penche(); this.pas_ += dt; if (q.trahi && this.pas_ > 0.9) { this.passer('saisit'); this.ev.saisie(); } else if (this.pas_ > 5.5) this.lacher(avance(this.p.z) > 0 ? -1 : 1); } }
      if (q.trahi && d < 5 && d > 1.75) { this.su.copy(j); }
    } else if (this.etat === 'saisit') { bras = 1; if (this.e > 1.25) { this.ev.lache(); this.passer('sonne'); this.e = TREIZE.sonne - 3.4; this.balles = 0; } }
    else if (this.etat === 'sonne') { if (this.e > TREIZE.sonne && !feu) { this.passer('chasse'); this.su.copy(j); } }
    else if (this.etat === 'repart') { v = TREIZE.vitesse * 0.8; const s = avance(this.p.z) + this.fuite * 5; this.marcher(dt, lieu(s, 0), v); const vu = (-dx * q.regard.x - dz * q.regard.z) / d > 0.4; if (this.e > 3.5 && (d > 26 || (!vu && d > 7) || this.e > 16)) { this.vider(); this.ev.parti(); return; } }
    // le corps
    const pen = this.etat === 'cherche' && this.pas_ > 0 ? Math.min(1, this.pas_ / 1.4) : 0, bas = this.etat === 'sonne' ? Math.min(1, this.e * 3) * (1 - THREE.MathUtils.smoothstep(this.e, TREIZE.sonne - 1, TREIZE.sonne)) : 0; if (v > 0.1) { this.pas += dt * v * 0.62; if (Math.floor(this.pas * 2) !== Math.floor((this.pas - dt * v * 0.62) * 2)) this.ev.pas(d); }
    S.animer(q.t, { v, phase: this.pas, vent: 0, pose: 'marche' }); if (bras > 0) { S.epaules[0].rotation.set(-1.45 * bras, 0.15, 0.1); S.epaules[1].rotation.set(-1.35 * bras, -0.15, -0.1); S.coudes[0].rotation.set(-0.25 * bras, 0, 0); S.coudes[1].rotation.set(-0.35 * bras, 0, 0); } S.torse.rotation.x += 0.5 * pen + 0.75 * bas; S.tete.rotation.set(0.12 * pen + 0.4 * bas, 0.35 * Math.sin(this.pas_ * 0.9) * pen, 0.42 * pen); if (bas > 0) S.bassin.position.y = 0.95 - 0.12 * bas;
    const but = v > 0.1 && this.etat !== 'chasse' ? this.av : V(dx, 0, dz), w = Math.atan2(but.x, but.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); g.position.copy(this.p);
  }
  private pas_ = 0;
  /** Un pas vers `c`, en suivant le chemin. Ce qui le gêne trop longtemps, il le traverse. */
  private marcher(dt: number, c: THREE.Vector3, v: number) {
    const s = avance(this.p.z), sc = avance(c.z), loin = Math.abs(sc - s) > 5, bx = loin ? axe(s + Math.sign(sc - s) * 3.4) + (this.p.x - axe(s)) * 0.7 : c.x, bz = loin ? Z0 - s - Math.sign(sc - s) * 3.4 : c.z, x = bx - this.p.x, z = bz - this.p.z, l = Math.hypot(x, z); if (l < 0.05) return; this.av.set(x / l, 0, z / l);
    const ox = this.p.x, oz = this.p.z; this.p.x += (x / l) * Math.min(l, v * dt); this.p.z += (z / l) * Math.min(l, v * dt); contenir(this.p); this.passe -= dt;
    if (this.passe <= 0) for (const o of this.obstacles) { const ex = this.p.x - o.x, ez = this.p.z - o.z; if (o.mou || Math.abs(ex) > 8 || Math.abs(ez) > 18 || o.haut < this.p.y + 0.5 || o.bas > this.p.y + 1.7) continue; if (o.r !== undefined) { const h = Math.hypot(ex, ez), R = o.r + 0.3; if (h < R && h > 1e-3) { this.p.x = o.x + (ex / h) * R; this.p.z = o.z + (ez / h) * R; } } else { const cl = Math.cos(o.lacet!), sl = Math.sin(o.lacet!); let lx = ex * cl - ez * sl, lz = ex * sl + ez * cl; const a = o.dx! + 0.3 - Math.abs(lx), b = o.dz! + 0.3 - Math.abs(lz); if (a <= 0 || b <= 0) continue; if (a < b) lx += Math.sign(lx || 1) * a; else lz += Math.sign(lz || 1) * b; this.p.x = o.x + lx * cl + lz * sl; this.p.z = o.z - lx * sl + lz * cl; } }
    this.p.y = hauteur(this.p.x, this.p.z); const fait = Math.hypot(this.p.x - ox, this.p.z - oz); this.bloque = fait < v * dt * 0.35 ? this.bloque + dt : Math.max(0, this.bloque - dt * 2); if (this.bloque > 1.3) { this.bloque = 0; this.passe = 1.4; this.ev.passe(this.p); }
  }
}
