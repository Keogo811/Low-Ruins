// La plaine, les ruines et les statues.
import * as THREE from 'three';
import { tr } from './langue';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { sculpter, mailler, type NomPose } from './sculpture';
import { BRUME } from './ciel';
import { paliers, SORTIE } from './retro';
import { dansOasis, dune, enSable } from './dunes';
import { enMer, solMer } from './large';
import { enRuines, solRuines } from './ruines';
import { enCieux, solCieux } from './iles';
import { dansEtang, enMine, RIVE, solMine, M0 } from './galeries';
import { geoCrane, geoCheveux, teteCauchemar, type Coiffure } from './perso';

export function creerAlea(g: number) {
  return () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const fenetre = (z: number, a: number, b: number, c: number, d: number) => { const m = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }; return m((a - z) / (a - b)) * m((z - d) / (c - d)); };
/** Niveau de l'eau dans la mer de verre. */
export const EAU = -0.02;
export const dansEau = (z: number, x = 1e9) => (z < -134 && z > -238) || (enSable(z) && dansOasis(x, z)) || (enMine(z) && (dansEtang(x, z) || M0 - z > RIVE));

/** Relief : la plaine, puis un ravin, puis une mer sans fond apparent. */
export function hauteur(x: number, z: number) {
  if (enSable(z)) return dune(x, z); if (enMine(z)) return solMine(x, z); if (enMer(z)) return solMer(x, z); if (enRuines(z)) return solRuines(x, z); if (enCieux(z)) return solCieux(x, z);
  if (z > 400) return 0; // salle d'essai
  const ax = Math.abs(x), loin = Math.min(1, Math.max(0, (ax - 14) / 60)), mer = fenetre(z, -120, -134, -238, -250), ravin = fenetre(z, -12, -34, -96, -114);
  const pente = Math.min(1, Math.max(0, (ax - 15) / 24));
  const h = Math.sin(x * 0.11 + z * 0.05) * 0.16 + Math.sin(z * 0.13 - x * 0.07) * 0.14 + loin * (Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.037) * 3.2 + 1.8)
    + ravin * pente * pente * (3 - 2 * pente) * (17 + Math.sin(z * 0.17 + x * 0.05) * 3 + Math.sin(x * 0.3) * 0.8);
  return h + (-0.14 - h) * mer;
}

export interface Obstacle { x: number; z: number; bas: number; haut: number; r?: number; dx?: number; dz?: number; lacet?: number; /** Tissu : il cache, mais on passe. */ mou?: boolean }
/** Paroi où une ombre peut se coller. */
export interface Perchoir { p: THREE.Vector3; n: THREE.Vector3; haut: number }

export const DEPART = new THREE.Vector3(0, 0, 112);
export const RUBAN = new THREE.Vector3(0, 0, -302);
/** Au-delà de cette limite on est dans la nef : les ombres n'entrent pas. */
export const SEUIL_NEF = -262;

/** Pierre usée : salissures, coulures et cendre déposée sur les faces du dessus. */
function pierre(couleur: string, cendre: number, plat: boolean, map?: THREE.Texture) {
  const m = new THREE.MeshLambertMaterial({ color: couleur, flatShading: plat, map: map ?? null });
  m.onBeforeCompile = (s) => {
    paliers(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 pm=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pm=instanceMatrix*pm;
        #endif
        vMonde=(modelMatrix*pm).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMonde;
      float hh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float bb(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float g1=bb(vMonde*1.3)*.6+bb(vMonde*5.1)*.4;
        float coul=bb(vec3(vMonde.x*4.,vMonde.y*.35,vMonde.z*4.));
        diffuseColor.rgb*=.62+.55*g1;
        diffuseColor.rgb*=1.-.38*smoothstep(.5,.8,coul);
        diffuseColor.rgb*=.93+.14*bb(vMonde*38.);
        vec3 nf=normalize(cross(dFdx(vMonde),dFdy(vMonde)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.37,.38),${cendre.toFixed(2)}*smoothstep(.45,.95,nf.y+(g1-.5)*.4));`);
  };
  m.customProgramCacheKey = () => 'pierre' + cendre + !!map;
  return m;
}

/** Enseignes et fenêtres allumées : gardées pour une future zone. */
const ZONE_NEON: boolean = false;

interface Tete { p: THREE.Vector3; q: THREE.Quaternion; base: THREE.Quaternion; e: THREE.Vector3; n: NomPose; i: number }

export class Monde {
  groupe = new THREE.Group();
  obstacles: Obstacle[] = [];
  perchoirs: Perchoir[] = [];
  /** Corps sculptés, réutilisés pour les soldats du désert. */
  moules!: { pres: Record<NomPose, THREE.BufferGeometry>; loin: Record<NomPose, THREE.BufferGeometry>; tetes: Record<NomPose, THREE.Matrix4[]> };
  /** Ce que les balles peuvent toucher. */
  solides: THREE.Mesh[] = [];
  ruban = new THREE.Group();
  private morceaux: THREE.BufferGeometry[] = [];
  private os: THREE.BufferGeometry[] = [];
  private poussiere!: THREE.Points;
  private tetes: { im: THREE.InstancedMesh; l: Tete[] }[] = [];
  private colosses: { t: THREE.Group; a: number }[] = [];
  /** La pierre qui tourne : position et force. */
  surPierre: (p: THREE.Vector3, force: number) => void = () => {};
  private lots: { n: NomPose; cible: THREE.InstancedMesh; tous: THREE.Matrix4[]; pres: THREE.InstancedMesh; loin: THREE.InstancedMesh }[] = [];
  private dernierTri = new THREE.Vector3(1e9, 0, 0);

  constructor(private alea: () => number) {
    this.sol();
    // I. la ville
    this.allee();
    this.immeuble(-34, 62, 7, 0.09, 0.35);
    this.immeuble(38, 34, 9, -0.12, -0.5);
    this.immeuble(-50, 14, 13, 0.05, 0.2);
    this.immeuble(56, 82, 15, 0.07, 0.8);
    this.immeuble(-62, 96, 11, -0.06, -0.3);
    this.escalier(19, 74, -0.5, 16);
    this.autoroute();
    this.voitures();
    this.pylones();
    // II. la vallée des ossements
    this.ossements();
    // III. la mer de verre
    this.mer();
    this.arche();
    // IV. la cathédrale
    this.cathedrale();
    this.gravats();
    this.finirRuines();
    this.statues();
    this.miroirsPlantes();
    this.lointain();
    this.creerPoussiere();
    this.lumieres();
    this.pluie();
  }

  private r(a: number, b: number) { return a + this.alea() * (b - a); }

  // ------------------------------------------------------------ outils
  private poser(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, parent?: THREE.Matrix4) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    if (parent) m.premultiply(parent);
    let h = g.clone().applyMatrix4(m);
    if (h.index) h = h.toNonIndexed();
    h.deleteAttribute('uv');
    this.morceaux.push(h);
  }

  private perchoir(x: number, y: number, z: number, nx: number, nz: number, haut: number) { this.perchoirs.push({ p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(nx, 0, nz).normalize(), haut: Math.max(0.5, haut) }); }

  /** Bloc aux arêtes ébréchées. */
  private bloc(l: number, h: number, p: number, usure = 0.06) {
    const g = new THREE.BoxGeometry(l, h, p, Math.min(5, Math.ceil(l / 1.6)), Math.min(8, Math.ceil(h / 1.6)), Math.min(5, Math.ceil(p / 1.6)));
    const a = g.attributes.position as THREE.BufferAttribute, vu = new Map<string, number[]>();
    for (let i = 0; i < a.count; i++) {
      const c = [a.getX(i), a.getY(i), a.getZ(i)].map((v) => v.toFixed(3)).join();
      if (!vu.has(c)) vu.set(c, [this.r(-1, 1) * usure, this.r(-1, 1) * usure, this.r(-1, 1) * usure]);
      const d = vu.get(c)!;
      a.setXYZ(i, a.getX(i) + d[0], a.getY(i) + d[1], a.getZ(i) + d[2]);
    }
    return g;
  }

  private colonne(x: number, z: number, h: number, r: number, entiere: boolean) {
    const y = hauteur(x, z), n = 14;
    const fut = new THREE.CylinderGeometry(r * 0.84, r, h, n * 2, Math.ceil(h / 1.5));
    const a = fut.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const px = a.getX(i), pz = a.getZ(i), py = a.getY(i), d = Math.hypot(px, pz);
      if (d < 0.01) { if (!entiere && py > 0) a.setY(i, py - r * 0.4); continue; }
      const k = 1 - 0.07 * (Math.round((Math.atan2(pz, px) / 6.2832) * n * 2) & 1);
      a.setXYZ(i, px * k, !entiere && py > h / 2 - 0.1 ? py + Math.sin(Math.atan2(pz, px) * 2 + x) * r * 0.9 : py, pz * k);
    }
    this.poser(fut, x, y + h / 2, z);
    this.poser(this.bloc(r * 2.7, 0.5, r * 2.7, 0.05), x, y + 0.15, z);
    if (entiere) this.poser(this.bloc(r * 2.8, 0.55, r * 2.8, 0.05), x, y + h + 0.2, z);
    this.obstacles.push({ x, z, r: r * 1.25, bas: y - 1, haut: y + h });
    if (h > 5) for (const k of [0.8, -0.8]) this.perchoir(x + Math.sign(-x || 1) * Math.cos(k) * r, y + 2.6, z + Math.sin(k) * r, Math.sign(-x || 1) * Math.cos(k), Math.sin(k), h - 4);
  }

  /** Arc brisé gothique entre deux appuis, fait de claveaux. */
  private arc(ax: number, az: number, bx: number, bz: number, y: number, ep: number, casse = 0) {
    const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), n = 7;
    for (const cote of [0, 1]) for (let i = 0; i < n; i++) {
      if (casse && cote === 1 && i >= n - casse) continue;
      const t = ((i + 0.5) / n) * (Math.PI / 3);
      const u = cote ? L * Math.cos(t) : L - L * Math.cos(t), v = L * Math.sin(t);
      const k = u / L;
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(ax + (bx - ax) * k, y + v, az + (bz - az) * k);
      this.poser(this.bloc((L * Math.PI) / 3 / n + 0.12, ep, ep, 0.05), 0, 0, 0, 0, 0, cote ? t + Math.PI / 2 : Math.PI / 2 - t, m);
    }
  }

  // ------------------------------------------------------------ lieux
  private sol() {
    const g = new THREE.PlaneGeometry(900, 1100, 190, 300).rotateX(-Math.PI / 2).translate(0, 0, -100);
    const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      // maillage resserré près du chemin
      const x = Math.sign(a.getX(i)) * Math.pow(Math.abs(a.getX(i)) / 450, 1.5) * 450, z = a.getZ(i);
      a.setXYZ(i, x, hauteur(x, z), z);
    }
    g.computeVertexNormals();
    const s = new THREE.Mesh(g, pierre('#75716c', 0.2, true));
    s.receiveShadow = true;
    this.groupe.add(s); this.solides.push(s);
  }

  private allee() {
    for (let i = 0; i < 9; i++) for (const c of [-1, 1]) {
      const z = 92 - i * 8.5, x = c * 7.5;
      const t = this.alea();
      if (t < 0.42) this.colonne(x, z, 9.5, 0.62, true);
      else if (t < 0.8) this.colonne(x, z, this.r(1.8, 6), 0.62, false);
      else {
        // colonne tombée, en tambours
        for (let k = 0; k < 4; k++) {
          const px = x + c * (1 + k * 2.1), pz = z + this.r(-0.4, 0.4);
          this.poser(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 16), px, hauteur(px, pz) + 0.42, pz, 0, this.r(-0.2, 0.2), Math.PI / 2 + this.r(-0.1, 0.1));
          this.obstacles.push({ x: px, z: pz, dx: 0.95, dz: 0.6, lacet: 0, bas: -9, haut: hauteur(px, pz) + 1 });
        }
      }
      if (i % 3 === 0 && t < 0.42) this.poser(this.bloc(1.5, 0.9, 6.5, 0.1), x, hauteur(x, z) + 10.3, z - 2.2);
    }
  }

  /** Carcasse d'immeuble moderne, penchée et éventrée. */
  private immeuble(x: number, z: number, etages: number, penche: number, ry: number) {
    const base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(penche * 0.6, ry, penche)).setPosition(x, hauteur(x, z) - 1.4, z);
    const L = 14, P = 10, H = 3.3;
    for (let e = 0; e <= etages; e++) {
      const reste = e < etages * 0.55 ? 1 : 1 - (e / etages - 0.55) * 1.7;
      const l = L * reste;
      this.poser(this.bloc(l, 0.34, P, 0.13), (l - L) / 2, e * H, 0, 0, 0, 0, base);
      if (e === etages) break;
      for (let i = 0; i < 4; i++) for (const pz of [-P / 2 + 0.5, P / 2 - 0.5]) {
        const px = -L / 2 + 0.5 + (i * (L - 1)) / 3;
        if (px > l - L / 2 || this.alea() < 0.07) continue;
        this.poser(this.bloc(0.5, H, 0.5, 0.05), px, e * H + H / 2, pz, 0, 0, 0, base);
        if (e === 0) { const w = new THREE.Vector3(px, 1.5, pz).applyMatrix4(base); this.obstacles.push({ x: w.x, z: w.z, r: 0.5, bas: -9, haut: 99 }); }
        if (i < 3 && this.alea() < 0.45) {
          const hh = this.r(0.9, H - 0.4);
          this.poser(this.bloc((L - 1) / 3 - 0.5, hh, 0.22, 0.12), px + (L - 1) / 6, e * H + hh / 2, pz, 0, 0, 0, base);
          if (e === 0) { const w = new THREE.Vector3(px + (L - 1) / 6, 1.5, pz).applyMatrix4(base); this.obstacles.push({ x: w.x, z: w.z, dx: (L - 1) / 6, dz: 0.3, lacet: ry, bas: -9, haut: w.y + hh - 1 }); }
        }
      }
    }
  }

  /** Un escalier qui ne mène plus nulle part. On peut y monter. */
  private escalier(x: number, z: number, ry: number, n: number) {
    const y0 = hauteur(x, z);
    for (let i = 0; i < n; i++) {
      const d = i * 0.62, px = x - Math.sin(ry) * d, pz = z - Math.cos(ry) * d, h = (i + 1) * 0.3 + 0.8;
      this.poser(this.bloc(4.2, h, 0.66, 0.025), px, y0 + h / 2 - 0.8, pz, 0, ry, 0);
      this.obstacles.push({ x: px, z: pz, dx: 2.1, dz: 0.33, lacet: ry, bas: -9, haut: y0 + h - 0.8 });
    }
  }

  /** Voie rapide suspendue, rompue au-dessus du chemin. */
  private autoroute() {
    const z = 21, y = 11.5;
    for (const [x0, x1] of [[-74, -5], [7.5, 74]]) {
      for (let x = x0; x < x1; x += 5.75) { const chute = Math.max(0, 1 - Math.min(Math.abs(x + 2.9 - (x0 < 0 ? x1 : x0)), 12) / 12); this.poser(this.bloc(5.9, 0.8, 11, 0.12), x + 2.9, y - chute * chute * 2.2, z, 0, 0, (x0 < 0 ? -1 : 1) * chute * 0.3); this.poser(this.bloc(5.7, 0.9, 0.3, 0.08), x + 2.9, y + 0.8 - chute * chute * 2.2, z + 5.3, 0, 0, (x0 < 0 ? -1 : 1) * chute * 0.3); }
    }
    for (const x of [-52, -32, -13, 14, 33, 53]) {
      const h = hauteur(x, z); this.poser(this.bloc(1.7, y - h + 1, 2.4, 0.1), x, (y + h - 1) / 2, z); this.poser(this.bloc(3, 1.1, 9.5, 0.1), x, y - 0.8, z);
      this.obstacles.push({ x, z, dx: 0.9, dz: 1.25, lacet: 0, bas: -9, haut: 99 }); this.perchoir(x, h + 2.5, z + 1.25, 0, 1, 5); this.perchoir(x - Math.sign(x) * 0.88, h + 2.5, z, -Math.sign(x), 0, 5);
    }
    // ferrailles qui pendent
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; this.poser(new THREE.CylinderGeometry(0.035, 0.035, this.r(1.5, 4), 4), s > 0 ? this.r(6.6, 7.6) : this.r(-5.2, -4.2), 8.4 + this.r(-0.6, 0.4), z + this.r(-5, 5), this.r(-0.4, 0.4), 0, this.r(-0.7, 0.7)); }
  }

  private voitures() {
    for (const [x, z, ry, rz] of [[-3.8, 88, 0.5, 0], [4.5, 55, -0.3, 0], [-5, 47, 1.7, 0], [5.5, 31, 0.2, 3.0], [-4, 14, -0.7, 0], [6, 3, 1.2, 0], [-7, 29, 0.1, 1.5], [9, -2, 0.5, 0]]) {
      const y = hauteur(x, z) + (rz === 0 ? 0 : rz > 2 ? 1.35 : 0.85), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(this.r(-0.05, 0.05), ry, rz, 'YXZ')).setPosition(x, y, z);
      const caisse = new THREE.BoxGeometry(1.75, 0.55, 4.3, 1, 1, 3), a = caisse.attributes.position; for (let i = 0; i < a.count; i++) if (Math.abs(a.getZ(i)) > 2) a.setY(i, a.getY(i) * 0.75 + 0.03);
      const cab = new THREE.BoxGeometry(1.5, 0.55, 2.2), b = cab.attributes.position; for (let i = 0; i < b.count; i++) if (b.getY(i) > 0) { b.setZ(i, b.getZ(i) * 0.62); b.setX(i, b.getX(i) * 0.82); }
      this.poser(caisse, 0, 0.58, 0, 0, 0, 0, m); this.poser(cab, 0, 1.12, -0.15, 0, 0, 0, m);
      for (const [wx, wz] of [[-0.8, 1.35], [0.8, 1.35], [-0.8, -1.35], [0.8, -1.35]]) if (this.alea() < 0.8) this.poser(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 9), wx, 0.33, wz, 0, 0, Math.PI / 2, m);
      this.obstacles.push({ x, z, dx: 0.9, dz: 2.15, lacet: ry, bas: -9, haut: hauteur(x, z) + 1.35 });
    }
  }

  /** On traverse la cage thoracique, puis le crâne, d'une bête tombée du ciel. */
  private ossements() {
    const pierres = this.morceaux; this.morceaux = [];
    const tube = (pts: THREE.Vector3[], r0: number, r1: number, n = 12) => {
      const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, 7), a = g.attributes.position;
      for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = r0 + (r1 - r0) * (i / n) + 0.12 * Math.sin(i * 2.3); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; a.setXYZ(q, o.x + (a.getX(q) - o.x) * k, o.y + (a.getY(q) - o.y) * k, o.z + (a.getZ(q) - o.z) * k * 1.25); } }
      return g;
    };
    for (let i = 0; i < 10; i++) {
      const z = -27 - i * 7.1, e = 1 - Math.abs(i - 4) * 0.055, l = 14.5 * e, h = 27 * e, casse = [[2, 1], [5, -1], [8, 1]].some(([a]) => a === i) ? i % 4 === 0 ? 1 : -1 : 0;
      for (const s of [-1, 1]) {
        const p = [[l, -2, 0], [l * 1.22, h * 0.32, 0.6], [l * 1.02, h * 0.68, 0.2], [l * 0.55, h * 0.93, -0.8], [0.6, h, -1.6]].map(([x, y, dz]) => new THREE.Vector3(s * x, y, z + dz)).slice(0, casse === s ? 3 : 5);
        this.poser(tube(p, 1.15, casse === s ? 0.55 : 0.8), 0, 0, 0); this.obstacles.push({ x: s * l * 1.05, z, r: 1.4, bas: -9, haut: 99 }); this.perchoir(s * (l * 1.17 - 1.1), 4.4, z, -s, 0, 4);
      }
      // vertèbre et son épine
      this.poser(this.bloc(2.7, 2.3, 3.6, 0.35), 0, h + 0.6, z - 1.6); this.poser(this.bloc(0.6, 4.4, 1.7, 0.2), 0, h + 3.4, z - 2.6, -0.45); for (const s of [-1, 1]) this.poser(this.bloc(2.6, 0.6, 1.3, 0.15), s * 2.2, h + 1.2, z - 1.6, 0, 0, s * 0.35);
    }
    // crâne, sculpté comme les statues
    const el = (x: number, y: number, z: number, a: number, b: number, c: number) => (Math.hypot(x / a, y / b, z / c) - 1) * Math.min(a, b, c);
    const cap = (x: number, y: number, z: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number) => { const bx = x1 - x0, by = y1 - y0, bz = z1 - z0, t = Math.min(1, Math.max(0, ((x - x0) * bx + (y - y0) * by + (z - z0) * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(x - x0 - bx * t, y - y0 - by * t, z - z0 - bz * t) - r0 - (r1 - r0) * t; };
    const f = (x: number, y: number, z: number) => {
      const X = Math.abs(x); let d = el(x, y - 10.5, z + 3, 7.6, 7, 9.5);
      d = Math.min(d, el(x, y - 7, z - 6.5, 4.9, 4, 8), cap(X, y, z, 5.4, 7.8, 2.5, 4.3, 5.4, 9.5, 1.7, 1), cap(X, y, z, 5, 14, -3, 12.5, 19, -7, 1.7, 1), cap(X, y, z, 12.5, 19, -7, 14, 26, -1, 1, 0.15));
      d = Math.min(d, cap(X, y, z, 5.7, 5.6, -5, 5, 0.3, 1, 1.2, 1.2), cap(X, y, z, 5, 0.3, 1, 3.4, -0.4, 12, 1.2, 0.9));
      for (let i = 0; i < 5; i++) { const zt = 5.4 + i * 1.75, xt = 4.4 - i * 0.42; d = Math.min(d, cap(X, y, z, xt, 4.6, zt, xt - 0.1, 2.7 - (i === 3 ? 1.3 : 0), zt + 0.2, 0.62, 0.12)); }
      d = Math.max(d, -el(X - 3.5, y - 10.6, z - 5.2, 2.2, 1.8, 3), -el(X - 0.9, y - 8.4, z - 13.6, 0.7, 1.1, 2.2));
      return Math.max(d, -cap(x, y, z, 0, 1.2, -20, 0, 1.2, 20, 3.7, 3.7));
    };
    const zc = -107; this.poser(mailler(f, [-15.5, -2, -14], [15.5, 27, 16.5], 0.62), 0, 0, zc);
    for (const s of [-1, 1]) this.obstacles.push({ x: s * 5.6, z: zc - 2, dx: 1.7, dz: 9, lacet: 0, bas: -9, haut: 99 }, { x: s * 4.6, z: zc + 9, dx: 0.9, dz: 4, lacet: 0, bas: -9, haut: 99 });
    // petits os épars
    for (let i = 0; i < 70; i++) { const x = this.r(-1, 1) * 15, z = this.r(-100, -20); if (Math.abs(x) < 1.6) continue; const l = this.r(0.5, 2.6), r = l * 0.07 + 0.03, b = new THREE.CylinderGeometry(r, r, l, 5, 2), a = b.attributes.position; for (let k = 0; k < a.count; k++) if (Math.abs(a.getY(k)) > l * 0.45) a.setXYZ(k, a.getX(k) * 1.9, a.getY(k), a.getZ(k) * 1.5); this.poser(b, x, hauteur(x, z) + r, z, 0, this.r(0, 3), Math.PI / 2 + this.r(-0.25, 0.25)); }
    this.os = this.morceaux; this.morceaux = pierres;
  }

  private eau!: Reflector;
  /** Une eau immobile, si mince qu'on marche sur le ciel. */
  private mer() {
    const c = BRUME.clone();
    this.eau = new Reflector(new THREE.PlaneGeometry(700, 124), {
      textureWidth: 640, textureHeight: 360, multisample: 0,
      shader: {
        name: 'mer', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uB: { value: c }, uC: { value: new THREE.Vector3() } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; uniform vec3 uB,uC; varying vec4 vUv; varying vec3 vW;
          void main(){ float d=length(vW-cameraPosition); vec2 w=vW.xz;
            // rides autour du joueur, frisson général
            float r=length(w-uC.xy), o=sin(r*7.-uT*6.)*exp(-r*.55)*uC.z;
            vec2 v=vec2(sin(w.y*1.7+uT*.9)+sin(w.x*.9-uT*.6),cos(w.x*1.4+uT*.7))*.0016+o*.012;
            vec4 u=vUv; u.xy+=v*u.w; vec3 c=texture2DProj(tDiffuse,u).rgb; float f=clamp(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)),0.,1.);
            c=mix(c*vec3(.86,.94,1.),vec3(.004,.010,.018),.12+.55*f); c+=max(o,0.)*.02;
            float b=d*.0052; gl_FragColor=vec4(mix(uB,c,exp(-b*b)),1.);
            #include <colorspace_fragment>
          }`,
      },
    } as ConstructorParameters<typeof Reflector>[1]);
    this.eau.rotation.x = -Math.PI / 2; this.eau.position.set(0, EAU, -186); this.groupe.add(this.eau);
  }
  /** Le reflet de l'eau ne doit pas se rendre lui-même dans le miroir. */
  masquerEau(cache: boolean, etat = true) { const v = this.eau.visible; this.eau.visible = cache ? false : etat; return v; }
  /** Rides sous les pas : force 0 à 1. */
  rider(x: number, z: number, force: number) { (this.eau.material as THREE.ShaderMaterial).uniforms.uC.value.set(x, z, force); }

  /** Une arche immense, échouée et ouverte. */
  private arche() {
    const base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, 0.42, -0.2)).setPosition(-47, -3.5, -183), n = 17, L = 84;
    const larg = (u: number) => 11 * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))), 0.45);
    for (let i = 0; i <= n; i++) {
      const u = i / n, z = (u - 0.5) * L, w = larg(u), h = 15 + Math.pow(Math.abs(u - 0.5) * 2, 3) * 9;
      for (const s of [-1, 1]) {
        const p: [number, number][] = [[0, 0], [w * 0.62, 2.2], [w, 7.5], [w * 1.06, h]];
        for (let k = 0; k < 3; k++) {
          const [ax, ay] = p[k], [bx, by] = p[k + 1], l = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax);
          this.poser(this.bloc(l + 0.3, 0.55, 0.6, 0.06), (s * (ax + bx)) / 2, (ay + by) / 2, z, 0, 0, s * a, base);
          // bordé, avec des trous vers le milieu
          if (i < n && this.alea() > 0.12 + 0.75 * Math.exp(-(((u - 0.55) * 5) ** 2))) { const np = Math.ceil(l / 1.5); for (let q = 0; q < np; q++) if (this.alea() > 0.1) { const t = (q + 0.5) / np; this.poser(this.bloc(1.38, 0.2, L / n + 0.2, 0.05), s * (ax + (bx - ax) * t + 0.2), ay + (by - ay) * t, z + L / n / 2, 0, s * Math.atan2(larg(u + 1 / n) - w, L / n), s * a, base); } }
        }
      }
    }
    this.poser(this.bloc(1.2, 1.4, L + 5, 0.2), 0, -0.3, 0, 0, 0, 0, base); this.poser(new THREE.CylinderGeometry(0.5, 0.8, 26, 7), 0, 13, -8, 0.12, 0, 0.1, base);
  }

  private pylones() {
    for (const [x, z, p] of [[-15, 40, 0.16], [16, 10, -0.3], [-14, 2, 0.08], [17, -118, 0.22], [-15, -150, -0.3], [14, -176, 0.35], [-12, -206, 0.2]]) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p * 0.5, 0.3, p)).setPosition(x, hauteur(x, z), z);
      this.poser(new THREE.CylinderGeometry(0.11, 0.2, 9, 7), 0, 4, 0, 0, 0, 0, m);
      this.poser(new THREE.BoxGeometry(3.2, 0.16, 0.16), 0, 7.7, 0, 0, 0, 0, m);
      this.poser(new THREE.BoxGeometry(2.1, 0.13, 0.13), 0, 6.7, 0, 0, 0, 0.05, m);
      this.obstacles.push({ x, z, r: 0.35, bas: -9, haut: 99 });
    }
  }

  /** La cathédrale sans toit : fin de la traversée. */
  private cathedrale() {
    const zf = SEUIL_NEF, l = 7.5, H = 13;
    const mur = (x: number, y: number, z: number, w: number, h: number, d: number, u = 0.13) => {
      this.poser(this.bloc(w, h, d, u), x, y + h / 2, z);
      if (y < 2.2) this.obstacles.push({ x, z, dx: w / 2, dz: d / 2, lacet: 0, bas: -9, haut: y + h });
    };
    for (const s of [-1, 1]) this.perchoir(s * 7, 3.4, zf + 1.85, 0, 1, 8);
    // façade : deux tours inégales et un portail
    mur(-7.6, -1, zf, 6.2, 27, 3.4); mur(-7.6, 26, zf, 4.2, 5, 2.4);
    mur(7.6, -1, zf, 6.2, 17, 3.4); this.poser(this.bloc(4, 3.2, 2.6, 0.5), 6.5, 17.3, zf, 0, 0.2, 0.12);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { this.poser(new THREE.CylinderGeometry(0.24, 0.24, 6.6, 8), s * (4.35 - k * 0.42), 3, zf + 1.9 - k * 0.45); }
    this.arc(-4.1, zf + 1.3, 4.1, zf + 1.3, 6.2, 0.75); this.arc(-3.7, zf + 0.7, 3.7, zf + 0.7, 6, 0.6);
    // rosace brisée au-dessus du portail
    const cy = 18.2;
    const anneau = (r: number, e: number, arc: number, rot: number) => this.poser(new THREE.TorusGeometry(r, e, 6, 34, arc), 0, cy, zf, 0, 0, rot);
    anneau(3.7, 0.45, 4.9, 0.95); anneau(1.35, 0.2, 6.283, 0);
    for (let i = 0; i < 12; i++) { if (i === 1 || i === 0) continue; const a = (i / 12) * 6.2832 + 0.12; this.poser(new THREE.BoxGeometry(2.2, 0.18, 0.26), Math.cos(a) * 2.45, cy + Math.sin(a) * 2.45, zf, 0, 0, a); }
    // nef
    for (let i = 0; i < 6; i++) {
      const z = zf - 6 - i * 7.2;
      for (const s of [-1, 1]) {
        const entier = !(i === 2 && s === 1) && !(i === 4 && s === -1);
        this.colonne(s * l, z, entier ? H : 5, 0.7, entier);
        if (i < 5 && entier && !(i === 1 && s === 1) && !(i === 3 && s === -1)) this.arc(s * l, z, s * l, z - 7.2, H, 0.7);
        // murs latéraux percés
        const h = this.r(3, 9);
        mur(s * (l + 5), -1, z - 3.6, 1, h, 6.4);
      }
      if (i !== 2 && i !== 4) this.arc(-l, z, l, z, H, 0.85, i === 1 ? 4 : i === 5 ? 2 : 0);
    }
    // chevet : trois lancettes ouvertes sur le ciel
    const zc = zf - 48;
    for (const x of [-7.5, -2.6, 2.6, 7.5]) mur(x, -1, zc, 1.1, 15, 1.4);
    for (const [a, b] of [[-7.5, -2.6], [-2.6, 2.6], [2.6, 7.5]]) { this.arc(a, zc, b, zc, 13.5, 0.8); mur((a + b) / 2, -1, zc, b - a, 2.6, 0.9); }
    // marches de l'autel
    for (let i = 0; i < 3; i++) mur(0, -0.5, zf - 40.5 - i * 0.7, 9 - i * 1.6, 0.72 + i * 0.22, 5.4 - i * 1.3, 0.03);
  }

  private gravats() {
    for (let i = 0; i < 620; i++) {
      const x = this.r(-1, 1) * (this.alea() < 0.5 ? 14 : 60), z = this.r(-310, 118);
      if (Math.abs(x) < 2.4 || (dansEau(z) && this.alea() < 0.75)) continue;
      const s = Math.pow(this.alea(), 3) * 1.5 + 0.1;
      const g = new THREE.DodecahedronGeometry(s, 0).scale(1, this.r(0.4, 0.8), this.r(0.6, 1.2));
      this.poser(g, x, hauteur(x, z) + s * 0.12, z, this.r(0, 3), this.r(0, 3), this.r(0, 3));
      if (s > 0.55) this.obstacles.push({ x, z, r: s * 0.8, bas: -9, haut: hauteur(x, z) + s * 0.6 });
    }
  }

  private finirRuines() { this.fondre(this.morceaux, pierre('#8b8782', 0.7, true)); this.fondre(this.os, pierre('#d8cfba', 0.35, true)); this.morceaux = this.os = []; }
  private fondre(l: THREE.BufferGeometry[], mat: THREE.Material) {
    const g = mergeGeometries(l.map((m) => { const p = new THREE.BufferGeometry(); p.setAttribute('position', m.attributes.position); return p; }));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    this.groupe.add(m); this.solides.push(m);
  }

  private statues() {
    const coiffes: Record<NomPose, Coiffure> = { implorant: 'longs', priant: 'soeur', protecteur: 'courts', fuyard: 'longs', accable: 'courts', pieta: 'longs' };
    const fins = sculpter(0.036), gros = sculpter(0.075), nu = (g: THREE.BufferGeometry) => { const n = g.toNonIndexed(); n.deleteAttribute('normal'); n.computeVertexNormals(); return n; };
    const poses = {} as Record<NomPose, THREE.BufferGeometry>, loin = {} as Record<NomPose, THREE.BufferGeometry>; for (const n of Object.keys(fins) as NomPose[]) { poses[n] = nu(fins[n].geo); loin[n] = nu(gros[n].geo); }
    this.moules = { pres: poses, loin, tetes: Object.fromEntries((Object.keys(fins) as NomPose[]).map((n) => [n, fins[n].tetes])) as Record<NomPose, THREE.Matrix4[]> };
    // têtes lisses, sans visage : elles se tournent dès qu'on ne les regarde plus
    const tetes = {} as Record<Coiffure, THREE.BufferGeometry>; for (const c of ['longs', 'courts', 'soeur'] as Coiffure[]) { const l = [geoCrane(), geoCheveux(c)].map((g) => { const p = new THREE.BufferGeometry(); p.setAttribute('position', g.attributes.position); return p; }); tetes[c] = mergeGeometries(l); tetes[c].computeVertexNormals(); }
    const colosses: { n: NomPose; m: THREE.Matrix4 }[] = [];
    const place: Record<NomPose, THREE.Matrix4[]> = { implorant: [], priant: [], protecteur: [], fuyard: [], accable: [], pieta: [] };
    const mettre = (n: NomPose, x: number, z: number, ry: number, s = 1, enfoui = 0.03, pench = 0) => {
      const y = hauteur(x, z) - enfoui * s;
      const mat4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pench, ry, pench * 0.6, 'YXZ')), new THREE.Vector3(s, s, s));
      if (s > 3) colosses.push({ n, m: mat4 }); else place[n].push(mat4);
      if (s < 3) this.obstacles.push({ x, z, r: 0.36 * s, bas: y, haut: y + 1.7 * s });
      else this.obstacles.push({ x, z, r: 0.3 * s, bas: -9, haut: 99 });
    };
    const O = Math.PI; // face à l'œil
    // groupes placés à la main, le long du chemin
    mettre('fuyard', 1.9, 101, 0.15); mettre('fuyard', -2.6, 96, -0.2); mettre('protecteur', 3.2, 93, O - 0.3);
    mettre('pieta', -3.6, 82, 0.55, 1.05); mettre('accable', 4.4, 78, -0.6); mettre('implorant', -2.2, 70, O + 0.15);
    mettre('priant', 2.4, 63, O - 0.1); mettre('priant', 3.5, 61.6, O + 0.2); mettre('implorant', 4.6, 63.5, O - 0.2);
    // la foule : dense en ville, noyée dans la mer, massée devant la cathédrale
    const noms: NomPose[] = ['implorant', 'priant', 'protecteur', 'fuyard', 'accable', 'priant', 'implorant'];
    for (const [z0, z1, nb, larg] of [[90, -8, 46, 13], [-30, -98, 14, 10], [-140, -236, 42, 20], [-242, -259, 26, 15]]) for (let i = 0; i < nb; i++) {
      const z = this.r(z1, z0); let x = this.r(-1, 1) * larg * (0.6 + 0.8 * this.alea()); if (Math.abs(x) < 2.3) x = Math.sign(x || 1) * this.r(2.3, 6);
      if (this.obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r ?? Math.max(o.dx!, o.dz!)) + 0.9)) continue;
      const n = noms[Math.floor(this.alea() * noms.length)];
      mettre(n, x, z, n === 'fuyard' ? this.r(-0.7, 0.7) : n === 'accable' ? this.r(0, 6) : O + this.r(-0.5, 0.5), this.r(0.92, 1.06), dansEau(z) ? this.r(0, 0.75) : this.r(0, 0.16), this.r(-0.05, 0.05));
    }
    mettre('pieta', 3.6, -122, -0.4, 1.05); mettre('pieta', -4.5, -198, 0.6, 1.05);
    // dans la nef, tous à genoux
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const k of [2.6, 4.3]) if (this.alea() < 0.85) mettre('priant', s * k + this.r(-0.2, 0.2), SEUIL_NEF - 8 - i * 5.4 + this.r(-0.5, 0.5), O + this.r(-0.15, 0.15));
    // colosses à demi ensevelis
    mettre('protecteur', -58, 52, O - 0.9, 17, 0.7, 0.16);
    mettre('accable', 47, -2, -1.1, 19, 0.12, -0.08);
    mettre('implorant', 62, -176, O - 0.4, 34, 0.75, -0.07);
    mettre('priant', 34, -222, O + 0.7, 26, 0.2, 0.05);
    mettre('implorant', -40, -262, O + 0.35, 30, 0.5, 0.08);

    const mat = pierre('#c3c4bc', 0.22, true);
    for (const n of Object.keys(place) as NomPose[]) {
      const couche = (g: THREE.BufferGeometry, ombre: boolean) => {
        const im = new THREE.InstancedMesh(g, mat, place[n].length);
        im.castShadow = ombre; im.receiveShadow = true; im.frustumCulled = false; this.groupe.add(im);
        return im;
      };
      // les balles se contentent de la version allégée, jamais affichée
      const cible = new THREE.InstancedMesh(loin[n], mat, place[n].length); place[n].forEach((m, i) => cible.setMatrixAt(i, m));
      this.lots.push({ n, cible, tous: place[n], pres: couche(poses[n], true), loin: couche(loin[n], false) });
      this.solides.push(cible);
    }

    // les têtes
    const parCoiffe: Record<string, Tete[]> = { longs: [], courts: [], soeur: [] };
    for (const n of Object.keys(place) as NomPose[]) place[n].forEach((m, i) => fins[n].tetes.forEach((h, k) => { const M = m.clone().multiply(h), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(); M.decompose(p, q, e); parCoiffe[k ? 'courts' : coiffes[n]].push({ p, q, e, base: q.clone(), n, i }); }));
    for (const c of Object.keys(parCoiffe) as Coiffure[]) { const im = new THREE.InstancedMesh(tetes[c], mat, parCoiffe[c].length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parCoiffe[c].forEach((t, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(t.p, t.q, t.e))); this.groupe.add(im); this.tetes.push({ im, l: parCoiffe[c] }); }
    // les colosses : sourire figé, tête qui suit le joueur
    const noir = new THREE.MeshBasicMaterial({ color: '#020304' }), email = new THREE.MeshLambertMaterial({ color: '#e9e3cd', emissive: '#7d7a6a', flatShading: true });
    colosses.forEach(({ n, m }, i) => {
      const c = new THREE.Mesh(poses[n], mat); c.applyMatrix4(m); c.castShadow = true; this.groupe.add(c); this.solides.push(c);
      const T = teteCauchemar(mat, noir, email), M = m.clone().multiply(fins[n].tetes[0]); M.decompose(T.position, T.quaternion, T.scale); T.scale.multiplyScalar(1.4); T.position.y += T.scale.y * 0.07; void i; T.traverse((o) => { o.castShadow = true; }); this.groupe.add(T); this.colosses.push({ t: T, a: 0 });
    });

    // Sur l'autel, une enfant de pierre et le ruban : seule couleur chaude du monde
    const y = 0.68;
    const st = new THREE.Mesh(poses.priant, mat), ta = new THREE.Mesh(tetes.soeur, mat); ta.applyMatrix4(fins.priant.tetes[0]); st.add(ta);
    st.position.set(RUBAN.x, y, RUBAN.z - 2); st.scale.setScalar(0.68); st.castShadow = true;
    this.groupe.add(st);
    this.obstacles.push({ x: st.position.x, z: st.position.z, r: 0.4, bas: 0, haut: 3 });
    const rouge = new THREE.MeshLambertMaterial({ color: '#c8323a', emissive: '#7a1218', side: THREE.DoubleSide });
    for (const k of [0, 1]) {
      const g = new THREE.PlaneGeometry(0.075, 0.85 - k * 0.25, 1, 14).translate(0, -(0.85 - k * 0.25) / 2, 0);
      const b = new THREE.Mesh(g, rouge); b.userData.base = (g.attributes.position.array as Float32Array).slice(); b.rotation.y = k * 0.9;
      this.ruban.add(b);
    }
    const noeud = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 14), rouge); noeud.rotation.x = Math.PI / 2; this.ruban.add(noeud);
    this.ruban.scale.setScalar(0.62); this.ruban.position.set(st.position.x, y + 0.62, st.position.z + 0.27);
    const lueur = new THREE.PointLight('#ff8a68', 1.5, 9, 1.8); lueur.position.set(0, 0.1, 0.6); this.ruban.add(lueur);
    this.groupe.add(this.ruban);
  }

  /** Grands morceaux de ciel plantés dans la plaine. */
  private miroirsPlantes() {
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; uniform vec3 uB; void main(){
        vec3 v=normalize(vW-cameraPosition); vec3 r=reflect(v,normalize(vN)); float y=abs(r.y);
        vec3 c=mix(vec3(.30,.41,.47),vec3(.05,.085,.14),smoothstep(0.,.7,y));
        c+=vec3(.45,.52,.54)*pow(max(0.,dot(r,normalize(vec3(.1,.42,-1.)))),24.);
        float f=length(vW-cameraPosition)*.0068; c=mix(uB,c,exp(-f*f)); gl_FragColor=vec4(c,1.);\n${SORTIE}\n}`,
      uniforms: { uB: { value: (() => { const c = BRUME.clone().convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); })() } },
    });
    for (const [x, z, s, ry, rz] of [[-9.5, 52, 4.2, 0.5, 0.25], [10.5, 20, 6.5, -0.7, -0.2], [-11, -22, 5, 0.9, -0.3], [9.5, -146, 7.5, -0.4, 0.22], [-24, 84, 8, 0.3, 0.3], [27, -160, 15, -0.9, -0.15], [-5.5, 34, 1.8, 1.2, 0.5], [6, -130, 2.2, -1, -0.4], [-16, -224, 12, 0.6, 0.2]]) {
      const f = new THREE.Shape(); f.moveTo(-0.32, -0.4); f.lineTo(-0.42, 0.35); f.lineTo(-0.05, 1); f.lineTo(0.22, 0.62); f.lineTo(0.4, -0.4);
      const g = new THREE.ExtrudeGeometry(f, { depth: 0.025, bevelEnabled: false });
      const e = new THREE.Mesh(g, m); e.scale.setScalar(s); e.position.set(x, hauteur(x, z), z); e.rotation.set(0, ry, rz, 'YXZ'); e.castShadow = true;
      this.groupe.add(e);
      this.obstacles.push({ x, z, dx: 0.4 * s, dz: 0.2, lacet: ry, bas: -9, haut: 99 });
    }
  }

  /** Silhouettes hors d'atteinte, posées sur l'horizon. */
  private horizon = new THREE.Group();
  private lointain() {
    this.groupe.add(this.horizon);
    const base = BRUME.clone().convertLinearToSRGB();
    const forme = (g: THREE.BufferGeometry, x: number, z: number, h: number, force: number) => {
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / h)) * force; const f = new THREE.Color().setRGB(base.r * (1 - 0.42 * k), base.g * (1 - 0.38 * k), base.b * (1 - 0.3 * k), THREE.SRGBColorSpace); c.set([f.r, f.g, f.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(x, 0, z); this.horizon.add(m);
    };
    // la tour inachevée
    const tour: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const r = 78 - i * 7.2, h = 25;
      tour.push(new THREE.CylinderGeometry(r - 3, r, h, 40, 1, false, 0, i > 6 ? 4.1 - (i - 7) * 1.1 : 6.2832).translate(0, i * h + h / 2 - 6, 0).toNonIndexed());
      for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.283; if (i > 6 && a > 3.8) continue; tour.push(new THREE.BoxGeometry(4.5, h * 0.9, 5).toNonIndexed().rotateY(-a).translate(Math.cos(a) * r, i * h + h / 2 - 6, Math.sin(a) * r)); }
    }
    forme(mergeGeometries(tour), -330, -520, 200, 0.72);
    const ville: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 46; i++) { const h = this.r(30, 130), a = this.r(-2.4, 0.9); ville.push(new THREE.BoxGeometry(this.r(14, 34), h, 20).toNonIndexed().rotateZ(this.r(-0.12, 0.12)).translate(Math.sin(a) * 600 * -1, h / 2 - 8, -Math.cos(a) * 600)); }
    forme(mergeGeometries(ville), 0, 0, 130, 0.36);
  }

  private creerPoussiere() {
    const n = 700, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([this.r(-22, 22), this.r(0, 14), this.r(-22, 22)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ color: '#aebcc4', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false });
    // un grain tout près de l'œil ne doit pas devenir un gros carré
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize=min(gl_PointSize,3.5);\n#include <logdepthbuf_vertex>'); };
    this.poussiere = new THREE.Points(g, m);
    this.poussiere.frustumCulled = false;
    this.groupe.add(this.poussiere);
  }

  /** Statues détaillées de près, allégées de loin. */
  private trier(j: THREE.Vector3) {
    if (this.dernierTri.distanceToSquared(j) < 4) return;
    this.dernierTri.copy(j);
    for (const l of this.lots) {
      let a = 0, b = 0;
      for (const m of l.tous) {
        const e = m.elements, s = Math.hypot(e[0], e[1], e[2]), d = Math.hypot(e[12] - j.x, e[14] - j.z);
        if (s > 3 || d < 26) l.pres.setMatrixAt(a++, m); else if (d < 230) l.loin.setMatrixAt(b++, m);
      }
      l.pres.count = a; l.loin.count = b;
      l.pres.instanceMatrix.needsUpdate = l.loin.instanceMatrix.needsUpdate = true;
    }
  }

  /** Têtes : seulement quand le joueur regarde ailleurs. */
  private tourner(dt: number, j: THREE.Vector3, regard: THREE.Vector3) {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(), haut = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    for (const l of this.tetes) { let touche = false; l.l.forEach((h, i) => {
      v.subVectors(j, h.p); const d = v.length(); if (d > 34 || d < 0.6) return;
      if (-(v.x * regard.x + v.z * regard.z) / d > 0.5) return; // sous les yeux du joueur, pierre
      q.setFromRotationMatrix(m.lookAt(j, h.p, haut)); const a = h.q.angleTo(q); if (a < 0.12) return;
      h.q.copy(q); l.im.setMatrixAt(i, m.compose(h.p, h.q, h.e)); touche = true; if (a > 0.7 && d < 9) this.surPierre(h.p, 1 - d / 9);
    }); if (touche) l.im.instanceMatrix.needsUpdate = true; }
    for (const c of this.colosses) { // ceux-là ne se cachent même pas
      v.subVectors(j, c.t.position); const d = v.length(); if (d > 260) continue; q.setFromRotationMatrix(m.lookAt(j, c.t.position, haut)); const a = c.t.quaternion.angleTo(q), pas = Math.min(a, dt * (0.12 + Math.min(0.5, a)));
      if (a > 0.02) { c.t.quaternion.rotateTowards(q, pas); c.a += pas; if (c.a > 0.3) { c.a = 0; this.surPierre(c.t.position, Math.max(0.15, 1.1 - d / 120)); } }
    }
  }

  /** Le décor coupe-t-il la vue entre deux points ? Sert à se cacher. */
  couvert(a: THREE.Vector3, b: THREE.Vector3) {
    const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz; if (L < 0.5) return false;
    for (const o of this.obstacles) {
      const t = o.r ?? Math.hypot(o.dx!, o.dz!), u = ((o.x - a.x) * dx + (o.z - a.z) * dz) / L; if (u < 0 || u > 1) continue;
      const px = a.x + dx * u - o.x, pz = a.z + dz * u - o.z, y = a.y + (b.y - a.y) * u; if (px * px + pz * pz > t * t || y > o.haut || y < o.bas) continue;
      if (o.r !== undefined) return true;
      const c = Math.cos(o.lacet!), s = Math.sin(o.lacet!), ax = a.x - o.x, az = a.z - o.z, lx = ax * c - az * s, lz = ax * s + az * c, vx = dx * c - dz * s, vz = dx * s + dz * c; let t0 = 0, t1 = 1;
      for (const [p, v, d] of [[lx, vx, o.dx!], [lz, vz, o.dz!]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p) > d) t0 = 2; continue; } const m = (-d - p) / v, n = (d - p) / v; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); }
      if (t0 < t1) return true;
    }
    return false;
  }

  /** Une statue proche, hors du regard, qui va se révéler fausse. */
  statueProche(j: THREE.Vector3, min: number, max: number) { const l = this.tetes.flatMap((t) => t.l).filter((h) => { const d = Math.hypot(h.p.x - j.x, h.p.z - j.z); return d > min && d < max && h.n !== 'pieta'; }); return l[Math.floor(Math.random() * l.length)]; }
  /** Réduit une statue en poussière. */
  briser(h: Tete) {
    const nul = new THREE.Matrix4().makeScale(0, 0, 0); for (const t of this.tetes) { const i = t.l.indexOf(h); if (i >= 0) { h.e.set(0, 0, 0); t.im.setMatrixAt(i, nul); t.im.instanceMatrix.needsUpdate = true; } }
    const lot = this.lots.find((l) => l.n === h.n)!, m = lot.tous[h.i], x = m.elements[12], z = m.elements[14]; lot.tous[h.i] = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(x, -50, z); lot.cible.setMatrixAt(h.i, lot.tous[h.i]); this.dernierTri.set(1e9, 0, 0);
    const o = this.obstacles.findIndex((q) => q.r !== undefined && Math.hypot(q.x - x, q.z - z) < 0.05); if (o >= 0) this.obstacles.splice(o, 1); return new THREE.Vector3(x, hauteur(x, z), z);
  }

  private neons: { m: THREE.MeshBasicMaterial; p: THREE.Vector3; mots: THREE.Texture[]; base: number; i: number; vu: boolean }[] = [];
  private lampes: { p: THREE.Vector3; m: THREE.MeshBasicMaterial; k: number }[] = [];
  private foyers: THREE.PointLight[] = [];
  /** Enseignes encore allumées, lampadaires malades, fenêtres habitées par personne. */
  private lumieres() {
    const ecrit = (mot_: string, c: string) => { const mot = tr(mot_), k = document.createElement('canvas'), x = k.getContext('2d')!; k.width = 512; k.height = 96; x.font = '700 66px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.letterSpacing = '9px'; x.strokeStyle = c; x.lineWidth = 9; x.globalAlpha = 0.3; x.strokeText(mot, 256, 50, 480); x.globalAlpha = 1; x.lineWidth = 3.4; x.strokeText(mot, 256, 50, 480); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const poser = (mots: string[], x: number, y: number, z: number, l: number, ry: number, rz: number, c = '#ff4a38') => {
      const m = new THREE.MeshBasicMaterial({ map: ecrit(mots[0], c), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, blending: THREE.AdditiveBlending }), o = new THREE.Mesh(new THREE.PlaneGeometry(l, l * 0.1875), m); o.position.set(x, y, z); o.rotation.set(0, ry, rz, 'YXZ'); this.groupe.add(o); this.neons.push({ m, p: o.position, mots: [m.map!, ...mots.slice(1).map((w) => ecrit(w, c))], base: 2.2, i: 0, vu: false });
    };
if (ZONE_NEON) { poser(['HÔTEL DE LA MER', 'ELLE T’A MENTI'], -19, 13.6, 57, 17, 0.62, 0.04); poser(['NE LÈVE PAS LES YEUX', 'IL TE VOIT'], 0.8, 9.6, 27.2, 15, 0, -0.05); poser(['PHARMACIE', 'OÙ ES-TU'], 27, 8, 40, 11, -0.7, 0.03, '#35e0c4'); poser(['OUVERT', 'DERRIÈRE'], -12.5, 4.6, 84, 5, 0.75, 0.1); poser(['SOURIS', 'SOURIS SOURIS'], 21, 17, 77, 12, -0.6, -0.06); }
    // lampadaires
    const metal = pierre('#4c5455', 0.1, true);
    for (const [x, z, pe] of [[-6.2, 98, 0.06], [6.4, 82, -0.05], [-6.4, 60, 0.1], [6.3, 39, -0.13], [-6, 8, 0.05], [6.2, -126, 0.1], [-6.4, -168, -0.12], [6.6, -214, 0.08], [-7.2, -246, 0.03]]) {
      const y = hauteur(x, z), g = new THREE.Group(), s = -Math.sign(x), m = new THREE.MeshBasicMaterial({ color: '#cfe6c8', fog: false }); g.position.set(x, y, z); g.rotation.z = pe;
      const o = (q: THREE.BufferGeometry, k: THREE.Material, a: number, b: number, r = 0) => { const n = new THREE.Mesh(q, k); n.position.set(a, b, 0); n.rotation.z = r; n.castShadow = k !== m; g.add(n); return n; };
      o(new THREE.CylinderGeometry(0.06, 0.1, 6.4, 6), metal, 0, 3.2); o(new THREE.CylinderGeometry(0.045, 0.05, 1.7, 5), metal, s * 0.75, 6.45, s * -1.35); o(new THREE.BoxGeometry(0.75, 0.13, 0.3), metal, s * 1.65, 6.6); const a = o(new THREE.BoxGeometry(0.6, 0.05, 0.22), m, s * 1.65, 6.52); g.updateWorldMatrix(true, true); this.lampes.push({ p: a.getWorldPosition(new THREE.Vector3()), m, k: this.alea() * 9 }); this.groupe.add(g); this.obstacles.push({ x, z, r: 0.16, bas: -9, haut: 99 });
    }
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight('#c9f0cf', 0, 17, 1.25); this.foyers.push(l); this.groupe.add(l); }
    if (!ZONE_NEON) return;
    // fenêtres
    const f: THREE.BufferGeometry[] = []; for (let i = 0; i < 150; i++) { const a = this.r(-1.9, 1.9), R = this.r(78, 175), x = Math.sin(a) * R, z = 40 - Math.cos(a) * R * 0.55; if (Math.abs(x) < 34) continue; const n = Math.floor(this.r(1, 6)), y = Math.floor(this.r(1, 11)) * 3.4 + 2; for (let k = 0; k < n; k++) f.push(new THREE.PlaneGeometry(1.3, 1.5).toNonIndexed().translate(k * 2.1, 0, 0).rotateY(Math.atan2(-x, 40 - z)).translate(x, y, z)); }
    this.groupe.add(new THREE.Mesh(mergeGeometries(f), new THREE.MeshBasicMaterial({ color: '#9aa35a', fog: true, side: THREE.DoubleSide })));
  }
  private eclairer(dt: number, t: number, j: THREE.Vector3, regard: THREE.Vector3, peur: number) {
    for (const n of this.neons) {
      const s = Math.sin(t * 13.7 + n.p.x) * Math.sin(t * 5.1 + n.p.z) * Math.sin(t * 1.3 + n.p.x); n.m.color.setScalar(s > 0.42 ? 0.12 : n.base * (0.85 + 0.15 * Math.sin(t * 60)));
      const vu = -((j.x - n.p.x) * regard.x + (j.z - n.p.z) * regard.z) > 0; if (n.vu && !vu && Math.random() < 0.35 + peur * 0.6) { n.i = 1 - n.i; n.m.map = n.mots[n.i]; } n.vu = vu; // l'enseigne change dans ton dos
    }
    const l = [...this.lampes].sort((a, b) => a.p.distanceToSquared(j) - b.p.distanceToSquared(j));
    this.lampes.forEach((q) => { const s = Math.sin(t * 9 + q.k) + Math.sin(t * 23.7 + q.k * 3) + Math.sin(t * 2.3 + q.k * 7), on = s > 1.55 - (1 - peur) * 0.2 ? 0.06 : 1; q.m.color.setRGB(1.7 * on, 2.1 * on, 1.6 * on); q.m.userData.on = on; });
    this.foyers.forEach((f, i) => { const q = l[i]; f.position.copy(q.p).y -= 0.3; f.intensity = 34 * (q.m.userData.on as number); }); void dt;
  }

  private gouttes!: THREE.LineSegments; private uPluie = { value: 0 };
  /** Une pluie fine et oblique, seulement en ville et dans la vallée. */
  private pluie() {
    const n = 900, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = this.r(-16, 16), y = this.r(0, 16), z = this.r(-16, 16); p.set([x, y, z, x, y, z], i * 6); k.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('bout', new THREE.BufferAttribute(k, 1));
    this.gouttes = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.uPluie, uC: { value: new THREE.Vector3() }, uA: { value: 1 } },
      vertexShader: 'attribute float bout; uniform float uT; uniform vec3 uC; varying float vA; void main(){ vec3 q=position; q.y-=uT*15.; q.x+=uT*1.6; q=mod(q-uC+vec3(16.,4.,16.),vec3(32.,16.,32.))-vec3(16.,4.,16.)+uC; q+=bout*vec3(-.05,.46,0.); vA=smoothstep(16.,4.,length(q.xz-uC.xz))*(1.-bout*.7); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }',
      fragmentShader: 'varying float vA; uniform float uA; void main(){ gl_FragColor=vec4(.42,.62,.62,vA*.30*uA); }' })); this.gouttes.frustumCulled = false; this.groupe.add(this.gouttes);
  }

  avancer(dt: number, t: number, j: THREE.Vector3, regard: THREE.Vector3, peur: number) {
    this.tourner(dt, j, regard); this.eclairer(dt, t, j, regard, peur); this.uPluie.value = t; const mp = (this.gouttes.material as THREE.ShaderMaterial).uniforms; (mp.uC.value as THREE.Vector3).copy(j); mp.uA.value = Math.min(1, Math.max(0, (j.z + 118) / 14));
    this.trier(j); this.horizon.position.z = j.z * 0.82; (this.eau.material as THREE.ShaderMaterial).uniforms.uT.value = t; this.eau.visible = j.z < -40;
    const a = this.poussiere.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) + (0.5 + Math.sin(i)) * dt * 0.5 + dt * 0.35, y = a.getY(i) - dt * (0.16 + (i % 5) * 0.06), z = a.getZ(i) + Math.cos(i + t * 0.4) * dt * 0.3;
      x = j.x + ((((x - j.x + 22) % 44) + 44) % 44) - 22; z = j.z + ((((z - j.z + 22) % 44) + 44) % 44) - 22; if (y < 0) y += 14;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
    this.ruban.children.forEach((b, k) => {
      const o = b.userData.base as Float32Array | undefined; if (!o) return;
      const q = (b as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < q.count; i++) { const y = o[i * 3 + 1], f = -y; q.setXYZ(i, o[i * 3] + Math.sin(t * 2.1 + y * 6 + k) * 0.1 * f, y * (0.86 + 0.06 * Math.sin(t + k)), o[i * 3 + 2] + Math.sin(t * 2.7 + y * 7 + k * 2) * 0.16 * f + f * 0.32); }
      q.needsUpdate = true;
    });
  }
}
