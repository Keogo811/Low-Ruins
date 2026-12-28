// Les Sereins. Un corps qui a coulé, et par-dessus le visage calme d'une statue. On en voit peu ; on en voit d'abord le visage.
import * as THREE from 'three';
import { serein, type Corps } from './modeles';
import { solActe } from './plan';
import type { Chemins } from './chemins';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lisse = THREE.MathUtils.smoothstep;
export type EtatS = 'absent' | /** Il n'est plus là. Il n'est pas parti. */ 'dissipe' | 'guette' | 'avance' | 'fonce' | 'frappe' | 'touche' | 'mort' | 'recule';
/** Vie en balles de Mauser ; une balle au visage compte double et le brise. */
export const SEREIN = { vie: 5, avance: 0.95, fonce: 6.6, elan: 3.5, degats: 3 };
export interface VuS { t: number; j: THREE.Vector3; yeux: number; regard: THREE.Vector3; chemins: Chemins; /** Il ne peut pas frapper maintenant. */ treve: boolean; /** Une lampe allumée. */ lampe?: boolean }

export class Serein {
  readonly c: Corps = serein(); groupe = new THREE.Group(); p = V(); cap = 0; etat: EtatS = 'absent'; e = 0; pv = SEREIN.vie; masque = true; /** N'existe que dans l'éclat. */ reflet = false;
  private tic = 0; private phase = 0; private dir = V(); private fait = false; private penche = 0; private nerf = Math.random() * 9; private recul = V(); private a = V(); private b = V(); private pose: Record<string, [number, number, number]> = {}; private hauteur = 0; private repos = 0; /** Il se cache à demi, derrière un montant : -1 gauche, 1 droite. */ cote = 0;
  ev: { rale(): void; cri(): void; main(): void; frappe(): void; brise(p: THREE.Vector3): void; blesse(p: THREE.Vector3): void; meurt(): void } = { rale() {}, cri() {}, main() {}, frappe() {}, brise() {}, blesse() {}, meurt() {} };
  constructor() { this.groupe.add(this.c.mesh); this.groupe.visible = false; // trop long : le cou, les bras, les doigts
    const o = this.c.os, L = (n: string, k: number) => { if (o[n]) o[n].position.multiplyScalar(k); }; L('tete', 1.7); L('cou', 1.12); for (const c of ['G', 'D']) { L('avant' + c, 1.28); L('main' + c, 1.3); L('griffes' + c, 1.5); } this.groupe.scale.setScalar(1); }
  get la() { return this.etat !== 'absent' && this.etat !== 'mort'; } /** Il lui court après. */ get poursuit() { return this.etat === 'avance' || this.etat === 'fonce'; } get dangereux() { return this.etat === 'avance' || this.etat === 'fonce' || this.etat === 'frappe' || this.etat === 'touche'; }
  passer(e: EtatS) { this.etat = e; this.e = 0; this.fait = false; }
  vider() { this.passer('absent'); this.groupe.visible = false; }
  poser(p: THREE.Vector3, vers: THREE.Vector3, e: EtatS = 'guette', cote = 0) { this.p.copy(p); this.p.y = solActe(p.x, p.z); this.cap = Math.atan2(vers.x - p.x, vers.z - p.z); this.pv = SEREIN.vie; this.entailles = 0; this.c.os.tete.scale.setScalar(1); this.c.os.machoire.scale.setScalar(1); this.masque = true; this.c.matieres[1].visible = true; this.cote = cote; this.penche = 0; this.groupe.visible = true; this.groupe.scale.setScalar(1); this.passer(e); this.pose = {}; this.poser_(0, true); }
  tete(v = V()) { return this.c.os.tete.getWorldPosition(v).add(this.b.set(0, 0.1, 0)); }
  /** Distance de la balle, ou -1. */
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) { if (!this.la || this.reflet || this.etat === 'dissipe') return -1; let m = -1; this.zone = 0; const os = this.c.os; for (const [n, r, y, z] of [['tete', 0.15, 0.09, 1], ['torse', 0.2, 0.1, 0], ['taille', 0.15, 0.08, 0], ['bassin', 0.16, 0, 0], ['cuisseG', 0.11, -0.2, 0], ['cuisseD', 0.11, -0.2, 0], ['brasG', 0.08, -0.15, 0], ['brasD', 0.08, -0.15, 0]] as const) { os[n].localToWorld(this.a.set(0, y, 0)).sub(o); const l = this.a.dot(d); if (l < 0 || l > max + 0.4 || this.a.lengthSq() - l * l > r * r) continue; if (m < 0 || l < m - 0.05 || (z && l < m + 0.2)) { m = l; this.zone = z; } } return m; }
  private zone = 0;
  toucher(p: THREE.Vector3, degats: number, d: THREE.Vector3) {
    if (!this.la || this.etat === 'dissipe') return; const t = this.zone && this.masque; this.pv -= degats * (this.zone ? 2 : 1); this.recul.set(d.x, 0, d.z).multiplyScalar(1.6 + degats * 0.5); if (t) { this.masque = false; this.c.matieres[1].visible = false; this.ev.brise(p); } else this.ev.blesse(p);
    if (this.pv <= 0) { this.passer('mort'); this.ev.meurt(); } else if (this.etat !== 'frappe' || t) this.passer('touche'); else this.recul.multiplyScalar(0.4);
  }
  /** Tenu dans une pose, pour une scène. `h` : le bassin monte ou descend. */
  figer(p: THREE.Vector3, cap: number, pose: Record<string, [number, number, number]>, h: number) { this.p.copy(p); this.cap = cap; this.groupe.visible = true; this.groupe.position.copy(p); this.groupe.rotation.y = cap; const os = this.c.os; for (const [k, v] of Object.entries(pose)) os[k]?.rotation.set(v[0], v[1], v[2]); os.bassin.position.y = 1.1 + h; }
  /** Sa tête, exactement là, tournée vers quelqu'un : le corps suit comme il peut. */
  approcher(ou: THREE.Vector3, vers: THREE.Vector3, roulis = 0, menton = 0) { const t = this.c.os.tete, q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(vers, ou, V(0, 1, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(menton, 0, roulis))); this.groupe.updateWorldMatrix(true, true); t.quaternion.copy(t.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); t.updateMatrixWorld(true); this.groupe.position.add(this.a.copy(ou).sub(t.localToWorld(this.b.set(0, 0.06, 0.05)))); }
  /** La scène est finie : il reprend, à cet instant de cet état. */
  reprendre(e: EtatS, quand: number) { this.pose = {}; this.passer(e); this.e = quand; this.tic = 0; this.recul.set(0, 0, 0); this.repos = e === 'touche' ? 2.6 : 1; }
  disparaitre() { this.passer('dissipe'); this.groupe.visible = false; }
  /** Le même, ailleurs, tout près. */ surgir(p: THREE.Vector3, vers: THREE.Vector3) { this.p.copy(p); this.p.y = solActe(p.x, p.z); this.cap = Math.atan2(vers.x - p.x, vers.z - p.z); this.groupe.visible = true; this.cote = 0; this.recul.set(0, 0, 0); this.passer('guette'); this.pose = {}; this.poser_(0, true); }
  /** Le masque éclate. */ briser() { this.masque = false; this.c.matieres[1].visible = false; }
  /** La tête n'est plus une tête. */ ecraser() { this.briser(); this.c.os.tete.scale.set(1.35, 0.3, 1.25); this.c.os.machoire.scale.set(1.2, 0.4, 1); }
  /** Son coup part : c'est maintenant qu'on peut le parer. */ get parable() { return (this.etat === 'frappe' && this.e < 0.34) || (this.etat === 'fonce' && this.e > 0.42 && this.pres < 2.7); }
  /** Combien de fois on l'a paré. */ entailles = 0; private pres = 9;
  /** Repoussé d'un coup de botte. */
  bousculer(dx: number, dz: number) { if (!this.la) return; this.recul.set(dx * 5, 0, dz * 5); this.passer('touche'); this.e = -0.5; }

  /** Rend les dégâts portés. */
  avancer(dt: number, c: VuS) {
    if (this.etat === 'absent' || this.etat === 'dissipe') return 0; this.e += dt; let r = 0; const dx = c.j.x - this.p.x, dz = c.j.z - this.p.z, d = Math.hypot(dx, dz) || 1, vers = Math.atan2(dx, dz); this.pres = d; this.tic += dt; this.repos -= dt; this.nerf += dt;
    const cadence = this.etat === 'avance' || this.etat === 'guette' ? 1 / 11 : this.etat === 'fonce' ? 1 / 20 : 0, pas = this.tic >= cadence ? this.tic : 0; if (pas) this.tic = 0; const tourner = (k: number) => { const w = Math.atan2(Math.sin(vers - this.cap), Math.cos(vers - this.cap)); this.cap += w * Math.min(1, k); };
    if (this.recul.lengthSq() > 0.01) { this.p.x += this.recul.x * dt; this.p.z += this.recul.z * dt; this.recul.multiplyScalar(Math.exp(-dt * 6)); }
    switch (this.etat) {
      case 'guette': tourner(pas * 1.2); break;
      case 'recule': this.p.x -= Math.sin(this.cap) * dt * 1.6; this.p.z -= Math.cos(this.cap) * dt * 1.6; if (this.e > 1.1) this.vider(); break;
      case 'avance': if (pas) { const lx = -dx / d, lz = -dz / d, vu = -(c.regard.x * lx + c.regard.z * lz) > 0.8; const v = SEREIN.avance * (this.masque ? 1 : 1.7) * (vu ? (c.lampe ? 0.8 : 1.15) : 2.3) * (0.55 + 0.9 * Math.max(0, Math.sin(this.nerf * 1.9))); c.chemins.aller(this.p, c.j, v, pas, this.dir); this.phase += v * pas * 1.5; this.cap += Math.atan2(Math.sin(Math.atan2(this.dir.x, this.dir.z) - this.cap), Math.cos(Math.atan2(this.dir.x, this.dir.z) - this.cap)) * 0.6; if (Math.floor(this.phase) !== Math.floor(this.phase - v * pas * 1.5)) this.ev.main(); }
        if (d < SEREIN.elan && this.repos <= 0 && !c.treve && this.e > 0.8) { this.passer('fonce'); this.ev.cri(); } else if (Math.floor(this.e / 3.4) !== Math.floor((this.e - dt) / 3.4)) this.ev.rale(); break;
      case 'fonce': if (this.e < 0.42) { tourner(dt * 9); break; } if (pas) { const v = SEREIN.fonce; c.chemins.aller(this.p, c.j, v, pas, this.dir); this.phase += v * pas * 0.75; this.cap = Math.atan2(this.dir.x, this.dir.z); if (Math.floor(this.phase * 2) !== Math.floor((this.phase - v * pas * 0.75) * 2)) this.ev.main(); } if (d < 1.55) { this.passer('frappe'); this.ev.frappe(); } else if (this.e > 2.2) { this.passer('avance'); this.repos = 1.4; } break;
      case 'frappe': tourner(dt * 6); if (d > 1.1 && this.e < 0.3) { this.p.x += Math.sin(this.cap) * dt * 2.4; this.p.z += Math.cos(this.cap) * dt * 2.4; } if (!this.fait && this.e > 0.34) { this.fait = true; if (d < 1.95 && !c.treve) r = SEREIN.degats; } if (this.e > 1.15) { this.passer('avance'); this.repos = 2.4; this.recul.set(-Math.sin(this.cap) * 3.4, 0, -Math.cos(this.cap) * 3.4); } break;
      case 'touche': if (this.e > 0.62) { this.passer('avance'); this.repos = 0.5; } break;
      case 'mort': if (this.e > 1.5) this.groupe.scale.set(1 + (this.e - 1.5) * 0.12, Math.max(0.02, 1 - (this.e - 1.5) * 0.28), 1 + (this.e - 1.5) * 0.12); if (this.e > 5) this.vider(); break;
    }
    if (this.la || this.etat === 'mort') { this.p.y += (solActe(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 12); this.poser_(c.t, cadence === 0 || !!pas, vers); } return r;
  }
  /** Pose le corps ; `net` : cette image compte, sinon on garde la précédente. */
  private poser_(t: number, net: boolean, vers = this.cap) {
    const g = this.groupe, os = this.c.os, P = this.pose; if (net) {
      const s = Math.sin(this.phase * Math.PI), c = Math.cos(this.phase * Math.PI), n = this.nerf, sp = Math.sin(n * 13) * Math.sin(n * 3.1) > 0.72 ? 1 : 0, e = this.e; const m = (k: string, x: number, y = 0, z = 0) => { P[k] = [x, y, z]; }; let h = 0, tw = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(vers - this.cap), Math.cos(vers - this.cap))));
      for (const k of ['taille', 'bassin']) m(k, 0); m('machoire', -0.42 + 0.06 * Math.sin(n * 1.3));
      const bras = (x: number, z: number, co: number, f = 0.2) => { for (const [c_, k] of [['G', -1], ['D', 1]] as const) { m('epaule' + c_, 0); m('bras' + c_, x, 0, k * -z); m('avant' + c_, co); m('main' + c_, 0.1); m('doigts' + c_, -f); m('griffes' + c_, -f * 1.4); } }, jambes = (a: number, b: number, g0: number, g1: number) => { m('cuisseG', a); m('cuisseD', b); m('jambeG', g0); m('jambeD', g1); m('piedG', -a - g0 + 0.05); m('piedD', -b - g1 + 0.05); h = -(0.98 - Math.max(0.49 * Math.cos(a) + 0.49 * Math.cos(a + g0), 0.49 * Math.cos(b) + 0.49 * Math.cos(b + g1))); };
      if (this.etat === 'guette' || this.etat === 'recule') { const q = this.cote; m('torse', 0.12, tw * 0.2, q * -0.18); m('taille', 0.05, 0, q * -0.2); m('cou', 0.1, tw * 0.3, q * -0.25); m('tete', -0.12 + sp * 0.08, tw * 0.5, q * -0.5 + 0.16 + sp * 0.35); bras(0.08 + 0.02 * Math.sin(n), 0.12, -0.18); if (q) { const k = q > 0 ? 'D' : 'G'; m('bras' + k, -1.5, 0, q * 0.5); m('avant' + k, -0.8); m('doigts' + k, -0.5); } jambes(0.03, -0.05, 0.08, 0.1); }
      else if (this.etat === 'avance') { m('torse', 0.42, s * 0.16, c * 0.05); m('taille', 0.2); m('bassin', 0.12, -s * 0.12); m('cou', -0.2); m('tete', -0.45, 0, 0.28 + sp * 0.4 + 0.1 * s); bras(-0.55, 0.1, -0.5, 0.35); P.brasG[0] += s * 0.35; P.brasD[0] -= s * 0.35; jambes(-0.15 - s * 0.5, -0.15 + s * 0.5, 0.35 + Math.max(0, c) * 0.7, 0.35 + Math.max(0, -c) * 0.7); }
      else if (this.etat === 'fonce') { const a = lisse(e, 0, 0.36); if (e < 0.42) { m('torse', -0.25 * a); m('taille', -0.1 * a); m('cou', -0.1); m('tete', -0.35 * a + (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, 0); m('machoire', 0.32 * a); bras(-0.2, 0.75 * a, -0.6 * a, -0.25); jambes(0.05, -0.1, 0.1, 0.15); } else { /* à quatre pattes */ m('torse', 0.72, s * 0.22, c * 0.12); m('taille', 0.42); m('bassin', 0.42, -s * 0.18); m('cou', -0.62); m('tete', -0.85, (Math.random() - 0.5) * 0.25, 0.9 * Math.sin(n * 2.1)); m('machoire', 0.42); bras(-1.45, 0.3, -0.25, -0.35); P.brasG[0] += s * 0.75; P.brasD[0] -= s * 0.75; jambes(-0.75 - s * 0.7, -0.75 + s * 0.7, 1.15 + Math.max(0, c) * 0.7, 1.15 + Math.max(0, -c) * 0.7); } }
      else if (this.etat === 'frappe') { const a = lisse(e, 0, 0.2), b = lisse(e, 0.24, 0.4), z = lisse(e, 0.6, 1.1); m('torse', (0.1 - 0.4 * a + 1.0 * b) * (1 - z) + 0.4 * z); m('taille', 0.3 * b * (1 - z)); m('cou', -0.3 * b); m('tete', -0.5 * b, 0, 0.3); m('machoire', 0.35 * (1 - z)); bras(-2.5 * a + 1.5 * b, 0.45 * (1 - b), -0.9 * a + 0.6 * b, -0.2); jambes(-0.5 * a, 0.3 * a, 0.5 * a, 0.3 * a); }
      else if (this.etat === 'touche') { const a = Math.sin(Math.min(1, Math.max(0, e + 0.1) / 0.6) * Math.PI); m('torse', -0.6 * a, 0.5 * a, 0.2 * a); m('taille', -0.25 * a); m('cou', -0.3 * a); m('tete', -0.7 * a, -0.4 * a, 0.5 * a); m('machoire', 0.3); bras(-0.7 * a, 0.7 * a, -0.6 * a, -0.2); jambes(-0.35 * a, 0.3 * a, 0.6 * a, 0.4 * a); }
      else if (this.etat === 'mort') { const a = lisse(e, 0, 0.55), b = lisse(e, 0.5, 1.15); m('bassin', 0.1 * a + 1.25 * b); m('torse', 0.5 * a, 0.2 * a, 0.1); m('taille', 0.4 * a); m('cou', 0.4 * a); m('tete', 0.6 * a - 0.5 * b, 0.6 * b, 0.4 * a); m('machoire', 0.35); bras(-0.4 * a - 1.2 * b, 0.3 * a, -0.5 * a, 0.5); jambes(-1.1 * a + 1.0 * b, -0.8 * a + 0.75 * b, 2.0 * a - 1.6 * b, 1.8 * a - 1.5 * b); h = -0.42 * a - 0.48 * b; }
      this.hauteur = h; g.position.set(this.p.x, this.p.y, this.p.z); g.rotation.y = this.cap; if (this.cote) { g.position.x += Math.cos(this.cap) * this.cote * 0.16; g.position.z -= Math.sin(this.cap) * this.cote * 0.16; }
    }
    for (const [k, v] of Object.entries(P)) os[k].rotation.set(v[0], v[1], v[2]); os.bassin.position.y = 1.10 + this.hauteur;
  }
}
