// Les ombres : silhouettes noires, rapides, au mouvement haché,
// dont l'ombre au sol est un gribouillage d'enfant.
import * as THREE from 'three';
import { hauteur, SEUIL_NEF } from './monde';
import { DIR_OEIL } from './ciel';

const MAX = 60;
const VARIANTES = 6; // dessins alternés, pour que le trait « tremble »
const MEMBRES = 11;

/** Un trait de crayon en zigzag qui remplit une silhouette humaine (hauteur 1, axe y). */
function gribouillis(graine: number): THREE.BufferGeometry {
  const r = (k: number) => { const s = Math.sin(graine * 91.7 + k * 37.3) * 43758.5; return s - Math.floor(s); };
  const pts: [number, number][] = [];
  const largeur = (y: number) => y > 0.84 ? 0.085 : y > 0.78 ? 0.04 : y > 0.45 ? 0.15 + (y > 0.68 ? 0.05 : 0) : 0.13;
  const n = 34;
  for (let i = 0; i <= n; i++) { const y = i / n; pts.push([(i & 1 ? 1 : -1) * largeur(y) * (0.75 + r(i) * 0.65), y + (r(i + 50) - 0.5) * 0.05]); }
  const bras: [number, number][][] = [-1, 1].map((s) => {
    const b: [number, number][] = [];
    for (let i = 0; i < 9; i++) b.push([s * (0.15 + i * 0.035) + (r(i + s * 9) - 0.5) * 0.05, 0.74 - i * 0.045 * (s > 0 ? 1 : -0.4) + (i & 1 ? 0.045 : -0.045)]);
    return b;
  });
  const pos: number[] = [];
  const trait = (l: [number, number][], e: number) => {
    for (let i = 0; i < l.length - 1; i++) {
      const [ax, ay] = l[i], [bx, by] = l[i + 1], d = Math.hypot(bx - ax, by - ay) || 1;
      const w = e * (0.6 + r(i + 200) * 0.9), nx = (-(by - ay) / d) * w, ny = ((bx - ax) / d) * w;
      pos.push(ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0, bx + nx, by + ny, 0, ax - nx, ay - ny, 0, bx - nx, by - ny, 0);
    }
  };
  trait(pts, 0.011); bras.forEach((b) => trait(b, 0.01));
  // un second passage, plus lâche, comme un enfant qui repasse
  trait(pts.filter((_, i) => i % 3 === 0).map(([x, y]) => [x * 1.35, y]), 0.007);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

interface Ombre {
  vivante: boolean; mort: number; p: THREE.Vector3; cap: number; v: number;
  chrono: number; phase: number; graine: number; taille: number; recul: number;
}

export class Ombres {
  groupe = new THREE.Group();
  liste: Ombre[] = [];
  private membres: THREE.InstancedMesh;
  private tetes: THREE.InstancedMesh;
  private yeux: THREE.InstancedMesh;
  private sol: THREE.InstancedMesh[] = [];
  private aura: THREE.InstancedMesh[] = [];
  private angleOmbre = Math.atan2(-DIR_OEIL.x, -DIR_OEIL.z);

  constructor() {
    const noir = new THREE.MeshBasicMaterial({ color: '#030406', fog: true });
    const g = new THREE.CylinderGeometry(0.6, 1, 1, 6, 1).translate(0, 0.5, 0);
    this.membres = new THREE.InstancedMesh(g, noir, MAX * MEMBRES);
    this.tetes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), noir, MAX);
    this.yeux = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 5), new THREE.MeshBasicMaterial({ color: '#dfe6e6' }), MAX * 2);
    const encre = new THREE.MeshBasicMaterial({ color: '#020305', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const halo = new THREE.MeshBasicMaterial({ color: '#030406', side: THREE.DoubleSide });
    for (let i = 0; i < VARIANTES; i++) {
      const f = gribouillis(i + 1);
      this.sol.push(new THREE.InstancedMesh(f, encre, MAX));
      this.aura.push(new THREE.InstancedMesh(f, halo, MAX));
    }
    for (const m of [this.membres, this.tetes, this.yeux, ...this.sol, ...this.aura]) { m.frustumCulled = false; m.count = 0; this.groupe.add(m); }
  }

  get vivantes() { return this.liste.filter((o) => o.vivante).length; }

  naitre(x: number, z: number) {
    if (this.liste.length >= MAX) this.liste = this.liste.filter((o) => o.vivante || o.mort < 1);
    if (this.liste.length >= MAX) return;
    this.liste.push({ vivante: true, mort: 0, p: new THREE.Vector3(x, hauteur(x, z), z), cap: 0, v: 0, chrono: Math.random() * 0.6, phase: Math.random() * 9, graine: Math.random() * 100, taille: 1.65 + Math.random() * 0.45, recul: 0 });
  }

  vider() { this.liste = []; }

  /** Renvoie le nombre de coups portés au joueur. */
  avancer(dt: number, t: number, j: THREE.Vector3): number {
    let coups = 0;
    const abri = j.z < SEUIL_NEF;
    for (const o of this.liste) {
      if (!o.vivante) { o.mort += dt * 1.9; continue; }
      const dx = j.x - o.p.x, dz = j.z - o.p.z, d = Math.hypot(dx, dz);
      const vers = Math.atan2(dx, dz);
      o.chrono -= dt; o.recul -= dt;
      if (o.chrono < 0) {
        const h = Math.random();
        if (h < 0.17 && d > 3) { o.v = 0; o.chrono = 0.15 + Math.random() * 0.45; }               // se fige
        else if (h < 0.27 && d > 7) {                                                              // saute d'un cran
          o.p.x += Math.cos(vers) * (Math.random() - 0.5) * 5; o.p.z -= Math.sin(vers) * (Math.random() - 0.5) * 5; o.chrono = 0.05;
        } else { o.cap = vers + (Math.random() - 0.5) * (d > 5 ? 2.3 : 0.7); o.v = 6 + Math.random() * 5.5; o.chrono = 0.1 + Math.random() * 0.33; }
      }
      const fuite = o.recul > 0 || abri;
      const cap = fuite ? vers + Math.PI : o.cap, v = fuite ? 9 : o.v;
      o.p.x += Math.sin(cap) * v * dt; o.p.z += Math.cos(cap) * v * dt;
      o.p.y = hauteur(o.p.x, o.p.z); o.phase += v * dt * 1.5;
      if (abri && d > 45) { o.vivante = false; o.mort = 1; }
      if (!fuite && d < 1.15 && Math.abs(j.y - o.p.y) < 2) { coups++; o.recul = 0.75; }
    }
    this.liste = this.liste.filter((o) => o.mort < 1);
    this.dessiner(t, j);
    return coups;
  }

  /** Ombre la plus proche sur la trajectoire, ou null. */
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) {
    let mieux: Ombre | null = null, dist = max;
    const c = new THREE.Vector3(), rayon = new THREE.Ray(o, d), a = new THREE.Vector3(), b = new THREE.Vector3(), surRayon = new THREE.Vector3();
    for (const e of this.liste) {
      if (!e.vivante) continue;
      a.copy(e.p).y += 0.2; b.copy(e.p).y += e.taille;
      if (rayon.distanceSqToSegment(a, b, surRayon, c) > 0.42 * 0.42) continue;
      const l = surRayon.distanceTo(o);
      if (l < dist) { dist = l; mieux = e; }
    }
    return mieux ? { ombre: mieux as Ombre, dist } : null;
  }

  tuer(o: { vivante: boolean; mort: number }) { o.vivante = false; o.mort = 0.001; }

  private dessiner(t: number, cam: THREE.Vector3) {
    const image = Math.floor(t * 9); // cadence de dessin animé, volontairement basse
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), H = new THREE.Vector3(0, 1, 0);
    const base = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vd = new THREE.Vector3();
    let nm = 0, nt = 0, ny = 0;
    const ns = new Array(VARIANTES).fill(0), na = new Array(VARIANTES).fill(0);
    for (const o of this.liste) {
      const h = (k: number) => { const s = Math.sin(o.graine + k * 12.98 + image * 78.23) * 43758.5; return s - Math.floor(s) - 0.5; };
      const e = o.taille / 1.8, f = 1 - o.mort;
      const cap = o.v > 0.1 ? o.cap : Math.atan2(cam.x - o.p.x, cam.z - o.p.z);
      base.compose(o.p, Q.setFromEuler(new THREE.Euler(o.v > 0 ? 0.32 : 0.05, cap + h(1) * 0.25, h(2) * 0.16, 'YXZ')), S.set(e, e * (o.mort ? f * f : 1), e));
      const ph = Math.floor(o.phase * 3) / 3, c = o.v > 0.1 ? 1 : 0.15;
      const mb = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) => {
        va.set(ax, ay, az).applyMatrix4(base); vb.set(bx, by, bz).applyMatrix4(base); vd.subVectors(vb, va);
        const l = vd.length() || 1e-3;
        M.compose(va, Q.setFromUnitVectors(H, vd.multiplyScalar(1 / l)), S.set(r * f, l, r * f));
        this.membres.setMatrixAt(nm++, M);
      };
      const j = 0.09;
      mb(0, 0.92, 0, h(3) * j, 1.45, 0.02, 0.1); mb(0, 0.9, 0, 0, 1.2, 0, 0.12); mb(h(3) * j, 1.42, 0, h(4) * j, 1.62, 0.04, 0.05);
      for (const s of [-1, 1]) {
        const a = Math.sin(ph * 2 + (s > 0 ? 0 : Math.PI)) * c, b = Math.max(0, Math.cos(ph * 2 + (s > 0 ? 0 : Math.PI))) * c;
        const gx = s * 0.12 + h(5 + s) * j, gy = 0.5 + b * 0.12, gz = a * 0.36;
        mb(s * 0.08, 0.93, 0, gx, gy, gz, 0.075); mb(gx, gy, gz, s * 0.12, 0.02 + b * 0.3, a * 0.5 - b * 0.28, 0.055);
        const cx = s * 0.34 + h(8 + s) * 0.2, cy = 1.16 + h(10 + s) * 0.25, cz = -a * 0.3;
        // bras trop longs
        mb(s * 0.14, 1.42, 0, cx, cy, cz, 0.05); mb(cx, cy, cz, s * 0.36 + h(12 + s) * 0.3, 0.72 + h(14 + s) * 0.35, cz + 0.36, 0.04);
      }
      va.set(h(4) * j, 1.72, 0.06).applyMatrix4(base);
      const r = 0.13 * e * f;
      M.compose(va, Q.setFromEuler(new THREE.Euler(h(6) * 0.6, cap, h(7) * 0.9)), S.set(r * 0.88, r * 1.22, r));
      this.tetes.setMatrixAt(nt++, M);
      // tout ce qui suit fait face au joueur
      const face = Math.atan2(cam.x - o.p.x, cam.z - o.p.z);
      Q.setFromAxisAngle(H, face);
      if (o.vivante) for (const s of [-1, 1]) {
        vd.set(s * 0.045 * e, 0.012, 0.165 * e).applyQuaternion(Q).add(va);
        M.compose(vd, Q, S.set(0.017 * e, 0.013 * e * (1 + h(20 + s)), 1)); this.yeux.setMatrixAt(ny++, M);
      }
      const v1 = (image + Math.floor(o.graine)) % VARIANTES, v2 = (v1 + 3) % VARIANTES;
      M.compose(o.p, Q, S.set(1.25 * e * (1 + o.mort * 1.6), o.taille * 1.03 * (o.mort ? f : 1), 1));
      this.aura[v2].setMatrixAt(na[v2]++, M);
      // l'ombre au sol, étirée à l'opposé de l'œil
      const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, this.angleOmbre + Math.PI + h(30) * 0.1, 'YXZ'));
      va.copy(o.p).y += 0.09;
      M.compose(va, qs, S.set(2.3 * e * f, o.taille * 1.9 * f, 1));
      this.sol[v1].setMatrixAt(ns[v1]++, M);
    }
    const fin = (m: THREE.InstancedMesh, n: number) => { m.count = n; m.instanceMatrix.needsUpdate = true; };
    fin(this.membres, nm); fin(this.tetes, nt); fin(this.yeux, ny);
    this.sol.forEach((m, i) => fin(m, ns[i])); this.aura.forEach((m, i) => fin(m, na[i]));
  }
}
