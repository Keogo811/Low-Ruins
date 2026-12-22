// La plaine, les ruines et les statues.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sculpter, type NomPose } from './sculpture';
import { BRUME, DIR_OEIL } from './ciel';

export function creerAlea(g: number) {
  return () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Relief de la plaine : presque plat sur le chemin, plus agité au loin. */
export function hauteur(x: number, z: number) {
  const loin = Math.min(1, Math.max(0, (Math.abs(x) - 14) / 60));
  return Math.sin(x * 0.11 + z * 0.05) * 0.16 + Math.sin(z * 0.13 - x * 0.07) * 0.14
    + loin * (Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.037) * 3.2 + 1.8);
}

export interface Obstacle { x: number; z: number; bas: number; haut: number; r?: number; dx?: number; dz?: number; lacet?: number }

export const DEPART = new THREE.Vector3(0, 0, 112);
export const RUBAN = new THREE.Vector3(0, 0, -156);
/** Au-delà de cette limite on est dans la nef : les ombres n'entrent pas. */
export const SEUIL_NEF = -116;

/** Pierre usée : salissures, coulures et cendre déposée sur les faces du dessus. */
function pierre(couleur: string, cendre: number, plat: boolean) {
  const m = new THREE.MeshLambertMaterial({ color: couleur, flatShading: plat });
  m.onBeforeCompile = (s) => {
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
  m.customProgramCacheKey = () => 'pierre' + cendre;
  return m;
}

export class Monde {
  groupe = new THREE.Group();
  obstacles: Obstacle[] = [];
  /** Ce que les balles peuvent toucher. */
  solides: THREE.Mesh[] = [];
  ruban = new THREE.Group();
  private morceaux: THREE.BufferGeometry[] = [];
  private poussiere!: THREE.Points;
  private lots: { tous: THREE.Matrix4[]; pres: THREE.InstancedMesh; loin: THREE.InstancedMesh }[] = [];
  private dernierTri = new THREE.Vector3(1e9, 0, 0);

  constructor(private alea: () => number) {
    this.sol();
    this.allee();
    this.immeuble(-34, 62, 7, 0.09, 0.35);
    this.immeuble(38, 30, 9, -0.12, -0.5);
    this.immeuble(-52, -8, 12, 0.05, 0.2);
    this.immeuble(60, -62, 14, 0.07, 0.8);
    this.escalier(19, 74, -0.5, 16);
    this.escalier(-17, -34, 0.7, 12);
    this.pylones();
    this.cathedrale();
    this.gravats();
    this.finirRuines();
    this.statues();
    this.miroirsPlantes();
    this.lointain();
    this.creerPoussiere();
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
    const g = new THREE.PlaneGeometry(900, 900, 180, 180).rotateX(-Math.PI / 2);
    const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      // maillage resserré près du chemin
      const x = Math.sign(a.getX(i)) * Math.pow(Math.abs(a.getX(i)) / 450, 1.5) * 450, z = a.getZ(i);
      a.setXYZ(i, x, hauteur(x, z), z);
    }
    g.computeVertexNormals();
    const s = new THREE.Mesh(g, pierre('#6b6967', 0.2, false));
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

  private pylones() {
    for (const [x, z, p] of [[-15, 40, 0.16], [16, 6, -0.3], [-14, -14, 0.08], [15, -48, 0.22], [-18, -84, -0.14]]) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p * 0.5, 0.3, p)).setPosition(x, hauteur(x, z), z);
      this.poser(new THREE.CylinderGeometry(0.11, 0.2, 9, 7), 0, 4, 0, 0, 0, 0, m);
      this.poser(new THREE.BoxGeometry(3.2, 0.16, 0.16), 0, 7.7, 0, 0, 0, 0, m);
      this.poser(new THREE.BoxGeometry(2.1, 0.13, 0.13), 0, 6.7, 0, 0, 0, 0.05, m);
      this.obstacles.push({ x, z, r: 0.35, bas: -9, haut: 99 });
    }
  }

  /** La cathédrale sans toit : fin de la traversée. */
  private cathedrale() {
    const zf = -116, l = 7.5, H = 13;
    const mur = (x: number, y: number, z: number, w: number, h: number, d: number, u = 0.13) => {
      this.poser(this.bloc(w, h, d, u), x, y + h / 2, z);
      if (y < 2.2) this.obstacles.push({ x, z, dx: w / 2, dz: d / 2, lacet: 0, bas: -9, haut: y + h });
    };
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
    for (let i = 0; i < 420; i++) {
      const x = this.r(-1, 1) * (this.alea() < 0.5 ? 14 : 60), z = this.r(-165, 118);
      if (Math.abs(x) < 2.4) continue;
      const s = Math.pow(this.alea(), 3) * 1.5 + 0.1;
      const g = new THREE.DodecahedronGeometry(s, 0).scale(1, this.r(0.4, 0.8), this.r(0.6, 1.2));
      this.poser(g, x, hauteur(x, z) + s * 0.12, z, this.r(0, 3), this.r(0, 3), this.r(0, 3));
      if (s > 0.55) this.obstacles.push({ x, z, r: s * 0.8, bas: -9, haut: hauteur(x, z) + s * 0.6 });
    }
  }

  private finirRuines() {
    const g = mergeGeometries(this.morceaux.map((m) => { const p = new THREE.BufferGeometry(); p.setAttribute('position', m.attributes.position); return p; }));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, pierre('#807f7d', 0.7, true));
    m.castShadow = m.receiveShadow = true;
    this.groupe.add(m); this.solides.push(m);
    this.morceaux = [];
  }

  private statues() {
    const poses = sculpter(0.027), loin = sculpter(0.062);
    const place: Record<NomPose, THREE.Matrix4[]> = { implorant: [], priant: [], protecteur: [], fuyard: [], accable: [], pieta: [] };
    const mettre = (n: NomPose, x: number, z: number, ry: number, s = 1, enfoui = 0.03, pench = 0) => {
      const y = hauteur(x, z) - enfoui * s;
      place[n].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pench, ry, pench * 0.6, 'YXZ')), new THREE.Vector3(s, s, s)));
      if (s < 3) this.obstacles.push({ x, z, r: 0.36 * s, bas: y, haut: y + 1.7 * s });
      else this.obstacles.push({ x, z, r: 0.3 * s, bas: -9, haut: 99 });
    };
    const O = Math.PI; // face à l'œil
    // groupes placés à la main, le long du chemin
    mettre('fuyard', 1.9, 101, 0.15); mettre('fuyard', -2.6, 96, -0.2); mettre('protecteur', 3.2, 93, O - 0.3);
    mettre('pieta', -3.6, 82, 0.55, 1.05); mettre('accable', 4.4, 78, -0.6); mettre('implorant', -2.2, 70, O + 0.15);
    mettre('priant', 2.4, 63, O - 0.1); mettre('priant', 3.5, 61.6, O + 0.2); mettre('implorant', 4.6, 63.5, O - 0.2);
    mettre('pieta', 3.4, -70, -0.4, 1.05); mettre('protecteur', -3, -58, O + 0.3); mettre('accable', -4.2, -40, 0.7);
    // la foule : elle s'épaissit en approchant de la cathédrale
    const noms: NomPose[] = ['implorant', 'priant', 'protecteur', 'fuyard', 'accable', 'priant', 'implorant'];
    for (let i = 0; i < 95; i++) {
      const p = Math.pow(this.alea(), 0.65), z = 90 - p * 200;
      let x = this.r(-1, 1) * (8 + 14 * this.alea());
      if (Math.abs(x) < 2.3) x = Math.sign(x || 1) * this.r(2.3, 6);
      if (this.obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r ?? Math.max(o.dx!, o.dz!)) + 0.9)) continue;
      const n = noms[Math.floor(this.alea() * noms.length)];
      mettre(n, x, z, n === 'fuyard' ? this.r(-0.7, 0.7) : n === 'accable' ? this.r(0, 6) : O + this.r(-0.5, 0.5), this.r(0.92, 1.06), this.r(0, 0.16), this.r(-0.05, 0.05));
    }
    // dans la nef, tous à genoux
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const k of [2.6, 4.3]) if (this.alea() < 0.85) mettre('priant', s * k + this.r(-0.2, 0.2), -124 - i * 5.4 + this.r(-0.5, 0.5), O + this.r(-0.15, 0.15));
    // colosses à demi ensevelis
    mettre('implorant', -44, -44, O + 0.5, 21, 0.5, 0.07);
    mettre('accable', 47, -8, -1.1, 17, 0.12, -0.08);
    mettre('priant', 34, -104, O + 0.9, 24, 0.14, 0.05);
    mettre('protecteur', -58, 58, O - 0.9, 15, 0.7, 0.16);

    const mat = pierre('#c4c2ba', 0.25, false);
    for (const n of Object.keys(place) as NomPose[]) {
      const couche = (g: THREE.BufferGeometry, ombre: boolean) => {
        const im = new THREE.InstancedMesh(g, mat, place[n].length);
        im.castShadow = ombre; im.receiveShadow = true; im.frustumCulled = false; this.groupe.add(im);
        return im;
      };
      const lot = { tous: place[n], pres: couche(poses[n], true), loin: couche(loin[n], false) };
      this.lots.push(lot);
      // les balles se contentent de la version allégée, jamais affichée
      const cible = new THREE.InstancedMesh(loin[n], mat, place[n].length);
      place[n].forEach((m, i) => cible.setMatrixAt(i, m));
      this.solides.push(cible);
    }

    // La statue de l'autel et le ruban : seule couleur chaude du monde
    const y = 0.72;
    const st = new THREE.Mesh(poses.implorant, mat);
    st.position.set(RUBAN.x, y, RUBAN.z - 2); st.castShadow = true;
    this.groupe.add(st);
    this.obstacles.push({ x: st.position.x, z: st.position.z, r: 0.4, bas: 0, haut: 3 });
    const rouge = new THREE.MeshLambertMaterial({ color: '#c8323a', emissive: '#7a1218', side: THREE.DoubleSide });
    for (const k of [0, 1]) {
      const g = new THREE.PlaneGeometry(0.075, 0.85 - k * 0.25, 1, 14).translate(0, -(0.85 - k * 0.25) / 2, 0);
      const b = new THREE.Mesh(g, rouge); b.userData.base = (g.attributes.position.array as Float32Array).slice(); b.rotation.y = k * 0.9;
      this.ruban.add(b);
    }
    const noeud = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 14), rouge); noeud.rotation.x = Math.PI / 2; this.ruban.add(noeud);
    this.ruban.position.set(st.position.x + 0.2, y + 1.96, st.position.z + 0.13);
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
        float f=length(vW-cameraPosition)*.0068; c=mix(uB,c,exp(-f*f)); gl_FragColor=vec4(c,1.); }`,
      uniforms: { uB: { value: (() => { const c = BRUME.clone().convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); })() } },
    });
    for (const [x, z, s, ry, rz] of [[-9.5, 52, 4.2, 0.5, 0.25], [10.5, 20, 6.5, -0.7, -0.2], [-11, -22, 5, 0.9, -0.3], [9.5, -88, 7.5, -0.4, 0.22], [-24, 84, 8, 0.3, 0.3], [26, -40, 11, -0.9, -0.15], [-5.5, 34, 1.8, 1.2, 0.5], [6, -30, 2.2, -1, -0.4]]) {
      const f = new THREE.Shape(); f.moveTo(-0.32, -0.4); f.lineTo(-0.42, 0.35); f.lineTo(-0.05, 1); f.lineTo(0.22, 0.62); f.lineTo(0.4, -0.4);
      const g = new THREE.ExtrudeGeometry(f, { depth: 0.025, bevelEnabled: false });
      const e = new THREE.Mesh(g, m); e.scale.setScalar(s); e.position.set(x, hauteur(x, z), z); e.rotation.set(0, ry, rz, 'YXZ'); e.castShadow = true;
      this.groupe.add(e);
      this.obstacles.push({ x, z, dx: 0.4 * s, dz: 0.2, lacet: ry, bas: -9, haut: 99 });
    }
  }

  /** Silhouettes hors d'atteinte, posées sur l'horizon. */
  private lointain() {
    const base = BRUME.clone().convertLinearToSRGB();
    const forme = (g: THREE.BufferGeometry, x: number, z: number, h: number, force: number) => {
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / h)) * force; const f = new THREE.Color().setRGB(base.r * (1 - 0.42 * k), base.g * (1 - 0.38 * k), base.b * (1 - 0.3 * k), THREE.SRGBColorSpace); c.set([f.r, f.g, f.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(x, 0, z); this.groupe.add(m);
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

  avancer(dt: number, t: number, j: THREE.Vector3) {
    this.trier(j);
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

export const DIR_LUMIERE = DIR_OEIL;
