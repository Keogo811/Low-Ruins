// Mauser C96 : boîtier-chargeur devant la détente, crosse « manche à balai », culasse apparente.
import * as THREE from 'three';
import { sculpterMain } from './sculpture';
import { matiere } from './retro';
import { volume } from './perso';

export const CHARGEUR = 10;
const DUREE_RECHARGE = 2.3;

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

export class Arme {
  groupe = new THREE.Group();
  balles = CHARGEUR; recharge = 0; visee = 0;
  bouche: THREE.Object3D;
  /** Appelé aux temps forts du rechargement. */
  surBruit: (n: 'lame' | 'pousse' | 'culasse') => void = () => {};
  private c = construireC96();
  private gauche: THREE.Mesh;
  private mg = new THREE.Vector3(); private rg = new THREE.Euler();
  private cadence = 0; private recul = 0; private rebond = 0; private rotRecul = 0;
  private retardX = 0; private retardY = 0; private cour = 0; private baisse = 1; private etapes = 0;
  private eclair = new THREE.PointLight('#ffcf8a', 0, 22, 1.5);
  private flamme: THREE.Mesh;

  constructor() {
    this.groupe.add(this.c.groupe); this.bouche = this.c.bouche;
    const gant = matiere('#2a2b34'), drap = matiere('#23252e'), os = matiere('#c9c3b4'), rouge = matiere('#b3202c', { emissive: '#35060a' });
    const main = sculpterMain();
    const droite = new THREE.Mesh(main, gant); this.c.groupe.add(droite);
    const manche = (p: THREE.Object3D, s: number, m: THREE.Material) => {
      const k = new THREE.Mesh(volume([[0, 0.043, 0.043, -0.043], [-0.02, 0.05, 0.05, -0.05], [-0.34, 0.07, 0.07, -0.07]], 8), m); k.position.set(s * 0.014, -0.082, 0.165); k.rotation.set(-1.27, 0, 0); p.add(k);
    };
    manche(droite, 1, drap);
    const fil = new THREE.Mesh(volume([[0, 0.036, 0.036, -0.036], [-0.013, 0.036, 0.036, -0.036]], 8), rouge); fil.position.set(0.012, -0.068, 0.135); fil.rotation.x = -1.27; droite.add(fil);
    // main gauche : la même, en miroir
    const mir = main.clone().scale(-1, 1, 1), ix = mir.index!; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); }
    mir.computeVertexNormals(); this.gauche = new THREE.Mesh(mir, gant); manche(this.gauche, -1, os); this.groupe.add(this.gauche);
    this.flamme = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0).scale(0.7, 0.7, 2.2), new THREE.MeshBasicMaterial({ color: '#ffe2a8' })); this.flamme.position.z = -0.04; this.flamme.visible = false;
    this.bouche.add(this.flamme, this.eclair);
    this.groupe.traverse((o) => { o.frustumCulled = false; });
  }

  tirer() {
    if (this.recharge > 0 || this.cadence > 0 || this.balles <= 0) return false;
    this.balles--; this.cadence = 0.17; this.recul = 1; this.rebond = 1; this.rotRecul = (Math.random() - 0.5) * 0.09; this.eclair.intensity = 34; this.flamme.visible = true; this.flamme.rotation.z = Math.random() * 3;
    return true;
  }
  recharger() { if (this.recharge > 0 || this.balles >= CHARGEUR) return false; this.recharge = DUREE_RECHARGE; this.etapes = 0; return true; }
  remplir() { this.balles = CHARGEUR; this.recharge = 0; }

  avancer(dt: number, t: number, e: { vise: boolean; vitesse: number; course: boolean; pas: number; stress: number; dx: number; dy: number; libre: boolean; vy: number; tremble: number }) {
    const vers = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    this.visee = vers(this.visee, e.vise && !this.recharge && e.libre ? 1 : 0, 11); this.cour = vers(this.cour, e.course ? 1 : 0, 8); this.baisse = vers(this.baisse, e.libre ? 0 : 1, 6);
    this.cadence -= dt; this.recul *= Math.exp(-dt * 13); this.rebond = vers(this.rebond, 0, 22); this.eclair.intensity *= Math.exp(-dt * 38);
    if (this.cadence < 0.13) this.flamme.visible = false;
    // l'arme traîne derrière le regard
    this.retardX = vers(this.retardX, Math.max(-1, Math.min(1, e.dx * 0.02)), 9); this.retardY = vers(this.retardY, Math.max(-1, Math.min(1, e.dy * 0.02)), 9);

    // rechargement : main gauche hors champ, lame posée, poussée, retirée, culasse
    let k = 0; const l = this.c.lame; if (!this.recharge) l.visible = false;
    this.mg.set(-0.11, -0.2, 0.12); this.rg.set(0.3, 0.5, 0.2); let culasse = this.balles === 0 && !this.recharge ? 1 : this.rebond;
    if (this.recharge > 0) {
      this.recharge -= dt; k = 1 - Math.max(0, this.recharge) / DUREE_RECHARGE;
      const s = (a: number, b: number) => THREE.MathUtils.smoothstep(k, a, b);
      const y = 0.18 * (1 - s(0.16, 0.34)) - 0.088 * s(0.42, 0.62), part = s(0.66, 0.8);
      culasse = 1 - s(0.82, 0.86); l.visible = k > 0.1 && k < 0.8; l.position.set(-part * 0.1, y + part * 0.05, 0);
      l.children.forEach((c, i) => { if (i) c.visible = k < 0.42 + (0.2 * (i - 1)) / CHARGEUR; });
      this.mg.set(-0.03 - part * 0.12 - 0.07 * (1 - s(0.1, 0.3)), 0.2 + y - part * 0.12, 0.02 + part * 0.05); this.rg.set(1.2, -0.55, -0.1);
      for (const [i, [q, n]] of ([[0.32, 'lame'], [0.5, 'pousse'], [0.82, 'culasse']] as const).entries()) if (k > q && this.etapes === i) { this.etapes++; this.surBruit(n); }
      if (this.recharge <= 0) { this.recharge = 0; this.balles = CHARGEUR; l.visible = false; }
    }
    this.c.culasse.position.z = culasse * 0.03; this.c.chien.rotation.x = culasse > 0.3 ? 0.75 : 0.25; this.c.detente.rotation.x = -0.25 - this.recul * 0.35;
    const lev = Math.sin(Math.min(1, k * 1.04) * Math.PI) ** 0.6 || 0;

    const vi = this.visee, m = Math.min(1.4, e.vitesse / 3.5) * (1 - vi * 0.8), b = Math.sin(e.pas * Math.PI), b2 = Math.sin(e.pas * Math.PI * 2);
    const tr = e.tremble * (1 - vi * 0.35), trx = (Math.sin(t * 31) + Math.sin(t * 47.3)) * tr * 0.0011, tr2 = (Math.sin(t * 37.7) + Math.sin(t * 53.1)) * tr * 0.0011;
    const lerp = THREE.MathUtils.lerp, r = Math.sin(t * (1.6 + e.stress * 2.4)) * (0.002 + e.stress * 0.003) * (1 - vi * 0.6);
    this.groupe.position.set(
      lerp(0.135, 0, vi) + b * 0.012 * m - this.retardX * 0.03 + trx - this.cour * 0.05 - lev * 0.07,
      lerp(-0.165, -0.0955, vi) - Math.abs(b2) * 0.01 * m + this.retardY * 0.02 + r + tr2 - this.baisse * 0.35 - this.cour * 0.05 + lev * 0.035 - Math.max(-0.05, Math.min(0.05, e.vy * 0.008)),
      lerp(-0.37, -0.36, vi) + this.recul * 0.055);
    this.groupe.rotation.set(this.recul * lerp(0.3, 0.12, vi) + this.retardY * 0.05 - this.cour * 0.55 + lev * 0.28, lerp(0.035, 0, vi) + this.retardX * 0.09 + this.cour * 0.5 + lev * 0.35, b * 0.02 * m + this.rotRecul * this.recul + this.retardX * 0.05 - lev * 0.35);
    // en visée, la main gauche vient soutenir la droite
    if (!this.recharge) { this.mg.lerp(new THREE.Vector3(-0.004, -0.028, 0.012), vi); this.rg.set(lerp(0.3, 0.05, vi), lerp(0.5, 0.2, vi), lerp(0.2, 0.1, vi)); }
    this.gauche.position.lerp(this.mg, 1 - Math.exp(-dt * 18)); this.gauche.rotation.copy(this.rg);
  }
}
