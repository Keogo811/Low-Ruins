// Personnages à l'ancienne : des pièces à facettes articulées, un visage peint.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { matiere } from './retro';

/** Tranche d'un volume : hauteur, demi-largeur, avant, arrière. */
type Anneau = [y: number, w: number, avant: number, arriere: number];
type P = [number, number, number];

/** Volume tendu entre des tranches. `plat` < 1 aplatit la face avant. */
export function volume(a: Anneau[], n = 7, plat = 1): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [];
  const pt = (k: number, i: number) => {
    const [y, w, zf, zb] = a[k], t = (i / n) * Math.PI * 2 + (n % 2 ? 0 : Math.PI / n), c = Math.cos(t), m = (zf + zb) / 2;
    const x = w * Math.sin(t), z = m + (c > 0 ? (zf - m) * c ** plat : (zb - m) * -c);
    return { p: [x, y, z], u: [c > 0.02 ? 0.5 + x / 0.17 : x < 0 ? 0.02 : 0.98, (y + 0.125) / 0.25] };
  };
  const tri = (...s: ReturnType<typeof pt>[]) => s.forEach((q) => { pos.push(...q.p); uv.push(...q.u); });
  for (let k = 0; k < a.length - 1; k++) for (let i = 0; i < n; i++) {
    const A = pt(k, i), B = pt(k, i + 1), C = pt(k + 1, i + 1), D = pt(k + 1, i);
    if (a[k + 1][0] > a[k][0]) tri(A, B, C, A, C, D); else tri(A, C, B, A, D, C);
  }
  for (const k of [0, a.length - 1]) {
    const [y, , zf, zb] = a[k], c = { p: [0, y, (zf + zb) / 2], u: [0.02, 0.98] };
    const haut = (k === 0) !== (a[1][0] > a[0][0]);
    for (let i = 0; i < n; i++) { const A = pt(k, i), B = pt(k, i + 1); A.u = B.u = c.u; if (haut) tri(c, A, B); else tri(c, B, A); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const membre = (l: number, r0: number, r1: number, renfle = 0, n = 6) => volume([[0, r0, r0, -r0], [-l * 0.35, r0 * (1 + renfle), r0 * (1 + renfle), -r0 * (1 + renfle)], [-l, r1, r1, -r1]], n);

/** Mèche de cheveux : une lame triangulaire qui se courbe et finit en pointe. */
function meche(a: P, b: P, c: P, w: number): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
  const dehors = A.clone().setY(A.y * 0.2).normalize(), pos: number[] = [];
  const coupe = (p: THREE.Vector3, d: THREE.Vector3, k: number) => {
    const s = new THREE.Vector3().crossVectors(d, dehors).normalize().multiplyScalar(w * k);
    return [p.clone().add(s), p.clone().addScaledVector(dehors, w * 0.7 * k), p.clone().sub(s)];
  };
  const s0 = coupe(A, B.clone().sub(A).normalize(), 1), s1 = coupe(B, C.clone().sub(A).normalize(), 0.85);
  const tri = (...v: THREE.Vector3[]) => v.forEach((q) => pos.push(q.x, q.y, q.z));
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri(s0[i], s0[j], s1[j], s0[i], s1[j], s1[i], s1[i], s1[j], C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2).map((_, i) => (i & 1 ? 0.98 : 0.02)), 2));
  g.computeVertexNormals(); return g;
}

export type Coiffure = 'heros' | 'soeur' | 'longs' | 'courts';

export function geoTete() {
  const crane = volume([[-0.12, 0.013, 0.086, 0.045], [-0.1, 0.036, 0.093, 0.01], [-0.062, 0.06, 0.093, -0.03], [-0.015, 0.073, 0.09, -0.075], [0.03, 0.078, 0.089, -0.098], [0.075, 0.075, 0.08, -0.1], [0.108, 0.057, 0.055, -0.08], [0.127, 0.026, 0.02, -0.04]], 12, 0.5);
  const nez = meche([0, -0.018, 0.088], [0, -0.04, 0.098], [0, -0.052, 0.09], 0.007);
  return mergeGeometries([crane, nez]);
}

export function geoCheveux(c: Coiffure) {
  const calotte = new THREE.SphereGeometry(1, 11, 5, 0, Math.PI * 2, 0, 1.75).toNonIndexed().scale(0.09, 0.105, 0.112).rotateX(-0.42).translate(0, 0.035, -0.014);
  calotte.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(calotte.attributes.position.count * 2).map((_, i) => (i & 1 ? 0.98 : 0.02)), 2));
  const l: THREE.BufferGeometry[] = [calotte];
  // frange
  const frange: [number, number, number][] = c === 'soeur' ? [[-0.055, -0.005, 0.02], [-0.03, 0.002, 0.021], [0, 0, 0.022], [0.03, 0.003, 0.021], [0.055, -0.004, 0.02]] : [[-0.06, -0.05, 0.02], [-0.036, -0.012, 0.022], [-0.008, -0.028, 0.02], [0.022, 0, 0.021], [0.05, -0.03, 0.021]];
  for (const [x, bas, w] of frange) l.push(meche([x * 0.7, 0.115, 0.045], [x * 1.05, 0.055, 0.1], [x * 1.3 + 0.008, bas, 0.103], w));
  // tempes
  const lt = c === 'soeur' ? -0.12 : c === 'longs' ? -0.24 : c === 'heros' ? -0.115 : -0.04;
  for (const s of [-1, 1]) { l.push(meche([s * 0.07, 0.07, 0.03], [s * 0.093, -0.01, 0.052], [s * 0.076, lt, 0.062], 0.02)); l.push(meche([s * 0.075, 0.07, -0.02], [s * 0.098, -0.03, -0.01], [s * 0.088, lt * 0.8, 0.004], 0.03)); }
  // nuque
  const long = { heros: -0.17, soeur: -0.13, longs: -0.42, courts: -0.08 }[c];
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.42, x = Math.sin(a), z = -Math.cos(a), k = 1 + 0.18 * ((i * 7) % 3);
    l.push(meche([x * 0.075, 0.06, z * 0.085], [x * 0.102, -0.05 + long * 0.2, z * 0.118], [x * 0.1, long * k, z * (c === 'heros' ? 0.15 : 0.11)], 0.036));
  }
  if (c === 'heros') { // épis
    l.push(meche([0.01, 0.13, 0.01], [0.04, 0.17, -0.02], [0.075, 0.175, -0.075], 0.018)); l.push(meche([-0.03, 0.125, -0.02], [-0.06, 0.155, -0.06], [-0.105, 0.14, -0.1], 0.02));
  }
  return mergeGeometries(l.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('normal'); return h; }));
}

/** Visage peint sur 128 pixels : grands yeux, presque pas de bouche. */
export function visage(o: { iris?: string; clos?: boolean; trait?: string; fissure?: boolean }) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const tr = o.trait ?? '#191a24'; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const s of [-1, 1]) {
    x.save(); x.translate(64 + s * 25, 72); x.scale(s, 1);
    x.strokeStyle = tr; x.fillStyle = tr;
    if (o.clos) {
      x.lineWidth = 3.4; x.beginPath(); x.moveTo(-13, 1); x.quadraticCurveTo(0, 10, 14, 0); x.stroke();
      x.lineWidth = 1.8; for (const k of [4, 9, 13]) { x.beginPath(); x.moveTo(k, 6 - k * 0.3); x.lineTo(k + 4, 10 - k * 0.3); x.stroke(); }
    } else {
      x.fillStyle = '#e9ecea'; x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(-3, -13, 13, -7); x.quadraticCurveTo(14, 5, 4, 11); x.quadraticCurveTo(-8, 11, -12, 0); x.fill();
      x.save(); x.clip();
      x.fillStyle = o.iris ?? '#8fa0a8'; x.beginPath(); x.ellipse(1, 0, 8, 12, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(10,14,26,.62)'; x.fillRect(-14, -14, 30, 11);
      x.fillStyle = '#0b0d14'; x.beginPath(); x.ellipse(1, 1, 3.4, 6, 0, 0, 7); x.fill();
      x.restore(); x.fillStyle = '#fff'; x.fillRect(-4 * s - 1, -6, 4, 4);
      x.lineWidth = 4.2; x.beginPath(); x.moveTo(-13, 1); x.quadraticCurveTo(-3, -14, 15, -7); x.stroke();
      x.lineWidth = 2.4; x.beginPath(); x.moveTo(13, -8); x.lineTo(19, -12); x.stroke();
      x.lineWidth = 1.3; x.beginPath(); x.moveTo(-5, 12); x.lineTo(5, 12); x.stroke();
    }
    x.lineWidth = 2.6; x.beginPath(); x.moveTo(-10, -19); x.quadraticCurveTo(3, -24, 15, -18); x.stroke();
    x.restore();
  }
  x.strokeStyle = tr; x.lineWidth = 1.6; x.beginPath(); x.moveTo(57, 107); x.quadraticCurveTo(64, 105.5, 71, 107); x.stroke();
  if (o.fissure) { x.lineWidth = 1.6; x.beginPath(); x.moveTo(94, 20); [[84, 38], [92, 50], [86, 64], [93, 84], [87, 98], [94, 112]].forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); x.beginPath(); x.moveTo(86, 64); x.lineTo(76, 56); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}

export interface Allure { v: number; phase: number; pose?: 'marche' | 'vise' | 'genou' | 'arme'; vent?: number }

export class Personnage {
  groupe = new THREE.Group();
  bassin = new THREE.Group(); torse = new THREE.Group(); tete = new THREE.Group();
  epaules: THREE.Group[] = []; coudes: THREE.Group[] = []; mains: THREE.Group[] = [];
  hanches: THREE.Group[] = []; genoux: THREE.Group[] = []; pieds: THREE.Group[] = [];
  private pans: { g: THREE.Group[]; a: number }[] = [];
  private echarpe: THREE.Group[] = [];
  private k: number;

  constructor(private type: 'heros' | 'soeur') {
    const H = type === 'heros';
    this.k = H ? 1 : 0.63;
    const peau = '#d9c3b4', noir = matiere('#23252e', { side: THREE.DoubleSide }), drap = matiere(H ? '#2c2e38' : '#cfcac0', { side: THREE.DoubleSide });
    const os = matiere('#c9c3b4'), cuir = matiere('#4b3a34'), rouge = matiere('#b3202c', { side: THREE.DoubleSide, emissive: '#35060a' });
    const mPeau = matiere(peau), bas = H ? matiere('#1b1c23') : matiere('#b9b3a8');
    const mettre = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.frustumCulled = false; p.add(o); return o; };
    const noeud = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

    this.groupe.scale.setScalar(this.k); this.groupe.add(this.bassin); this.bassin.position.y = 0.95;
    mettre(this.bassin, volume([[-0.08, 0.125, 0.09, -0.1], [0.02, 0.13, 0.092, -0.1], [0.12, 0.102, 0.078, -0.082]], 8), bas);
    this.torse.position.y = 0.1; this.bassin.add(this.torse);
    mettre(this.torse, volume([[0, 0.1, 0.078, -0.082], [0.14, 0.122, 0.094, -0.09], [0.28, 0.155, 0.1, -0.1], [0.38, 0.165, 0.078, -0.095], [0.425, 0.07, 0.05, -0.065]], 8), H ? noir : drap);
    if (H) {
      // plastron clair, ceinture, sangle, haut col ouvert
      mettre(this.torse, volume([[0.1, 0.03, 0.105, 0.05], [0.27, 0.052, 0.112, 0.05], [0.4, 0.05, 0.085, 0.02]], 6), os);
      mettre(this.torse, volume([[-0.02, 0.112, 0.09, -0.094], [0.03, 0.112, 0.09, -0.094]], 8), cuir);
      mettre(this.torse, new THREE.BoxGeometry(0.035, 0.035, 0.012), os, 0.02, 0.005, 0.092);
      const sangle = mettre(this.torse, new THREE.BoxGeometry(0.032, 0.42, 0.225), cuir, 0, 0.21, 0.002); sangle.rotation.z = 0.62; sangle.scale.set(1, 1, 0.98);
      for (const s of [-1, 1]) { const c = mettre(this.torse, new THREE.BoxGeometry(0.085, 0.12, 0.016), noir, s * 0.062, 0.455, 0.035); c.rotation.set(0.12, s * 0.75, s * -0.22); }
      mettre(this.torse, volume([[0.4, 0.085, 0.02, -0.09], [0.52, 0.1, 0.0, -0.112]], 7), noir);
      // demi-cape sur l'épaule gauche
      const cape = noeud(this.torse, 0.15, 0.4, 0); mettre(cape, volume([[0.02, 0.05, 0.075, -0.1], [-0.12, 0.09, 0.12, -0.14], [-0.3, 0.1, 0.12, -0.18]], 6), drap, 0.015, 0, 0);
    }
    const cou = noeud(this.torse, 0, 0.42, -0.005); mettre(cou, membre(-0.09, 0.042, 0.04), mPeau);
    this.tete.position.set(0, 0.2, 0.015); cou.add(this.tete); if (!H) this.tete.scale.setScalar(1.28);
    mettre(this.tete, geoTete(), matiere(peau, { map: visage({ iris: H ? '#a9b7bd' : '#7a6a58' }) }));
    mettre(this.tete, geoCheveux(H ? 'heros' : 'soeur'), matiere(H ? '#5a606e' : '#2b2a33', { side: THREE.DoubleSide }));
    if (H) mettre(this.tete, meche([0.045, 0.118, 0.05], [0.088, 0.05, 0.088], [0.094, -0.09, 0.076], 0.012), matiere('#d5d8da', { side: THREE.DoubleSide }));
    if (!H) for (const s of [-1, 1]) { const r = mettre(this.tete, meche([0, 0, 0], [s * 0.05, 0.03, 0], [s * 0.09, -0.02, 0], 0.03), rouge, 0.05, 0.11, -0.06); r.rotation.y = 0.5; }

    for (const [i, s] of [[0, -1], [1, 1]]) {
      const e = noeud(this.torse, s * 0.168, 0.37, -0.005), c = noeud(e, 0, -0.27, 0), m = noeud(c, 0, -0.245, 0);
      mettre(e, membre(0.28, 0.052, 0.04, 0.12), H ? noir : mPeau); if (!H) mettre(e, membre(0.09, 0.07, 0.075), drap);
      mettre(c, membre(0.25, 0.041, 0.029, 0.1), H ? (s > 0 ? os : noir) : mPeau); // avant-bras gauche bandé
      if (H) { mettre(c, membre(0.06, 0.05, 0.053), noir, 0, 0, 0); mettre(m, membre(0.02, 0.034, 0.034), s < 0 ? rouge : cuir, 0, 0.03, 0); }
      mettre(m, volume([[0.01, 0.02, 0.028, -0.026], [-0.05, 0.02, 0.04, -0.03], [-0.11, 0.013, 0.03, -0.012]], 6), H ? noir : mPeau);
      this.epaules.push(e); this.coudes.push(c); this.mains.push(m);

      const h = noeud(this.bassin, s * 0.08, -0.04, 0), g = noeud(h, 0, -0.43, 0), p = noeud(g, 0, -0.42, 0);
      mettre(h, membre(0.44, 0.082, 0.054, 0.05, 7), bas);
      mettre(g, membre(0.4, 0.056, 0.036, 0.14, 7), H ? cuir : mPeau);
      if (H) { mettre(g, membre(0.05, 0.066, 0.064), noir, 0, 0.02, 0); for (const y of [-0.14, -0.27]) mettre(g, membre(0.022, 0.066 + y * 0.05, 0.066 + y * 0.05), noir, 0, y, 0); }
      mettre(p, volume([[0.05, 0.04, 0.045, -0.045], [-0.01, 0.044, 0.12, -0.055], [-0.055, 0.046, 0.175, -0.06]], 7), H ? noir : cuir);
      this.hanches.push(h); this.genoux.push(g); this.pieds.push(p);
    }
    // pans du manteau (ou de la robe) : chaînes de trois morceaux
    const n = H ? 7 : 9, L = H ? 0.23 : 0.17;
    for (let i = 0; i < n; i++) {
      const a = H ? Math.PI * (0.32 + (1.36 * i) / (n - 1)) : (i / n) * Math.PI * 2, ch: THREE.Group[] = [];
      let pere: THREE.Object3D = noeud(this.bassin, Math.sin(a) * 0.118, 0.1, Math.cos(a) * 0.092); pere.rotation.y = a;
      for (let k = 0; k < 3; k++) {
        const g = noeud(pere, 0, k ? -L : 0, 0), w0 = (H ? 0.052 : 0.045) + k * 0.02, w1 = w0 + 0.02, coupe = H && k === 2 ? 0.05 * ((i * 5) % 3) : 0;
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-w0, 0, 0, -w1, -L, 0, w1, -L + coupe, 0, -w0, 0, 0, w1, -L + coupe, 0, w0, 0, 0], 3)); q.computeVertexNormals();
        mettre(g, q, drap); ch.push(g); pere = g;
      }
      this.pans.push({ g: ch, a });
    }
    if (H) { // longue écharpe
      let pere: THREE.Object3D = noeud(this.torse, 0.03, 0.43, -0.1);
      mettre(this.torse, volume([[0.4, 0.075, 0.07, -0.085], [0.465, 0.082, 0.078, -0.092]], 8), rouge);
      for (let k = 0; k < 7; k++) { const g = noeud(pere, 0, k ? -0.13 : 0, 0); mettre(g, new THREE.PlaneGeometry(0.1 - k * 0.006, 0.135).translate(0, -0.065, 0), rouge); this.echarpe.push(g); pere = g; }
    }
  }

  animer(t: number, a: Allure) {
    const v = Math.min(1.6, a.v / 3.5), p = a.phase * Math.PI, vent = a.vent ?? 1, pose = a.pose ?? 'marche';
    const s = Math.sin(p), c = Math.cos(p);
    this.bassin.position.y = 0.95 - Math.abs(s) * 0.02 * v + Math.sin(t * 1.6) * 0.003; this.bassin.rotation.set(0.05 * v, s * 0.1 * v, c * 0.035 * v);
    this.torse.rotation.set(0.07 * v + Math.sin(t * 1.6) * 0.012, -s * 0.2 * v, -c * 0.03 * v); this.tete.rotation.set(-0.05 * v, s * 0.08 * v, 0);
    for (const [i, d] of [[0, 1], [1, -1]]) {
      const b = s * d, m = Math.max(0, c * d);
      this.hanches[i].rotation.set(-b * 0.58 * v - m * 0.22 * v, 0, d * -0.02); this.genoux[i].rotation.x = 0.06 + (m * 0.95 + Math.max(0, -b) * 0.25) * v; this.pieds[i].rotation.x = b * 0.25 * v - m * 0.1;
      this.epaules[i].rotation.set(b * 0.42 * v + 0.03, 0, d * -0.1); this.coudes[i].rotation.set(-0.22 - Math.max(0, -b) * 0.4 * v, 0, 0);
    }
    if (pose === 'vise' || pose === 'arme') {
      const k = pose === 'vise' ? 1 : 0.42;
      this.epaules[0].rotation.set(-1.5 * k, 0.12, 0.1); this.coudes[0].rotation.set(pose === 'vise' ? -0.05 : -1.25, 0, 0);
    }
    if (pose === 'genou') {
      this.bassin.position.y = 0.5; this.bassin.rotation.set(0.1, 0, 0); this.torse.rotation.set(0.32 + Math.sin(t * 1.4) * 0.02, 0, 0); this.tete.rotation.set(0.34, 0, 0);
      this.hanches[0].rotation.set(-1.5, 0, 0); this.genoux[0].rotation.x = 1.5; this.hanches[1].rotation.set(-0.1, 0, 0); this.genoux[1].rotation.x = 1.62; this.pieds[1].rotation.x = 0.9; this.pieds[0].rotation.x = 0;
      for (const [i, d] of [[0, 1], [1, -1]]) { this.epaules[i].rotation.set(-0.85, 0, d * 0.12); this.coudes[i].rotation.set(-1.05, 0, d * 0.3); }
    }
    for (const [i, q] of this.pans.entries()) {
      const av = Math.cos(q.a), jambe = Math.max(0, (Math.sin(q.a) < 0 ? -s : s) * av) * 0.6 * v;
      const base = pose === 'genou' ? 0.5 : 0.1 + (av < 0 ? 0.2 * v : 0);
      q.g.forEach((g, k) => { g.rotation.x = -(base * (k ? 0.45 : 1) + (k ? 0 : jambe)) - Math.sin(t * 3.1 + i * 0.8 - k * 0.9) * (0.05 + 0.05 * k) * (vent + v * 0.5); });
    }
    this.echarpe.forEach((g, k) => { g.rotation.set((k ? 0.03 : 0.55 + 0.25 * v) + Math.sin(t * 4.2 - k * 0.8) * 0.13 * (0.5 + vent * 0.5), 0, Math.sin(t * 2.7 - k * 0.6) * 0.12); });
  }

  /** Vue à la première personne : on ne garde que ce qu'on voit de soi. */
  corpsSeul() { this.torse.visible = false; this.bassin.children[0].visible = false;  return this; }
}
