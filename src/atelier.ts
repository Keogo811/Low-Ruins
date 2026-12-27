// L'atelier : ce que plusieurs arcs partagent. Matières, amas de pièces, panneaux peints, ver des sables, objets de guerre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { coque } from './costumes';
import { tr } from './langue';
import { creerAlea, hauteur } from './monde';
import { volume, type P } from './perso';
import { paliers, SORTIE } from './retro';
import { fondre, mailler, os as capsule } from './sculpture';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(e, e, e));
/** Une source de lumière, qu'on allume ou qu'on éteint. */
export interface Lumiere { p: THREE.Vector3; c: string; i: number; r: number; on: boolean; casse?: boolean; brasero?: boolean; flamme?: THREE.Object3D }
/** Affiche ou inscription peinte. */
export function peint(l_: string[], c: string, L = 256, H = 128, taille = 30, fond = '') {
  const l = l_.map(tr), large = Math.max(...l.map((m) => m.length)); taille = Math.min(taille, (L * 0.94) / (large * 0.72)); // l'anglais n'a pas la même longueur
  const e = document.createElement('canvas'); e.width = L; e.height = H; const x = e.getContext('2d')!; if (fond) { x.fillStyle = fond; x.fillRect(4, 4, L - 8, H - 8); } x.fillStyle = c; x.font = `bold ${taille}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((m, i) => { const y = H / 2 + (i - (l.length - 1) / 2) * taille * 1.12; x.save(); x.translate(L / 2, y); x.rotate(Math.sin(i * 7 + m.length) * 0.03); x.fillText(m, 0, 0); x.restore(); if (!fond) for (let k = 0; k < 7; k++) x.fillRect(L * (0.15 + 0.7 * Math.abs(Math.sin(k * 5.1 + i))), y, 2, 10 + 26 * Math.abs(Math.sin(k * 3.3))); });
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { const s = Math.sin(i * 91.3) * 4375.5, q = Math.sin(i * 47.1) * 9173.2; x.globalAlpha = 0.6; x.fillRect((s - Math.floor(s)) * L, (q - Math.floor(q)) * H, 1 + (i % 5), 1 + (i % 3)); }
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
}


// ------------------------------------------------------------------ matières
const BRUIT = 'float hh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float bb(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }';
/** `loin` : part de brume traversée, pour ce qui doit rester visible à l'horizon. */
export function maison(m: THREE.MeshLambertMaterial, couleur: string, normale = '', loin = 1) {
  m.onBeforeCompile = (s) => {
    paliers(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;').replace('#include <fog_vertex>', `#include <fog_vertex>\nvec4 pm=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npm=instanceMatrix*pm;\n#endif\nvMonde=(modelMatrix*pm).xyz;${loin === 1 ? '' : `\n#ifdef USE_FOG\nvFogDepth*=${loin.toFixed(3)};\n#endif`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMonde;\n${BRUIT}`).replace('#include <color_fragment>', `#include <color_fragment>\n${couleur}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normale}`);
  };
  m.customProgramCacheKey = () => couleur + normale + loin; return m;
}
export const USURE = `float g1=bb(vMonde*1.7)*.55+bb(vMonde*6.3)*.45; diffuseColor.rgb*=.66+.52*g1; diffuseColor.rgb*=1.-.34*smoothstep(.52,.8,bb(vec3(vMonde.x*5.,vMonde.y*.5,vMonde.z*5.))); vec3 nf=normalize(cross(dFdx(vMonde),dFdy(vMonde))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.45,.37),.86*smoothstep(.5,.95,nf.y+(g1-.5)*.7));`;
/** Objets : couleur par sommet, crasse, et sable déposé sur tout ce qui regarde le ciel. */
export const objet = maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), USURE), objet2 = maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), USURE);
export const roc = (c: string, loin = 1) => maison(new THREE.MeshLambertMaterial({ color: c, flatShading: true }), USURE, '', loin);
export const statufie = maison(new THREE.MeshLambertMaterial({ color: '#b9b8b0', flatShading: true }), USURE);

/** Amas de pièces colorées, soudées en un seul objet. */
export class Tas {
  l: THREE.BufferGeometry[] = []; base = new THREE.Matrix4();
  a(g: THREE.BufferGeometry, c: string, m = new THREE.Matrix4()) {
    const h = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k); h.applyMatrix4(m).applyMatrix4(this.base);
    const k = new THREE.Color(c), n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) f.set([k.r, k.g, k.b], i * 3); h.setAttribute('color', new THREE.BufferAttribute(f, 3)); this.l.push(h); return this;
  }
  b(l: number, h: number, p: number, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.a(new THREE.BoxGeometry(l, h, p), c, T(x, y, z, rx, ry, rz)); }
  r(r0: number, r1: number, l: number, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, n = 12) { return this.a(new THREE.CylinderGeometry(r1, r0, l, n), c, T(x, y, z, rx, ry, rz)); }
  fin(m: THREE.Material = objet) { const g = mergeGeometries(this.l); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
}
export const tube = (l: P[], r0: number, r1: number, n = 14, m = 7) => { const c = new THREE.CatmullRomCurve3(l.map((p) => V(...p))), g = new THREE.TubeGeometry(c, n, 1, m), a = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; a.setXYZ(q, o.x + (a.getX(q) - o.x) * k, o.y + (a.getY(q) - o.y) * k, o.z + (a.getZ(q) - o.z) * k); } } return g; };
/** Profil fermé (z, y), extrudé sur la largeur. */
const profil = (p: [number, number][], l: number) => { const s = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2).rotateY(-Math.PI / 2); };

/** Main colossale, paume vers +z, doigts vers le haut. Hauteur 1. */
export function main(plie: number) {
  const f = (x: number, y: number, z: number) => { let d = Math.max(Math.hypot((x) / 0.21, (y - 0.27) / 0.25, z / 0.085) - 1, 0) * 0.09 || (Math.hypot(x / 0.21, (y - 0.27) / 0.25, z / 0.085) - 1) * 0.085; d = fondre(d, capsule(x, y, z, [0, -0.2, -0.01], [0, 0.1, 0], 0.115, 0.1), 0.06); for (let i = 0; i < 4; i++) { const a = -0.155 + i * 0.103, e = [0.9, 1, 0.94, 0.74][i], y0 = 0.44 + (i % 3 ? 0.03 : 0), c = plie * (0.8 + i * 0.12), p1: P = [a * 1.12, y0 + 0.2 * e * Math.cos(c), 0.2 * e * Math.sin(c)], p2: P = [a * 1.16, p1[1] + 0.17 * e * Math.cos(c * 2.1), p1[2] + 0.17 * e * Math.sin(c * 2.1)]; d = fondre(d, capsule(x, y, z, [a, y0, 0], p1, 0.054, 0.046), 0.02); d = fondre(d, capsule(x, y, z, p1, p2, 0.047, 0.032), 0.014); } d = fondre(d, capsule(x, y, z, [0.15, 0.16, 0.03], [0.31, 0.36, 0.09], 0.062, 0.05), 0.04); return fondre(d, capsule(x, y, z, [0.31, 0.36, 0.09], [0.33, 0.52, 0.14], 0.048, 0.034), 0.02); };
  return mailler(f, [-0.32, -0.3, -0.16], [0.44, 1.02, 0.46], 0.027);
}

// ------------------------------------------------------------------ le ver
/** Un ver des sables : une chaîne d'anneaux qui suit un arc, de son trou à sa chute. */
export class Ver {
  groupe = new THREE.Group(); actif = false; tete = V(); /** Appelé quand le sable s'ouvre ou se referme. */ surSable: (p: THREE.Vector3, force: number) => void = () => {};
  N = 44; corps: THREE.InstancedMesh; gueule = new THREE.Group(); levres: THREE.Group[] = [];
  A = V(); B = V(); H = 30; R = 5; t = 0; d = 1; L = 1; gerbe = 0;
  constructor(loin: number) {
    const anneau = volume([[-0.62, 0.86, 0.86, -0.86], [-0.42, 1.0, 1.0, -1.0], [0.3, 1.02, 1.02, -1.02], [0.5, 0.9, 0.9, -0.9], [0.62, 0.84, 0.84, -0.84]], 16); const a = anneau.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + 0.045 * Math.sin(Math.atan2(a.getX(i), a.getZ(i)) * 8); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } anneau.computeVertexNormals();
    this.corps = new THREE.InstancedMesh(anneau, roc('#8d7a66', loin), this.N); this.corps.frustumCulled = false; this.corps.castShadow = true;
    const peau = roc('#9a8570', loin), chair = maison(new THREE.MeshLambertMaterial({ color: '#5a1218', emissive: '#1c0305', flatShading: true, side: THREE.DoubleSide }), '', '', loin), ivoire = maison(new THREE.MeshLambertMaterial({ color: '#d8ccb0', flatShading: true }), '', '', loin), noir = new THREE.MeshBasicMaterial({ color: '#030203', side: THREE.DoubleSide });
    const m = (g: THREE.BufferGeometry, k: THREE.Material, p: THREE.Object3D = this.gueule) => { const o = new THREE.Mesh(g, k); o.frustumCulled = false; p.add(o); return o; };
    m(new THREE.CylinderGeometry(0.92, 0.9, 0.7, 16, 1, true), peau).position.y = 0.3; m(new THREE.CylinderGeometry(0.86, 0.3, 1.5, 16, 1, true), chair).position.y = -0.1; m(new THREE.CircleGeometry(0.4, 14), noir).rotation.x = -Math.PI / 2;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { const w = ((i + r * 0.5) / 18) * 6.283, q = 0.8 - r * 0.13, d = m(new THREE.ConeGeometry(0.045, 0.4 - r * 0.06, 5), ivoire); d.position.set(Math.cos(w) * q, 0.52 - r * 0.24, Math.sin(w) * q); d.rotation.set(-Math.sin(w) * 1.05, 0, Math.cos(w) * 1.05, 'YXZ'); }
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.y = (i / 4) * 6.283; const c = new THREE.Group(); c.position.set(0, 0.62, 0.84); g.add(c); this.gueule.add(g); this.levres.push(c); const s = new THREE.Shape(); s.moveTo(-0.66, 0); s.quadraticCurveTo(-0.6, 0.8, 0, 1.25); s.quadraticCurveTo(0.6, 0.8, 0.66, 0); const h = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false, curveSegments: 6 }), b = h.attributes.position; for (let q = 0; q < b.count; q++) b.setZ(q, b.getZ(q) - b.getX(q) ** 2 * 0.75); m(h, peau, c); const h2 = new THREE.ShapeGeometry(s, 6).scale(0.86, 0.88, 1), b2 = h2.attributes.position; for (let q = 0; q < b2.count; q++) b2.setZ(q, -0.025 - b2.getX(q) ** 2 * 0.75); m(h2, chair, c); for (let q = 0; q < 6; q++) { const e = m(new THREE.ConeGeometry(0.035, 0.22, 4), ivoire, c); e.position.set((q % 2 ? 1 : -1) * (0.36 - q * 0.045), 0.16 + q * 0.14, -0.13); e.rotation.x = -1.6; } }
    this.groupe.add(this.corps, this.gueule); this.groupe.visible = false;
  }
  /** Sort en `a`, retombe en `b`, à `h` mètres au plus haut ; rayon `r`, durée en secondes. */
  bondir(a: THREE.Vector3, b: THREE.Vector3, h: number, r: number, duree: number) { this.A.copy(a); this.B.copy(b); this.H = h; this.R = r; this.t = 0; this.L = a.distanceTo(b) + h * 1.6; this.d = (1 + (this.N * r * 1.12) / this.L) / duree; this.actif = this.groupe.visible = true; this.gerbe = 0; }
  arreter() { this.actif = this.groupe.visible = false; }
  ou(k: number, v: THREE.Vector3) { v.lerpVectors(this.A, this.B, k); v.y += this.H * 4 * k * (1 - k) - this.R * 0.9; return v; }
  avancer(dt: number, t: number) {
    if (!this.actif) return; this.t += this.d * dt; const pas = (this.R * 1.12) / this.L, p = V(), q = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), Y = V(0, 1, 0); let vus = 0;
    for (let i = 0; i < this.N; i++) { const k = this.t - i * pas, ok = k > -0.02 && k < 1.02; if (ok) { vus++; this.ou(k, p); this.ou(k + 0.01, q).sub(p).normalize(); const r = this.R * (1 - 0.75 * Math.max(0, i / this.N - 0.55) / 0.45) * (1 + 0.05 * Math.sin(i * 0.9 - t * 7)); Q.setFromUnitVectors(Y, q); S.set(r, this.R, r); } else S.setScalar(0.0001); this.corps.setMatrixAt(i, M.compose(p, Q, S)); }
    this.corps.instanceMatrix.needsUpdate = true; const k = Math.min(1.02, this.t + pas * 0.7); this.gueule.visible = k < 1.02; this.ou(k, p); this.ou(k + 0.01, q).sub(p).normalize(); this.gueule.position.copy(p); this.gueule.quaternion.setFromUnitVectors(Y, q); this.gueule.scale.setScalar(this.R); this.tete.copy(p); const o = 0.25 + 0.95 * Math.max(0, Math.sin(Math.min(1, Math.max(0, k)) * Math.PI)); for (const l of this.levres) l.rotation.x = -0.75 + o * 1.35 + Math.sin(t * 5) * 0.05;
    this.gerbe -= dt; if (this.gerbe < 0) { this.gerbe = 0.09; if (this.t < 1 + this.N * pas && this.t - this.N * pas < 0) this.surSable(this.A, 1); if (this.t > 0.97) this.surSable(this.B, 1); }
    if (!vus && this.t > 0.2) this.arreter();
  }
}

// ------------------------------------------------------------------ le désert
interface Lot { pres: THREE.InstancedMesh; loin: THREE.InstancedMesh; tous: THREE.Matrix4[] }
interface Troncon { g: THREE.Group; s0: number; s1: number }

// ------------------------------------------------------------------ objets de guerre
export class Atelier {
  r = creerAlea(77);
  entre(a: number, b: number) { return a + this.r() * (b - a); }
  /** Char : caisse biseautée, trains de roulement maillon par maillon, tourelle, tube. */
  char(t: Tas, base: THREE.Matrix4, o: { tourelle?: number; tube?: number; perdue?: boolean; ton?: string; ouvert?: boolean }) {
    t.base = base; const c = o.ton ?? '#5a5e45', f = '#2b2a28', a = '#6d5a45', cc = new THREE.Color(c).multiplyScalar(0.8).getStyle(), n = '#141314';
    t.a(profil([[-3.0, 0.62], [-2.55, 0.45], [2.4, 0.45], [3.05, 0.95], [2.1, 1.62], [-2.7, 1.62], [-3.15, 1.25]], 1.95), c); t.b(3.25, 0.09, 6.2, cc, 0, 1.34, -0.05); for (const x of [-1, 1]) t.b(0.55, 0.05, 0.8, cc, x * 1.36, 1.2, 3.2, 0.42);
    for (const x of [-1.33, 1.33]) {
      for (let i = 0; i < 6; i++) { const z = -2.05 + i * 0.82; t.r(0.42, 0.42, 0.34, c, x, 0.45, z, 0, 0, Math.PI / 2, 16).r(0.3, 0.3, 0.38, f, x, 0.45, z, 0, 0, Math.PI / 2, 14).r(0.1, 0.1, 0.44, c, x, 0.45, z, 0, 0, Math.PI / 2, 8); }
      for (const z of [-2.85, 2.85]) { t.r(0.36, 0.36, 0.3, c, x, 0.78, z, 0, 0, Math.PI / 2, 12); for (let i = 0; i < 10; i++) { const w = i * 0.628; t.b(0.3, 0.08, 0.1, f, x, 0.78 + Math.sin(w) * 0.38, z + Math.cos(w) * 0.38, -w); } }
      const l = new THREE.CatmullRomCurve3([[-2.9, 1.2], [-3.27, 0.8], [-2.95, 0.42], [-2.2, 0.02], [0, 0.0], [2.2, 0.02], [2.95, 0.42], [3.27, 0.8], [2.9, 1.2], [0, 1.1]].map(([z, y]) => V(0, y, z)), true); for (let i = 0; i < 74; i++) { const p = l.getPointAt(i / 74), d = l.getTangentAt(i / 74); t.b(0.5, 0.06, 0.2, f, x, p.y, p.z, Math.atan2(-d.y, d.z)); if (i % 2) t.b(0.44, 0.05, 0.05, '#3b3732', x, p.y, p.z, Math.atan2(-d.y, d.z)).b(0.07, 0.13, 0.08, f, x, p.y, p.z); }
    }
    t.b(0.5, 0.36, 0.9, cc, 0.95, 1.6, -2.3).b(0.7, 0.3, 0.6, a, -0.95, 1.56, -2.5).r(0.1, 0.1, 0.9, f, -0.4, 1.4, -3.05, 0, 0, Math.PI / 2).r(0.17, 0.17, 0.1, f, 0.7, 1.35, 2.6, 0.9, 0, 0).b(0.6, 0.05, 0.5, cc, 0.5, 1.66, 1.4); for (let i = 0; i < 5; i++) t.b(1.5, 0.03, 0.09, f, 0, 1.65, -1.6 - i * 0.2); t.r(0.05, 0.05, 1.5, a, 1.45, 1.42, 0.6, Math.PI / 2).b(0.24, 0.05, 0.3, f, 1.45, 1.44, 1.45);
    if (o.perdue) { t.r(0.82, 0.82, 0.06, n, 0, 1.63, 0.1, 0, 0, 0, 20); return; }
    t.base = base.clone().multiply(T(0, 1.62, 0.1, 0, o.tourelle ?? 0)); t.a(volume([[0, 1.05, 1.15, -1.45], [0.32, 1.08, 1.12, -1.5], [0.72, 0.82, 0.7, -1.2]], 10, 0.7), c).r(0.34, 0.32, 0.26, cc, -0.35, 0.82, -0.35, 0, 0, 0, 14).b(0.78, 0.5, 0.36, cc, 0, 0.38, 1.12).b(1.3, 0.36, 0.55, a, 0, 0.36, -1.68);
    if (o.ouvert) t.r(0.3, 0.3, 0.06, c, -0.35, 1.12, -0.72, 1.45, 0, 0, 14).r(0.26, 0.26, 0.02, n, -0.35, 0.96, -0.35, 0, 0, 0, 14); const b = t.base; t.base = b.clone().multiply(T(0, 0.4, 1.2, o.tube ?? -0.04)); t.r(0.115, 0.085, 3.4, c, 0, 0, 1.7, Math.PI / 2).r(0.15, 0.15, 0.4, f, 0, 0, 3.5, Math.PI / 2).r(0.16, 0.14, 0.7, cc, 0, 0, 0.3, Math.PI / 2).r(0.07, 0.07, 0.02, n, 0, 0, 3.71, Math.PI / 2);
  }
  sacs(t: Tas, x: number, y: number, z: number, ry: number, n: number, h: number) { t.base = T(x, y, z, 0, ry); for (let j = 0; j < h; j++) for (let i = 0; i < n - j; i++) { const g = new THREE.SphereGeometry(1, 8, 6).scale(0.33, 0.13, 0.2); t.a(g, i % 3 ? '#8a7d62' : '#7c7056', T((i - (n - j) / 2 + 0.5) * 0.56, 0.1 + j * 0.2, this.entre(-0.04, 0.04), 0, this.entre(-0.15, 0.15), this.entre(-0.06, 0.06))); } }
  barbeles(t: Tas, a: THREE.Vector3, b: THREE.Vector3) { t.base = new THREE.Matrix4(); const n = Math.ceil(a.distanceTo(b) / 2.6), l: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); p.y = hauteur(p.x, p.z); l.push(p); for (const s of [-1, 1]) t.b(0.07, 1.5, 0.07, '#4a3c2e', p.x, p.y + 0.5, p.z, 0.0, this.entre(0, 3), s * 0.72); } for (let i = 0; i < n; i++) for (const h of [0.3, 0.62, 0.92]) { const p = l[i], q = l[i + 1], m = p.clone().lerp(q, 0.5); t.a(tube([[p.x, p.y + h, p.z], [m.x, m.y + h - 0.14, m.z], [q.x, q.y + h, q.z]], 0.012, 0.012, 6, 3), '#5b4636'); for (let k = 1; k < 7; k++) { const w = p.clone().lerp(q, k / 7); t.b(0.012, 0.1, 0.012, '#5b4636', w.x, w.y + h - 0.14 * Math.sin((k / 7) * Math.PI), w.z, k, k * 2, k * 1.3); } } }
}

/** Le casque, repris sur les statues et les tombes. */
let casque_: THREE.BufferGeometry | undefined;
export function CASQUE() { return (casque_ ??= coque(18, 0.002, 8)).clone(); }
