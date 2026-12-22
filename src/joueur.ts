// Déplacements à la première personne, collisions et arme.
import * as THREE from 'three';
import { hauteur, DEPART, type Obstacle } from './monde';
import { sculpterMain } from './sculpture';

const YEUX = 1.62, RAYON = 0.32, MARCHE = 0.6;

export class Joueur {
  /** Position des pieds. */
  p = DEPART.clone();
  lacet = 0; tangage = 0.02;
  touches = new Set<string>();
  arme = new THREE.Group();
  balles = 6; recharge = 0;
  private v = new THREE.Vector3();
  private auSol = true;
  private pas = 0; private recul = 0; private cadence = 0; private baisse = 1;
  private eclair: THREE.PointLight;
  private barillet!: THREE.Object3D;
  surPas: (course: boolean) => void = () => {};

  constructor(private cam: THREE.PerspectiveCamera, private obstacles: Obstacle[]) {
    const acier = new THREE.MeshLambertMaterial({ color: '#3d454d', flatShading: true });
    const bois = new THREE.MeshLambertMaterial({ color: '#4a3a30', flatShading: true });
    const peau = new THREE.MeshLambertMaterial({ color: '#8d7b70' });
    const tissu = new THREE.MeshLambertMaterial({ color: '#3a3f45', flatShading: true });
    const a = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; this.arme.add(o); return o; };
    a(new THREE.CylinderGeometry(0.0115, 0.013, 0.2, 8), acier, 0, 0.062, -0.17, Math.PI / 2);
    a(new THREE.BoxGeometry(0.012, 0.014, 0.17), acier, 0, 0.041, -0.155);
    a(new THREE.BoxGeometry(0.024, 0.052, 0.1), acier, 0, 0.05, -0.03);
    this.barillet = a(new THREE.CylinderGeometry(0.024, 0.024, 0.052, 6), acier, 0, 0.049, -0.035, Math.PI / 2);
    a(new THREE.BoxGeometry(0.005, 0.014, 0.012), acier, 0, 0.08, -0.262);
    a(new THREE.BoxGeometry(0.008, 0.026, 0.012), acier, 0, 0.086, 0.022, -0.5);
    a(new THREE.BoxGeometry(0.024, 0.105, 0.036), bois, 0, -0.022, 0.018, 0.28);
    a(sculpterMain(), peau, 0, 0, 0);
    // manche usée et bandage
    a(new THREE.CylinderGeometry(0.056, 0.074, 0.34, 9), tissu, 0.02, -0.148, 0.37, Math.PI / 2 - 0.3);
    a(new THREE.TorusGeometry(0.043, 0.008, 5, 10), new THREE.MeshLambertMaterial({ color: '#9b9a92', flatShading: true }), 0.014, -0.075, 0.15, 0.3);
    this.eclair = new THREE.PointLight('#ffd9a0', 0, 16, 1.6); this.eclair.position.set(0, 0.06, -0.4); this.arme.add(this.eclair);
    this.arme.traverse((o) => { o.frustumCulled = false; });
    cam.add(this.arme);
    cam.rotation.order = 'YXZ';
  }

  replacer(z: number) { this.p.set(0, hauteur(0, z), z); this.v.set(0, 0, 0); this.lacet = 0; this.tangage = 0.02; this.balles = 6; this.recharge = 0; }

  tourner(dx: number, dy: number, s: number) {
    this.lacet -= dx * s; this.tangage = Math.max(-1.5, Math.min(1.5, this.tangage - dy * s));
  }

  /** Renvoie vrai si le coup part. */
  tirer() {
    if (this.recharge > 0 || this.cadence > 0) return false;
    if (this.balles <= 0) { this.recharger(); return false; }
    this.balles--; this.cadence = 0.3; this.recul = 1; this.eclair.intensity = 26;
    return true;
  }
  recharger() { if (this.recharge > 0 || this.balles === 6) return false; this.recharge = 1.45; return true; }

  avancer(dt: number, t: number, libre: boolean) {
    const k = (c: string) => libre && this.touches.has(c) ? 1 : 0;
    const ax = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), az = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp');
    const n = Math.hypot(ax, az) || 1, course = !!k('ShiftLeft') && az < 0, vit = course ? 6.3 : 3.5;
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    const vx = ((ax * c + az * s) / n) * vit, vz = ((-ax * s + az * c) / n) * vit;
    const acc = 1 - Math.exp(-dt * (this.auSol ? 11 : 2.2));
    this.v.x += (vx - this.v.x) * acc; this.v.z += (vz - this.v.z) * acc;
    if (k('Space') && this.auSol) { this.v.y = 5; this.auSol = false; }
    this.v.y -= 13.5 * dt;
    this.p.addScaledVector(this.v, dt);

    // limites de la zone, puis obstacles
    this.p.x = Math.max(-42, Math.min(42, this.p.x)); this.p.z = Math.max(-168, Math.min(122, this.p.z));
    let sol = hauteur(this.p.x, this.p.z);
    for (const o of this.obstacles) {
      const dx = this.p.x - o.x, dz = this.p.z - o.z;
      if (Math.abs(dx) > 12 || Math.abs(dz) > 12 || o.bas > this.p.y + 1.8) continue;
      const dessus = this.p.y > o.haut - MARCHE;
      if (o.r !== undefined) {
        const d = Math.hypot(dx, dz), R = o.r + RAYON;
        if (d >= R) continue;
        if (dessus) { sol = Math.max(sol, o.haut); continue; }
        const f = d > 1e-4 ? R / d : 0; this.p.x = o.x + (f ? dx * f : R); this.p.z = o.z + dz * f;
      } else {
        const cl = Math.cos(o.lacet!), sl = Math.sin(o.lacet!);
        let lx = dx * cl - dz * sl, lz = dx * sl + dz * cl;
        const ex = o.dx! + RAYON - Math.abs(lx), ez = o.dz! + RAYON - Math.abs(lz);
        if (ex <= 0 || ez <= 0) continue;
        if (dessus) { sol = Math.max(sol, o.haut); continue; }
        if (ex < ez) lx += Math.sign(lx || 1) * ex; else lz += Math.sign(lz || 1) * ez;
        this.p.x = o.x + lx * cl + lz * sl; this.p.z = o.z - lx * sl + lz * cl;
      }
    }
    if (this.p.y <= sol) { this.p.y = this.auSol ? Math.min(sol, this.p.y + dt * 5 + Math.max(0, sol - this.p.y - MARCHE)) : sol; this.v.y = 0; this.auSol = true; }
    else if (this.auSol && this.v.y <= 0 && this.p.y - sol < 0.35) { this.p.y = sol; this.v.y = 0; }
    else if (this.p.y - sol > 0.05) this.auSol = false;

    // tête et arme
    const vh = Math.hypot(this.v.x, this.v.z);
    if (this.auSol && vh > 0.5) {
      const av = Math.floor(this.pas); this.pas += vh * dt * (course ? 0.43 : 0.6);
      if (Math.floor(this.pas) > av) this.surPas(course);
    }
    const f = Math.min(1, vh / 3.5), b = Math.sin(this.pas * Math.PI * 2), b2 = Math.sin(this.pas * Math.PI);
    this.cam.position.set(this.p.x, this.p.y + YEUX + b * 0.028 * f + Math.sin(t * 1.3) * 0.006, this.p.z);
    this.cam.rotation.set(this.tangage + this.recul * 0.02, this.lacet, b2 * 0.004 * f);
    this.cadence -= dt; this.recul *= Math.exp(-dt * 9); this.eclair.intensity *= Math.exp(-dt * 34);
    if (this.recharge > 0) { this.recharge -= dt; this.barillet.rotation.y += dt * 9; if (this.recharge <= 0) this.balles = 6; }
    const cache = this.recharge > 0 ? Math.sin(Math.min(1, (1.45 - this.recharge) / 1.45) * Math.PI) : 0;
    this.baisse += ((libre ? 0 : 1) - this.baisse) * Math.min(1, dt * 3);
    this.arme.position.set(0.165 + b2 * 0.009 * f, -0.175 - cache * 0.13 - this.baisse * 0.35 + Math.abs(b2) * 0.008 * f, -0.43 + this.recul * 0.07);
    this.arme.rotation.set(this.recul * 0.32 - cache * 0.75 - (course ? 0.22 : 0), 0.045 + cache * 0.3 + (course ? 0.25 : 0), 0);
  }
}
