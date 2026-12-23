// Bestiaire : monstres en réserve. Aucun n'est utilisé dans l'arc I ; on les essaie au bac à sable (X pour choisir, C pour appeler).
//
// POUR LES MODIFIER : tout ce qui se règle est dans FICHES, juste dessous.
//   pv : balles de C96 encaissées     vitesse : mètres par seconde     taille : 1 = taille prévue
//   degats : vie perdue par coup (le joueur en a 10)     portee : distance du coup, en mètres
// Pour en créer un : une fiche, une classe qui étend Mob, une ligne dans CREER.
import * as THREE from 'three';
import { construire } from './arsenal';
import { hauteur } from './monde';
import { geoCrane, Personnage, volume, type P } from './perso';
import { matiere, SORTIE } from './retro';

export interface FicheMob { nom: string; idee: string; pv: number; vitesse: number; taille: number; degats: number; portee: number }
export const FICHES = {
  veilleur: { nom: 'Le Veilleur', idee: 'Roues d’yeux. Son regard pèse : sors du faisceau.', pv: 9, vitesse: 2.2, taille: 1, degats: 1, portee: 15 },
  sonneur: { nom: 'Le Sonneur', idee: 'Aveugle, une cloche pour tête. Il va vers le bruit ; son glas éteint ta lampe.', pv: 12, vitesse: 2.3, taille: 1, degats: 3, portee: 1.9 },
  couseuse: { nom: 'La Couseuse', idee: 'Un noeud de bras. La lumière la fige, le noir la lâche.', pv: 7, vitesse: 7.5, taille: 1, degats: 2, portee: 1.6 },
  vitrier: { nom: 'Le Vitrier', idee: 'Fait de morceaux du ciel. Il ne bouge que quand tu bouges.', pv: 6, vitesse: 6.2, taille: 1, degats: 2, portee: 1.4 },
  echo: { nom: 'L’Écho', idee: 'Toi, en pierre, quelques secondes plus tard. Ne reviens pas sur tes pas.', pv: 10, vitesse: 1, taille: 1, degats: 3, portee: 1 },
  ronde: { nom: 'La Ronde', idee: 'Six pèlerins de cire se tiennent la main autour de toi, et resserrent.', pv: 4, vitesse: 1.5, taille: 1, degats: 3, portee: 1.3 },
} satisfies Record<string, FicheMob>;
export type NomMob = keyof typeof FICHES;
export const MOBS = Object.keys(FICHES) as NomMob[];

/** Ce qu'un monstre sait du monde à chaque image, et ce qu'il peut y faire. */
export interface Scene {
  t: number; j: THREE.Vector3; yeux: THREE.Vector3; regard: THREE.Vector3; vitesse: number; bruit: number; accroupi: boolean; lampe: boolean;
  couvert(a: THREE.Vector3, b: THREE.Vector3): boolean; son(nom: string, p: THREE.Vector3, gain: number, vitesse?: number): void; eteindre(s: number): void; peur(f: number): void; secouer(f: number): void; eclats(p: THREE.Vector3, couleur: string, n: number): void;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export abstract class Mob {
  groupe = new THREE.Group(); p = V(); pv: number; mort = false; cap = 0; protected s = 0; protected repos = 1; protected recul = 0;
  constructor(public f: FicheMob, x: number, z: number) { this.pv = f.pv; this.p.set(x, hauteur(x, z), z); this.groupe.position.copy(this.p); }
  /** Renvoie les dégâts infligés au joueur. */
  abstract avancer(dt: number, c: Scene): number;
  /** Sphères qu'une balle peut toucher : centre, rayon, multiplicateur. */
  abstract cibles(): [THREE.Vector3, number, number][];
  toucher(n: number, c: Scene) { this.pv -= n; this.recul = 0.35; if (this.pv <= 0) { this.mort = true; this.mourir(c); } }
  protected mourir(c: Scene) { c.eclats(this.p.clone().setY(this.p.y + 1.2), '#020305', 160); c.son('hurle', this.p, 0.9, 0.7); }
  protected m(g: THREE.BufferGeometry, k: THREE.Material, p: THREE.Object3D = this.groupe, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(g, k); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.frustumCulled = false; p.add(o); return o; }
  /** Marche vers un point, au sol. Renvoie la distance qui reste. */
  protected aller(dt: number, x: number, z: number, v: number, tourne = 5) { const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); this.cap += Math.atan2(Math.sin(a - this.cap), Math.cos(a - this.cap)) * Math.min(1, dt * tourne); const k = this.recul > 0 ? -0.5 : 1; if (d > 0.05) { this.p.x += Math.sin(this.cap) * v * k * dt; this.p.z += Math.cos(this.cap) * v * k * dt; } this.p.y = hauteur(this.p.x, this.p.z); return d; }
  protected poser() { this.groupe.position.copy(this.p); this.groupe.rotation.y = this.cap; this.groupe.scale.setScalar(this.f.taille); }
  protected debut(dt: number) { this.s += dt; this.repos -= dt; this.recul -= dt; }
}
const bronze = () => matiere('#6d5a34', { emissive: '#120d04' }), cire = () => matiere('#c9b48c', { emissive: '#1a130a' }), noir = () => matiere('#0b0b10'), chair = () => matiere('#8d7468'), linge = () => matiere('#3a3530', { side: THREE.DoubleSide });
const iris = () => new THREE.MeshBasicMaterial({ color: '#e0a63a', fog: false }), pupille = () => new THREE.MeshBasicMaterial({ color: '#020202' }), blanc = () => matiere('#8f8b80', { flatShading: false, emissive: '#1a1916' });

/** Trois anneaux couverts d'yeux autour d'une seule prunelle, et un cône de lumière qui fouille le sable. */
class Veilleur extends Mob {
  private anneaux: THREE.Group[] = []; private oeil = new THREE.Group(); private cone: THREE.Mesh; private vise = V(); private fixe = 0;
  constructor(x: number, z: number) {
    super(FICHES.veilleur, x, z); const B = bronze(), W = blanc(), I = iris(), N = pupille();
    for (const [R, n] of [[1.5, 14], [1.16, 10], [0.86, 8]]) { const g = new THREE.Group(); this.m(new THREE.TorusGeometry(R, 0.075, 6, 36), B, g); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x_ = Math.cos(a) * R, y_ = Math.sin(a) * R; this.m(new THREE.SphereGeometry(0.105, 10, 8), W, g, x_, y_, 0); this.m(new THREE.SphereGeometry(0.055, 8, 6), I, g, x_ * 1.02, y_ * 1.02, 0.075); this.m(new THREE.SphereGeometry(0.028, 6, 5), N, g, x_ * 1.02, y_ * 1.02, 0.118); } this.anneaux.push(g); this.groupe.add(g); }
    this.m(new THREE.SphereGeometry(0.46, 20, 16), W, this.oeil); this.m(new THREE.SphereGeometry(0.25, 16, 12), I, this.oeil, 0, 0, 0.27); this.m(new THREE.SphereGeometry(0.12, 12, 10), N, this.oeil, 0, 0, 0.43); this.groupe.add(this.oeil);
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 22, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float vZ; void main(){ vZ=position.z/15.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vZ; uniform float k; void main(){ gl_FragColor=vec4(mix(vec3(.9,.75,.4),vec3(1.,.15,.08),k)*(1.-vZ)*smoothstep(.03,.2,vZ)*.17,1.); }' })); this.cone.frustumCulled = false; this.oeil.add(this.cone);
  }
  avancer(dt: number, c: Scene) {
    this.debut(dt); const h = this.p.clone().setY(this.p.y + 3.4 * this.f.taille + Math.sin(this.s * 1.1) * 0.25), d = Math.hypot(c.j.x - this.p.x, c.j.z - this.p.z); if (d > 9) this.aller(dt, c.j.x, c.j.z, this.f.vitesse, 1.4); this.groupe.position.copy(h); this.groupe.scale.setScalar(this.f.taille); this.anneaux.forEach((a, i) => { a.rotation.x += dt * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); a.rotation.y += dt * (0.35 + i * 0.22); });
    const but = this.fixe > 0.1 ? c.yeux.clone() : V(c.j.x + Math.sin(this.s * 0.8) * 5, c.j.y, c.j.z + Math.cos(this.s * 0.57) * 5); this.vise.lerp(but, Math.min(1, dt * (this.fixe > 0.1 ? 3.2 : 1.6))); this.oeil.lookAt(this.vise);
    const ax = this.vise.clone().sub(h).normalize(), v = c.yeux.clone().sub(h), l = v.length(), vu = l < this.f.portee * this.f.taille && v.normalize().dot(ax) > 0.975 && !c.couvert(h, c.yeux); this.fixe = Math.max(0, Math.min(1, this.fixe + (vu ? dt * 0.7 : -dt * 0.6))); (this.cone.material as THREE.ShaderMaterial).uniforms.k.value = this.fixe; if (vu) c.peur(dt * 0.5); if (vu && this.fixe >= 1 && this.repos < 0) { this.repos = 1.3; c.son('archet', h, 0.7); return this.f.degats; } return 0;
  }
  cibles(): [THREE.Vector3, number, number][] { return [[this.groupe.position, 0.5 * this.f.taille, 3], [this.groupe.position, 1.5 * this.f.taille, 0.35]]; }
}

/** Une robe, deux bras trop longs, une cloche de bronze. Il n'entend que ce que tu fais. */
class Sonneur extends Mob {
  private cloche = new THREE.Group(); private battant: THREE.Mesh; private bras: THREE.Group[] = []; private onde: THREE.Mesh; private but = V(); private glas = 5; private anneau = 9;
  constructor(x: number, z: number) {
    super(FICHES.sonneur, x, z); const L = linge(), C = chair(), B = bronze(); this.but.copy(this.p); this.m(volume([[0.25, 0.44, 0.34, -0.5], [0.7, 0.3, 0.2, -0.42], [1.25, 0.17, 0.12, -0.28], [1.75, 0.27, 0.2, -0.3], [2.1, 0.46, 0.2, -0.3], [2.28, 0.34, 0.2, -0.26], [2.5, 0.09, 0.16, -0.06]], 15), L); for (let i = 0; i < 5; i++) this.m(new THREE.TorusGeometry(0.2 + i * 0.022, 0.016, 4, 14, Math.PI).rotateX(Math.PI / 2), C, this.groupe, 0, 1.4 + i * 0.13, 0.02 + i * 0.012, 0, Math.PI); for (let i = 0; i < 16; i++) { const a = i * 0.3927, h = 0.55 + ((i * 7) % 5) * 0.13, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, ((i * 3) % 4 - 1.5) * 0.05, -h, 0.12], 3)); g.computeVertexNormals(); this.m(g, L, this.groupe, Math.sin(a) * 0.38, 0.62, Math.cos(a) * 0.34 - 0.06, 0, a); }
    this.cloche.position.set(0, 2.62, 0.08); this.groupe.add(this.cloche); this.m(new THREE.LatheGeometry([[0.05, 0.55], [0.17, 0.52], [0.24, 0.3], [0.29, 0.02], [0.4, -0.2], [0.44, -0.27], [0.4, -0.27], [0.25, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 22), B, this.cloche); B.side = THREE.DoubleSide; this.m(new THREE.TorusGeometry(0.09, 0.025, 6, 12), B, this.cloche, 0, 0.62, 0); this.battant = this.m(new THREE.SphereGeometry(0.085, 10, 8), noir(), this.cloche, 0, -0.26, 0);
    for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * 0.44, 2.14, 0); b.rotation.z = s * 0.3; this.groupe.add(b); this.m(volume([[0, 0.07, 0.07, -0.07], [-0.8, 0.045, 0.045, -0.045], [-1.6, 0.032, 0.034, -0.032]], 7), C, b); for (let i = 0; i < 5; i++) this.m(new THREE.ConeGeometry(0.014, 0.34, 5), C, b, (i - 2) * 0.026, -1.74, 0.02, Math.PI - 0.15); this.bras.push(b); }
    this.onde = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 5, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d8b46a', transparent: true, opacity: 0, fog: false })); this.onde.frustumCulled = false; this.groupe.add(this.onde);
  }
  avancer(dt: number, c: Scene) {
    this.debut(dt); const d = Math.hypot(c.j.x - this.p.x, c.j.z - this.p.z), entend = c.bruit > 0.5 || c.vitesse > 4 && d < 26 || c.vitesse > 1.8 && !c.accroupi && d < 11; if (entend) this.but.copy(c.j); const r = this.aller(dt, this.but.x, this.but.z, Math.hypot(this.but.x - this.p.x, this.but.z - this.p.z) > 0.8 ? this.f.vitesse * (entend ? 1.5 : 1) : 0, 2.2); if (r < 1 && !entend) this.but.set(this.p.x + (Math.random() - 0.5) * 16, 0, this.p.z + (Math.random() - 0.5) * 16);
    this.glas -= dt; if (this.glas < 0) { this.glas = 6.5 + Math.random() * 3; this.anneau = 0; c.son('cloche', this.p, 1.2, 0.8); if (d < 13 && !c.accroupi) { c.eteindre(3.2); c.peur(0.22); c.secouer(0.8); } } this.anneau += dt; const k = this.anneau / 1.1; this.onde.scale.setScalar(Math.max(0.01, k * 13)); this.onde.position.y = 1.2; (this.onde.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k) * 0.8; this.cloche.rotation.z = Math.sin(this.s * 9) * 0.3 * Math.exp(-this.anneau * 1.4) + Math.sin(this.s * 1.2) * 0.04; this.battant.position.x = -Math.sin(this.s * 9) * 0.25 * Math.exp(-this.anneau * 1.2);
    this.bras.forEach((b, i) => { b.rotation.x = -0.55 + Math.sin(this.s * 1.7 + i * 3) * 0.12 - (d < 4 ? 0.95 : 0); }); this.poser(); if (d < this.f.portee * this.f.taille && this.repos < 0) { this.repos = 2.2; c.son('os', this.p, 1); return this.f.degats; } return 0;
  }
  cibles(): [THREE.Vector3, number, number][] { const T = this.f.taille; return [[this.p.clone().setY(this.p.y + 2.65 * T), 0.42 * T, 0.4], [this.p.clone().setY(this.p.y + 1.5 * T), 0.45 * T, 1.4]]; } // la cloche résonne, le corps cède
}

/** Neuf bras cousus ensemble. Elle court sur les mains. */
class Couseuse extends Mob {
  private bras: { g: THREE.Group; c: THREE.Group; a: number }[] = []; private saut = -1; private de = V(); private vers = V();
  constructor(x: number, z: number) {
    super(FICHES.couseuse, x, z); const C = chair(), N = noir(), F = matiere('#7a1c1c'); this.m(new THREE.IcosahedronGeometry(0.36, 1).scale(1.15, 0.8, 1), C, this.groupe, 0, 0.85, 0); for (let i = 0; i < 7; i++) this.m(new THREE.TorusGeometry(0.33 + (i % 3) * 0.02, 0.011, 4, 22), F, this.groupe, 0, 0.85, 0, i * 0.7, i * 1.1);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.2, g = new THREE.Group(), c = new THREE.Group(); g.position.set(Math.sin(a) * 0.3, 0.85, Math.cos(a) * 0.28); g.rotation.order = 'YXZ'; g.rotation.y = a; this.m(volume([[0, 0.065, 0.065, -0.065], [0.4, 0.05, 0.05, -0.05], [0.78, 0.042, 0.042, -0.042]], 7), C, g); c.position.y = 0.78; g.add(c); this.m(volume([[0, 0.044, 0.044, -0.044], [0.5, 0.036, 0.036, -0.036], [1.05, 0.026, 0.028, -0.026]], 7), C, c); this.m(new THREE.SphereGeometry(0.05, 7, 5).scale(1, 1.2, 0.5), C, c, 0, 1.1, 0); for (let k = 0; k < 5; k++) this.m(new THREE.ConeGeometry(0.012, 0.24, 4), k % 2 ? C : N, c, (k - 2) * 0.022, 1.24, 0.03, 0.5, 0, (2 - k) * 0.16); this.groupe.add(g); this.bras.push({ g, c, a }); }
  }
  avancer(dt: number, c: Scene) {
    this.debut(dt); const x = this.p.x - c.j.x, z = this.p.z - c.j.z, d = Math.hypot(x, z) || 1, eclairee = c.lampe && d < 17 && (x * c.regard.x + z * c.regard.z) / d > 0.9, v = eclairee ? this.f.vitesse * 0.08 : this.f.vitesse; let deg = 0;
    if (this.saut >= 0) { this.saut += dt / 0.6; const k = Math.min(1, this.saut); this.p.lerpVectors(this.de, this.vers, k); this.p.y += Math.sin(k * Math.PI) * 1.9; if (k >= 1) { this.saut = -1; this.repos = 1.6; if (d < this.f.portee * this.f.taille) deg = this.f.degats; } }
    else if (d > 1.2) this.aller(dt, c.j.x + Math.sin(this.s * 2.3) * 2, c.j.z + Math.cos(this.s * 1.9) * 2, v, eclairee ? 0.6 : 7); if (this.saut < 0 && !eclairee && d < 6 && d > 2 && this.repos < 0) { this.saut = 0; this.de.copy(this.p); this.vers.copy(c.j); this.cap = Math.atan2(-x, -z); c.son('hurle', this.p, 0.8, 1.6); } else if (d < 1.4 && this.repos < 0 && this.saut < 0) { this.repos = 1.4; deg = this.f.degats; }
    const cad = this.saut >= 0 ? 0 : eclairee ? 2 : 17, tr = eclairee ? 0.12 : 0.02; this.bras.forEach((b, i) => { const q = Math.sin(this.s * cad + i * 2.1); b.g.rotation.x = 0.55 + q * 0.3 + (Math.random() - 0.5) * tr; b.c.rotation.x = 1.75 + (this.saut >= 0 ? -1.1 : q * -0.22); b.g.rotation.y = b.a + Math.cos(this.s * cad + i * 2.1) * 0.16; }); if (Math.random() < dt * 1.2) c.son('machoire', this.p, 0.5, 1.4); this.poser(); return deg;
  }
  cibles(): [THREE.Vector3, number, number][] { return [[this.p.clone().setY(this.p.y + 0.85 * this.f.taille), 0.62 * this.f.taille, 1]]; }
}

/** Un homme en tessons de ciel. Il attend que tu fasses un pas. */
class Vitrier extends Mob {
  private bouts: { o: THREE.Mesh; p: THREE.Vector3; r: THREE.Euler }[] = []; private pas = 0;
  constructor(x: number, z: number) {
    super(FICHES.vitrier, x, z); const k = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))), r=reflect(normalize(vW-cameraPosition),n); vec3 c=mix(vec3(.26,.32,.58),vec3(.03,.05,.13),clamp(abs(r.y)+.1,0.,1.)); c+=vec3(.8,.87,1.)*step(.95,h(floor(r.xz*34.+r.y*31.))); c+=vec3(.6,.7,.9)*pow(max(dot(r,normalize(vec3(.1,.42,-1.))),0.),9.); gl_FragColor=vec4(c,1.);\n${SORTIE}\n}` });
    const os: [P, P, number, number][] = [[[0, 0.95, 0], [0, 1.5, 0], 0.17, 20], [[-0.22, 1.47, 0], [0.22, 1.47, 0], 0.07, 8], [[-0.2, 1.45, 0], [-0.42, 0.85, 0.05], 0.05, 9], [[0.2, 1.45, 0], [0.42, 0.85, 0.05], 0.05, 9], [[-0.42, 0.85, 0.05], [-0.4, 0.35, 0.22], 0.045, 9], [[0.42, 0.85, 0.05], [0.4, 0.35, 0.22], 0.045, 9], [[-0.1, 0.95, 0], [-0.15, 0.05, 0], 0.06, 14], [[0.1, 0.95, 0], [0.15, 0.05, 0], 0.06, 14], [[0, 1.62, 0], [0, 1.9, 0.02], 0.08, 13]]; let q = 0; for (const [a, b, r, n] of os) for (let i = 0; i < n; i++) { q++; const u = (i + 0.5) / n, s = (f: number) => { const v = Math.sin(q * f) * 4375.5; return v - Math.floor(v) - 0.5; }, e = 0.11 + Math.abs(s(3.1)) * 0.17, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-e * 0.5, -e * 0.7, 0, e * 0.55, -e * 0.3, 0.02, s(7) * e, e, 0, -e * 0.5, -e * 0.7, 0, e * 0.55, -e * 0.3, 0.02, s(5) * e, -e * 1.1, 0.02], 3)); const p = V(a[0] + (b[0] - a[0]) * u + s(1.7) * r * 2, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + s(2.3) * r * 2), ro = new THREE.Euler(s(4.1) * 2, s(5.3) * 6, s(6.7) * 2), o = this.m(g, k, this.groupe, p.x, p.y, p.z); o.rotation.copy(ro); this.bouts.push({ o, p, r: ro }); }
    for (const x_ of [-1, 1]) this.m(new THREE.PlaneGeometry(0.05, 0.014), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), this.groupe, x_ * 0.045, 1.79, 0.17, 0, 0, x_ * 0.25);
  }
  avancer(dt: number, c: Scene) {
    this.debut(dt); const d = Math.hypot(c.j.x - this.p.x, c.j.z - this.p.z), k = Math.min(1, c.vitesse / 3.6), v = this.f.vitesse * k; if (d > 0.9) this.aller(dt, c.j.x, c.j.z, v, 6 * k); const a = Math.floor(this.pas); this.pas += v * dt * 0.8; if (Math.floor(this.pas) > a) c.son('verre', this.p, 0.35, 1.5); const w = Math.sin(this.pas * Math.PI); this.bouts.forEach((b, i) => { const j = b.p.y < 0.95 ? (b.p.x > 0 ? 1 : -1) * w * (0.95 - b.p.y) * 0.7 : 0; b.o.position.set(b.p.x, b.p.y, b.p.z + j); if (k > 0.05) b.o.rotation.set(b.r.x + Math.sin(this.s * 9 + i) * 0.25 * k, b.r.y + this.pas * 0.2, b.r.z); }); this.poser(); if (d < this.f.portee * this.f.taille && k > 0.15 && this.repos < 0) { this.repos = 1.5; c.son('verre', this.p, 1); return this.f.degats; } return 0;
  }
  protected mourir(c: Scene) { c.son('verre', this.p, 1.3, 0.7); c.eclats(this.p.clone().setY(this.p.y + 1), '#8fb0ff', 180); }
  cibles(): [THREE.Vector3, number, number][] { const T = this.f.taille; return [[this.p.clone().setY(this.p.y + 1.25 * T), 0.36 * T, 1], [this.p.clone().setY(this.p.y + 1.78 * T), 0.2 * T, 2], [this.p.clone().setY(this.p.y + 0.5 * T), 0.3 * T, 0.7]]; }
}

/** Il refait ton chemin. `retard` : son avance sur toi, en secondes. */
class Echo extends Mob {
  retard = 4; private trace: { t: number; p: THREE.Vector3; a: number }[] = []; private corps = new Personnage('heros'); private phase = 0;
  constructor(x: number, z: number) { super(FICHES.echo, x, z); const M = matiere('#8f8d86'), arme = new THREE.Group(); arme.position.set(0, -0.075, 0.035); arme.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); arme.scale.setScalar(1.15); arme.add(construire('c96')); this.corps.mains[0].add(arme); this.corps.groupe.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = M; if ((o as THREE.Sprite).isSprite) o.visible = false; }); this.groupe.add(this.corps.groupe); }
  avancer(dt: number, c: Scene) {
    this.debut(dt); this.retard = Math.max(1.1, this.retard - dt * 0.05 * this.f.vitesse); this.trace.push({ t: this.s, p: c.j.clone(), a: Math.atan2(-c.regard.x, -c.regard.z) + Math.PI }); while (this.trace.length > 2 && this.trace[1].t < this.s - this.retard) this.trace.shift(); const q = this.trace[0]; if (this.s < this.retard) { this.poser(); return 0; } const v = this.p.distanceTo(q.p) / Math.max(dt, 1e-3); if (v > 40) this.p.lerp(q.p, Math.min(1, dt * 3)); else this.p.copy(q.p); this.cap = q.a; const al = Math.min(6, v); this.phase += al * dt * 0.56; this.corps.animer(this.s, { v: al, phase: this.phase, pose: 'vise', vent: 0 }); this.poser(); if (Math.random() < dt * al * 0.3) c.son('eboulis', this.p, 0.4, 1.4);
    if (this.p.distanceTo(c.j) < this.f.portee * this.f.taille && this.repos < 0) { this.repos = 2.5; this.retard = Math.max(this.retard, 3); return this.f.degats; } return 0;
  }
  toucher(n: number, c: Scene) { this.retard = Math.min(7, this.retard + 0.9); super.toucher(n, c); } // le blesser le retarde
  protected mourir(c: Scene) { c.eclats(this.p.clone().setY(this.p.y + 1), '#a9a69c', 200); c.son('eboulis', this.p, 1.2); }
  cibles(): [THREE.Vector3, number, number][] { const T = this.f.taille; return [[this.p.clone().setY(this.p.y + 1.2 * T), 0.36 * T, 1], [this.p.clone().setY(this.p.y + 1.7 * T), 0.2 * T, 2]]; }
}

/** Une ronde qui se referme. Un seul pèlerin brisé ouvre le cercle. */
class Ronde extends Mob {
  private l: { g: THREE.Group; pv: number; a: number }[] = []; private R = 8.5; private centre = V();
  constructor(x: number, z: number) {
    super(FICHES.ronde, x, z); this.centre.copy(this.p); this.groupe.position.set(0, 0, 0); // les pèlerins sont placés directement dans le monde
    const C = cire(), N = noir(), F = iris(); for (let i = 0; i < 6; i++) { const g = new THREE.Group(); this.m(volume([[0, 0.36, 0.34, -0.36], [0.5, 0.29, 0.26, -0.29], [1.15, 0.2, 0.16, -0.2], [1.42, 0.23, 0.14, -0.17], [1.55, 0.09, 0.08, -0.09]], 11), C, g); this.m(volume([[-0.12, 0.17, 0.05, -0.17], [0.06, 0.17, 0.15, -0.18], [0.24, 0.1, 0.07, -0.13], [0.34, 0.02, 0.0, -0.06]], 11), C, g, 0, 1.6, 0.02); this.m(geoCrane().scale(0.85, 0.9, 0.7), N, g, 0, 1.6, 0.03); for (const s of [-1, 1]) this.m(volume([[0, 0.05, 0.05, -0.05], [0.72, 0.035, 0.035, -0.035]], 6), C, g, s * 0.2, 1.36, 0, 0, 0, -s * 1.75); this.m(new THREE.ConeGeometry(0.03, 0.13, 6), F, g, 0, 2.02, -0.02); this.groupe.add(g); this.l.push({ g, pv: this.f.pv, a: (i / 6) * 6.283 }); }
  }
  avancer(dt: number, c: Scene) {
    this.debut(dt); const n = this.l.length; this.centre.lerp(c.j, Math.min(1, dt * (0.9 + 0.5 * (n / 6)))); this.R = Math.max(0.9, this.R - dt * 0.42 * this.f.vitesse * (n / 6)); for (const q of this.l) { q.a += dt * this.f.vitesse * 0.36; const x = this.centre.x + Math.sin(q.a) * this.R, z = this.centre.z + Math.cos(q.a) * this.R; q.g.position.set(x, hauteur(x, z) + Math.abs(Math.sin(this.s * 3 + q.a)) * 0.05, z); q.g.rotation.y = q.a + Math.PI; q.g.scale.setScalar(this.f.taille); } if (Math.random() < dt * 0.35) c.son('choeur', this.centre, 0.5, 0.9); c.peur(dt * 0.05 * Math.max(0, 1 - this.R / 8));
    if (this.R < this.f.portee && Math.hypot(c.j.x - this.centre.x, c.j.z - this.centre.z) < 1.4 && this.repos < 0) { this.repos = 2; this.R = 6; return this.f.degats; } this.p.copy(this.centre); return 0;
  }
  touche = 0; cibles(): [THREE.Vector3, number, number][] { return this.l.flatMap((q) => [[q.g.position.clone().setY(q.g.position.y + 1.1 * this.f.taille), 0.4 * this.f.taille, 1] as [THREE.Vector3, number, number]]); }
  toucher(n: number, c: Scene) { const q = this.l[this.touche]; if (!q) return; q.pv -= n; if (q.pv <= 0) { c.eclats(q.g.position.clone().setY(q.g.position.y + 1), '#d6c49c', 70); c.son('os', q.g.position, 0.9); this.groupe.remove(q.g); this.l.splice(this.touche, 1); this.R += 3.2; if (this.l.length < 3) { this.mort = true; for (const r of this.l) c.eclats(r.g.position.clone().setY(r.g.position.y + 1), '#d6c49c', 50); } } }
}

const CREER: Record<NomMob, (x: number, z: number) => Mob> = { veilleur: (x, z) => new Veilleur(x, z), sonneur: (x, z) => new Sonneur(x, z), couseuse: (x, z) => new Couseuse(x, z), vitrier: (x, z) => new Vitrier(x, z), echo: (x, z) => new Echo(x, z), ronde: (x, z) => new Ronde(x, z) };

/** Tous les monstres du bestiaire présents à l'écran. */
export class Bestiaire {
  groupe = new THREE.Group(); liste: Mob[] = []; source = V();
  naitre(n: NomMob, x: number, z: number) { const m = CREER[n](x, z); this.liste.push(m); this.groupe.add(m.groupe); return m; }
  vider() { for (const m of this.liste) this.groupe.remove(m.groupe); this.liste = []; }
  avancer(dt: number, c: Scene) { let d = 0; for (const m of this.liste) { const k = m.avancer(dt, c); if (k) { d += k; this.source.copy(m.p); } } for (const m of this.liste) if (m.mort) this.groupe.remove(m.groupe); this.liste = this.liste.filter((m) => !m.mort); return d; }
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) { let r: { mob: Mob; dist: number; k: number } | null = null; const v = V(); for (const m of this.liste) m.cibles().forEach(([p, R, k], i) => { v.subVectors(p, o); const l = v.dot(d); if (l < 0 || l > (r?.dist ?? max) || v.lengthSq() - l * l > R * R) return; r = { mob: m, dist: l, k }; if (m instanceof Ronde) m.touche = i; }); return r as { mob: Mob; dist: number; k: number } | null; }
  proche(j: THREE.Vector3, rx: number, rz: number, max: number) { for (const m of this.liste) { const c = m.cibles(); for (let i = 0; i < c.length; i++) { const x = c[i][0].x - j.x, z = c[i][0].z - j.z, d = Math.hypot(x, z); if (d < max && (x * rx + z * rz) / d > 0.4) { if (m instanceof Ronde) m.touche = i; return m; } } } return null; }
}
