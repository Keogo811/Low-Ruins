// Le Treizième. Il porte ton uniforme, il est en pierre, et il cherche quelqu'un. On ne le tue pas.
import * as THREE from 'three';
import { Tas, tube } from '../atelier';
import { decor } from './matieres';
import { Personnage } from '../perso';
import type { Chemins } from './chemins';
import { Habit, mainFP } from './modeles';
import { surface } from './matieres';
import { solActe } from './plan';

export type EtatT = 'absent' | 'pose' | 'ronde' | 'chasse' | 'inspecte' | 'saisit' | 'sonne' | 'marche';
/** Il ne court jamais. Le joueur marche à 3,6 m/s. */
export const TREIZE = { ronde: 1.35, chasse: 2.7, sonne: 4.5, balles: 3, degats: 4, vue: 17, entend: 11 };
export interface VuT { t: number; j: THREE.Vector3; yeux: number; cache: boolean; /** Devant la place prise. */ devant: THREE.Vector3 | null; /** Il s'est trahi. */ trahi: boolean; /** Mètres à la ronde. */ bruit: number; lampe: boolean; accroupi: boolean; /** On le regarde. */ regarde: boolean; chemins: Chemins; couvert(a: THREE.Vector3, b: THREE.Vector3): boolean }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lisse = THREE.MathUtils.smoothstep;

type P3 = [number, number, number];
let peau: THREE.MeshStandardMaterial | null = null; const PEAU = () => (peau ??= surface('pierre', '#77736a', { corps: true, e: 2.6, f: 1.1, deux: true }));
/** Un bras entier, main comprise, d'une seule pièce. */
function fondreBras(g: THREE.Group) { const p: number[] = [], ix: number[] = []; g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const b = p.length / 3; p.push(...(m.geometry.attributes.position.array as Float32Array)); for (const i of m.geometry.index!.array) ix.push(i + b); }); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setIndex(ix); e.computeVertexNormals(); return e; }

export class Treizieme {
  readonly s = new Personnage('nu'); readonly habit = new Habit('brother', true); p = V(); etat: EtatT = 'absent'; e = 0; cap = 0; /** Où il l'a vu, ou entendu, pour la dernière fois. */ su = V(); points: THREE.Vector3[] = []; /** À quel point il l'a repéré, 0 à 1. */ alerte = 0; /** Il ne quitte jamais la trace. */ acharne = false;
  /** Un bruit à aller voir, une seule fois. */ private appel: THREE.Vector3 | null = null;
  private i = 0; private pas = 0; private balles = 0; private attente = 0; private dir = V(); private a = V(); private b = V(); private fait = false; private perdu = 0; private but = V(); private fin: () => void = () => {}; private penche = 0; private v = 0;
  ev: { pas(d: number): void; vu(): void; perd(): void; saisie(): void; lache(): void; touche(p: THREE.Vector3): void; tombe(): void; penche(): void; repart(): void; /** Le fer racle le sol. */ traine(): void } = { traine() {}, pas() {}, vu() {}, perd() {}, saisie() {}, lache() {}, touche() {}, tombe() {}, penche() {}, repart() {} };
  constructor() { this.habit.k = 1.16; this.habit.groupe.visible = false; this.yeux(0); this.charger(); }
  /** Les douze n'ont pas lâché : leurs bras le tiennent encore. À la main, un fer de barbelé ; à la ceinture, leurs casques. */
  private charger() {
    const H = this.habit, geo = [mainFP('R', 'pincee'), mainFP('L', 'pincee')].map((m) => fondreBras(m.g)), D = new THREE.Group();
    // [d'où, vers où, torsion, taille] : dans le repère du dos, l'avant est à +z
    ([[[0.17, 0.16, -0.1], [0.5, 0.75, 0.55], 0.3, 1], [[-0.16, 0.2, -0.12], [-0.6, 0.9, 0.35], -0.4, 1.05], [[0.05, 0.24, -0.16], [0.12, 1, 0.25], 0.2, 0.95], [[-0.2, 0.0, -0.08], [-1, 0.15, 0.55], 0.9, 1], [[0.22, -0.02, -0.06], [1, 0.3, 0.4], -0.8, 1], [[-0.08, 0.1, -0.2], [-0.5, 0.45, -0.85], 0.5, 0.95], [[0.12, 0.02, -0.2], [0.6, -0.1, -0.9], -0.4, 1], [[0.2, -0.2, 0.0], [0.75, -0.55, 0.6], 0.2, 0.9]] as [P3, P3, number, number][]).forEach(([a, b, t, e], k) => { const o = new THREE.Mesh(geo[k % 2], PEAU()); const L = 0.62 * e, v = V(...b).normalize(); o.scale.setScalar(e); o.quaternion.setFromUnitVectors(V(0, 0, -1), v).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, -1), t)); o.position.set(...a).addScaledVector(v, L); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; D.add(o); });
    const D_ = D; const f = new Tas(), z = '#5a4c42'; f.r(0.016, 0.02, 1.75, z, 0, -0.55, 0, 0, 0, 0, 7); for (let i = 0; i < 3; i++) f.a(new THREE.TorusGeometry(0.055, 0.011, 5, 12, 5.2), z, new THREE.Matrix4().makeRotationX(1.57).setPosition(0.04, 0.1 - i * 0.42, 0)); { const p: [number, number, number][] = []; for (let i = 0; i <= 46; i++) p.push([Math.cos(i * 1.25) * (0.06 + 0.02 * Math.sin(i)), 0.16 - i * 0.028, Math.sin(i * 1.25) * (0.06 + 0.02 * Math.cos(i * 2))]); f.a(tube(p, 0.006, 0.006, 92, 4), '#4c3a30'); } f.a(new THREE.ConeGeometry(0.03, 0.16, 6), z, new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, -1.5, 0));
    const F = new THREE.Mesh(f.fin().geometry, decor('metal')), K = new Tas(); for (const [x, y, q] of [[0.24, -0.1, 0.3], [0.17, -0.3, -0.2], [-0.24, -0.16, 0.1], [-0.12, -0.34, 0.5], [0.02, -0.2, 0.9]]) { const Z = -0.2 - Math.abs(q) * 0.05; K.a(new THREE.SphereGeometry(0.125, 14, 8, 0, 6.283, 0, 1.62).scale(0.92, 0.98, 1.12), '#6c6a62', new THREE.Matrix4().compose(V(x, y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(2.3 + q, q, 0.4)), V(1, 1, 1))); K.a(tube([[x, 0.06, Z + 0.05], [x + 0.02, y * 0.5, Z], [x, y + 0.06, Z]], 0.007, 0.007, 8, 4), '#4c4540'); }
    const C = new THREE.Mesh(K.fin().geometry, decor('pierre')); for (const m of [F, C]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } H.attache('spine01').add(D_); H.attache('root').add(C); const g = H.prise(0); F.rotation.set(-0.35, 0, 0.12); g.add(F); this.fer = F;
  }
  /** Le fer qu'il traîne. */ fer!: THREE.Mesh; private trace = 0;
  get la() { return this.etat !== 'absent'; } get traque() { return this.etat === 'chasse' || this.etat === 'inspecte' || this.etat === 'saisit' || this.etat === 'sonne'; }
  yeux(k: number) { for (const m of this.habit.lueurs) m.emissiveIntensity = k; }
  passer(e: EtatT) { this.etat = e; this.e = 0; this.fait = false; this.habit.groupe.visible = e !== 'absent'; }
  vider() { this.passer('absent'); this.alerte = 0; this.acharne = false; }
  private placer(p: THREE.Vector3, vers: THREE.Vector3) { this.p.copy(p); this.p.y = solActe(p.x, p.z); this.cap = Math.atan2(vers.x - p.x, vers.z - p.z); this.alerte = 0; this.balles = 0; this.penche = 0; }
  /** Une statue comme les autres, sauf l'uniforme. */
  poser(p: THREE.Vector3, vers: THREE.Vector3, tend = false) { this.placer(p, vers); this.passer('pose'); this.yeux(0); this.s.animer(0, { v: 0, phase: 0, vent: 0 }); if (tend) this.s.tendreMain(1); this.s.tete.rotation.y = 0.1; this.suivre(); }
  ronde(p: THREE.Vector3, points: THREE.Vector3[]) { if (this.etat === 'absent' || this.etat === 'pose') this.placer(p, points[0]); this.points = points; this.i = 0; this.appel = null; this.attente = 0; this.yeux(1.6); this.passer('ronde'); }
  chasser(p: THREE.Vector3 | null, j: THREE.Vector3) { if (p) this.placer(p, j); this.su.copy(j); this.perdu = 0; this.yeux(2.6); this.passer('chasse'); this.ev.vu(); }
  /** Il va là, sans rien regarder. */
  marcher(p: THREE.Vector3 | null, but: THREE.Vector3, v: number, fin: () => void = () => {}) { if (p) this.placer(p, but); this.but.copy(but); this.v = v; this.fin = fin; this.yeux(1.8); this.passer('marche'); }
  /** Il entend quelque chose. */
  alerter(p: THREE.Vector3) { if (this.etat !== 'ronde') return; this.appel = p.clone(); this.attente = 0; }
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) { if (!this.la) return -1; let m = -1; for (const [h, r] of [[1.98, 0.22], [1.5, 0.36], [1.04, 0.32], [0.5, 0.27]]) { this.a.copy(this.p).add(this.b.set(0, h, 0)).sub(o); const l = this.a.dot(d); if (l < 0 || l > max + 0.4 || this.a.lengthSq() - l * l > r * r) continue; if (m < 0 || l < m) m = l; } return m; }
  toucher(p: THREE.Vector3, n = 1) { this.ev.touche(p); if (this.etat === 'pose' || this.etat === 'marche') return; this.balles += n; if (this.balles >= TREIZE.balles && this.etat !== 'sonne' && this.etat !== 'saisit') { this.balles = 0; this.passer('sonne'); this.ev.tombe(); } }
  private aller(b: THREE.Vector3, v: number, dt: number, c: VuT) { const ok = c.chemins.aller(this.p, b, v, dt, this.dir); this.p.y += (solActe(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 10); const w = Math.atan2(this.dir.x, this.dir.z) - this.cap; this.cap += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 4.5); const a = Math.floor(this.pas); this.pas += dt * v * 0.62; if (Math.floor(this.pas) !== a) this.ev.pas(Math.hypot(c.j.x - this.p.x, c.j.z - this.p.z)); return ok; }
  avancer(dt: number, c: VuT) {
    if (this.etat === 'absent') return; this.e += dt; if (this.etat === 'pose') return; const dx = c.j.x - this.p.x, dz = c.j.z - this.p.z, d = Math.hypot(dx, dz) || 1; let v = 0, bras = 0, bas = 0, pen = 0;
    // voir : devant lui, sans mur entre deux ; la lampe porte loin, le corps baissé se perd
    this.a.set(this.p.x, this.p.y + 1.75, this.p.z); this.b.set(c.j.x, c.j.y + c.yeux, c.j.z); const devant = (dx * Math.sin(this.cap) + dz * Math.cos(this.cap)) / d, portee = TREIZE.vue * (c.lampe ? 1.3 : 0.8) * (c.accroupi ? 0.55 : 1), libre = d < portee && !c.couvert(this.a, this.b), voit = !c.cache && libre && (devant > 0.3 || d < 1.6), entend = !c.cache && d < c.bruit;
    if (this.etat === 'ronde') {
      if (voit) this.alerte = Math.min(1, this.alerte + dt * (d < 5 ? 2.2 : 0.75) * (c.accroupi ? 0.6 : 1)); else this.alerte = Math.max(0, this.alerte - dt * 0.25); if (entend && this.e > 0.5) { this.e = 0; this.alerter(c.j); }
      if (this.alerte >= 1) { this.chasser(null, c.j); } else if (this.alerte > 0.25 && voit) { const w = Math.atan2(dx, dz) - this.cap; this.cap += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 1.6); }
      else if (this.attente > 0) { this.attente -= dt; this.cap += Math.sin(this.e * 0.9) * dt * 0.7; } else { const q = this.appel ?? this.points[this.i]; if (!q || Math.hypot(q.x - this.p.x, q.z - this.p.z) < 0.7 || !this.aller(q, v = TREIZE.ronde, dt, c)) { if (this.appel) { this.appel = null; this.attente = 3; } else { this.i = (this.i + 1) % Math.max(1, this.points.length); this.attente = 1.6 + Math.random() * 1.8; } v = 0; } }
    } else if (this.etat === 'chasse') {
      if (voit || entend || (this.acharne && !c.cache)) { this.su.copy(c.j); this.perdu = 0; } else this.perdu += dt; bras = d < 3.5 ? 1 - d / 5 : 0;
      if (c.cache) { this.passer('inspecte'); this.su.copy(c.devant ?? c.j); }
      else if (d < 1.35 && Math.abs(c.j.y - this.p.y) < 1.6) { this.passer('saisit'); this.ev.saisie(); }
      else { this.aller(this.su, v = TREIZE.chasse * (c.regarde ? 0.86 : 1.22), dt, c); if (this.perdu > 3 && Math.hypot(this.su.x - this.p.x, this.su.z - this.p.z) < 1.2) { this.alerte = 0; this.yeux(1.6); this.passer('ronde'); this.attente = 3; this.ev.perd(); } }
    } else if (this.etat === 'inspecte') { // il vient devant la place, et il compte
      const q = c.devant ?? this.su, r = Math.hypot(q.x - this.p.x, q.z - this.p.z); if (!c.cache) { this.chasser(null, c.j); }
      else if (r > 0.32 && !this.fait && this.e < 22) this.aller(q, v = TREIZE.ronde * 1.25, dt, c); else { if (!this.fait) { this.fait = true; this.e = 0; this.ev.penche(); } const w = Math.atan2(dx, dz) - this.cap; this.cap += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 3); pen = lisse(this.e, 0.3, 1.5) * (1 - lisse(this.e, 4.6, 5.6)); if (c.trahi && this.e > 0.8 && this.e < 5) { this.passer('saisit'); this.ev.saisie(); } else if (this.e > 5.8) { this.alerte = 0; this.yeux(1.6); this.ev.repart(); if (this.etat === 'inspecte') { this.passer('ronde'); this.attente = 0.4; } } }
    } else if (this.etat === 'saisit') { bras = 1; const w = Math.atan2(dx, dz) - this.cap; this.cap += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 10); if (this.e > 1.3 && !this.fait) { this.fait = true; this.ev.lache(); } if (this.e > 1.4) { this.passer('sonne'); this.e = TREIZE.sonne - 3; } }
    else if (this.etat === 'sonne') { bas = Math.min(1, this.e * 3.2) * (1 - lisse(this.e, TREIZE.sonne - 1.1, TREIZE.sonne)); if (this.e > TREIZE.sonne) this.chasser(null, c.j); }
    else if (this.etat === 'marche') { this.aller(this.but, v = this.v, dt, c); if (Math.hypot(this.but.x - this.p.x, this.but.z - this.p.z) < 0.4) { const f = this.fin; this.fin = () => {}; f(); } }
    this.trace += v * dt; if (this.trace > 1.5) { this.trace = 0; this.ev.traine(); }
    const S = this.s; S.animer(c.t, { v: v * 1.05, phase: this.pas, vent: 0 }); S.torse.rotation.y *= 0.6; S.epaules[0].rotation.x *= 0.5; S.epaules[1].rotation.x *= 0.5; // la pierre bouge d'un bloc
    if (bras > 0) { S.epaules[0].rotation.set(-1.5 * bras, 0.1, 0.12); S.epaules[1].rotation.set(-1.42 * bras, -0.1, -0.12); S.coudes[0].rotation.set(-0.2 * bras, 0, 0); S.coudes[1].rotation.set(-0.3 * bras, 0, 0); }
    S.torse.rotation.x += 0.62 * pen + 0.7 * bas; S.tete.rotation.set(-0.12 * pen + 0.45 * bas, 0.3 * Math.sin(this.e * 0.8) * pen + (this.attente > 0 && this.etat === 'ronde' ? 0.7 * Math.sin(this.e * 0.8) : 0), 0.5 * pen * Math.sin(Math.min(1, this.e / 2) * 1.57)); if (bas > 0) { S.bassin.position.y = 0.95 - 0.42 * bas; S.hanches[0].rotation.x = -1.35 * bas; S.genoux[0].rotation.x = 1.45 * bas; S.hanches[1].rotation.x = -0.05 * bas; S.genoux[1].rotation.x = 1.45 * bas; }
    this.suivre();
  }
  private suivre() { this.s.groupe.position.copy(this.p); this.s.groupe.rotation.y = this.cap; this.habit.suivre(this.s); }
  /** Après avoir touché à la pose à la main. */
  rafraichir() { this.suivre(); }
}
