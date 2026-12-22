// Mauser C96 : boîtier-chargeur devant la détente, crosse « manche à balai », culasse apparente.
import * as THREE from 'three';
import { sculpterMain } from './sculpture';
import { matiere } from './retro';
import { volume } from './perso';

export const CHARGEUR = 10;
const DUREE_RECHARGE = 2.3;
const DUREES = { sortie: 1.7, inspecte: 4.4, degage: 1.5, manie: 1.6 };
type Anim = keyof typeof DUREES;
export type BruitArme = 'lame' | 'pousse' | 'culasse' | 'tire' | 'lache' | 'enraye' | 'tissu';

/** L'arme seule, réutilisée dans la main du héros pendant les scènes. */
export function construireC96() {
  const g = new THREE.Group(), acier = matiere('#4a5260'), sombre = matiere('#2b303a'), bois = matiere('#6b4030'), laiton = matiere('#b08a48');
  const a = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; p.add(o); return o; };
  const boite = (l: number, h: number, p: number) => new THREE.BoxGeometry(l, h, p);
  // canon conique, collerette, guidon
  a(g, new THREE.CylinderGeometry(0.0062, 0.0092, 0.145, 8), acier, 0, 0.074, -0.178, -Math.PI / 2);
  a(g, new THREE.CylinderGeometry(0.0115, 0.0115, 0.014, 8), sombre, 0, 0.074, -0.108, Math.PI / 2);
  a(g, new THREE.CylinderGeometry(0.0036, 0.0036, 0.004, 6), matiere('#050608'), 0, 0.074, -0.251, Math.PI / 2);
  a(g, volume([[0, 0.0016, 0.006, -0.006], [0.0125, 0.001, -0.001, -0.005]], 4), sombre, 0, 0.08, -0.241);
  // extension du canon, hausse à curseur
  a(g, boite(0.0215, 0.027, 0.125), acier, 0, 0.073, -0.04); a(g, boite(0.0235, 0.006, 0.09), sombre, 0, 0.066, -0.03);
  a(g, boite(0.012, 0.005, 0.05), sombre, 0, 0.0885, -0.066, 0.05);
  for (const s of [-1, 1]) a(g, boite(0.0045, 0.0065, 0.004), sombre, s * 0.0042, 0.0945, -0.044);
  // carcasse, panneaux creusés, boîtier-chargeur
  a(g, boite(0.024, 0.032, 0.125), acier, 0, 0.044, -0.022); for (const s of [-1, 1]) a(g, boite(0.002, 0.016, 0.06), sombre, s * 0.0122, 0.046, -0.012);
  a(g, boite(0.0235, 0.06, 0.05), acier, 0, 0.012, -0.071); a(g, boite(0.0255, 0.006, 0.053), sombre, 0, -0.019, -0.071);
  for (const s of [-1, 1]) a(g, boite(0.002, 0.034, 0.034), sombre, s * 0.0121, 0.013, -0.071);
  // pontet et détente
  const pontet = a(g, new THREE.TorusGeometry(0.0155, 0.0022, 5, 10, Math.PI * 1.25), sombre, 0, 0.018, -0.029); pontet.rotation.set(0, Math.PI / 2, -2.2, 'YXZ');
  const detente = a(g, boite(0.004, 0.018, 0.005), sombre, 0, 0.019, -0.026, -0.25);
  // crosse ronde, rainurée, qui s'élargit vers le bas
  const crosse = new THREE.Group(); crosse.position.set(0, 0.032, 0.022); crosse.rotation.x = -0.2; g.add(crosse);
  a(crosse, volume([[0.004, 0.011, 0.016, -0.017], [-0.03, 0.0125, 0.0165, -0.0165], [-0.075, 0.0155, 0.02, -0.02], [-0.098, 0.0165, 0.022, -0.022], [-0.106, 0.012, 0.016, -0.016]], 8), bois, 0, 0, 0);
  for (let i = 0; i < 7; i++) { const y = -0.022 - i * 0.0105, k = 0.0128 + i * 0.00048; a(crosse, volume([[y, k, 0.0172 + i * 0.0006, -0.0172 - i * 0.0006], [y - 0.0025, k, 0.0172 + i * 0.0006, -0.0172 - i * 0.0006]], 8), sombre, 0, 0, 0); }
  a(crosse, new THREE.TorusGeometry(0.008, 0.0016, 4, 9), acier, 0, -0.112, 0.012);
  // culasse et chien annulaire
  const culasse = new THREE.Group(); g.add(culasse);
  a(culasse, boite(0.0135, 0.0145, 0.062), sombre, 0, 0.0755, 0.046); for (const s of [-1, 1]) a(culasse, boite(0.007, 0.011, 0.009), acier, s * 0.0095, 0.0755, 0.072);
  const chien = new THREE.Group(); chien.position.set(0, 0.052, 0.057); g.add(chien);
  const an = a(chien, new THREE.TorusGeometry(0.0078, 0.0028, 5, 10), sombre, 0, 0.022, 0.017); an.rotation.y = Math.PI / 2; a(chien, boite(0.006, 0.02, 0.008), sombre, 0, 0.008, 0.008, 0.6);
  // lame-chargeur de dix cartouches
  const lame = new THREE.Group(); g.add(lame); lame.visible = false;
  a(lame, boite(0.003, 0.088, 0.013), acier, 0, 0.15, -0.018); for (let i = 0; i < CHARGEUR; i++) a(lame, new THREE.CylinderGeometry(0.0022, 0.0042, 0.034, 6), laiton, 0, 0.11 + i * 0.0088, -0.042, -Math.PI / 2);
  const bouche = new THREE.Object3D(); bouche.position.set(0, 0.074, -0.27); g.add(bouche);
  g.traverse((o) => { o.frustumCulled = false; });
  return { groupe: g, culasse, chien, detente, lame, bouche };
}

const doux = (k: number, a: number, b: number) => THREE.MathUtils.smoothstep(k, a, b);
/** Monte entre a et b, redescend entre c et d. */
const cloche = (k: number, a: number, b: number, c: number, d: number) => doux(k, a, b) * (1 - doux(k, c, d));

export class Arme {
  groupe = new THREE.Group();
  balles = CHARGEUR; recharge = 0; visee = 0;
  /** Cartouche coincée : il faut dégager la culasse avec R. */
  enraye = false;
  /** Monte à chaque tir, retombe lentement : le canon fume. */
  chaleur = 0;
  bouche: THREE.Object3D; ejection = new THREE.Object3D();
  surBruit: (n: BruitArme) => void = () => {};
  /** Éclat de miroir levé, 0 à 1. */
  miroir = 0;
  readonly glace: THREE.Mesh;
  private c = construireC96();
  private gauche: THREE.Mesh; private mainMiroir = new THREE.Group();
  private mg = new THREE.Vector3(); private rg = new THREE.Euler();
  private cadence = 0; private etapes = 0; private anim?: { n: Anim; t: number; e: number }; private repos = 0;
  // ressorts du recul
  private z = 0; private vz = 0; private rx = 0; private vrx = 0; private rz = 0; private vrz = 0; private va = 0;
  private retardX = 0; private retardY = 0; private cour = 0; private baisse = 1;
  private eclair = new THREE.PointLight('#ffc676', 0, 30, 1.3);
  private flammes: THREE.Mesh[] = [];

  constructor(glace: THREE.Texture) {
    this.groupe.add(this.c.groupe); this.bouche = this.c.bouche; this.ejection.position.set(0.012, 0.09, 0.02); this.c.groupe.add(this.ejection);
    const gant = matiere('#1f2327'), drap = matiere('#23272b'), plaque = matiere('#343a40'), rouge = matiere('#b3202c', { emissive: '#35060a' });
    const main = sculpterMain(), droite = new THREE.Mesh(main, gant); this.c.groupe.add(droite);
    const manche = (p: THREE.Object3D, s: number) => {
      const k = new THREE.Group(); k.position.set(s * 0.014, -0.082, 0.165); k.rotation.set(-1.27, 0, 0); p.add(k);
      k.add(new THREE.Mesh(volume([[0, 0.043, 0.043, -0.043], [-0.02, 0.05, 0.05, -0.05], [-0.34, 0.07, 0.07, -0.07]], 8), drap));
      const m = new THREE.Mesh(volume([[0.012, 0.045, 0.045, -0.045], [-0.03, 0.047, 0.047, -0.047]], 8), gant); k.add(m); return k;
    };
    const poing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), plaque); poing.position.set(0.012, 0.028, 0.03); poing.rotation.x = -0.25; droite.add(poing);
    const bd = manche(droite, 1), fil = new THREE.Mesh(volume([[0, 0.053, 0.053, -0.053], [-0.016, 0.054, 0.054, -0.054]], 8), rouge); fil.position.y = -0.045; bd.add(fil);
    const mir = main.clone().scale(-1, 1, 1), ix = mir.index!; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); }
    mir.computeVertexNormals(); this.gauche = new THREE.Mesh(mir, gant); manche(this.gauche, -1); this.groupe.add(this.gauche);
    // flamme : une étoile irrégulière et un jet
    const feu = new THREE.MeshBasicMaterial({ color: '#fff1c4', fog: false }), feu2 = new THREE.MeshBasicMaterial({ color: '#ff9d3c', fog: false, side: THREE.DoubleSide });
    this.flammes.push(new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0).scale(0.7, 0.7, 3.4), feu)); const et = new THREE.Shape(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, r = i % 2 ? 0.022 : 0.07 + 0.05 * Math.abs(Math.sin(i * 5.1)); if (i) et.lineTo(Math.cos(a) * r, Math.sin(a) * r); else et.moveTo(r, 0); } this.flammes.push(new THREE.Mesh(new THREE.ShapeGeometry(et), feu2));
    this.flammes[0].position.z = -0.1; this.flammes.forEach((o) => { o.visible = false; }); this.bouche.add(...this.flammes, this.eclair);
    // éclat de miroir tenu par la main gauche
    const f = new THREE.Shape([[-0.085, -0.05], [-0.1, 0.045], [-0.03, 0.082], [0.045, 0.066], [0.104, 0.074], [0.09, -0.03], [0.03, -0.062]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ShapeGeometry(f), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / 0.21, 0.5 + (p.getY(i) - 0.01) / 0.158);
    this.glace = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glace, fog: false, color: '#dff4f2' })); const dos = new THREE.Mesh(new THREE.ShapeGeometry(f).scale(1.05, 1.07, 1), matiere('#9fb6b8', { side: THREE.DoubleSide, emissive: '#29484a' })); dos.position.z = -0.002;
    const mm = new THREE.Mesh(mir, gant); mm.position.set(-0.055, -0.052, 0.012); mm.rotation.set(0.75, 0.35, 0.3); manche(mm, -1); this.mainMiroir.add(this.glace, dos, mm); this.groupe.add(this.mainMiroir);
    this.groupe.traverse((o) => { o.frustumCulled = false; });
  }

  get occupee() { return this.recharge > 0 || !!this.anim && this.anim.n !== 'manie' && this.anim.n !== 'inspecte'; }

  /** Renvoie 'feu', 'vide', 'enraye' ou null. */
  tirer(peur: number): 'feu' | 'vide' | 'enraye' | null {
    if (this.recharge > 0 || this.cadence > 0 || (this.anim && this.anim.n !== 'inspecte' && this.anim.n !== 'manie')) return null;
    this.anim = undefined; this.repos = 0;
    if (this.enraye) return 'enraye'; if (this.balles <= 0) return 'vide';
    this.balles--; this.cadence = 0.2; this.chaleur = Math.min(1, this.chaleur + 0.16);
    const v = 1 - this.visee * 0.52; this.vz += 3.1 * (0.6 + 0.4 * v); this.vrx += 15 * v; this.vrz += (Math.random() - 0.35) * 7 * v; this.va = 1;
    this.eclair.intensity = 70; this.flammes.forEach((f) => { f.visible = true; f.rotation.z = Math.random() * 6; f.scale.setScalar(0.75 + Math.random() * 0.7); });
    // des mains paniquées font mal chambrer la cartouche
    if (peur > 0.72 && this.balles > 0 && Math.random() < (peur - 0.7) * 0.28) { this.enraye = true; this.surBruit('enraye'); }
    return 'feu';
  }
  recharger() { if (this.occupee) return; if (this.enraye) { this.jouer('degage'); return; } if (this.balles >= CHARGEUR) return; this.anim = undefined; this.recharge = DUREE_RECHARGE; this.etapes = 0; this.surBruit('tissu'); }
  jouer(n: Anim) { if (this.occupee) return; this.anim = { n, t: 0, e: 0 }; this.repos = 0; this.surBruit('tissu'); }
  remplir() { this.balles = CHARGEUR; this.recharge = 0; this.enraye = false; this.anim = undefined; this.chaleur = 0; }

  avancer(dt: number, t: number, e: { vise: boolean; vitesse: number; course: boolean; pas: number; stress: number; dx: number; dy: number; libre: boolean; vy: number; tremble: number; roulis: number; miroir: boolean }) {
    const vers = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), lerp = THREE.MathUtils.lerp;
    const occ = this.recharge > 0 || !!this.anim;
    if (this.anim && e.vise && (this.anim.n === 'inspecte' || this.anim.n === 'manie')) this.anim = undefined;
    this.miroir = vers(this.miroir, e.miroir && e.libre && !this.recharge && !(this.anim && this.occupee) ? 1 : 0, 9);
    this.visee = vers(this.visee, e.vise && !occ && e.libre ? 1 : 0, 10); this.cour = vers(this.cour, e.course ? 1 : 0, 8); this.baisse = vers(this.baisse, e.libre ? 0 : 1, 6);
    this.cadence -= dt; this.chaleur = Math.max(0, this.chaleur - dt * 0.11); this.eclair.intensity *= Math.exp(-dt * 30); if (this.cadence < 0.155) this.flammes.forEach((f) => { f.visible = false; });
    const res = (x: number, v: number, k: number, a: number): [number, number] => { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += (-k * x - a * v) * h; x += v * h; } return [x, v]; };
    [this.z, this.vz] = res(this.z, this.vz, 260, 21); [this.rx, this.vrx] = res(this.rx, this.vrx, 170, 15); [this.rz, this.vrz] = res(this.rz, this.vrz, 190, 14); this.va *= Math.exp(-dt * 19);
    this.retardX = vers(this.retardX, Math.max(-1, Math.min(1, e.dx * 0.02)), 8); this.retardY = vers(this.retardY, Math.max(-1, Math.min(1, e.dy * 0.02)), 8);

    const l = this.c.lame; if (!this.recharge) l.visible = false;
    this.mg.set(-0.11, -0.2, 0.12); this.rg.set(0.3, 0.5, 0.2); let culasse = this.enraye ? 0.55 : this.balles === 0 && !this.recharge ? 1 : this.va, lev = 0, ax = 0, ay = 0, az = 0, py = 0, px = 0;
    const seuil = (o: { e: number }, k: number, i: number, q: number, n: BruitArme) => { if (o.e === i && k > q) { o.e++; this.surBruit(n); } };
    if (this.recharge > 0) {
      this.recharge -= dt * (1 - e.stress * 0.22); const k = 1 - Math.max(0, this.recharge) / DUREE_RECHARGE;
      const y = 0.18 * (1 - doux(k, 0.16, 0.34)) - 0.088 * doux(k, 0.42, 0.62), part = doux(k, 0.66, 0.8), tr = e.stress * 0.006;
      culasse = 1 - doux(k, 0.82, 0.86); l.visible = k > 0.1 && k < 0.8; l.position.set(-part * 0.1 + Math.sin(t * 43) * tr, y + part * 0.05, 0);
      l.children.forEach((c, i) => { if (i) c.visible = k < 0.42 + (0.2 * (i - 1)) / CHARGEUR; });
      this.mg.set(-0.035 - part * 0.12 - 0.07 * (1 - doux(k, 0.1, 0.3)) + Math.sin(t * 43) * tr, 0.175 + y - part * 0.12, 0.02 + part * 0.05); this.rg.set(1.25, -0.5, -0.1);
      const o = { e: this.etapes }; seuil(o, k, 0, 0.32, 'lame'); seuil(o, k, 1, 0.5, 'pousse'); seuil(o, k, 2, 0.82, 'culasse'); this.etapes = o.e;
      lev = Math.sin(Math.min(1, k * 1.04) * Math.PI) ** 0.6 || 0; if (k > 0.82) this.vz += dt * 20 * (1 - doux(k, 0.82, 0.88));
      if (this.recharge <= 0) { this.recharge = 0; this.balles = CHARGEUR; l.visible = false; }
    } else if (this.anim) {
      const a = this.anim; a.t += dt; const k = a.t / DUREES[a.n];
      if (a.n === 'sortie' || a.n === 'degage') { // la main gauche tire la culasse à fond, puis la lâche
        const d = a.n === 'degage', leve = cloche(k, 0.02, 0.28, 0.72, 1), prise = cloche(k, 0.16, 0.36, 0.66, 0.84), tire = cloche(k, 0.38, 0.52, d ? 0.62 : 0.58, d ? 0.65 : 0.61);
        ay = leve * (d ? 0.5 : 0.35); az = leve * (d ? -0.55 : -0.25) + (d ? Math.sin(k * 60) * 0.05 * cloche(k, 0.4, 0.45, 0.56, 0.62) : 0); ax = leve * 0.18; py = leve * 0.045 - (a.n === 'sortie' ? (1 - doux(k, 0, 0.25)) * 0.3 : 0); px = -leve * 0.05;
        this.mg.lerp(new THREE.Vector3(-0.012, 0.108, 0.088 + tire * 0.045), prise); this.rg.set(lerp(0.3, 1.05, prise), lerp(0.5, -0.35, prise), 0.1); culasse = Math.max(tire, d && k < 0.4 ? 0.55 : 0);
        seuil(a, k, 0, 0.4, 'tire'); seuil(a, k, 1, d ? 0.63 : 0.59, 'lache'); if (d && k > 0.55) this.enraye = false;
      } else if (a.n === 'inspecte') { // un flanc, l'autre, puis la culasse entrouverte
        const g = cloche(k, 0.03, 0.2, 0.36, 0.5), h = cloche(k, 0.42, 0.56, 0.86, 0.98), o = cloche(k, 0.6, 0.68, 0.76, 0.8);
        ay = g * 1.15 - h * 0.95; az = g * 0.35 - h * 0.45; ax = (g + h) * 0.22 + Math.sin(k * 18) * 0.02; py = (g + h) * 0.07; px = -(g * 0.1 + h * 0.09); culasse = Math.max(culasse, o * 0.7);
        this.mg.lerp(new THREE.Vector3(-0.012, 0.108, 0.088 + o * 0.03), cloche(k, 0.5, 0.6, 0.78, 0.9)); this.rg.x = lerp(0.3, 1.05, h); seuil(a, k, 0, 0.61, 'tire'); seuil(a, k, 1, 0.77, 'lache');
      } else { const g = cloche(k, 0, 0.3, 0.6, 1); az = Math.sin(k * 9) * 0.1 * g; ax = g * 0.12; ay = g * 0.14; py = g * 0.012; } // il resserre sa prise
      if (k >= 1) this.anim = undefined;
    } else { this.repos += dt; if (this.repos > 9 && e.vitesse < 0.5 && e.stress < 0.5 && !e.vise && !e.miroir) { this.repos = 0; this.anim = { n: 'manie', t: 0, e: 0 }; } }
    this.c.culasse.position.z = culasse * 0.031; this.c.chien.rotation.x = culasse > 0.3 ? 0.75 : 0.25; this.c.detente.rotation.x = -0.25 - this.va * 0.35;

    const vi = this.visee, mi = this.miroir, m = Math.min(1.4, e.vitesse / 3.5) * (1 - vi * 0.75), b = Math.sin(e.pas * Math.PI), b2 = Math.sin(e.pas * Math.PI * 2);
    const tr = e.tremble * (1 - vi * 0.3), n = (a: number, c: number) => (Math.sin(t * a) + Math.sin(t * c)) * tr * 0.0013;
    const r = Math.sin(t * (1.6 + e.stress * 2.4)) * (0.002 + e.stress * 0.004) * (1 - vi * 0.6), saut = Math.max(-0.05, Math.min(0.05, e.vy * 0.008));
    this.groupe.position.set(0, 0, 0); this.groupe.rotation.set(0, 0, 0);
    this.c.groupe.position.set(
      lerp(0.135, 0, vi) + b * 0.013 * m - this.retardX * 0.035 + n(31, 47.3) - this.cour * 0.05 - lev * 0.07 + px + e.roulis * 0.35 * (1 - vi) + mi * 0.05,
      lerp(-0.165, -0.0955, vi) - Math.abs(b2) * 0.011 * m + this.retardY * 0.02 + r + n(37.7, 53.1) - this.baisse * 0.35 - this.cour * 0.05 + lev * 0.035 - saut + py + this.rx * 0.045 - mi * 0.05,
      lerp(-0.37, -0.36, vi) + this.z);
    this.c.groupe.rotation.set(this.rx + this.retardY * 0.05 - this.cour * 0.55 + lev * 0.28 + ax - mi * 0.3, lerp(0.035, 0, vi) + this.retardX * 0.1 + this.cour * 0.5 + lev * 0.35 + ay, b * 0.022 * m + this.rz + this.retardX * 0.06 - lev * 0.35 + az + e.roulis * 0.8 * (1 - vi));
    if (!occ) { this.mg.lerp(new THREE.Vector3(-0.004, -0.028, 0.012), vi); this.rg.set(lerp(0.3, 0.05, vi), lerp(0.5, 0.2, vi), lerp(0.2, 0.1, vi)); }
    // la main gauche suit l'arme
    const cible = this.mg.clone().applyEuler(this.c.groupe.rotation).add(this.c.groupe.position); this.gauche.position.lerp(cible, 1 - Math.exp(-dt * 20)); this.gauche.rotation.copy(this.rg); this.gauche.rotation.x += this.c.groupe.rotation.x; this.gauche.visible = mi < 0.3;
    this.mainMiroir.visible = mi > 0.02; this.mainMiroir.position.set(-0.115 + n(29, 43) * 2 + b * 0.006 * m, -0.045 - (1 - mi) * 0.34 + r + n(33, 51) * 2, -0.33); this.mainMiroir.rotation.set(-0.12 + (1 - mi) * 0.9, 0.24, 0.05 + n(27, 39) * 5 + e.roulis);
  }
}
