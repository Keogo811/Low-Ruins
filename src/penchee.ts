// La Penchée : une femme trop grande, au cou cassé. Elle n'avance que si on ne la regarde pas.
import * as THREE from 'three';
import { hauteur } from './monde';
import { matiere } from './retro';
import { volume, meche, geoCrane, type P } from './perso';

/** Visage taché, orbites noyées d'encre, sourire trop fin. `ouverte` : la bouche se déchire. */
function visagePenchee(ouverte: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  let g = 7; const r = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  const tache = (a: number, b: number, l: number, h: number, n: number) => { x.fillStyle = '#07090b'; for (let i = 0; i < n; i++) { const t = r() * 6.283, d = Math.sqrt(r()); x.fillRect(Math.round(a + Math.cos(t) * d * l), Math.round(b + Math.sin(t) * d * h), 1 + Math.floor(r() * 4), 1 + Math.floor(r() * 5)); } };
  tache(39, 66, 15, 13, 230); tache(90, 68, 13, 11, 190); tache(66, 88, 5, 4, 26); tache(30, 100, 12, 20, 40); tache(100, 34, 18, 12, 40);
  for (let i = 0; i < 7; i++) { const a = 32 + r() * 66; x.fillStyle = '#0a0c0e'; x.fillRect(Math.round(a), 70, 1, 18 + r() * 30); } // coulures
  x.fillStyle = '#f4f7f4'; for (const [a, b] of [[41, 66], [88, 68]]) { x.beginPath(); x.arc(a, b, ouverte ? 4 : 2.3, 0, 7); x.fill(); }
  x.strokeStyle = x.fillStyle = '#07080a'; x.lineCap = 'round';
  if (ouverte) { x.beginPath(); x.moveTo(22, 88); x.quadraticCurveTo(64, 104, 108, 84); x.quadraticCurveTo(92, 126, 62, 126); x.quadraticCurveTo(34, 124, 22, 88); x.fill(); x.fillStyle = '#d9d8cc'; for (let i = 0; i < 15; i++) { const u = i / 14, a = 27 + u * 76, y = 92 + Math.sin(u * 3.14) * 8; x.fillRect(a, y, 4, 7 + r() * 4); if (i > 1 && i < 13) x.fillRect(a, 117 + Math.sin(u * 3.14) * 5 - 6, 4, 6 + r() * 3); } }
  else { x.lineWidth = 3; x.beginPath(); x.moveTo(30, 92); x.quadraticCurveTo(62, 112, 98, 89); x.stroke(); x.lineWidth = 1.4; for (let i = 0; i < 9; i++) { const u = (i + 1) / 10, a = 30 + u * 68, y = 92 + Math.sin(u * 3.14) * 9; x.beginPath(); x.moveTo(a, y - 3); x.lineTo(a, y + 3); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}

type Etat = 'absente' | 'guette' | 'cherche' | 'saisit' | 'fuit' | 'meurt';
export interface EvPenchee { craque(p: THREE.Vector3): void; glisse(p: THREE.Vector3): void; saisie(): void; fin(p: THREE.Vector3): void; touchee(p: THREE.Vector3): void }

export class Penchee {
  groupe = new THREE.Group(); etat: Etat = 'absente'; pv = 12;
  p = this.groupe.position; tete = new THREE.Group();
  ev: EvPenchee = { craque() {}, glisse() {}, saisie() {}, fin() {}, touchee() {} };
  /** Vrai quand elle est en pleine lumière du regard. */
  vue = false;
  private cou = new THREE.Group(); private crin = new THREE.Group(); private torse = new THREE.Group(); private bras: THREE.Group[] = []; private avant: THREE.Group[] = []; private jambes: THREE.Group[] = [];
  private mVisage: THREE.MeshLambertMaterial; private calme: THREE.Texture; private ouverte: THREE.Texture;
  private s = 0; private incl = 1.45; private phase = 0; private patience = 0; private regardee = 0; private recul = 0; private derniere = new THREE.Vector3();

  constructor() {
    const D = { side: THREE.DoubleSide } as const, noir = matiere('#08090b', D), peau = matiere('#8f9791', { emissive: '#171b1a' }), cheveu = matiere('#050607', D);
    const m = (p: THREE.Object3D, g: THREE.BufferGeometry, k: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, k); o.position.set(x, y, z); o.castShadow = true; o.frustumCulled = false; p.add(o); return o; };
    const n = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    this.torse = n(this.groupe, 0, 1.28, 0);
    // tunique droite, noire, trop large, puis jambes blanches
    m(this.torse, volume([[-0.42, 0.25, 0.15, -0.16], [-0.1, 0.2, 0.13, -0.14], [0.25, 0.235, 0.14, -0.15], [0.55, 0.265, 0.12, -0.14], [0.66, 0.1, 0.07, -0.09]], 9), noir);
    for (const s of [-1, 1]) {
      const j = n(this.groupe, s * 0.11, 0.98, 0); m(j, volume([[0, 0.072, 0.072, -0.072], [-0.48, 0.05, 0.052, -0.052], [-0.94, 0.036, 0.036, -0.036]], 7), peau); m(j, volume([[-0.92, 0.035, 0.05, -0.05], [-0.98, 0.045, 0.16, -0.05]], 6), peau); this.jambes.push(j);
      const b = n(this.torse, s * 0.28, 0.54, 0); m(b, volume([[0.04, 0.05, 0.07, -0.07], [-0.1, 0.085, 0.09, -0.09], [-0.32, 0.1, 0.1, -0.1]], 7), noir); m(b, volume([[-0.2, 0.042, 0.042, -0.042], [-0.6, 0.032, 0.032, -0.032]], 6), peau); this.bras.push(b);
      const a = n(b, 0, -0.6, 0); m(a, volume([[0, 0.034, 0.034, -0.034], [-0.62, 0.021, 0.021, -0.021]], 6), peau); for (let i = 0; i < 4; i++) { const d = m(a, volume([[0, 0.011, 0.011, -0.011], [-0.13, 0.009, 0.009, -0.009], [-0.3, 0.003, 0.003, -0.003]], 4), peau, (i - 1.5) * 0.02, -0.6, 0); d.rotation.set(-0.15, 0, (i - 1.5) * 0.11); } this.avant.push(a);
    }
    this.cou.position.set(0, 0.62, 0); this.torse.add(this.cou); m(this.cou, volume([[0, 0.06, 0.055, -0.06], [0.2, 0.045, 0.045, -0.048], [0.36, 0.05, 0.05, -0.05]], 8), peau); m(this.cou, volume([[0.13, 0.056, 0.05, -0.056], [0.17, 0.062, 0.056, -0.06], [0.2, 0.05, 0.048, -0.05]], 7), peau); // vertèbre qui pousse
    this.tete.position.set(0, 0.46, 0.01); this.tete.scale.setScalar(1.5); this.cou.add(this.tete); this.calme = visagePenchee(false); this.ouverte = visagePenchee(true);
    this.mVisage = matiere('#a3aba4', { map: this.calme, emissive: '#2c3331', emissiveMap: this.calme }); m(this.tete, geoCrane(), this.mVisage);
    // énorme masse de cheveux qui pend toujours vers le bas de sa tête
    m(this.tete, new THREE.SphereGeometry(1, 11, 6, 0, 6.283, 0, 1.75).scale(0.1, 0.12, 0.125).rotateX(-0.45).translate(0, 0.035, -0.02), cheveu);
    const ch: [P, P, P, number][] = []; for (let i = 0; i < 19; i++) { const a = -2.1 + (i / 18) * 4.2, x = Math.sin(a), z = -Math.cos(a), l = 0.42 + 0.3 * Math.abs(Math.sin(i * 1.9)); ch.push([[x * 0.07, 0.1, z * 0.08], [x * 0.16, 0.0, z * 0.16], [x * 0.2, -l, z * 0.15], 0.045]); }
    this.tete.add(this.crin); for (const [a, b, c, w] of ch.splice(0)) m(this.crin, meche(a, b, c, w), cheveu); // le rideau pend droit, même si la tête est couchée
    for (const x of [-0.06, -0.035, 0.04, 0.066]) ch.push([[x * 0.6, 0.13, 0.03], [x, 0.06, 0.105], [x * 1.25, -0.05 - Math.abs(x), 0.108], 0.014]); for (const [a, b, c, w] of ch) m(this.tete, meche(a, b, c, w), cheveu);
    this.groupe.scale.setScalar(1.22); this.groupe.visible = false;
  }

  get active() { return this.etat !== 'absente'; }
  apparaitre(x: number, z: number) { this.p.set(x, hauteur(x, z), z); this.etat = 'guette'; this.pv = 12; this.s = 0; this.incl = 1.1; this.patience = 0; this.regardee = 0; this.groupe.visible = true; this.derniere.copy(this.p); }
  disparaitre() { this.etat = 'absente'; this.groupe.visible = false; }
  /** Position de la tête dans le monde. */
  oeil(v = new THREE.Vector3()) { return this.tete.getWorldPosition(v); }

  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) {
    if (this.etat === 'absente' || this.etat === 'meurt') return null;
    const r = new THREE.Ray(o, d), a = new THREE.Vector3(), b = this.p.clone(), c = this.oeil(), q = new THREE.Vector3(); b.y += 0.3; const col = this.p.clone(); col.y += 2.3;
    const t = r.distanceSqToSegment(c, c.clone().add(new THREE.Vector3(0, 0.01, 0)), a, q) < 0.2 ** 2; if (!t && r.distanceSqToSegment(b, col, a, q) > 0.36 ** 2) return null; const l = a.distanceTo(o); return l < max ? { dist: l, tete: t } : null;
  }
  toucher(tete: boolean) {
    this.pv -= tete ? 2 : 1; this.recul = 0.4; this.incl += (Math.random() - 0.3) * 0.8; this.ev.touchee(this.oeil());
    if (this.pv <= 0) { this.etat = 'meurt'; this.s = 0; this.ev.fin(this.p.clone()); } else if (this.pv % 4 === 0) { this.etat = 'fuit'; this.s = 0; }
  }

  /** `regard` : direction du joueur. `silence` : elle le perd. Renvoie la peur qu'elle inspire. */
  avancer(dt: number, t: number, j: THREE.Vector3, regard: THREE.Vector3, silence: boolean, peur: number): number {
    if (this.etat === 'absente') return 0;
    this.s += dt; this.recul -= dt; if (!silence) this.derniere.copy(j);
    const dx = j.x - this.p.x, dz = j.z - this.p.z, d = Math.hypot(dx, dz), face = -(dx * regard.x + dz * regard.z) / Math.max(d, 0.1); this.vue = face > 0.62 && d < 70;
    let v = 0; const vis = this.derniere, cap = Math.atan2(vis.x - this.p.x, vis.z - this.p.z);
    switch (this.etat) {
      case 'guette': case 'cherche':
        if (this.vue) { this.regardee += dt; if (this.regardee > 0.2 && Math.random() < dt * (0.35 + 1.2 / Math.max(3, d))) { this.incl = Math.min(2.7, this.incl + 0.16 + Math.random() * 0.2); this.ev.craque(this.oeil()); } if (d < 7 && peur > 0.85 && this.regardee > 1.6) v = 2.2; }
        else { this.regardee = 0; v = this.recul > 0 ? 0 : silence ? 1.4 : d > 9 ? 5.4 : 3.6; if (Math.random() < dt * 0.9) this.ev.glisse(this.p); }
        if (silence && this.p.distanceTo(vis) < 1.5) { this.patience += dt; v = 0; if (this.patience > 2.5) { this.etat = 'fuit'; this.s = 0; } }
        if (d < 1.75 && !silence) { this.etat = 'saisit'; this.s = 0; this.incl = 2.1; this.ev.saisie(); }
        break;
      case 'saisit': { this.groupe.rotation.y = Math.atan2(dx, dz); const c = 1.62; this.p.set(j.x - regard.x * -c, hauteur(j.x, j.z) - 1.02, j.z - regard.z * -c); this.incl = 1.5 + Math.sin(t * 40) * 0.12; if (this.s > 1.5) { this.etat = 'fuit'; this.s = 0; } break; }
      case 'fuit': if (this.s > 0.28) { const a = Math.atan2(regard.x, regard.z) + Math.PI + (Math.random() - 0.5) * 1.6, r = 19 + Math.random() * 8; this.p.set(j.x + Math.sin(a) * r, 0, j.z + Math.cos(a) * r); this.etat = 'guette'; this.patience = 0; this.incl = 1.2; this.recul = 3; } break;
      case 'meurt': this.groupe.scale.set(1.22 * (1 + this.s), 1.22 * Math.max(0.02, 1 - this.s * 1.1), 1.22); if (this.s > 0.9) { this.groupe.scale.setScalar(1.22); this.disparaitre(); return 0; } break;
    }
    if (this.etat !== 'saisit') { const pas = v * dt; this.p.x += Math.sin(cap) * pas; this.p.z += Math.cos(cap) * pas; if (this.etat !== 'meurt') this.p.y = hauteur(this.p.x, this.p.z); this.groupe.rotation.y = cap; this.phase += pas * 2; }
    // posture : raide quand on la regarde, désarticulée quand elle avance
    const im = Math.floor(t * 11), h = (k: number) => { const s = Math.sin(im * 12.9 + k * 78.2) * 43758.5; return s - Math.floor(s) - 0.5; }, bo = v > 0.1 ? 1 : 0, sa = this.etat === 'saisit', pas = Math.sin(this.phase);
    this.cou.rotation.set(sa ? 0.55 : 0.1 + h(1) * 0.05, 0, -this.incl * 0.52); this.tete.rotation.set(sa ? 0.2 : 0, 0, -this.incl * 0.5 + h(2) * 0.07 * (1 + bo * 3)); this.crin.rotation.z = this.incl * 1.02; this.torse.rotation.set(sa ? 0.3 : bo * 0.22 + 0.04, h(3) * 0.1 * bo, 0.07 + pas * 0.09 * bo);
    this.jambes.forEach((g, i) => { g.rotation.x = pas * (i ? -1 : 1) * 0.55 * bo; });
    this.bras.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(sa ? -1.35 : -0.05 - bo * 0.9 + h(4 + i) * 0.5 * bo, 0, s * (sa ? 0.3 : 0.08)); this.avant[i].rotation.x = sa ? -0.75 : -0.08 - bo * 0.5 + h(6 + i) * 0.4 * bo; });
    if (sa) { // son visage vient se coller au tien
      this.groupe.updateWorldMatrix(true, true); const o = this.oeil(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(j.x, j.y + 1.62, j.z), o, new THREE.Vector3(0, 1, 0))), r = 1.35 + Math.sin(t * 37) * 0.1;
      this.tete.quaternion.copy(this.cou.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -r))); this.crin.rotation.z = r;
    }
    const tex = sa || (d < 6 && this.vue) ? this.ouverte : this.calme; if (this.mVisage.map !== tex) { this.mVisage.map = this.mVisage.emissiveMap = tex; this.mVisage.needsUpdate = true; }
    return Math.max(0, 1 - d / 26) * (this.vue ? 0.9 : 0.55) + (this.vue ? Math.min(0.35, this.regardee * 0.06) : 0);
  }
}
