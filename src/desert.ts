// Arc I, le sable : champ de bataille, pyramides à l'envers, oasis, mer rouge, vers, tempête et puits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paliers, SORTIE } from './retro';
import { mailler, fondre, os as capsule, type NomPose } from './sculpture';
import { volume, geoCheveux, geoCrane, Personnage, type P } from './perso';
import { construire } from './arsenal';
import { axe, bord, BOUCHE, COLS, colU, D, OASIS, RANG_BOUCHE, RANGS, rangS, relief, Z0 } from './dunes';
import { coque } from './costumes';
import { batir, type Cassable, type Fouille, type Lumiere, type PlaqueSol, type Porte } from './lieux';
import type { Perchoir } from './monde';
import type { Toit } from './ombres';
import type { Colosse } from './lointain';
import { creerAlea, hauteur, type Monde, type Obstacle } from './monde';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Point du désert : `s` mètres après le réveil, `u` mètres à droite du chemin. */
export const ici = (s: number, u = 0, dy = 0) => { const x = axe(s) + u, z = Z0 - s; return V(x, hauteur(x, z) + dy, z); };
const lieu = ici, decale = (d: number) => (s: number, u = 0, y = 0) => lieu(s + d, u, y);
export const avance = (z: number) => Z0 - z;
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(e, e, e));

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
/** Dalles de pierre : le ver n'y entend pas les pas. */
export const DALLES: [number, number][] = [[1272, 2], [1287, -5], [1302, 3], [1318, -4], [1334, 3]];
/** Gestes des colosses : [bras gauche avant, écart, coude], [bras droit…], buste. */
const GESTES = [[-0.2, 0.08, -0.3, -0.2, -0.08, -0.3, 0.1], [-1.9, 0.35, -0.5, -0.3, -0.1, -0.6, 0.35], [-2.5, 0.3, -1.4, -2.5, -0.3, -1.4, 0.3], [-1.3, 0.1, -0.15, -1.3, -0.1, -0.15, 0.62], [-0.6, 0.9, -1.2, -2.8, -0.35, -0.2, -0.05]];
export const LIEUX = { c96: 662, stg: 1440, puits: BOUCHE };

export class Desert {
  groupe = new THREE.Group(); private tousSolides: THREE.Mesh[] = [];
  /** Ce que les balles peuvent toucher, ici et maintenant. */
  get solides() { return this.tousSolides.filter((o) => { for (let p: THREE.Object3D | null = o; p && p !== this.groupe; p = p.parent) if (!p.visible) return false; return true; }); }
  obstacles: Obstacle[] = [];
  pierres: { o: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; p: THREE.Vector3 }[] = [];
  /** Le soldat de pierre qui suit, puis tend son arme. */
  suiveur = new Personnage('heros'); /** Celui qui a tenu jusqu'au bout. */ dernier = new Personnage('heros'); mauser = new THREE.Group(); stg = new THREE.Group();
  vers = [new Ver(0.5), new Ver(0.5)]; /** Celui qu'on croise de près. */ monstre = new Ver(0.8);
  portes: Porte[] = []; lumieres: Lumiere[] = []; cassables: Cassable[] = []; fouilles: Fouille[] = []; plaques: PlaqueSol[] = []; perchoirs: Perchoir[] = []; toits: Toit[] = []; /** Rochers de la gorge, qui attendent la crue. */ chutes: { s: number; o: THREE.Mesh; sol: THREE.Vector3; b: Obstacle; r: number; t: number }[] = []; colosses: { c: Colosse; p: THREE.Vector3; s: number; t: number; g: number }[] = []; mimes: { s: number; u: number; ou: string }[] = []; manivelles: THREE.Vector3[] = []; fusibles: THREE.Vector3[] = []; dedansCases = new Set<string>();
  demandes: { n: NomPose; s: number; u: number; ry: number; bas?: number; civil?: boolean; rx?: number; force?: boolean }[] = []; repere: Record<string, THREE.Vector3> = {}; anime: ((dt: number, t: number, j: THREE.Vector3) => void)[] = []; lampes: THREE.PointLight[] = [];
  /** La crue de l'oasis. */ flot!: { mesh: THREE.Mesh; poser: (front: number, haut: number) => void };
  bosse: THREE.Mesh; 
  troncons: Troncon[] = []; lots: Lot[] = []; tri = V(1e9); uT = { value: 0 }; uJ = { value: V() }; uGrain = { value: 0.12 }; uCol = { value: new THREE.Color('#c9bba0') };
  pyramides: { g: THREE.Object3D; y: number; v: number }[] = []; balance!: THREE.Group; drapeau!: THREE.Mesh;
  pas: { im: THREE.InstancedMesh; n: number }; piste: THREE.InstancedMesh; pisteS = 0; r: () => number;

  constructor(public monde: Monde) {
    const al = creerAlea(77); this.r = al; this.sol(); batir(this); this.bataille(); this.collines(); this.renversees(); this.oasis(); this.mer(); this.dalles(); this.camp(); this.montagne(); this.soldats(); this.rochers(); this.ciel(); this.grains();
    // empreintes : celles du joueur, et celles d'une enfant qui marche devant
    const trace = (l: number, w: number, n: number, c: string) => { const s = new THREE.Shape(); s.absellipse(0, l * 0.22, w, l * 0.33, 0, 6.283, false, 0); const t = new THREE.Shape(); t.absellipse(0, -l * 0.36, w * 0.75, l * 0.16, 0, 6.283, false, 0); const g = mergeGeometries([new THREE.ShapeGeometry(s, 5), new THREE.ShapeGeometry(t, 4)]).rotateX(-Math.PI / 2), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), n); im.count = 0; im.frustumCulled = false; this.groupe.add(im); return im; };
    this.pas = { im: trace(0.31, 0.062, 90, '#2b2d38'), n: 0 }; this.piste = trace(0.19, 0.041, 130, '#20222e');
    this.bosse = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, 6.283, 0, 1.4).scale(4.2, 1.9, 4.2), this.sable); this.bosse.visible = false; this.bosse.receiveShadow = true; this.groupe.add(this.bosse);
    // le suiveur : ton uniforme, en pierre
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffa552', 0, 15, 1.3); this.lampes.push(l); this.groupe.add(l); }
    for (const S of [this.suiveur, this.dernier]) S.groupe.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = statufie; if ((o as THREE.Sprite).isSprite) o.visible = false; }); this.suiveur.animer(0, { v: 0, phase: 0, vent: 0 }); this.suiveur.groupe.visible = false; this.mauser.position.set(0, -0.075, 0.035); this.mauser.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); this.mauser.scale.setScalar(1.15); this.mauser.add(construire('c96')); this.dernier.mains[0].add(this.mauser); this.poserDernier();
    this.groupe.add(this.suiveur.groupe, this.dernier.groupe, ...this.vers.map((v) => v.groupe), this.monstre.groupe);
    this.groupe.visible = false;
  }

  /** Dos au rempart, un pied sur le dernier qu'il a tué, le bras gauche dans une gueule : il tirait encore. */
  poserDernier() {
    const S = this.dernier, p = lieu(LIEUX.c96, 0.4); S.animer(0, { v: 0, phase: 0, vent: 0.4, pose: 'vise' }); S.bassin.position.y = 0.86; S.bassin.rotation.set(0.1, 0.22, 0.05); S.torse.rotation.set(-0.2, -0.3, 0.1); S.tete.rotation.set(0.2, 0.18, -0.12);
    S.hanches[0].rotation.set(-0.95, 0, 0.12); S.genoux[0].rotation.x = 1.15; S.hanches[1].rotation.set(0.42, 0, -0.16); S.genoux[1].rotation.x = 0.16; S.epaules[0].rotation.set(-1.62, 0.28, 0.12); S.coudes[0].rotation.set(-0.08, 0, 0); S.epaules[1].rotation.set(-1.75, -0.75, -0.25); S.coudes[1].rotation.set(-1.0, 0, 0); S.tendre(); S.groupe.position.copy(p); S.groupe.rotation.y = 0.35; S.groupe.updateMatrixWorld(true);
  }
  entre(a: number, b: number) { return a + this.r() * (b - a); }
  section(s0: number, s1: number) { const g = new THREE.Group(); this.groupe.add(g); this.troncons.push({ g, s0, s1 }); return g; }
  tasNeuf() { return new Tas(); }
  toucher(o: THREE.Mesh) { this.tousSolides.push(o); return o; }
  poser(o: THREE.Mesh, g: THREE.Group) { g.add(o); this.tousSolides.push(o); return o; }
  rond(p: THREE.Vector3, r: number, h: number) { this.obstacles.push({ x: p.x, z: p.z, r, bas: p.y - 6, haut: p.y + h }); }
  boite(p: THREE.Vector3, dx: number, dz: number, ry: number, h: number) { this.obstacles.push({ x: p.x, z: p.z, dx, dz, lacet: ry, bas: p.y - 6, haut: p.y + h }); }

  sable = maison(new THREE.MeshLambertMaterial({ color: '#b3a68e' }), 'float g1=bb(vec3(vMonde.xz*.05,3.)),g2=bb(vec3(vMonde.xz*.6,1.)); diffuseColor.rgb*=.80+.26*g1+.10*g2; { float ph=dot(vMonde.xz,vec2(.35,.94))*13.+bb(vec3(vMonde.xz*.13,7.))*11.2+sin(vMonde.x*.7)*1.1; diffuseColor.rgb*=1.+.075*sin(ph)*smoothstep(40.,8.,length(vMonde-cameraPosition)); } float di=length(vMonde-cameraPosition); diffuseColor.rgb+=step(.99,hh(floor(vMonde*70.)))*.2*smoothstep(11.,2.,di);',
    'float df_=length(vMonde-cameraPosition); float on=bb(vec3(vMonde.xz*.13,7.))*7.; vec2 dv=vec2(.35,.94); float ph=dot(vMonde.xz,dv)*13.+on*1.6+sin(vMonde.x*.7)*1.1, ou=smoothstep(.42,.72,bb(vec3(vMonde.xz*.09,11.))); normal=normalize(normal+(viewMatrix*vec4(vec3(dv.x,0.,dv.y)*cos(ph)*(.03+.065*ou)*smoothstep(34.,5.,df_),0.)).xyz);');

  sol() {
    const g = relief(), n = COLS + 1, pos = new Float32Array((RANGS + 1) * n * 3), ix: number[] = [];
    for (let i = 0; i <= RANGS; i++) for (let j = 0; j <= COLS; j++) { const s = rangS(i), q = i * n + j; pos.set([axe(s) + colU(j), g[q], Z0 - s], q * 3); if (i < RANGS && j < COLS && !(i === RANG_BOUCHE && Math.abs(colU(j) + colU(j + 1)) < 4.4)) ix.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setIndex(ix); b.computeVertexNormals(); const o = new THREE.Mesh(b, this.sable); o.receiveShadow = true; this.groupe.add(o); this.tousSolides.push(o);
  }

  // ---------------------------------------------------------------- objets de guerre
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
  /** Canon à bouclier. */
  canon(t: Tas, base: THREE.Matrix4) { t.base = base; const c = '#565a44', f = '#2c2a28'; t.b(1.7, 1.0, 0.05, c, 0, 1.05, 0.4, -0.25).b(0.5, 0.35, 0.05, c, 0.95, 1.4, 0.36, -0.25, 0.3, 0.3); for (const x of [-0.95, 0.95]) { t.a(new THREE.TorusGeometry(0.46, 0.06, 6, 18), f, T(x, 0.48, 0.1, 0, Math.PI / 2)).r(0.1, 0.1, 0.2, f, x, 0.48, 0.1, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) t.b(0.04, 0.88, 0.05, f, x, 0.48, 0.1, i * 0.785); } t.r(0.09, 0.07, 2.6, c, 0, 1.12, 1.3, Math.PI / 2 - 0.2).b(0.3, 0.3, 0.7, f, 0, 0.88, 0.05, -0.2); for (const x of [-1, 1]) t.b(0.14, 0.16, 2.9, c, x * 0.75, 0.32, -1.3, 0.16, -x * 0.42).b(0.3, 0.4, 0.05, f, x * 1.35, 0.1, -2.65, 0.2, -x * 0.42); }
  sacs(t: Tas, x: number, y: number, z: number, ry: number, n: number, h: number) { t.base = T(x, y, z, 0, ry); for (let j = 0; j < h; j++) for (let i = 0; i < n - j; i++) { const g = new THREE.SphereGeometry(1, 8, 6).scale(0.33, 0.13, 0.2); t.a(g, i % 3 ? '#8a7d62' : '#7c7056', T((i - (n - j) / 2 + 0.5) * 0.56, 0.1 + j * 0.2, this.entre(-0.04, 0.04), 0, this.entre(-0.15, 0.15), this.entre(-0.06, 0.06))); } }
  barbeles(t: Tas, a: THREE.Vector3, b: THREE.Vector3) { t.base = new THREE.Matrix4(); const n = Math.ceil(a.distanceTo(b) / 2.6), l: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); p.y = hauteur(p.x, p.z); l.push(p); for (const s of [-1, 1]) t.b(0.07, 1.5, 0.07, '#4a3c2e', p.x, p.y + 0.5, p.z, 0.0, this.entre(0, 3), s * 0.72); } for (let i = 0; i < n; i++) for (const h of [0.3, 0.62, 0.92]) { const p = l[i], q = l[i + 1], m = p.clone().lerp(q, 0.5); t.a(tube([[p.x, p.y + h, p.z], [m.x, m.y + h - 0.14, m.z], [q.x, q.y + h, q.z]], 0.012, 0.012, 6, 3), '#5b4636'); for (let k = 1; k < 7; k++) { const w = p.clone().lerp(q, k / 7); t.b(0.012, 0.1, 0.012, '#5b4636', w.x, w.y + h - 0.14 * Math.sin((k / 7) * Math.PI), w.z, k, k * 2, k * 1.3); } } }
  /** Fusil planté, casque posé dessus. */
  tombe(t: Tas, p: THREE.Vector3) { t.base = T(p.x, p.y, p.z, this.entre(-0.1, 0.1), this.entre(0, 6), this.entre(-0.12, 0.12)); t.b(0.045, 0.62, 0.07, '#5a3b26', 0, 0.86, 0).r(0.02, 0.018, 0.75, '#2b2d30', 0, 0.3, 0).b(0.03, 0.1, 0.05, '#2b2d30', 0, 0.62, 0.05); t.a(CASQUE(), '#4a5046', T(0, 1.13, 0, 0.12)); }
  caisse(t: Tas, x: number, y: number, z: number, ry: number, e = 1, ouvert = false) { t.base = T(x, y, z, 0, ry, 0, e); t.b(0.95, 0.42, 0.5, '#6b6a48', 0, 0.21, 0); for (const k of [-0.36, 0.36]) t.b(0.07, 0.45, 0.53, '#3c3b2c', k, 0.215, 0); t.b(0.2, 0.05, 0.04, '#2b2a28', 0, 0.28, 0.27); if (ouvert) t.b(0.95, 0.05, 0.5, '#6b6a48', 0, 0.66, -0.36, 1.2); }

  // ---------------------------------------------------------------- 0–110 : là où l'on se réveille
  bataille() {
    const g = this.section(-40, 130), t = new Tas(), mettre = (s: number, u: number, ry: number, o: Parameters<Desert['char']>[2], y = -0.3, rx = 0, rz = 0) => { const p = ici(s, u); this.char(t, T(p.x, p.y + y, p.z, rx, ry, rz), o); this.boite(p, 1.7, 3.1, ry, 1.5 + y); this.rond(p, 1.25, 2.4 + y); };
    mettre(16, -9.5, 2.5, { tourelle: 0.5, tube: 0.12, ton: '#6a4c36', ouvert: true }, -0.55, 0.05, 0.1); mettre(31, 10.5, 0.7, { tourelle: -0.7, tube: -0.22 }, -0.25, 0.02, -0.06); mettre(50, -16, 3.3, { perdue: true, ton: '#4f4034' }, -0.7, 0.16, -0.05); mettre(66, 15, 2.9, { tourelle: 0.2, ouvert: true, ton: '#5d5a44' }, -1.05, -0.2, 0.12); mettre(84, -10, 1.1, { tourelle: 1.4, ton: '#6a4c36' }, -1.3, 0.1, 0.32); mettre(38, -34, 0.3, { tourelle: 0 }, -0.6, 0, 0.1); mettre(12, 28, 2.2, { tourelle: 0.9, ton: '#6a4c36' }, -0.9, 0.1, -0.2);
    { const p = ici(47, -11.5); t.base = T(p.x, p.y - 0.1, p.z, 0.5, 1.2, 2.7); t.a(volume([[0, 1.05, 1.15, -1.45], [0.32, 1.08, 1.12, -1.5], [0.72, 0.82, 0.7, -1.2]], 10, 0.7), '#4f4034').r(0.115, 0.085, 3.4, '#4f4034', 0, 0.4, 2.6, Math.PI / 2); this.rond(p, 1.2, 1); } // tourelle arrachée
    for (const [s, u, ry] of [[26, 2.6, 3.5], [60, 5.5, 2.7]]) { const p = ici(s, u); this.canon(t, T(p.x, p.y - 0.06, p.z, 0, ry)); this.rond(p, 1.1, 1.3); }
    for (const [s, u, ry, n, h] of [[8, 5, 0.3, 6, 4], [23, -3.4, -0.2, 7, 4], [41, 4.6, 0.15, 8, 5], [55, -4.6, -0.5, 6, 3], [74, 3.4, 0.4, 7, 4]]) { const p = ici(s, u); this.sacs(t, p.x, p.y - 0.05, p.z, ry, n, h); this.boite(p, n * 0.27, 0.28, ry, h * 0.2 + 0.05); }
    this.barbeles(t, ici(70, -14), ici(73, 0.5)); this.barbeles(t, ici(75, 6.5), ici(70, 22)); this.barbeles(t, ici(95, -18), ici(92, -4)); this.barbeles(t, ici(4, -20), ici(20, -24));
    for (let i = 0; i < 12; i++) this.tombe(t, ici(99 + (i % 3) * 1.8, -3.4 - Math.floor(i / 3) * 1.7)); for (let i = 0; i < 7; i++) this.tombe(t, ici(this.entre(5, 90), this.entre(-14, 14)));
    for (const [s, u, r] of [[9, 3.4, 0.4], [42.2, 6.3, 1.2], [42.5, 7.6, 0.2], [57, -6.3, 2], [24, -5.6, 0.7]]) { const p = ici(s, u); this.caisse(t, p.x, p.y - 0.04, p.z, r, 1, s === 57); this.boite(p, 0.5, 0.28, r, 0.42); }
    // cratères : bourrelet de terre noire et vitrifiée
    for (let i = 0; i < 9; i++) { const p = ici(this.entre(6, 92), this.entre(-26, 26)), R = this.entre(1.2, 2.8); t.base = new THREE.Matrix4(); for (let k = 0; k < 16; k++) { const w = k * 0.393 + this.r() * 0.2, x = p.x + Math.cos(w) * R, z = p.z + Math.sin(w) * R, e = this.entre(0.14, 0.42); t.a(new THREE.DodecahedronGeometry(e, 0).scale(1.2, 0.55, 1), '#3a342f', T(x, hauteur(x, z), z, this.r(), this.r() * 6, this.r())); } t.a(new THREE.CircleGeometry(R, 14).rotateX(-Math.PI / 2), '#1d1a1a', T(p.x, p.y + 0.06, p.z)); }
    this.poser(t.fin(objet2), g);
    // drapeau en lambeaux
    { const p = ici(78, 9), h = new Tas(); h.r(0.05, 0.04, 6, '#3b352e', p.x, p.y + 2.6, p.z, 0.05, 0, -0.14); this.poser(h.fin(), g); const f = new THREE.PlaneGeometry(2.3, 1.4, 12, 6).translate(1.15, 0, 0), a = f.attributes.position; for (let i = 0; i < a.count; i++) if (a.getX(i) > 1.7) a.setX(i, a.getX(i) - this.r() * 0.9); this.drapeau = new THREE.Mesh(f, maison(new THREE.MeshLambertMaterial({ color: '#8d2a2a', side: THREE.DoubleSide, flatShading: true }), 'float g1=bb(vMonde*7.); diffuseColor.rgb*=.6+.5*g1;')); this.drapeau.userData.base = Float32Array.from(a.array); this.drapeau.position.set(p.x + 0.78, p.y + 4.7, p.z); this.drapeau.castShadow = true; g.add(this.drapeau); }
    this.restes(g);
  }
  /** Ce qu'ils ont réussi à tuer. */
  restes(g: THREE.Group) {
    const t = new Tas(), noir = '#17151b', os_ = '#b8ad94', chair = '#3c1218';
    { const p = ici(36, -17.5); const h = main(0.75); t.base = new THREE.Matrix4(); t.a(h, noir, T(p.x, p.y + 0.6, p.z, -0.35, 0.9, 0.35, 7.5)); for (let i = 0; i < 4; i++) t.a(new THREE.ConeGeometry(0.16, 1.1, 5), os_, T(p.x - 1.4 + i * 1.1, p.y + 6.6 - Math.abs(i - 1.4) * 0.7, p.z + 2.6, 1.9, 0.9)); this.rond(p, 2.4, 7); } // une main, seule
    { const p = ici(58, 24); t.base = T(p.x, p.y - 1.2, p.z, 0, 0.7, 0.18); for (let i = 0; i < 8; i++) { const e = 1 - Math.abs(i - 3.2) * 0.1; for (const s of [-1, 1]) if (!(i === 4 && s > 0)) t.a(tube([[s * 0.4, 0.4, 0], [s * 3.1 * e, 1.2, 0.2], [s * 3.3 * e, 3.6 * e, 0.4], [s * 0.9, 5.4 * e, 0.8]], 0.3, 0.07, 10, 6), i % 3 ? os_ : '#9d9079', T(0, 0, i * 1.35 - 5)); t.a(new THREE.DodecahedronGeometry(0.62, 0), os_, T(0, 0.5, i * 1.35 - 5)); } for (let i = 0; i < 9; i++) t.a(tube([[this.entre(-2, 2), 4.4, i - 4.5], [this.entre(-2.4, 2.4), 2.6, i - 4.4], [this.entre(-3, 3), 0.7, i - 4]], 0.05, 0.16, 6, 4), chair); this.rond(p, 3, 5); } // une cage thoracique
    { const p = ici(88, 6.5); t.base = T(p.x, p.y + 0.5, p.z, 0, 0.4, 2.7); for (let i = 0; i < 9; i++) { t.a(volume([[-0.5, 0.75, 0.45, -0.5], [0, 1 - i * 0.06, 0.6, -0.62], [0.55, 0.7 - i * 0.04, 0.42, -0.48]], 8), i % 2 ? noir : '#211c26', T(0, 0, i * 0.95 - 3.8, Math.PI / 2)); for (const s of [-1, 1]) t.a(tube([[s * 0.7, 0, i * 0.95 - 3.8], [s * 1.9, -1.4 - this.r() * 0.5, i * 0.95 - 3.9 + this.r()], [s * 1.1, -2.4, i * 0.95 - 3.4], [s * 0.35, -2.0 - this.r() * 0.5, i * 0.95 - 3.4]], 0.13, 0.03, 9, 5), noir); } t.a(new THREE.IcosahedronGeometry(0.85, 1).scale(0.9, 0.7, 1.1), noir, T(0, 0, 5.1)); for (let i = 0; i < 9; i++) t.a(new THREE.SphereGeometry(0.1 + this.r() * 0.1, 7, 5), '#c9c4b4', T(this.entre(-0.6, 0.6), this.entre(-0.4, 0.4), 5.75)); this.boite(p, 1.4, 5, 0.4, 2.2); } // un mille-pattes au visage plein d'yeux
    { const p = ici(20, 20); const f = (x: number, y: number, z: number) => { const X = Math.abs(x); let d = (Math.hypot(x / 1.7, (y - 1.9) / 1.75, (z + 0.4) / 2) - 1) * 1.7; d = fondre(d, (Math.hypot(x / 1.25, (y - 0.9) / 0.9, (z - 1.3) / 1.1) - 1) * 0.9, 0.3); d = Math.max(d, -(Math.hypot((X - 0.62) / 0.5, (y - 1.95) / 0.55, (z - 1.5) / 0.9) - 1) * 0.5, -(Math.hypot(x / 0.24, (y - 2.75) / 0.3, (z - 1.2) / 0.9) - 1) * 0.24, -(Math.hypot(X / 0.2, (y - 1.2) / 0.32, (z - 2.2) / 0.5) - 1) * 0.2); return d; }; t.base = T(p.x, p.y - 0.9, p.z, 0.1, -1.0, 0.3); t.a(mailler(f, [-2, 0, -2.6], [2, 3.9, 2.7], 0.17), os_); for (let i = 0; i < 13; i++) for (const y of [0.55, 0.12]) t.a(new THREE.ConeGeometry(0.09, 0.5, 5), '#d2c8ae', T(Math.sin((i - 6) * 0.2) * 1.15, y, 1.35 + Math.cos((i - 6) * 0.2) * 0.95, y > 0.3 ? Math.PI : 0)); this.rond(p, 1.9, 2.4); } // un crâne à trois orbites
    for (let i = 0; i < 14; i++) { const p = ici(this.entre(4, 100), this.entre(-22, 22)); t.base = new THREE.Matrix4(); t.a(new THREE.SphereGeometry(1, 9, 5).scale(this.entre(0.6, 1.8), 0.06, this.entre(0.5, 1.4)), '#0c0a10', T(p.x, p.y + 0.02, p.z, 0, this.r() * 6)); } // encre séchée
    this.poser(t.fin(objet2), g);
  }

  // ---------------------------------------------------------------- 110–340
  collines() {
    const ici = decale(D.collines), g = this.section(250, 400), t = new Tas(); // une ligne téléphonique qui ne mène nulle part, un bus, une porte seule
    let av: THREE.Vector3 | null = null; for (let i = 0; i < 7; i++) { const p = ici(118 + i * 17, -11 + i * 1.6), k = 0.05 + 0.12 * Math.sin(i * 2.1); t.base = T(p.x, p.y - 0.4, p.z, k, 0.2, k * 1.4); t.r(0.13, 0.1, 7.5, '#5d4c3c', 0, 3.6, 0, 0, 0, 0, 7).b(1.9, 0.12, 0.12, '#5d4c3c', 0, 6.8, 0).b(1.4, 0.1, 0.1, '#5d4c3c', 0, 6.2, 0); for (const x of [-0.8, 0.8]) t.r(0.05, 0.06, 0.16, '#9fb0ac', x, 6.95, 0, 0, 0, 0, 6); const h = V(0.8, 7, 0).applyMatrix4(t.base); if (av && i !== 4) { const m = av.clone().lerp(h, 0.5); m.y -= 1.3; const b = t.base; t.base = new THREE.Matrix4(); t.a(tube([[av.x, av.y, av.z], [m.x, m.y, m.z], [h.x, h.y, h.z]], 0.02, 0.02, 10, 3), '#1f1f22'); t.base = b; } av = h; this.rond(p, 0.2, 7); }
    { const p = ici(150, 10); t.base = T(p.x, p.y - 1.1, p.z, 0.2, 0.9, 0.24); t.b(2.5, 2.4, 9, '#7a7f7a', 0, 1.6, 0).b(2.3, 0.2, 8.6, '#696d69', 0, 2.85, 0); for (let i = 0; i < 6; i++) for (const x of [-1, 1]) t.b(0.05, 0.85, 1.1, '#0d0f12', x * 1.25, 2.05, -3.4 + i * 1.35); t.b(2.1, 1.1, 0.06, '#0d0f12', 0, 2.0, 4.51); for (const z of [-3, 2.9]) for (const x of [-1.2, 1.2]) t.r(0.5, 0.5, 0.3, '#17181a', x, 0.45, z, 0, 0, Math.PI / 2); this.boite(p, 1.4, 4.4, 0.9, 1.9); } // autobus scolaire
    { const p = ici(196, -2.4); t.base = T(p.x, p.y - 0.05, p.z, 0, 0.25, 0.03); t.b(0.12, 2.3, 0.16, '#7a5b42', -0.55, 1.1, 0).b(0.12, 2.3, 0.16, '#7a5b42', 0.55, 1.1, 0).b(1.22, 0.12, 0.16, '#7a5b42', 0, 2.27, 0).b(0.98, 2.1, 0.05, '#8c3a34', 0.42, 1.08, 0.45, 0, -1.15); t.a(new THREE.SphereGeometry(0.04, 8, 6), '#b08a3c', T(0.52, 1.05, 0.86)); for (const k of [-0.55, 0.55]) { const q = ici(196, -2.4 + k); this.rond(q, 0.1, 2.2); } } // une porte sans maison
    for (let i = 0; i < 26; i++) { const s = this.entre(112, 255), c = this.r() < 0.5 ? -1 : 1, u = c * this.entre(4, 24), p = ici(s, u), e = this.r() ** 2 * 1.9 + 0.35; t.base = new THREE.Matrix4(); t.a(new THREE.IcosahedronGeometry(e, 1).scale(1, this.entre(0.6, 1.3), this.entre(0.7, 1.1)), '#6f675c', T(p.x, p.y + e * 0.1, p.z, this.r(), this.r() * 6, this.r())); if (e > 0.55) this.rond(p, e * 0.85, e * 0.8); }
    this.poser(t.fin(objet2), g);
  }

  pyramide(H: number, c: string) { const t = new Tas(), n = 17; for (let i = 0; i < n; i++) { const a = (i + 0.35) / n, l = a * H * 1.18, h = H / n; t.b(l, h * 0.94, l, i % 5 === 3 ? '#8b7a5c' : c, 0, i * h + h / 2, 0); if (i > 5 && i % 3 === 0) for (let k = 0; k < 4; k++) t.a(new THREE.BoxGeometry(l * 0.34, h * 0.5, 0.6), '#1d1b1e', T(0, i * h + h / 2, 0, 0, k * 1.5708).multiply(T(0, 0, l / 2))); } t.a(new THREE.ConeGeometry(H * 0.03, H * 0.07, 4).rotateX(Math.PI), '#8b7a5c', T(0, -H * 0.02, 0)); return t; }
  /** Des pyramides posées sur leur pointe, juste au-dessus du sable. */
  renversees() {
    const ici = decale(D.collines), g = this.section(290, 560), loin = maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), USURE, '', 0.62);
    for (const [s, u, H, y, ry] of [[312, 25, 46, 3.2, 0.5], [292, -34, 34, 2.4, 0.9], [352, -46, 62, 7, 0.2], [262, 52, 26, 5, 0.3], [390, 74, 80, 14, 0.7]]) { const o = this.pyramide(H, '#5f5a58').fin(loin), p = ici(s, u); o.position.copy(p); o.position.y += y; o.rotation.y = ry; g.add(o); this.tousSolides.push(o); this.pyramides.push({ g: o, y: o.position.y, v: ry }); }
    { const t = this.pyramide(20, '#5f5a58'), o = t.fin(objet), p = ici(274, 14); o.position.copy(p).add(V(2, 1.5, 0)); o.rotation.set(0.4, 0.3, 2.35); this.poser(o, g); for (const [ds, du, r] of [[0, 3, 5], [2, 9, 6], [-3, 14, 6]]) this.rond(ici(274 + ds, 14 + du), r, 9); } // celle qui est tombée
    // le sable remonte vers elles
    const n = 5200, a = new Float32Array(n * 3), b = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i % this.pyramides.length, w = this.r() * 6.283, R = this.r() ** 0.6 * 9; a.set([k, w, R], i * 3); b[i] = this.r(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(a, 3)); pg.setAttribute('k', new THREE.BufferAttribute(b, 1));
    const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.uT, uP: { value: this.pyramides.map((p) => p.g.position) }, uC: this.uCol }, vertexShader: 'attribute float k; uniform float uT; uniform vec3 uP[5]; varying float vA; void main(){ vec3 c=uP[int(position.x+.5)]; float u=fract(k+uT*(.05+.05*fract(k*17.))); float r=position.z*mix(1.,.16,smoothstep(0.,.9,u)); float w=position.y+u*5.+uT*.2; vec3 p=vec3(c.x+cos(w)*r,mix(c.y-9.,c.y+7.,u),c.z+sin(w)*r); vA=smoothstep(0.,.15,u)*smoothstep(1.,.7,u); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(46./-m.z,1.,4.); }', fragmentShader: `varying float vA; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*1.05,vA*.8);\n#include <colorspace_fragment>\n}` })); pts.frustumCulled = false; g.add(pts);
    const t = new Tas(); // obélisques brisés et dessins d'enfant gravés
    for (const [s, u, h, k] of [[256, -9, 5, 0.12], [282, 6, 7, -0.2], [305, -8, 4, 0.5], [324, 9, 8, 0.08], [338, -11, 6, -0.12]]) { const p = ici(s, u); t.base = T(p.x, p.y - 0.5, p.z, k, s, k * 0.7); t.a(new THREE.CylinderGeometry(0.62, 0.95, h, 4), '#6f6860', T(0, h / 2, 0)).a(new THREE.ConeGeometry(0.62, 0.9, 4), '#8b7a5c', T(0, h + 0.45, 0)); this.rond(p, 0.95, h); }
    this.poser(t.fin(objet2), g);
  }

  // ---------------------------------------------------------------- 430–570
  eauY = 0;
  oasis() {
    const g = this.section(840, 990), c = ici(OASIS.s, OASIS.u); this.eauY = OASIS.y;
    // l'eau garde le ciel d'avant : entier, avec un soleil
    const eau = new THREE.Mesh(new THREE.CircleGeometry(OASIS.r + 0.6, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uT: this.uT, uJ: this.uJ }, vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uJ; ${BRUIT}
        void main(){ vec3 v=normalize(vW-cameraPosition); float d=length(vW.xz-uJ.xz), o=sin(d*6.-uT*5.)*exp(-d*.5)*.03;
          vec3 n=normalize(vec3(.012*sin(vW.x*2.1+uT*.8)+.01*sin(vW.z*3.3-uT)+o,1.,.012*cos(vW.z*2.4+uT*.7)+o)); vec3 r=reflect(v,n); float y=max(r.y,0.);
          vec3 c=mix(vec3(1.,.70,.42),vec3(.95,.78,.66),smoothstep(0.,.18,y)); c=mix(c,vec3(.45,.66,.86),smoothstep(.12,.55,y)); c=mix(c,vec3(.20,.42,.74),smoothstep(.5,1.,y));
          float nu=bb(vec3(r.xz/(y+.25)*2.2+uT*.01,2.))*.6+bb(vec3(r.xz/(y+.25)*5.,4.))*.4; c=mix(c,vec3(1.,.93,.86),smoothstep(.52,.72,nu)*.75);
          vec3 so=normalize(vec3(.1,.42,-1.)); float a=dot(r,so); c+=vec3(1.,.9,.7)*smoothstep(.9965,.9985,a)*1.6+vec3(1.,.72,.4)*pow(max(a,0.),60.)*.5;
          float f=pow(1.-max(dot(-v,n),0.),2.2); c=mix(vec3(.05,.14,.20),c,.35+.65*f); float bo=smoothstep(${(OASIS.r - 1.2).toFixed(1)},${(OASIS.r + 0.4).toFixed(1)},length(vW.xz-vec2(${c.x.toFixed(2)},${c.z.toFixed(2)}))); c=mix(c,vec3(.95,.95,.9),bo*.25*step(.5,bb(vec3(vW.xz*3.,uT*.4))));
          gl_FragColor=vec4(c,1.);\n${SORTIE}\n}`,
    })); eau.position.set(c.x, OASIS.y, c.z); g.add(eau);
    // fleurs blanches : elles sortent du sable quand il approche
    const pet: THREE.BufferGeometry[] = []; for (let i = 0; i < 6; i++) { const w = i * 1.047, x = Math.cos(w), z = Math.sin(w), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.4, 0, x * 0.1 - z * 0.05, 0.5, z * 0.1 + x * 0.05, x * 0.2, 0.47, z * 0.2, 0, 0.4, 0, x * 0.2, 0.47, z * 0.2, x * 0.1 + z * 0.05, 0.5, z * 0.1 - x * 0.05], 3)); pet.push(q); }
    const tige = new THREE.CylinderGeometry(0.008, 0.012, 0.42, 3, 1, true).translate(0, 0.2, 0).toNonIndexed(), coeur = new THREE.OctahedronGeometry(0.028, 0).translate(0, 0.44, 0), col = (h: THREE.BufferGeometry, k: string) => { for (const n of Object.keys(h.attributes)) if (n !== 'position') h.deleteAttribute(n); const e = new THREE.Color(k), n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) f.set([e.r, e.g, e.b], i * 3); h.setAttribute('color', new THREE.BufferAttribute(f, 3)); return h; };
    const geo = mergeGeometries([...pet.map((q) => col(q, '#f6f4ee')), col(tige, '#4f6a4c'), col(coeur, '#e8c65a')]), pl: [number, number, number][] = []; for (let i = 0; i < 3300; i++) { const w = this.r() * 6.283, R = OASIS.r + 0.7 + this.r() ** 1.5 * 24; pl.push([OASIS.s + Math.sin(w) * R, OASIS.u + Math.cos(w) * R, this.entre(0.7, 1.5)]); } for (let i = 0; i < 420; i++) pl.push([this.entre(848, 898), this.entre(-7, 7) * (1 + this.r()), this.entre(0.6, 1.1)]);
    this.champ(geo, pl, g); const pf: [number, number, number][] = []; for (let i = 0; i < 260; i++) { const s = this.entre(BOUCHE - 48, BOUCHE - 1); pf.push([s, (this.r() < 0.5 ? -1 : 1) * this.entre(1.2, 4), this.entre(0.7, 1.2)]); } this.champ(geo, pf, this.section(BOUCHE - 60, BOUCHE + 10));
    // palmiers morts, blancs comme du sel
    const t = new Tas(); for (let i = 0; i < 9; i++) { const w = i * 0.74 + 0.3, R = OASIS.r + 2.2 + (i % 3) * 2.4, p = ici(OASIS.s + Math.sin(w) * R, OASIS.u + Math.cos(w) * R), h = this.entre(5.5, 9), k = this.entre(-1.6, 1.6); t.base = T(p.x, p.y - 0.2, p.z, 0, w); t.a(tube([[0, 0, 0], [k * 0.25, h * 0.35, 0.1], [k * 0.7, h * 0.7, 0], [k, h, 0]], 0.24, 0.13, 10, 7), '#cfc9b8'); for (let j = 0; j < 11; j++) t.a(new THREE.TorusGeometry(0.2 - j * 0.006, 0.03, 4, 7).rotateX(Math.PI / 2), '#a9a290', T(k * (j / 11) ** 1.5, (h * (j + 0.5)) / 11, 0)); for (let j = 0; j < 9; j++) { const a = j * 0.698 + 0.2, x = Math.cos(a), z = Math.sin(a), L = this.entre(1.9, 2.7); for (let q = 0; q < 9; q++) { const e = q / 9, r = e * L, y = h + 0.5 * Math.sin(e * 2.2) - e * e * 1.6; for (const s of [-1, 1]) { const f = new THREE.BufferGeometry(), l = 0.55 * Math.sin(e * 2.6 + 0.35); f.setAttribute('position', new THREE.Float32BufferAttribute([k + x * r, y, z * r, k + x * (r + 0.12), y + 0.01, z * (r + 0.12), k + x * (r + 0.24) - z * s * l, y - 0.22, z * (r + 0.24) + x * s * l], 3)); t.a(f, '#e2dccb'); } } } this.rond(p, 0.28, h); }
    for (let i = 0; i < 24; i++) { const w = this.r() * 6.283, R = OASIS.r + this.entre(-0.4, 1.4), p = ici(OASIS.s + Math.sin(w) * R, OASIS.u + Math.cos(w) * R), e = this.entre(0.15, 0.5); t.base = new THREE.Matrix4(); t.a(new THREE.DodecahedronGeometry(e, 0).scale(1.2, 0.6, 1), '#b5ae9f', T(p.x, p.y, p.z, 0, w)); }
    this.poser(t.fin(maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: '#4a4c55' }), 'diffuseColor.rgb*=.8+.3*bb(vMonde*5.);')), g);
  }
  champ(geo: THREE.BufferGeometry, l: [number, number, number][], g: THREE.Group) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uT = this.uT; s.uniforms.uJ = this.uJ; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec3 uJ; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 oo=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float dj=length(oo.xz-uJ.xz), k=smoothstep(27.+4.*sin(oo.x*3.1),13.,dj); transformed*=vec3(.25+.75*k,k,.25+.75*k); transformed.x+=sin(uT*1.4+oo.x*.8+oo.z*.5)*.06*transformed.y; transformed.y-=.03*(1.-k); vH=transformed.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.26+.50*smoothstep(.05,.5,vH)+.12*smoothstep(.45,.62,vH);'); }; m.customProgramCacheKey = () => 'fleurs';
    const im = new THREE.InstancedMesh(geo, m, l.length), M = new THREE.Matrix4(); l.forEach(([s, u, e], i) => { const p = ici(s, u); im.setMatrixAt(i, M.copy(T(p.x, p.y - 0.02, p.z, this.entre(-0.15, 0.15), this.r() * 6.28, this.entre(-0.15, 0.15), e))); }); im.frustumCulled = false; g.add(im);
  }

  // ---------------------------------------------------------------- 570–730 : la mer rouge
  mer() {
    const ici = decale(D.mer), g = this.section(1180, 1440), m = new THREE.Mesh(new THREE.PlaneGeometry(1100, 900, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uB: { value: V() }, uD: { value: 0.005 } }, vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `varying vec3 vW; uniform float uT,uD; uniform vec3 uB; ${BRUIT} void main(){ float d=length(vW-cameraPosition); vec2 w=vW.xz; float o=sin(w.x*.11-uT*.7+bb(vec3(w*.05,1.))*6.)*.5+.5, q=bb(vec3(w*.35-uT*.25,uT*.12))*.6+bb(vec3(w*1.1+uT*.3,3.))*.4; vec3 c=mix(vec3(.17,.012,.02),vec3(.52,.045,.05),o*.55+q*.45); c+=vec3(.75,.30,.26)*smoothstep(.72,.78,q)*smoothstep(120.,10.,d); vec3 v=normalize(vW-cameraPosition); c+=vec3(.85,.42,.36)*pow(max(dot(reflect(v,normalize(vec3((q-.5)*.5,1.,(o-.5)*.3))),normalize(vec3(.1,.42,-1.))),0.),26.)*.75; float b=d*uD*.62; gl_FragColor=vec4(mix(uB,c,exp(-b*b)),1.);\n${SORTIE}\n}` })); this.merU = (m.material as THREE.ShaderMaterial).uniforms; const p = ici(645, 0); m.position.set(p.x + 566, -4.2, p.z); g.add(m);
    // cargo couché sur la grève, étrave vers la dune
    const t = new Tas(), c = ici(636, 62), n = 16, L = 62, coupe = (k: number): [number, number][] => { const w = 6.2 * Math.sin(Math.PI * Math.min(1, Math.max(0.03, k * 1.08)) * 0.5) ** 0.55 * (k > 0.9 ? 1 - (k - 0.9) * 2 : 1), y = 1.6 * (1 - k) ** 3; return [[-w, 9 + y], [-w * 0.96, 4], [-w * 0.55, 0.6], [0, 0], [w * 0.55, 0.6], [w * 0.96, 4], [w, 9 + y]]; }; t.base = T(c.x, -8.4, c.z, 0.04, 1.15, 0.34);
    for (let i = 0; i < n; i++) { const a = coupe(i / n), b = coupe((i + 1) / n), z0 = L * (0.5 - i / n), z1 = L * (0.5 - (i + 1) / n), q: number[] = [], q2: number[] = []; for (let j = 0; j < 6; j++) { if (i === 6 && j < 2) continue; const d = j === 0 || j === 5 ? q2 : q; d.push(a[j][0], a[j][1], z0, a[j + 1][0], a[j + 1][1], z0, b[j + 1][0], b[j + 1][1], z1, a[j][0], a[j][1], z0, b[j + 1][0], b[j + 1][1], z1, b[j][0], b[j][1], z1); } const pont = [a[0][0], a[0][1] - 0.5, z0, a[6][0], a[6][1] - 0.5, z0, b[6][0], b[6][1] - 0.5, z1, a[0][0], a[0][1] - 0.5, z0, b[6][0], b[6][1] - 0.5, z1, b[0][0], b[0][1] - 0.5, z1]; for (const [l, k] of [[q, '#7a3426'], [q2, '#39414a'], [pont, '#5a4a3c']] as const) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(l as number[], 3)); t.a(h, k); } }
    t.b(9, 7, 7, '#8f8b80', 0, 12.4, -22).b(10.5, 1.4, 4, '#8f8b80', 0, 16.6, -21).b(8.4, 1, 0.2, '#101317', 0, 14.8, -18.45).r(1.5, 1.4, 5, '#7a3426', 0, 18.5, -25).r(0.3, 0.2, 13, '#6d6458', 0, 15, 8).b(0.3, 0.3, 11, '#6d6458', 0, 17, 4, 0.5).r(0.25, 0.16, 11, '#6d6458', 0, 15, -6); for (let i = 0; i < 6; i++) t.b(3.6, 2.4, 5.4, ['#7c4030', '#46505a', '#6b6a48'][i % 3], (i % 2 ? 2 : -2), 9.9 + (i > 3 ? 2.4 : 0), 12 - (i >> 1) * 6, 0, i === 5 ? 0.3 : 0); this.poser(t.fin(maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), USURE, '', 0.7)), g);
  }
  merU!: Record<string, THREE.IUniform>;
  dalles() {
    const g = this.section(1200, 1430), t = new Tas(); for (const [s, u] of DALLES) { const p = ici(s, u), w = this.entre(-0.4, 0.4); t.base = T(p.x, p.y, p.z, this.entre(-0.04, 0.04), w, this.entre(-0.05, 0.05)); t.b(5.4, 1.4, 4.2, '#8d8677', 0, -0.4, 0).b(4.6, 0.2, 3.4, '#7b7467', 0, 0.32, 0); for (let i = 0; i < 4; i++) t.b(0.9, 0.05, 0.5, '#57524a', -1.5 + i, 0.43, i % 2 ? 0.6 : -0.6); this.obstacles.push({ x: p.x, z: p.z, dx: 2.5, dz: 1.9, lacet: w, bas: p.y - 6, haut: p.y + 0.4 }); }
    // ce qu'il recrache : bottes de pierre, roues, ossements polis
    for (let i = 0; i < 30; i++) { const p = ici(this.entre(1262, 1348), this.entre(-17, 17)); t.base = T(p.x, p.y, p.z, this.r(), this.r() * 6, this.r()); if (i % 3 === 0) t.a(tube([[0, 0, 0], [0.3, 0.9, 0], [0.1, 1.9, 0.3]], 0.14, 0.05, 7, 5), '#c9bfa8'); else if (i % 3 === 1) t.a(new THREE.TorusGeometry(0.42, 0.07, 5, 14), '#3c3630'); else t.b(0.5, 0.3, 0.8, '#5a5e45'); }
    this.poser(t.fin(objet2), g);
  }

  // ---------------------------------------------------------------- 740–830 : le camp
  camp() {
    const g = this.section(1380, 1600), t = new Tas(), c = ici(LIEUX.stg, 0);
    { const p = ici(LIEUX.stg + 5, -4.4); t.base = T(p.x, p.y, p.z, 0, 0.6); const q = (l: number[], k: string) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); t.a(h, k); }; for (const s of [-1, 1]) q([0, 2.2, -2, s * 1.7, 0, -2, s * 1.7, 0, 2, 0, 2.2, -2, s * 1.7, 0, 2, 0, 2.0, 2], s > 0 ? '#6e6b50' : '#605d46'); q([0, 2.2, -2, -1.7, 0, -2, 1.7, 0, -2], '#55523e'); t.r(0.04, 0.04, 2.3, '#4a3c2e', 0, 1.1, 2); this.boite(p, 1.4, 1.8, 0.6, 1.7); }
    for (const [s, u, r, k] of [[1.6, 2.6, 0.4, 1], [2.4, 3.4, 1.2, 0], [-3, -3.6, 0.2, 0], [0, 0.1, 0.05, 0]]) { const p = ici(LIEUX.stg + s, u); this.caisse(t, p.x, p.y - 0.03, p.z, r, 1.05, !!k); this.boite(p, 0.52, 0.28, r, 0.44); }
    { const p = ici(LIEUX.stg - 0.2, 1.0); t.base = T(p.x, p.y, p.z); t.b(0.22, 0.03, 0.22, '#2b2a28', 0, 0.02, 0).b(0.22, 0.03, 0.22, '#2b2a28', 0, 0.36, 0); for (const [x, z] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) t.r(0.008, 0.008, 0.34, '#2b2a28', x, 0.19, z); const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: '#ffc169', fog: false })); f.position.set(p.x, p.y + 0.16, p.z); g.add(f); this.lumieres.push({ p: p.clone().add(V(0, 0.5, 0)), c: '#ffa552', i: 15, r: 16, on: true }); }
    this.poser(t.fin(objet2), g); this.stg.add(construire('stg44')); this.stg.position.copy(c).add(V(0, 0.55, 0)); this.stg.rotation.set(0.05, 1.3, 1.45); g.add(this.stg);
  }

  // ---------------------------------------------------------------- 930–1040 : la montagne et le puits
  montagne() {
    const ici = decale(D.montagne), g = this.section(1700, 1960), t = new Tas(), p0 = ici(1000, 0), y0 = p0.y;
    // paroi de grès fendue, percée d'une bouche
    { const X = 44, Y = 22, pos: number[] = [], h = (i: number, j: number) => { const u = -15 + (30 * i) / X, y = -1 + (22 * j) / Y, n = Math.sin(u * 1.7 + j) * 0.35 + Math.sin(y * 2.1 + u * 0.6) * 0.45 + Math.sin(u * 4.1) * 0.2, b = Math.hypot(u / 2.6, (y - 1.4) / 2.7); return V(p0.x + u, y0 + y, p0.z + 0.3 - Math.max(0, y) * 0.1 + n * Math.min(1, Math.max(0, b - 0.9))); }; for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) { const u = -15 + (30 * (i + 0.5)) / X, y = -1 + (22 * (j + 0.5)) / Y; if (Math.abs(u) < 1.75 && y < 2.95) continue; const [a, b, c, d] = [h(i, j), h(i + 1, j), h(i + 1, j + 1), h(i, j + 1)]; for (const q of [a, b, c, a, c, d]) pos.push(q.x, q.y, q.z); } const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.a(w, '#8a7a64'); }
    // galerie : planches noires, cadres, rails, wagonnet
    const bois = '#5b4431', nuit = '#0b0a0b'; for (let i = 0; i < 15; i++) { const p = ici(1000 + i * 2.1, 0), z = p.z - 0.1; t.base = new THREE.Matrix4(); for (const s of [-1, 1]) t.b(0.24, 3, 0.26, bois, p.x + s * 1.62, y0 + 1.4, z, 0, 0, s * 0.05).b(0.12, 3.2, 2.2, i % 4 ? '#2a2019' : '#33271e', p.x + s * 1.86, y0 + 1.4, z - 1.05); t.b(3.7, 0.28, 0.28, bois, p.x, y0 + 2.95, z, 0, 0, this.entre(-0.03, 0.03)).b(3.9, 0.12, 2.2, '#2a2019', p.x, y0 + 3.12, z - 1.05).b(3.9, 0.1, 2.2, '#3a3028', p.x, y0 - 0.04, z - 1.05); } t.b(4.4, 3.8, 0.3, nuit, p0.x, y0 + 1.5, p0.z - 31.5);
    t.b(4.3, 0.42, 0.5, bois, p0.x, y0 + 3.05, p0.z + 0.45, 0, 0, 0.03).b(0.42, 3.3, 0.5, bois, p0.x - 1.85, y0 + 1.4, p0.z + 0.45, 0, 0, 0.04).b(0.42, 3.3, 0.5, bois, p0.x + 1.85, y0 + 1.4, p0.z + 0.45, 0, 0, -0.05).b(1.7, 0.42, 0.06, '#8d8265', p0.x - 0.1, y0 + 3.55, p0.z + 0.62, 0, 0, -0.07);
    for (const s of [-0.42, 0.42]) for (let i = 0; i < 26; i++) { const p = ici(976 + i * 2, 0), q = ici(978 + i * 2, 0), sp = 976 + i * 2; const y = sp >= 998 ? y0 : p.y; t.b(0.07, 0.1, 2.08, '#4d4540', (p.x + q.x) / 2 + s, y + 0.09, (p.z + q.z) / 2, 0, Math.atan2(p.x - q.x, p.z - q.z)); if (s < 0) for (let k = 0; k < 2; k++) t.b(1.25, 0.07, 0.2, bois, p.x, y + 0.02, p.z - k, 0, this.entre(-0.05, 0.05)); }
    { const p = ici(984, 2.6); t.base = T(p.x, p.y + 0.15, p.z, 0.1, 0.5, 0.42); t.b(1.1, 0.75, 1.5, '#4f4a45', 0, 0.75, 0).b(0.98, 0.1, 1.38, nuit, 0, 1.1, 0); for (const [x, z] of [[-0.45, 0.45], [0.45, 0.45], [-0.45, -0.45], [0.45, -0.45]]) t.r(0.2, 0.2, 0.08, '#2b2a28', x, 0.22, z, 0, 0, Math.PI / 2); this.boite(p, 0.7, 0.9, 0.5, 1.1); }
    for (const s of [-1, 1]) { const p = ici(1000, s * 1.95); this.boite(p, 0.3, 30, 0, 12); }
    this.poser(t.fin(maison(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), 'float g1=bb(vMonde*1.7)*.55+bb(vMonde*6.3)*.45; diffuseColor.rgb*=.6+.6*g1;')), g);
    // deux mains de colosse, à demi noyées, ouvertes autour du passage
    const h = main(0.42); for (const s of [-1, 1]) { const p = ici(978, s * 15), o = new THREE.Mesh(h, roc('#a79c88', 0.7)); o.scale.set(s * 27, 27, 27); if (s < 0) o.scale.x = -27; o.position.copy(p).add(V(0, 4, 0)); o.rotation.set(0.12, -s * 0.75, s * 0.2, 'YXZ'); o.castShadow = o.receiveShadow = true; (o.material as THREE.Material).side = THREE.DoubleSide; this.poser(o, g); this.rond(p, 6, 30); }
    // lanterne qui se balance sous le linteau
    this.balance = new THREE.Group(); this.balance.position.set(p0.x, y0 + 2.85, p0.z + 0.4); const l = new Tas(); l.r(0.008, 0.008, 0.5, '#2b2a28', 0, -0.25, 0).b(0.2, 0.03, 0.2, '#2b2a28', 0, -0.5, 0).b(0.2, 0.03, 0.2, '#2b2a28', 0, -0.8, 0); for (const [x, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) l.r(0.008, 0.008, 0.3, '#2b2a28', x, -0.65, z); const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 1.6, 1), new THREE.MeshBasicMaterial({ color: '#ffc169', fog: false })); f.position.y = -0.66; this.balance.add(l.fin(), f); g.add(this.balance); this.lumieres.push({ p: V(p0.x, y0 + 2.1, p0.z + 0.6), c: '#ff9a48', i: 15, r: 22, on: true });
  }

  // ---------------------------------------------------------------- les soldats de pierre
  soldats() {
    const M = this.monde.moules, place: Partial<Record<NomPose, THREE.Matrix4[]>> = {}, civils: Partial<Record<NomPose, THREE.Matrix4[]>> = {}, mettre = (n: NomPose, s: number, u: number, ry: number, enfoui = 0.04, rx = 0, rz = 0, civil = false, force = false) => { const p = ici(s, u); if (!force && this.obstacles.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < (o.r ?? Math.min(o.dx!, o.dz!)) + 0.45)) return; ((civil ? civils : place)[n] ??= []).push(T(p.x, p.y - enfoui, p.z, rx, ry, rz, this.entre(0.97, 1.06))); this.obstacles.push({ x: p.x, z: p.z, r: 0.34, bas: p.y - 2, haut: p.y + 1.7 - enfoui }); }, O = Math.PI, A = (n: number) => this.entre(-n, n);
mettre('accable', 6.2, -1.9, 0.6); mettre('implorant', 14, 3.2, O); mettre('fuyard', 19, -2.2, 0.2); mettre('protecteur', 22, 5.4, O); mettre('fuyard', 30, 4.8, -0.3); mettre('implorant', 34, -3.6, O + 0.2); mettre('priant', 44, 2.0, O); mettre('fuyard', 48, -5.8, 0.5); mettre('priant', 64, -2.6, O - 0.2); mettre('implorant', 68, 2.4, O); mettre('pieta', 80, -4.6, 0.7);
    for (let i = 0; i < 26; i++) mettre((['fuyard', 'implorant', 'accable', 'priant', 'fuyard'] as const)[i % 5], this.entre(2, 98), (i % 2 ? 1 : -1) * this.entre(5, 28), i % 5 === 1 || i % 5 === 3 ? O + A(0.4) : A(1), this.r() ** 2 * 0.9, A(0.12), A(0.12));
    for (let i = 0; i < 10; i++) mettre(i % 2 ? 'fuyard' : 'implorant', this.entre(262, 400), (i % 2 ? 1 : -1) * this.entre(3, 10), i % 2 ? A(1) : O, this.entre(0, 0.8), A(0.1), A(0.15));
    for (let i = 0; i < 18; i++) { const w = i * 0.349, R = 11 + (i % 2) * 2.4; mettre('priant', 452 + Math.cos(w) * R, 25 + Math.sin(w) * R, Math.atan2(-Math.sin(w), Math.cos(w)), 0.08); } // à genoux autour d'une pointe
    for (let i = 0; i < 7; i++) { if (i === 2) continue; const w = i * 0.9 + 1.5, s = LIEUX.stg - 2.6 + Math.cos(w) * 2.9, u = 0.2 + Math.sin(w) * 2.9; mettre('accable', s, u, Math.atan2(-Math.sin(w), Math.cos(w)), 0.02); } // six hommes autour d'une lanterne
    for (let i = 0; i < 12; i++) mettre('fuyard', this.entre(1505, 1636), (i % 2 ? 1 : -1) * this.entre(3.5, 11), A(3), this.entre(0, 0.7), A(0.1), A(0.2));
    for (let i = 0; i < 34; i++) mettre(i % 4 === 3 ? 'priant' : 'protecteur', BOUCHE - 50 + Math.floor(i / 2) * 2.55 + A(0.4), (i % 2 ? 1 : -1) * (2.3 + (i % 3) * 0.35 + A(0.2)), O + A(0.15), 0.05); // ils y allaient tous
    for (const q of this.demandes) mettre(q.n, q.s, q.u, q.ry, q.bas ?? 0.03, q.rx ?? 0, 0, q.civil, q.force);
    const nu = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (k !== 'position') n.deleteAttribute(k); return n; }, tete = [nu(geoCrane()), nu(CASQUE()), nu(new THREE.CylinderGeometry(0.034, 0.03, 0.05, 10)).applyMatrix4(T(0, -0.06, 0.098, Math.PI / 2 + 0.3)), ...[-1, 1].map((c) => nu(new THREE.CylinderGeometry(0.029, 0.027, 0.018, 12)).applyMatrix4(T(c * 0.036, 0.008, 0.088, Math.PI / 2, c * 0.25)))];
    // les civils se sont bandé les yeux ; cela n'a rien changé
    const teteCivile = [nu(geoCrane()), nu(geoCheveux('courts')), nu(new THREE.CylinderGeometry(1, 1, 0.034, 16, 1, true).scale(0.093, 1, 0.108)).applyMatrix4(T(0, 0.012, -0.004, 0.06))];
    for (const [lieu_, T_] of [[place, tete], [civils, teteCivile]] as const) for (const n of Object.keys(lieu_) as NomPose[]) { const l = lieu_[n]!, f = (b: THREE.BufferGeometry) => { const g = mergeGeometries([nu(b), ...M.tetes[n].flatMap((h) => T_.map((q) => q.clone().applyMatrix4(h)))]); g.computeVertexNormals(); return g; }, im = (g: THREE.BufferGeometry, o: boolean) => { const q = new THREE.InstancedMesh(g, statufie, l.length); q.castShadow = o; q.receiveShadow = true; q.frustumCulled = false; this.groupe.add(q); return q; }, gl = f(M.loin[n]), cible = new THREE.InstancedMesh(gl, statufie, l.length); l.forEach((m, i) => cible.setMatrixAt(i, m)); this.tousSolides.push(cible); this.lots.push({ pres: im(f(M.pres[n]), true), loin: im(gl, false), tous: l }); }
  }
  rochers() {
    const g = this.section(0, 2000), t = new Tas(); for (let i = 0; i < 70; i++) { const s = i < 30 ? this.entre(1500, 1640) : i < 46 ? this.entre(842, 890) : i < 58 ? this.entre(430, 486) : this.entre(1192, 1262), u = (this.r() < 0.5 ? -1 : 1) * this.entre(4, 17), p = ici(s, u), e = 0.4 + this.r() ** 2 * 1.7; if (Math.abs(s - LIEUX.c96) < 6 || this.obstacles.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < e + 1)) continue; t.base = new THREE.Matrix4(); t.a(new THREE.IcosahedronGeometry(e, 1).scale(1, this.entre(0.8, 1.7), this.entre(0.7, 1.1)), '#776e61', T(p.x, p.y + e * 0.15, p.z, this.r(), this.r() * 6, this.r())); if (e > 0.5) this.rond(p, e * 0.85, e); } const o = t.fin(); this.groupe.add(o); this.tousSolides.push(o); void g;
  }
  /** Des pierres géantes traversent le ciel, sans raison. */
  ciel() {
    const mat = roc('#6d6a70', 0.42); for (let i = 0; i < 9; i++) { const e = [58, 24, 36, 16, 70, 28, 20, 44, 12][i], g = new THREE.IcosahedronGeometry(e, 2), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k) / e, y = a.getY(k) / e, z = a.getZ(k) / e, f = 1 + 0.2 * Math.sin(x * 3.1 + i) + 0.16 * Math.sin(y * 4.3 + z * 2.7 + i * 2) + 0.07 * Math.sin(x * 9 + z * 8); a.setXYZ(k, x * e * f * 1.25, y * e * f * (y > 0 ? 0.55 : 1.05), z * e * f); } g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; this.groupe.add(o); this.pierres.push({ o, p: V([-420, -150, 190, 60, 330, -260, 300, -330, 110][i], [150, 70, 260, 62, 210, 280, 110, 60, 175][i], [-330, -330, -150, -420, -260, -120, -300, 120, -380][i]), v: V(2.2 + (i % 4) * 1.1, 0, 0.3 * ((i % 3) - 1)), w: V(0.01 + i * 0.002, 0.02, 0.008) }); }
  }
  grains() {
    const n = 2600, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = this.r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.uT, uJ: this.uJ, uK: this.uGrain, uC: this.uCol }, vertexShader: 'uniform float uT,uK; uniform vec3 uJ; varying float vA; void main(){ float v=6.+uK*22.; vec3 q=position*vec3(44.,15.,44.); q.x+=uT*v*(.7+.6*position.y); q.z+=uT*2.*position.x+sin(uT*1.7+position.x*40.)*.8; q.y+=sin(uT*2.3+position.z*50.)*.7; vec3 p=mod(q-uJ-vec3(22.,0.,22.),vec3(44.,15.,44.))+uJ-vec3(22.,1.8,22.); p.y=uJ.y-1.8+mod(q.y,15.)*mix(.25,1.,uK); vec4 m=modelViewMatrix*vec4(p,1.); vA=step(position.y*.999,uK*1.1+.08)*smoothstep(24.,8.,-m.z); gl_Position=projectionMatrix*m; gl_PointSize=clamp((14.+90.*uK)/-m.z,1.,3.+15.*uK); }', fragmentShader: `varying float vA; uniform vec3 uC; uniform float uK; void main(){ if(vA<.02||abs(gl_PointCoord.y-.5)>mix(.5,.09,smoothstep(.2,.8,uK))) discard; gl_FragColor=vec4(uC,vA*.6);\n#include <colorspace_fragment>\n}` })); p.frustumCulled = false; this.groupe.add(p);
  }

  /** Un colosse change de geste ; un rocher touche le sol. */
  surColosse: (p: THREE.Vector3) => void = () => {}; surChute: (p: THREE.Vector3, r: number) => void = () => {};
  // ---------------------------------------------------------------- vie
  /** Une empreinte de botte sous le joueur. */
  marquer(x: number, z: number, lacet: number) { const im = this.pas.im, i = this.pas.n++ % 90, c = this.pas.n % 2 ? 0.13 : -0.13; const X = x + Math.cos(lacet) * c, Z = z - Math.sin(lacet) * c; im.setMatrixAt(i, T(X, hauteur(X, Z) + 0.012, Z, 0, lacet)); im.count = Math.min(90, this.pas.n); im.instanceMatrix.needsUpdate = true; }
  /** Vide les traces et ramène la piste de l'enfant devant le joueur. */
  replacer(s: number) { this.pisteS = s; this.pas.n = 0; this.pas.im.count = 0; this.tri.x = 1e9; for (const v of [...this.vers, this.monstre]) v.arreter(); this.bosse.visible = false; }

  avancer(dt: number, t: number, j: THREE.Vector3, tempete: number, traces: boolean) {
    this.uT.value = t; this.uJ.value.copy(j); this.uGrain.value = 0.1 + 0.9 * tempete; const s = avance(j.z);
    for (const q of this.troncons) q.g.visible = s > q.s0 - 330 && s < q.s1 + 60;
    if (Math.hypot(this.tri.x - j.x, this.tri.z - j.z) > 4) { this.tri.copy(j); for (const l of this.lots) { let a = 0, b = 0; for (const m of l.tous) { const e = m.elements, d = Math.hypot(e[12] - j.x, e[14] - j.z); if (d < 17) l.pres.setMatrixAt(a++, m); else if (d < 150) l.loin.setMatrixAt(b++, m); } l.pres.count = a; l.loin.count = b; l.pres.instanceMatrix.needsUpdate = l.loin.instanceMatrix.needsUpdate = true; } }
    // la piste : quelqu'un marche devant, qu'on ne voit pas
    this.piste.visible = traces; if (traces) { const but = Math.min(BOUCHE - 15, s + 25); if (this.pisteS < s - 6) this.pisteS = s - 6; if (this.pisteS < but) this.pisteS += dt * 3.1; const n = Math.floor(this.pisteS / 0.36), l = Math.min(130, n); for (let i = 0; i < l; i++) { const k = (n - i) * 0.36, u = Math.sin(k * 0.11) * Math.min(1.5, bord(k, 1) * 0.4) + ((n - i) % 2 ? 0.075 : -0.075), p = ici(k, u, 0.014), q = ici(k + 0.5, Math.sin((k + 0.5) * 0.11) * Math.min(1.5, bord(k, 1) * 0.4)); this.piste.setMatrixAt(i, T(p.x, p.y, p.z, 0, Math.atan2(p.x - q.x, p.z - q.z))); } this.piste.count = l; this.piste.instanceMatrix.needsUpdate = true; }
    for (const p of this.pierres) { p.p.addScaledVector(p.v, dt); if (p.p.x > 520) p.p.x -= 1040; p.o.position.set(j.x + p.p.x, p.p.y + Math.sin(t * 0.1 + p.p.z) * 6, j.z + p.p.z); p.o.rotation.x += p.w.x * dt; p.o.rotation.y += p.w.y * dt; }
    this.pyramides.forEach((p, i) => { p.g.position.y = p.y + Math.sin(t * 0.25 + i * 1.7) * 0.7; p.g.rotation.y = p.v + t * 0.008 * (i % 2 ? -1 : 1); });
    { const a = this.drapeau.geometry.attributes.position as THREE.BufferAttribute, b = this.drapeau.userData.base as Float32Array; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setXYZ(i, x * 0.93, b[i * 3 + 1] - x * x * 0.09, Math.sin(t * 5 - x * 3.4 + b[i * 3 + 1]) * 0.16 * x); } a.needsUpdate = true; }
    this.balance.rotation.set(Math.sin(t * 1.3) * 0.12, 0, Math.sin(t * 1.7) * 0.2); const f = 0.82 + 0.12 * Math.sin(t * 13) + 0.1 * Math.sin(t * 7.3); void f; // quatre lampes pour toutes les flammes : on éclaire les plus proches
    { const l = this.lumieres.filter((q) => q.on).sort((a, b) => a.p.distanceToSquared(j) - b.p.distanceToSquared(j)); this.lampes.forEach((o, i) => { const q = l[i]; if (!q || q.p.distanceTo(j) > 60) { o.intensity = 0; return; } const h = q.p.x * 3.1 + q.p.z; o.position.copy(q.p); o.color.set(q.c); o.distance = q.r; o.intensity = q.i * (q.casse ? (Math.sin(t * 31 + h) + Math.sin(t * 7.7 + h) > 0.2 ? 1 : 0.08) : 0.82 + 0.12 * Math.sin(t * 13 + h) + 0.1 * Math.sin(t * 7.3 + h)); }); }
    for (const a of this.anime) a(dt, t, j);
    for (const q of this.colosses) { const vu = Math.abs(q.s - s) < 330; q.c.groupe.visible = vu; if (!vu) continue; q.t -= dt; if (q.t < 0) { q.t = 13 + this.r() * 12; q.g = (q.g + 1 + Math.floor(this.r() * (GESTES.length - 1))) % GESTES.length; this.surColosse(q.p); } q.c.poser(dt, GESTES[q.g], j); }
    for (const c of this.chutes) if (c.t >= 0 && c.t < 1.7) { c.t += dt; const k = Math.max(0, c.t - 0.75); c.o.visible = c.t > 0.3; const y = c.sol.y + 15 - 0.5 * 34 * k * k; c.o.position.set(c.sol.x, Math.max(c.sol.y + c.r * 0.45, y), c.sol.z); c.o.rotation.set(c.t * 2.2, c.s, c.t * 1.7); if (y <= c.sol.y + c.r * 0.45) { c.t = 2; c.b.bas = c.sol.y - 5; this.surChute(c.sol, c.r); } }
    for (const v of [...this.vers, this.monstre]) v.avancer(dt, t);
  }
}

/** Le casque, repris sur les statues et les tombes. */
let casque_: THREE.BufferGeometry | undefined;
export function CASQUE() { return (casque_ ??= coque(18, 0.002, 8)).clone(); }
