// Les ombres : elles rampent, se collent aux murs, se cachent, bondissent, grandissent… et buggent.
import * as THREE from 'three';
import { hauteur, SEUIL_NEF, type Obstacle, type Perchoir } from './monde';
import { DIR_OEIL } from './ciel';
import { contourner, traverse, type Foyer } from './feu';
import type { Moment } from './son';
import { axe, contenir, enSable } from './dunes';
import { enMine } from './galeries';
import { enMer } from './large';
import { enRuines } from './ruines';
import { enCieux } from './iles';

/** Taille de l'ombre géante, en fois une ombre ordinaire. */
export const GEANTE = 5;
const MAX = 60, FANTOMES = 24, VARIANTES = 6, MEMBRES = 11;
type P = [number, number, number];

/** Un trait de crayon en zigzag qui remplit une silhouette humaine (hauteur 1, axe y). */
export function gribouillis(graine: number): THREE.BufferGeometry {
  const r = (k: number) => { const s = Math.sin(graine * 91.7 + k * 37.3) * 43758.5; return s - Math.floor(s); };
  const pts: [number, number][] = [], n = 34;
  const largeur = (y: number) => y > 0.84 ? 0.085 : y > 0.78 ? 0.04 : y > 0.45 ? 0.15 + (y > 0.68 ? 0.05 : 0) : 0.13;
  for (let i = 0; i <= n; i++) { const y = i / n; pts.push([(i & 1 ? 1 : -1) * largeur(y) * (0.75 + r(i) * 0.65), y + (r(i + 50) - 0.5) * 0.05]); }
  const bras: [number, number][][] = [-1, 1].map((s) => { const b: [number, number][] = []; for (let i = 0; i < 9; i++) b.push([s * (0.15 + i * 0.035) + (r(i + s * 9) - 0.5) * 0.05, 0.74 - i * 0.045 * (s > 0 ? 1 : -0.4) + (i & 1 ? 0.045 : -0.045)]); return b; });
  const pos: number[] = [];
  const trait = (l: [number, number][], e: number) => {
    for (let i = 0; i < l.length - 1; i++) {
      const [ax, ay] = l[i], [bx, by] = l[i + 1], d = Math.hypot(bx - ax, by - ay) || 1, w = e * (0.6 + r(i + 200) * 0.9), nx = (-(by - ay) / d) * w, ny = ((bx - ax) / d) * w;
      pos.push(ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0, bx + nx, by + ny, 0, ax - nx, ay - ny, 0, bx - nx, by - ny, 0);
    }
  };
  trait(pts, 0.011); bras.forEach((b) => trait(b, 0.01)); trait(pts.filter((_, i) => i % 3 === 0).map(([x, y]) => [x * 1.35, y]), 0.007);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}

// ------------------------------------------------------------------ Postures
// 13 points : bassin, ventre, poitrine, cou, tête, coudes, mains, genoux, pieds.
type Corps = P[];
export const debout = (ph: number, c: number, long = 1): Corps => {
  const s = Math.sin(ph) * c, k = Math.cos(ph) * c;
  return [[0, 0.92, 0], [0, 1.18, 0.03], [0, 1.42, 0.08], [0, 1.56, 0.15], [0, 1.7, 0.2],
    [-0.34, 1.14, 0.05 - s * 0.3], [0.34, 1.14, 0.05 + s * 0.3], [-0.38, 1.14 - 0.5 * long, 0.3 - s * 0.4], [0.38, 1.14 - 0.5 * long, 0.3 + s * 0.4],
    [-0.13, 0.5 + Math.max(0, k) * 0.12, 0.08 + s * 0.36], [0.13, 0.5 + Math.max(0, -k) * 0.12, 0.08 - s * 0.36], [-0.12, 0.03 + Math.max(0, k) * 0.3, s * 0.5 - Math.max(0, k) * 0.25], [0.12, 0.03 + Math.max(0, -k) * 0.3, -s * 0.5 - Math.max(0, -k) * 0.25]];
};
/** À quatre pattes, coudes et genoux plus hauts que le dos, tête retournée. */
export const quatre = (ph: number, c: number): Corps => {
  const s = Math.sin(ph) * 0.24 * c, k = Math.max(0, Math.cos(ph)) * 0.16 * c, l = Math.max(0, -Math.cos(ph)) * 0.16 * c;
  return [[0, 0.5, -0.38], [0, 0.6, -0.1], [0, 0.46, 0.22], [0, 0.45, 0.4], [0.03, 0.53, 0.53],
    [-0.47, 0.78, 0.3 + s * 0.5], [0.47, 0.78, 0.3 - s * 0.5], [-0.42, 0.02 + k, 0.58 + s], [0.42, 0.02 + l, 0.58 - s],
    [-0.42, 0.86, -0.3 - s * 0.5], [0.42, 0.86, -0.3 + s * 0.5], [-0.37, 0.02 + l, -0.56 - s], [0.37, 0.02 + k, -0.56 + s]];
};
export const accroupi: Corps = [[0, 0.36, -0.05], [0, 0.58, 0], [0, 0.78, 0.08], [0, 0.86, 0.17], [0, 0.97, 0.24], [-0.3, 0.55, 0.16], [0.3, 0.55, 0.16], [-0.26, 0.86, 0.36], [0.26, 0.86, 0.36], [-0.26, 0.55, 0.2], [0.26, 0.55, 0.2], [-0.17, 0.02, 0], [0.17, 0.02, 0]];
export const bond: Corps = [[0, 0.8, -0.2], [0, 0.92, 0.02], [0, 1.02, 0.26], [0, 1.08, 0.42], [0, 1.16, 0.54], [-0.36, 1.2, 0.5], [0.36, 1.2, 0.5], [-0.3, 1.12, 1.02], [0.3, 1.12, 1.02], [-0.24, 0.62, -0.42], [0.24, 0.62, -0.42], [-0.2, 0.52, -0.95], [0.2, 0.52, -0.95]];
/** Bras en croix : l'image par défaut d'un modèle cassé. */
export const croix: Corps = [[0, 0.92, 0], [0, 1.18, 0], [0, 1.42, 0], [0, 1.56, 0], [0, 1.72, 0], [-0.5, 1.42, 0], [0.5, 1.42, 0], [-0.85, 1.42, 0], [0.85, 1.42, 0], [-0.1, 0.48, 0], [0.1, 0.48, 0], [-0.1, 0.02, 0], [0.1, 0.02, 0]];

type Etat = 'court' | 'rampe' | 'fige' | 'cache' | 'mur' | 'saute' | 'mue' | 'geant' | 'traque' | 'flaque' | 'projete' | 'mime' | 'toit' | 'emmure' | 'fuite';
export interface Ombre {
  vivante: boolean; mort: number; pv: number; etat: Etat; p: THREE.Vector3; q: THREE.Quaternion; corps: THREE.Vector3[];
  cap: number; v: number; chrono: number; duree: number; phase: number; graine: number; taille: number; recul: number;
  bug: number; typeBug: number; image: number; rythme: number;
  de: THREE.Vector3; vers: THREE.Vector3; mur?: Perchoir; planque?: Obstacle; apres: Etat;
  tete: THREE.Vector3; centre: THREE.Vector3; ech: number;
  /** Hallucination : elle ne blesse pas et s'efface de près. */
  irreelle: boolean;
  /** A déjà fait la morte. */
  rusee: boolean;
  colle: number;
  /** Dernier endroit où elle a vu le joueur, et depuis combien de temps elle l'a perdu. */
  su: THREE.Vector3; perte: number;
  /** Elle a le droit d'attaquer ; les autres rôdent. */
  assaut: boolean;
  brule: number;
  /** Combien de fois sa taille, une fois géante. */ grand?: number; /** Soulevée du sol par celui qui la frappe. */ porte?: number;
}
/** Bord de toit ou de parapet : `n` regarde le vide. */
export interface Toit { p: THREE.Vector3; n: THREE.Vector3 }
export interface Evenements { mort(o: Ombre): void; pas(o: Ombre): void; bond(o: Ombre): void; mue(o: Ombre): void; surprise(o: Ombre): void; nuque(o: Ombre): void; feu(o: Ombre): void; voix(o: Ombre, m: Moment): void }

const H = new THREE.Vector3(0, 1, 0);

export class Ombres {
  groupe = new THREE.Group();
  liste: Ombre[] = [];
  /** Intensité du dérèglement perçu par le joueur, 0 à 1. */
  trouble = 0;
  ev: Evenements = { mort() {}, pas() {}, bond() {}, mue() {}, surprise() {}, nuque() {}, feu() {}, voix() {} };
  /** Peur du joueur : elles la sentent, et accélèrent. */
  peur = 0;
  /** Combien peuvent attaquer en même temps. */
  jetons = 1;
  /** Ce que le joueur laisse percevoir. */
  cible: { yeux: number; discret: boolean; bruit: number; /** Il fait la statue. */ cache?: boolean; /** Jusqu'où elles te voient debout. */ vue?: number } = { yeux: 1.62, discret: false, bruit: 0 };
  /** Ce qu'une ombre encaisse. */ vigueur = 1;
  couvert: (a: THREE.Vector3, b: THREE.Vector3) => boolean = () => false;
  /** Personne ne voit le joueur. */
  cachee_ = true;
  /** Flammes au sol : elles les longent, jamais elles ne les traversent. */
  feux: Foyer[] = [];
  /** Un bruit qui les attire plus que toi. */
  appat: THREE.Vector3 | null = null;
  /** D'où est venu le dernier coup. */
  source = new THREE.Vector3();
  /** Le joueur est intouchable : elles n'essaient même pas. */
  treve = false;
  /** Yeux des mimes : le miroir seul les montre. */ yeuxCaches!: THREE.InstancedMesh;
  /** Leur taille, ici. */ carrure = 1; private ou = new THREE.Vector3();
  /** Où se percher. */ toits: Toit[] = [];
  private repit = 0; private tour = 0;
  private fantomes: { p: THREE.Vector3; h: number; vie: number; v: number }[] = [];
  private membres: THREE.InstancedMesh; private tetes: THREE.InstancedMesh; private yeux: THREE.InstancedMesh;
  private sol: THREE.InstancedMesh[] = []; private aura: THREE.InstancedMesh[] = [];
  private angleOmbre = Math.atan2(-DIR_OEIL.x, -DIR_OEIL.z);

  constructor(private obstacles: Obstacle[], private perchoirs: Perchoir[]) {
    const noir = new THREE.MeshBasicMaterial({ color: '#010203' });
    this.membres = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 1, 1, 5, 1).translate(0, 0.5, 0), noir, MAX * MEMBRES);
    this.tetes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), noir, MAX);
    this.yeux = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 5), new THREE.MeshBasicMaterial({ color: '#f2f6f4', fog: false }), MAX * 2);
    const encre = new THREE.MeshBasicMaterial({ color: '#010203', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const halo = new THREE.MeshBasicMaterial({ color: '#010203', side: THREE.DoubleSide });
    for (let i = 0; i < VARIANTES; i++) { const f = gribouillis(i + 1); this.sol.push(new THREE.InstancedMesh(f, encre, MAX)); this.aura.push(new THREE.InstancedMesh(f, halo, MAX + FANTOMES)); }
    this.yeuxCaches = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8), new THREE.MeshBasicMaterial({ color: '#ff3a22', fog: false, side: THREE.DoubleSide }), MAX * 2); this.yeuxCaches.visible = false;
    for (const m of [this.yeuxCaches, this.membres, this.tetes, this.yeux, ...this.sol, ...this.aura]) { m.frustumCulled = false; m.count = 0; this.groupe.add(m); }
  }

  get vivantes() { let n = 0; for (const o of this.liste) if (o.vivante && o.etat !== 'cache' && o.etat !== 'flaque' && o.etat !== 'traque' && o.etat !== 'mime' && o.etat !== 'emmure' && o.etat !== 'toit' && o.etat !== 'fuite' && !o.irreelle) n++; return n; }

  naitre(x: number, z: number, etat: Etat = 'court'): Ombre | undefined {
    if (this.liste.length >= MAX) return;
    const o: Ombre = {
      vivante: true, mort: 0, pv: this.vigueur, etat, p: new THREE.Vector3(x, hauteur(x, z), z), q: new THREE.Quaternion(), corps: debout(0, 0).map((c) => new THREE.Vector3(...c)),
      cap: 0, v: 0, chrono: Math.random() * 0.5, duree: 1, phase: Math.random() * 9, graine: Math.random() * 100, taille: (0.95 + Math.random() * 0.25) * this.carrure, recul: 0,
      bug: 0, typeBug: 0, image: -1, rythme: 7 + Math.random() * 7, de: new THREE.Vector3(), vers: new THREE.Vector3(), apres: 'court',
      tete: new THREE.Vector3(x, 1.7, z), centre: new THREE.Vector3(x, 1, z), ech: 1, irreelle: false, rusee: Math.random() > 0.22, colle: 0, su: new THREE.Vector3(0, 0, 0), perte: 0, assaut: false, brule: 0,
    };
    this.liste.push(o); return o;
  }

  /** Une ombre plaquée sur une paroi, tête en bas, qui attend. */
  surMur(j: THREE.Vector3, min: number, max: number) {
    const libres = this.perchoirs.filter((m) => { const d = Math.hypot(m.p.x - j.x, m.p.z - j.z); return d > min && d < max && !this.liste.some((o) => o.mur === m); });
    if (!libres.length) return;
    const m = libres[Math.floor(Math.random() * libres.length)], o = this.naitre(m.p.x, m.p.z, 'mur');
    if (o) { o.mur = m; o.p.copy(m.p); o.p.y += Math.random() * m.haut; o.chrono = 5 + Math.random() * 9; }
    return o;
  }

  /** Une ombre accroupie derrière un obstacle, du côté que le joueur ne voit pas. */
  cachee(j: THREE.Vector3, min: number, max: number) {
    const l = this.obstacles.filter((b) => { const d = Math.hypot(b.x - j.x, b.z - j.z), t = b.r ?? Math.max(b.dx!, b.dz!); return d > min && d < max && t > 0.45 && t < 4 && b.haut > hauteur(b.x, b.z) + 1 && !this.liste.some((o) => o.planque === b); });
    if (!l.length) return;
    const b = l[Math.floor(Math.random() * l.length)], o = this.naitre(b.x, b.z, 'cache');
    if (o) { o.planque = b; o.chrono = 14 + Math.random() * 20; }
    return o;
  }

  /** Tapie sur un toit : elle suit d'en haut, puis tombe derrière toi. */
  surToit(j: THREE.Vector3, min: number, max: number) { const l = this.toits.filter((q) => { const d = Math.hypot(q.p.x - j.x, q.p.z - j.z); return d > min && d < max && !this.liste.some((o) => o.etat === 'toit' && o.p.distanceTo(q.p) < 2.5); }); if (!l.length) return; const q = l[Math.floor(Math.random() * l.length)], o = this.naitre(q.p.x, q.p.z, 'toit'); if (o) { o.p.copy(q.p); o.chrono = 2 + Math.random() * 3; o.cap = Math.atan2(q.n.x, q.n.z); } return o; }
  /** Rentrée dans un mur : il n'en reste qu'une tache. */
  emmurer(j: THREE.Vector3, min: number, max: number) { const l = this.perchoirs.filter((m) => { const d = Math.hypot(m.p.x - j.x, m.p.z - j.z); return d > min && d < max && Math.abs(m.p.y - j.y) < 4 && !this.liste.some((o) => o.mur === m); }); if (!l.length) return; const m = l[Math.floor(Math.random() * l.length)], o = this.naitre(m.p.x, m.p.z, 'emmure'); if (o) { o.mur = m; o.p.copy(m.p); o.p.y = hauteur(m.p.x, m.p.z) + 1.15; o.chrono = 6 + Math.random() * 14; } return o; }
  /** Couchée dans l'ombre portée d'un objet : du noir sur du noir. */
  tapir(j: THREE.Vector3, min: number, max: number, devant?: THREE.Vector3) {
    const l = this.obstacles.filter((b) => { const x = b.x - j.x, z = b.z - j.z, d = Math.hypot(x, z), t = b.r ?? Math.max(b.dx!, b.dz!); return d > min && d < max && t > 0.35 && t < 5 && b.haut > hauteur(b.x, b.z) + 0.9 && (!devant || (x * devant.x + z * devant.z) / d > 0.3) && !this.liste.some((o) => Math.hypot(o.p.x - b.x, o.p.z - b.z) < 3); });
    if (!l.length) return; const b = l[Math.floor(Math.random() * l.length)], t = (b.r ?? Math.min(b.dx!, b.dz!)) + 0.75, o = this.naitre(b.x - 0.1 * t, b.z + t, 'flaque'); if (o) o.chrono = 1.2 + Math.random(); return o;
  }

  vider() { this.liste = []; this.fantomes = []; }
  /** Les murs arrêtent aussi les ombres, sauf quand elles sautent une image. */
  private buter(o: Ombre, dt: number) {
    const hors = contenir(o.p); if (hors && enCieux(o.p.z) && o.etat !== 'geant' && o.etat !== 'traque' && !o.irreelle && Math.random() < 0.25) { // d'une île à l'autre, elles sautent
      const c = this.ou.clone().sub(o.p).setY(0), d = c.length(); if (d > 3) { c.multiplyScalar(Math.min(9, d) / d).add(o.p); contenir(c); c.y = hauteur(c.x, c.z); if (c.distanceTo(o.p) > 1.6) { this.sauter(o, c, 0.55 + c.distanceTo(o.p) * 0.04, 'rampe'); return; } } }
    if (hors) { o.cap = Math.PI + Math.sin(o.graine) * 0.6; o.chrono = 0.3; } const R = 0.24 * Math.min(1.6, o.ech); for (const b of this.obstacles) {
      const dx = o.p.x - b.x, dz = o.p.z - b.z; if (b.mou || Math.abs(dx) > 11 || Math.abs(dz) > 11 || b.haut < o.p.y + 0.7 || b.bas > o.p.y + 1.5) continue; let nx = 0, nz = 0;
      if (b.r !== undefined) { const d = Math.hypot(dx, dz) || 0.01, m = b.r * 0.9 + R; if (d >= m) continue; nx = dx / d; nz = dz / d; o.p.x = b.x + nx * m; o.p.z = b.z + nz * m; }
      else { const c = Math.cos(b.lacet!), s = Math.sin(b.lacet!); let lx = dx * c - dz * s, lz = dx * s + dz * c; const ex = b.dx! + R - Math.abs(lx), ez = b.dz! + R - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; const ax = ex < ez ? Math.sign(lx || 1) : 0, az = ax ? 0 : Math.sign(lz || 1); lx += ax * ex; lz += az * ez; nx = ax * c + az * s; nz = -ax * s + az * c; o.p.x = b.x + lx * c + lz * s; o.p.z = b.z - lx * s + lz * c; }
      const v = Math.sin(o.cap) * nx + Math.cos(o.cap) * nz; if (v < -0.3 && o.etat !== 'geant') { const g = Math.sin(o.graine + Math.floor(o.phase * 0.1)) > 0 ? 1 : -1; o.cap = Math.atan2(nz * g + nx * 0.25, -nx * g + nz * 0.25); o.chrono = Math.max(o.chrono, 0.22 + Math.random() * 0.35); } // elle longe le mur
    } void dt;
  }

  private sauter(o: Ombre, cible: THREE.Vector3, duree: number, apres: Etat) { if (this.feux.length && traverse(this.feux, o.p.x, o.p.z, cible.x, cible.z)) { o.etat = 'rampe'; o.chrono = 0.3; return; } o.etat = 'saute'; o.de.copy(o.p); o.vers.copy(cible); o.duree = o.chrono = duree; o.apres = apres; this.ev.bond(o); }

  grandir(o: Ombre, g = GEANTE) { o.grand = g; o.etat = 'mue'; o.chrono = o.duree = 2.6; o.pv = 9 * (g / GEANTE) ** 1.4; o.mur = o.planque = undefined; this.ev.mue(o); }

  /** Renvoie les dégâts infligés au joueur. `regard` : direction de la caméra. */
  avancer(dt: number, t: number, j: THREE.Vector3, regard: THREE.Vector3): number {
    let degats = 0; const abri = j.z < SEUIL_NEF && j.z > -1000, vit = 1.14 + this.peur * 0.3; let trouble = 0; this.repit -= dt; this.tour++;
    const oeil = new THREE.Vector3(j.x, j.y + this.cible.yeux, j.z), a0 = new THREE.Vector3(); this.cachee_ = true;
    // qui a le droit d'attaquer : les plus proches parmi celles qui te voient
    const file = this.liste.filter((o) => { o.assaut = o.etat === 'geant'; return o.vivante && !o.irreelle && (o.etat === 'court' || o.etat === 'rampe') && o.perte < 1.3; }).sort((a, b) => a.p.distanceToSquared(j) - b.p.distanceToSquared(j)); for (let i = 0; i < Math.min(this.jetons, file.length); i++) file[i].assaut = true;
    let rang = 0;
    for (const o of this.liste) {
      if (!o.vivante) { o.mort += dt * (o.ech > 1.6 ? 1 : 1.9); continue; }
      const dx = j.x - o.p.x, dz = j.z - o.p.z, d = Math.hypot(dx, dz); rang++;
      if ((this.tour + rang) % 7 === 0) { // regard : coupé par le décor, raccourci par l'ombre et la discrétion
        a0.set(o.p.x, o.p.y + 1.3 * o.ech, o.p.z); const voit = this.cible.cache ? d < 0.6 : d < 1.5 || (d < (this.cible.discret ? 9 : this.cible.vue ?? 48) && !this.couvert(a0, oeil)); if (voit && o.perte > 1.3 && !o.irreelle && d < 30) this.ev.voix(o, 'vu'); o.perte = voit ? 0 : o.perte + dt * 7; if (voit) o.su.copy(j);
      }
      if (this.appat && d > 6.5 && o.recul <= 0) { o.su.copy(this.appat); o.perte = Math.max(2, o.perte); if (o.perte > 6) o.perte = 2; }
      if (this.cible.bruit > 0 && d < 45) { o.su.copy(j); o.perte = Math.min(o.perte, 0.9); }
      if (o.perte < 1.3 && o.etat !== 'flaque' && o.etat !== 'mime' && o.etat !== 'emmure' && o.etat !== 'fuite' && !o.irreelle) this.cachee_ = false;
      const perdu = o.perte > 1.3, ds = Math.hypot(o.su.x - o.p.x, o.su.z - o.p.z), vers = perdu ? Math.atan2(o.su.x - o.p.x, o.su.z - o.p.z) + (ds < 3 ? Math.sin(t * 0.7 + o.graine) * 3 : Math.sin(t * 0.9 + o.graine) * 0.5) : Math.atan2(dx, dz);
      if (o.brule > 0) { o.brule -= dt; o.pv -= dt * 0.75; this.ev.feu(o); if (o.pv <= 0) { o.vivante = false; o.mort = 0.001; this.ev.mort(o); continue; } }
      if (o.irreelle && (d < 2.3 || o.chrono < -5)) { this.trace(o); o.vivante = false; o.mort = 1; o.bug = 0; continue; }
      const vue = d > 0.1 ? -(dx * regard.x + dz * regard.z) / d : 1; // 1 : le joueur regarde droit dessus
      o.chrono -= dt; o.recul -= dt; o.bug -= dt;
      trouble = Math.max(trouble, (1 - d / 16) * (o.bug > 0 ? 1 : 0.35) * (o.etat === 'cache' || o.etat === 'flaque' || o.etat === 'mime' || o.etat === 'emmure' || o.etat === 'toit' ? 0 : 1));
      if (o.bug < -0.4 && Math.random() < dt * (o.etat === 'mime' || o.etat === 'emmure' || o.etat === 'toit' || o.etat === 'cache' || o.etat === 'flaque' || o.etat === 'projete' ? 0 : 1.5 / (1 + this.liste.length * 0.2))) {
        o.bug = 0.07 + Math.random() * 0.45; o.typeBug = Math.floor(Math.random() * 8);
        if (o.typeBug === 6) for (let k = 0; k < 4; k++) { const q = o.p.clone(); this.trace(o); o.p.x += (Math.random() - 0.5) * 3.4; o.p.z += (Math.random() - 0.5) * 3.4; if (k === 3) o.p.copy(q); } // elle est à quatre endroits
        if (o.typeBug === 7 && d > 7 && !perdu && o.assaut && o.etat !== 'mur' && o.etat !== 'saute' && o.etat !== 'traque' && o.ech < 1.5) { this.trace(o); const a = (Math.random() - 0.5) * 1.8; o.p.x = j.x - Math.sin(vers + a) * d * 0.85; o.p.z = j.z - Math.cos(vers + a) * d * 0.85; } // image suivante, autre place
      }
      const fuite = o.recul > 0 || abri; let avance = 0, cap = o.cap;

      switch (o.etat) {
        case 'court': case 'rampe': {
          const r = o.etat === 'rampe';
          if (o.chrono < 0 && !o.assaut && !fuite) { // elle rôde : tourne autour, s'arrête pour regarder, disparaît derrière une pierre
            const h = Math.random(), sens = Math.sin(o.graine) > 0 ? 1 : -1;
            if (perdu && ds < 2.5 && o.perte > 8) { o.perte = 5; o.su.set(o.p.x + (Math.random() - 0.5) * 24, 0, o.p.z + (Math.random() - 0.5) * 24); }
            if (h < 0.3) { o.etat = 'fige'; o.apres = r ? 'rampe' : 'court'; o.chrono = 0.7 + Math.random() * 2.2; }
            else if (h < 0.5 && !perdu && d > 6) { const b = this.obstacles.find((q) => { const e = Math.hypot(q.x - o.p.x, q.z - o.p.z), g = q.r ?? Math.max(q.dx!, q.dz!); return e < 12 && g > 0.45 && g < 4 && q.haut > hauteur(q.x, q.z) + 1 && Math.hypot(q.x - j.x, q.z - j.z) > 6 && !this.liste.some((a) => a.planque === q); }); if (b) { o.planque = b; o.etat = 'cache'; o.chrono = 6 + Math.random() * 12; break; } }
            if (o.etat !== 'fige') { o.cap = perdu ? vers : vers + sens * (d < 11 ? 2.2 : d > 21 ? 0.6 : 1.45) + (Math.random() - 0.5) * 0.7; o.v = (perdu ? 2.6 : 5) + Math.random() * 3.5; o.chrono = 0.25 + Math.random() * 0.6; }
          } else if (o.chrono < 0) {
            const h = Math.random();
            if (h < 0.05 && d > 9 && vue < 0.2) { o.etat = 'traque'; o.chrono = 0; break; }
            if (h < 0.12 && d > 3) { o.etat = 'fige'; o.apres = r ? 'rampe' : 'court'; o.chrono = 0.2 + Math.random() * 0.8; }
            else if (h < 0.24 && d > 6) { this.trace(o); o.p.x += (Math.random() - 0.5) * 6; o.p.z += (Math.random() - 0.5) * 6; o.chrono = 0.06; } // saute une image
            else if (h < 0.36) { o.etat = r ? 'court' : 'rampe'; o.chrono = 0.4 + Math.random(); }
            else if (h < 0.47 && d > 4 && d < 11 && !perdu) { const c = new THREE.Vector3(j.x - Math.sin(vers) * 1.2, 0, j.z - Math.cos(vers) * 1.2); c.y = hauteur(c.x, c.z); this.sauter(o, c, 0.55 + d * 0.025, 'rampe'); break; }
            else if (h < 0.56 && d > 9) { // gagne une paroi proche
              const m = this.perchoirs.find((q) => Math.hypot(q.p.x - o.p.x, q.p.z - o.p.z) < 10 && !this.liste.some((a) => a.mur === q));
              if (m) { o.mur = m; const c = m.p.clone(); c.y += Math.random() * m.haut; this.sauter(o, c, 0.7, 'mur'); break; }
            }
            if (o.etat !== 'fige') { o.cap = vers + (Math.random() - 0.5) * (d > 5 ? 2.9 : 0.7); o.v = ((r ? 7.8 : 5.8) + Math.random() * 6.4) * vit * (perdu ? 0.35 : 1); o.chrono = 0.06 + Math.random() * 0.27; }
          }
          avance = o.v; cap = o.cap; break;
        }
        case 'traque': { // dans ton dos, elle marche dans tes pas ; regardée, elle joue les statues
          o.rythme = 9;
          if (vue > 0.45) { o.v = 0; o.colle = 0; o.chrono += dt * 2; if (o.chrono > 1.6 || d < 4.5) { this.ev.surprise(o); o.chrono = 0; if (d < 9 && Math.random() < 0.6) { const v = new THREE.Vector3(j.x - Math.sin(vers) * 1.3, 0, j.z - Math.cos(vers) * 1.3); v.y = hauteur(v.x, v.z); this.sauter(o, v, 0.45, 'rampe'); } else { this.trace(o); o.etat = 'rampe'; o.recul = 1.4; } } }
          else { o.v = d > 2.4 ? Math.min(7.5, 2.4 + d * 0.45) * vit : 0; avance = o.v; o.cap = cap = vers; if (perdu) { o.etat = 'rampe'; break; } if (d < 2.6) { if (!o.colle) this.ev.nuque(o); o.colle += dt; if (o.colle > 3.2) { o.colle = 0; o.etat = 'rampe'; o.chrono = 0; } } }
          break;
        }
        case 'flaque': // morte, vraiment ?
          if (o.chrono < 0 && d > 2 && (d < 9 || o.chrono < -4)) { o.etat = 'rampe'; o.pv = this.vigueur; o.bug = 0.4; o.typeBug = 3; this.ev.surprise(o); if (d < 9) { const v = new THREE.Vector3(j.x - Math.sin(vers) * 1.4, 0, j.z - Math.cos(vers) * 1.4); v.y = hauteur(v.x, v.z); this.sauter(o, v, 0.55, 'rampe'); } }
          break;
        case 'projete': { // elle vole, tournoie, s'écrase
          const k = Math.min(1, 1 - o.chrono / o.duree); o.p.lerpVectors(o.de, o.vers, 1 - (1 - k) ** 2); o.p.y = o.de.y + (o.vers.y - o.de.y) * k + Math.sin(k * Math.PI) * 0.9; o.bug = 0; if (o.chrono < 0) { this.ev.pas(o); if (o.pv <= 0) { o.vivante = false; o.mort = 0.001; this.ev.mort(o); } else { o.etat = 'fige'; o.apres = 'rampe'; o.chrono = 1.5; o.recul = 3.2; } } break;
        }
        case 'fige': if (o.chrono < 0) o.etat = o.apres; break;
        case 'toit': { // là-haut, elle ne bouge que si tu regardes ailleurs
          o.v = 0; cap = o.cap = vers; const dh = Math.hypot(dx, dz); if (o.chrono < 0 && vue < 0.6) { const q = this.toits.filter((a) => { const e = a.p.distanceTo(o.p); return e > 1 && e < 8 && Math.hypot(a.p.x - j.x, a.p.z - j.z) < dh + 1; })[Math.floor(Math.random() * 5)]; if (dh < 11 && Math.random() < 0.45) { const v = new THREE.Vector3(j.x + regard.x * -2.2, 0, j.z + regard.z * -2.2); contenir(v); v.y = hauteur(v.x, v.z); this.sauter(o, v, 0.75, 'rampe'); break; } o.chrono = 1.2 + Math.random() * 2.6; if (q) this.sauter(o, q.p, 0.35, 'toit'); }
          break;
        }
        case 'emmure': { o.v = 0; o.bug = -0.3; cap = vers; if (d < 2.5 || (o.chrono < 0 && d < 6 && vue < -0.1)) { o.mur = undefined; this.ev.surprise(o); const v = new THREE.Vector3(j.x - Math.sin(vers) * 1.25, 0, j.z - Math.cos(vers) * 1.25); v.y = hauteur(v.x, v.z); this.sauter(o, v, 0.38 + d * 0.03, 'rampe'); } break; }
        case 'fuite': { avance = 7.4; cap = o.cap = Math.atan2(axe(3000 - o.p.z + 4) - o.p.x, -4) + Math.sin(t * 3 + o.graine) * 0.25; if (d < 1.1 && o.colle <= 0) { o.colle = 1; this.ev.nuque(o); } break; } // elle ne te chasse plus : elle a peur, elle aussi
        case 'mime': { // une silhouette parmi les statues. Elle attend que tu lui tournes le dos.
          o.v = 0; o.bug = -0.3; o.irreelle = false; const pris = d < 2.1 || (o.chrono < 0 && d < 9 && vue < -0.15) || this.cible.bruit > 2.5 && d < 7; if (!pris) break;
          if (vue < 0.2 && d > 3 && Math.random() < 0.55) { o.etat = 'traque'; o.chrono = 0; o.colle = 0; break; } this.ev.surprise(o); const v = new THREE.Vector3(j.x - Math.sin(vers) * 1.3, 0, j.z - Math.cos(vers) * 1.3); v.y = hauteur(v.x, v.z); this.sauter(o, v, 0.42 + d * 0.03, 'rampe'); break;
        }
        case 'cache': {
          const b = o.planque!, a = Math.atan2(b.x - j.x, b.z - j.z), r = (b.r ?? Math.max(b.dx!, b.dz!)) + 0.35;
          // elle ne bouge que si on ne la regarde pas ; sinon elle penche à peine la tête
          const c = a + (vue > 0.8 ? 0.5 : 0) * Math.sign(Math.sin(o.graine));
          const tx = b.x + Math.sin(c) * r, tz = b.z + Math.cos(c) * r, k = 1 - Math.exp(-dt * (vue > 0.8 ? 1.2 : 6)); o.p.x += (tx - o.p.x) * k; o.p.z += (tz - o.p.z) * k; cap = vers; o.cap = vers;
          if ((!perdu && d < 4.6) || (!perdu && d < 13 && vue < -0.1) || o.chrono < 0) { o.planque = undefined; this.ev.surprise(o); o.bug = 0.3; o.typeBug = 1; const v = new THREE.Vector3(j.x - Math.sin(vers) * 1.6, 0, j.z - Math.cos(vers) * 1.6); v.y = hauteur(v.x, v.z); if (d < 13) this.sauter(o, v, 0.5 + d * 0.03, 'rampe'); else o.etat = 'rampe'; }
          break;
        }
        case 'mur': {
          const m = o.mur!; if (Math.random() < dt * 2.2) o.p.y = Math.max(m.p.y, Math.min(m.p.y + m.haut, o.p.y + (Math.random() - 0.6) * 1.3)), o.phase += 1.5;
          if ((!perdu && d < 12 && Math.random() < dt * (vue < 0.3 ? 3 : 0.8)) || o.chrono < 0) { o.mur = undefined; const c = new THREE.Vector3(j.x - Math.sin(vers) * Math.min(d * 0.5, 2), 0, j.z - Math.cos(vers) * Math.min(d * 0.5, 2)); if (d > 16) { c.x = o.p.x + Math.sin(vers) * 5; c.z = o.p.z + Math.cos(vers) * 5; } c.y = hauteur(c.x, c.z); this.sauter(o, c, 0.6 + Math.min(d, 16) * 0.03, 'rampe'); }
          break;
        }
        case 'saute': {
          const k = Math.min(1, 1 - o.chrono / o.duree); o.p.lerpVectors(o.de, o.vers, k); o.p.y += Math.sin(k * Math.PI) * (1.2 + o.duree * 2.4); cap = o.cap = Math.atan2(o.vers.x - o.de.x, o.vers.z - o.de.z);
          if (o.chrono < 0) { o.etat = o.apres; if (o.etat === 'toit') { o.p.copy(o.vers); o.chrono = 1 + Math.random() * 2; break; } o.chrono = o.etat === 'mur' ? 2 + Math.random() * 4 : 0.15; this.ev.pas(o); }
          break;
        }
        case 'mue': cap = o.cap = vers; if (o.chrono < 0) { o.etat = 'geant'; o.v = 0; } break;
        case 'geant': { // une lenteur de colosse, coupée d'à-coups
          const dif = Math.atan2(Math.sin(vers - o.cap), Math.cos(vers - o.cap)); o.cap += Math.max(-1, Math.min(1, dif)) * dt * 1.6; avance = 3.5 * (perdu ? 0.4 : 1) * (0.35 + Math.abs(Math.sin(o.phase))); cap = o.cap;
          const a = Math.floor(o.phase / Math.PI); o.phase += dt * 2.7; if (Math.floor(o.phase / Math.PI) > a) this.ev.pas(o); break;
        }
      }
      const cible = o.etat === 'mue' ? 1 + ((o.grand ?? GEANTE) - 1) * (1 - o.chrono / o.duree) : o.etat === 'geant' ? (o.grand ?? GEANTE) : 1; o.ech = o.etat === 'mue' || o.etat === 'geant' ? cible : o.ech;
      if (o.etat !== 'mur' && o.etat !== 'saute' && o.etat !== 'cache' && o.etat !== 'projete' && o.etat !== 'fige' && o.etat !== 'mime' && o.etat !== 'toit' && o.etat !== 'emmure') {
        const marche = o.etat === 'court' || o.etat === 'rampe' || o.etat === 'traque' || o.etat === 'geant', brulant = marche && this.feux.find((f) => Math.hypot(f.x - o.p.x, f.z - o.p.z) < f.r + 0.15);
        if (brulant) { cap = Math.atan2(o.p.x - brulant.x, o.p.z - brulant.z); avance = 8; o.brule = Math.max(o.brule, 0.4); }
        else if (marche && this.feux.length && avance > 0 && !fuite) { const c = contourner(this.feux, o.p.x, o.p.z, cap, Math.sin(o.graine) > 0 ? 1 : -1, 0.55 * o.ech ** 0.5); if (c === null) avance = 0; else { cap = c; avance = Math.max(avance, 4.5); } } // elle cherche le passage
        if (fuite && !brulant && o.etat !== 'flaque') { cap = vers + Math.PI; avance = o.etat === 'geant' ? 2 : 9.5; }
        o.p.x += Math.sin(cap) * avance * dt; o.p.z += Math.cos(cap) * avance * dt; if (o.etat !== 'geant') o.phase += avance * dt * 1.5; if (enSable(o.p.z) || enMine(o.p.z) || enMer(o.p.z) || enRuines(o.p.z) || enCieux(o.p.z)) { this.ou.copy(j); this.buter(o, dt); }
      }
      if (o.etat !== 'mur' && o.etat !== 'saute' && o.etat !== 'projete' && o.etat !== 'toit' && o.etat !== 'emmure') o.p.y = hauteur(o.p.x, o.p.z) + (o.porte ?? 0);
      if (abri && d > 40) { o.vivante = false; o.mort = 1; }
      const portee = 1.15 * Math.max(1, o.taille * 0.62) * (o.etat === 'geant' ? 2.9 * ((o.grand ?? GEANTE) / GEANTE) ** 0.7 : 1);
      if (this.repit <= 0 && !this.treve && !fuite && !o.irreelle && (o.assaut || o.etat === 'saute') && d < portee && Math.abs(j.y - o.p.y) < 2 && o.etat !== 'mue' && o.etat !== 'cache' && o.etat !== 'flaque' && o.etat !== 'traque' && o.etat !== 'mime' && o.etat !== 'toit' && o.etat !== 'emmure' && o.etat !== 'fuite') { degats += o.etat === 'geant' ? 2 : 1; o.recul = 1.7; this.repit = 1.35; this.source.copy(o.p); for (const a of this.liste) if (a !== o && a.p.distanceTo(j) < 6) a.recul = Math.max(a.recul, 0.6); } // après un coup, elles te laissent respirer
      this.poser(o, t, cap, j);
    }
    this.trouble += (Math.max(0, trouble) - this.trouble) * Math.min(1, dt * 7);
    this.liste = this.liste.filter((o) => o.mort < 1); this.fantomes = this.fantomes.filter((f) => (f.vie -= dt) > 0);
    this.dessiner(t, j);
    return degats;
  }

  private trace(o: Ombre) { if (this.fantomes.length < FANTOMES) this.fantomes.push({ p: o.p.clone(), h: 1.75 * o.taille * o.ech, vie: 0.18 + Math.random() * 0.35, v: Math.floor(Math.random() * VARIANTES) }); }

  /** Calcule la posture, à une cadence volontairement basse et irrégulière. */
  private poser(o: Ombre, t: number, cap: number, j: THREE.Vector3) {
    const image = Math.floor(t * o.rythme); if (image === o.image) return; o.image = image;
    const h = () => Math.random() - 0.5, tb = o.bug > 0 ? o.typeBug : -1;
    if (tb === 0) return; // image figée : le corps glisse sans bouger
    if (o.etat === 'flaque' || o.etat === 'emmure') return;
    const c = o.v > 0.1 ? 1 : 0.15, ph = o.phase * 2;
    let g: Corps;
    switch (o.etat) {
      case 'rampe': g = quatre(ph, 1); break; case 'mur': g = quatre(o.phase, 0.5); break; case 'cache': g = accroupi; break; case 'toit': g = quatre(o.phase, 0.2); break; case 'fuite': g = debout(ph * 1.2, 1.2); break; case 'saute': g = bond; break; case 'projete': g = Math.random() < 0.5 ? bond : croix; break;
      case 'mue': g = debout(0, 0, 1.2); break; case 'mime': g = o.graine % 3 < 1 ? croix : o.graine % 3 < 2 ? debout(1.2, 0.55, 0.7) : accroupi; break; case 'traque': g = o.v > 0 ? debout(ph * 0.7, 0.8, 1.3) : croix; break; case 'geant': g = debout(o.phase, 0.75, 1.75); break; case 'fige': g = o.apres === 'rampe' ? quatre(0, 0) : debout(0, 0.1); break; default: g = debout(ph, c);
    }
    if (tb === 1) g = croix;
    const trem = o.etat === 'mime' ? 0 : o.etat === 'cache' ? 0.015 : o.etat === 'traque' ? (o.v > 0 ? 0.05 : 0.01) : o.etat === 'mue' ? 0.3 : 0.1;
    o.corps.forEach((v, i) => { const p = g[i], k = tb === 2 ? 0.2 : 0.7; v.x += (p[0] + h() * trem - v.x) * k; v.y += (p[1] + h() * trem - v.y) * k; v.z += (p[2] + h() * trem - v.z) * k; });
    if (tb === 3) o.corps[5 + Math.floor(Math.random() * 8)].set(h() * 5, 0.5 + Math.random() * 3.5, h() * 5); // un sommet part à l'infini
    if (tb === 4) { this.trace(o); o.corps[4].set(h() * 0.5, o.corps[3].y - 0.25, h() * 0.5); } // tête à l'envers
    if (tb === 5) for (const v of o.corps) v.y *= 0.25 + Math.random() * 1.6;
    // orientation : au sol, ou plaquée contre la paroi
    if (o.etat === 'mur' && o.mur) { const z = new THREE.Vector3(0, -1, 0), y = o.mur.n, x = new THREE.Vector3().crossVectors(y, z); o.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
    else if (o.etat === 'projete') o.q.setFromEuler(new THREE.Euler(-1.2 - (1 - o.chrono / o.duree) * 5.5, o.cap + Math.PI, h() * 0.6, 'YXZ'));
    else if (o.etat === 'mime') o.q.setFromEuler(new THREE.Euler(0, o.graine * 6, 0));
    else o.q.setFromEuler(new THREE.Euler(o.etat === 'court' ? 0.18 : 0, (o.etat === 'fige' || o.etat === 'cache' ? Math.atan2(j.x - o.p.x, j.z - o.p.z) : cap) + h() * 0.25, h() * 0.12, 'YXZ'));
  }

  /** Les flammes les font reculer d'un bloc. */
  effaroucher(x: number, z: number, r: number, d: number) { for (const o of this.liste) if (o.vivante && o.ech < 1.5 && Math.hypot(o.p.x - x, o.p.z - z) < r) { if (o.recul <= 0) this.ev.voix(o, 'blesse'); o.recul = Math.max(o.recul, d); } }

  viser(o: THREE.Vector3, d: THREE.Vector3, max: number, sauf?: Set<Ombre>) {
    let mieux: Ombre | null = null, dist = max; const r = new THREE.Ray(o, d), a = new THREE.Vector3(), s = new THREE.Vector3();
    for (const e of this.liste) {
      if (!e.vivante || e.etat === 'flaque' || e.etat === 'emmure' || sauf?.has(e)) continue; const g = e.taille * e.ech;
      if (r.distanceSqToSegment(e.centre, e.tete, s, a) > (0.36 * g) ** 2) continue;
      const l = s.distanceTo(o); if (l < dist) { dist = l; mieux = e; }
    }
    return mieux ? { ombre: mieux as Ombre, dist } : null;
  }

  /** Repoussée au corps à corps. */
  projeter(o: Ombre, dx: number, dz: number, force: number, degats: number) {
    o.etat = 'projete'; o.mur = o.planque = undefined; o.pv -= degats; o.rusee = true; o.cap = Math.atan2(dx, dz); o.de.copy(o.p); let l = force;
    // le premier obstacle l'arrête net, et l'achève
    const a = o.p.clone(), b = new THREE.Vector3(); a.y += 0.6; for (let k = 1; k <= force; k++) { b.set(o.p.x + dx * k, a.y, o.p.z + dz * k); if (this.couvert(a, b)) { l = Math.max(0.4, k - 1); o.pv = 0; break; } }
    o.vers.set(o.p.x + dx * l, 0, o.p.z + dz * l); o.vers.y = hauteur(o.vers.x, o.vers.z); o.duree = o.chrono = 0.25 + l * 0.075;
  }
  /** Un géant ne vole pas : il vacille, recule, et finit par se défaire. */
  ebranler(o: Ombre, n: number) { if (o.etat === 'mue') { o.etat = 'geant'; o.v = 0; } if (!this.toucher(o, n)) { o.recul = 2.6; o.bug = 0.3; } }
  achever(o: Ombre) { o.etat = 'rampe'; o.rusee = true; o.vivante = false; o.mort = 0.001; o.centre.copy(o.p); this.ev.mort(o); }

  toucher(o: Ombre, n = 1) {
    if (o.irreelle) { this.trace(o); o.vivante = false; o.mort = 1; return false; }
    if (!o.rusee && o.ech < 1.5 && o.pv <= n) { o.rusee = true; o.etat = 'flaque'; o.mur = undefined; o.p.y = hauteur(o.p.x, o.p.z); o.chrono = 2.5 + Math.random() * 4; this.ev.mort(o); return true; } // elle fait la morte
    o.pv -= n; o.perte = 0; o.bug = 0.35; o.typeBug = 3; if (o.pv > 0) { this.ev.voix(o, 'blesse'); return false; }
    o.vivante = false; o.mort = 0.001; this.ev.mort(o);
    if (o.ech > 2) for (let i = 0; i < 2; i++) { const n = this.naitre(o.p.x + (Math.random() - 0.5) * 3, o.p.z + (Math.random() - 0.5) * 3, 'rampe'); if (n) n.recul = 1.6; } // le géant se défait en petites ombres
    return true;
  }

  private dessiner(t: number, cam: THREE.Vector3) {
    const image = Math.floor(t * 9), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), base = new THREE.Matrix4();
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vd = new THREE.Vector3(); let nm = 0, nt = 0, ny = 0, nc = 0;
    const ns = new Array(VARIANTES).fill(0), na = new Array(VARIANTES).fill(0);
    for (const o of this.liste) {
      const h = (k: number) => { const s = Math.sin(o.graine + k * 12.98 + image * 78.23) * 43758.5; return s - Math.floor(s) - 0.5; };
      if (o.etat === 'emmure' && o.mur) { const v = ((Math.floor(o.graine) % VARIANTES) + VARIANTES) % VARIANTES; M.compose(va.copy(o.p).addScaledVector(o.mur.n, 0.05).setY(o.p.y - 0.95), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.mur.n), S.set(1.5, 1.85, 1)); this.sol[v].setMatrixAt(ns[v]++, M); o.centre.copy(o.p); o.tete.copy(o.p); const r = 0.05; for (const s of [-1, 1]) { va.copy(o.p).addScaledVector(o.mur.n, 0.12); va.y += 0.6; va.x += o.mur.n.z * s * 0.06; va.z -= o.mur.n.x * s * 0.06; M.compose(va, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.mur.n), S.set(r, r, 1)); this.yeuxCaches.setMatrixAt(nc++, M); } continue; }
      if (o.etat === 'flaque') { // il ne reste qu'un gribouillage par terre… qui tremble encore
        const v = (((image >> 6) + Math.floor(o.graine)) % VARIANTES + VARIANTES) % VARIANTES; va.set(o.p.x, o.p.y + 0.09, o.p.z); M.compose(va, new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, o.graine, 'YXZ')), S.set(2.6, 2.1, 1)); this.sol[v].setMatrixAt(ns[v]++, M); o.centre.copy(o.p); o.tete.copy(o.p); continue;
      }
      const e = o.taille * o.ech, f = 1 - o.mort, c = o.corps, maigre = o.ech > 1.5 ? 0.62 : 1;
      base.compose(o.p, o.q, S.set(e, e * (o.mort ? f * f : 1), e));
      const mb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
        va.copy(a).applyMatrix4(base); vb.copy(b).applyMatrix4(base); vd.subVectors(vb, va); const l = vd.length() || 1e-3, k = r * f * e * maigre;
        M.compose(va, Q.setFromUnitVectors(H, vd.multiplyScalar(1 / l)), S.set(k, l, k)); this.membres.setMatrixAt(nm++, M);
      };
      const ep = [-1, 1].map((s) => new THREE.Vector3(c[2].x + s * 0.15, c[2].y, c[2].z)), ha = [-1, 1].map((s) => new THREE.Vector3(c[0].x + s * 0.08, c[0].y, c[0].z));
      mb(c[0], c[1], 0.11); mb(c[1], c[2], 0.13); mb(c[2], c[4], 0.055);
      for (const i of [0, 1]) { mb(ep[i], c[5 + i], 0.052); mb(c[5 + i], c[7 + i], 0.042); mb(ha[i], c[9 + i], 0.075); mb(c[9 + i], c[11 + i], 0.055); }
      o.centre.copy(c[0]).applyMatrix4(base); o.tete.copy(c[4]).applyMatrix4(base);
      const r = 0.125 * e * f * (o.ech > 1.5 ? 0.8 : 1);
      M.compose(o.tete, Q.setFromEuler(new THREE.Euler(h(6) * 0.6, h(8), h(7) * 0.9)), S.set(r * 0.88, r * 1.25, r)); this.tetes.setMatrixAt(nt++, M);
      const face = Math.atan2(cam.x - o.p.x, cam.z - o.p.z); Q.setFromAxisAngle(H, face);
      if (o.vivante) for (const s of [-1, 1]) { // les yeux restent toujours tournés vers le joueur
        vd.copy(cam); vd.y += 1.6; vd.sub(o.tete).normalize().multiplyScalar(r * 1.35).add(o.tete); va.set(s * r * 0.36, r * 0.1, 0).applyQuaternion(Q).add(vd);
        M.compose(va, Q, S.set(r * 0.15, r * 0.11 * (1 + h(20 + s)), 1)); if (o.etat === 'mime') { M.compose(va, Q, S.set(r * 0.3, r * 0.3, 1)); this.yeuxCaches.setMatrixAt(nc++, M); } else this.yeux.setMatrixAt(ny++, M);
      }
      const v1 = (((image + Math.floor(o.graine)) % VARIANTES) + VARIANTES) % VARIANTES, v2 = (v1 + 3) % VARIANTES, droit = o.etat === 'court' || o.etat === 'geant' || o.etat === 'mue' || o.etat === 'fige' && o.apres !== 'rampe';
      if (droit || o.mort) { M.compose(o.p, Q, S.set(1.25 * e * (1 + o.mort * 1.6), 1.78 * e * (o.mort ? f : 1), 1)); this.aura[v2].setMatrixAt(na[v2]++, M); }
      if (o.etat === 'mur' && o.mur) { // sur une paroi, le gribouillage s'étale sur la pierre
        va.copy(o.p).addScaledVector(o.mur.n, 0.04); va.y -= 1; const qs = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.mur.n); M.compose(va, qs, S.set(2.4 * e, 2.3 * e, 1));
      } else {
        const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, this.angleOmbre + Math.PI + h(30) * 0.1, 'YXZ')); va.set(o.p.x, hauteur(o.p.x, o.p.z) + 0.09, o.p.z);
        M.compose(va, qs, S.set(2.3 * e * f, (droit ? 3.3 : 1.9) * e * f, 1));
      }
      if (o.etat !== 'cache' && o.etat !== 'mime' && o.etat !== 'toit') this.sol[v1].setMatrixAt(ns[v1]++, M);
    }
    for (const g of this.fantomes) { Q.setFromAxisAngle(H, Math.atan2(cam.x - g.p.x, cam.z - g.p.z)); M.compose(g.p, Q, S.set(g.h * 0.8, g.h, 1)); this.aura[g.v].setMatrixAt(na[g.v]++, M); }
    const fin = (m: THREE.InstancedMesh, n: number) => { m.count = n; m.instanceMatrix.needsUpdate = true; };
    fin(this.membres, nm); fin(this.tetes, nt); fin(this.yeux, ny); fin(this.yeuxCaches, nc); this.sol.forEach((m, i) => fin(m, ns[i])); this.aura.forEach((m, i) => fin(m, na[i]));
  }
}
