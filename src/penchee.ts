// La Penchée : une femme trop grande, au cou cassé. Elle n'avance que si on ne la regarde pas.
// Contrairement au reste du monde, elle est sculptée finement : c'est ce réalisme qui dérange.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hauteur } from './monde';
import { contourner, type Foyer } from './feu';
import { fondre, mailler, os } from './sculpture';
import { lame, type P } from './perso';

type Champ = (x: number, y: number, z: number) => number;
const boule = (x: number, y: number, z: number, c: P, r: number) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
const oeuf = (x: number, y: number, z: number, c: P, r: P) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]); return k < 1e-4 ? -Math.min(...r) : (k * (k - 1)) / g; };
/** Retire un volume, avec un bord adouci. */
const creuser = (a: number, b: number, k: number) => -fondre(-a, b, k);
const gr = (n: number) => { const s = Math.sin(n * 91.345) * 47453.5453; return s - Math.floor(s); };
function bruit(x: number, y: number, z: number) { const i = [Math.floor(x), Math.floor(y), Math.floor(z)], f = [x - i[0], y - i[1], z - i[2]].map((t) => t * t * (3 - 2 * t)); let s = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += gr(i[0] + a + (i[1] + b) * 57 + (i[2] + c) * 131) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]); return s; }

/** Peau : ombre dans les creux, marbrures, veines, saleté qui coule. */
function peindre(g: THREE.BufferGeometry, champ: Champ, o: { creux: number; sang?: (x: number, y: number, z: number) => number }) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); let ao = 0; for (const h of [0.4, 1, 2.2]) ao += Math.min(1, Math.max(0, champ(x + nx * o.creux * h, y + ny * o.creux * h, z + nz * o.creux * h) / (o.creux * h))) / 3;
    const m = bruit(x * 38, y * 38, z * 38), fi = bruit(x * 150, y * 150, z * 150), v = Math.abs(bruit(x * 26 + 9, y * 13, z * 26) - 0.5), k = ao ** 2.3; let r = 0.62, ve = 0.63, b = 0.585; // livide
    r *= 0.84 + 0.22 * m; ve *= 0.86 + 0.2 * m; b *= 0.86 + 0.2 * m; const vn = Math.max(0, 1 - v / 0.028) * 0.34; r *= 1 - vn; ve *= 1 - vn * 0.75; b *= 1 - vn * 0.45; const s = o.sang?.(x, y, z) ?? 0; r = r * (1 - s) + 0.09 * s; ve = ve * (1 - s) + 0.02 * s; b = b * (1 - s) + 0.022 * s;
    const f = (0.05 + 0.95 * k) * (0.88 + 0.24 * fi); c.set([r * f, ve * f * (0.9 + 0.1 * k), b * f * (0.9 + 0.1 * k)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

/** La tête, menton en bas, regard vers +z. `ouverte` : la mâchoire se décroche. */
function sculpterTete(ouverte: boolean) {
  const m = ouverte ? 0.052 : 0, q = ouverte ? -0.012 : 0, sourire = (x: number) => -0.066 + 15 * x * x * (ouverte ? 0.8 : 1);
  const f: Champ = (X, y, z) => {
    const x = Math.abs(X) + 0.0012 * Math.sin(X * 60 + y * 40); let d = oeuf(x, y, z, [0, 0.048, -0.018], [0.074, 0.084, 0.094]);
    d = fondre(d, oeuf(x, y, z, [0, -0.018, 0.028], [0.056, 0.078, 0.06]), 0.03);
    d = fondre(d, os(x, y, z, [0.05, -0.04, -0.004], [0.043, -0.074 - m * 0.55, 0.016 + q], 0.015, 0.0125), 0.022); d = fondre(d, os(x, y, z, [0.043, -0.074 - m * 0.55, 0.016 + q], [0.01, -0.108 - m, 0.066 + q], 0.0125, 0.013), 0.018); d = fondre(d, boule(x, y, z, [0, -0.107 - m, 0.071 + q], 0.0135), 0.016);
    d = fondre(d, os(x, y, z, [0.03, -0.018, 0.074], [0.057, -0.004, 0.036], 0.0095, 0.0085), 0.02); // pommettes
    d = fondre(d, os(x, y, z, [0.006, 0.03, 0.083], [0.045, 0.033, 0.06], 0.0085, 0.008), 0.014); // arcades
    d = fondre(d, os(x, y, z, [0, 0.022, 0.083], [0, -0.03, 0.106], 0.0052, 0.0082), 0.012); d = fondre(d, boule(x, y, z, [0.0085, -0.034, 0.094], 0.0066), 0.008); d = creuser(d, boule(x, y, z, [0.0052, -0.041, 0.099], 0.0036), 0.003);
    d = creuser(d, oeuf(x, y, z, [0.031, 0.004, 0.088], [0.0225, 0.0185, 0.03]), 0.012); // orbites
    d = creuser(d, oeuf(x, y, z, [0.057, -0.052, 0.05], [0.016, 0.026, 0.024]), 0.03); d = creuser(d, oeuf(x, y, z, [0.07, 0.03, 0.045], [0.014, 0.024, 0.024]), 0.03); // joues et tempes creuses
    d = fondre(d, os(x, y, z, [0.03, -0.0095, 0.079], [0.044, -0.004, 0.069], 0.0032, 0.0026), 0.006); // poches sous les yeux
    { const u = (x - 0.031) / 0.0145, w = 0.0078 * Math.sqrt(Math.max(0, 1 - u * u)) - Math.abs(y - 0.0035 + 0.06 * (x - 0.031)); d = fondre(d, Math.max(boule(x, y, z, [0.031, 0.0035, 0.0655], 0.0152), w), 0.004); } // paupières
    if (ouverte) { d = creuser(d, oeuf(x, y, z, [0, -0.09, 0.082], [0.036, 0.036, 0.05]), 0.006); d = creuser(d, os(x, y, z, [0.02, -0.078, 0.09], [0.06, -0.05, 0.046], 0.011, 0.0045), 0.004); }
    else { const zs = 0.103 - x * x * 14; if (x < 0.058) { const l = Math.hypot(y - sourire(x), z - zs); const h = 0.0105 * Math.sqrt(Math.max(0, 1 - (x / 0.058) ** 2)); d = fondre(d, Math.abs(l - h) - 0.0028, 0.008); d = creuser(d, Math.hypot(y - sourire(x), (z - zs) * 0.6) - h, 0.0025); } }
    d += 0.0009 * Math.sin(y * 420) * Math.max(0, 1 - Math.abs(y - 0.052) * 45) * (z > 0.05 ? 1 : 0); // rides du front
    return d;
  };
  return peindre(mailler(f, [-0.09, -0.19, -0.13], [0.09, 0.145, 0.125], 0.0034), f, { creux: 0.012, sang: (x, y, z) => { const l = Math.abs(y - sourire(Math.min(0.06, Math.abs(x)))); let s = z > 0.03 ? Math.max(0, 1 - l / 0.011) * 0.55 : 0; const o = Math.hypot(Math.abs(x) - 0.031, (y - 0.004) * 1.1) / 0.026; if (z > 0.03) s = Math.max(s, 0.92 * Math.max(0, Math.min(1, 1.6 - o * 1.25)), y < 0 && y > -0.1 && o > 0.8 ? 0.75 * Math.max(0, 1 - Math.abs(Math.abs(x) - 0.031 - 0.004 * Math.sin(y * 70)) / 0.0045) * (1 + y / 0.1) : 0); return Math.min(0.96, s); } });
}
/** Dents humaines, un peu trop nombreuses. */
function dents(ouverte: boolean) {
  const l: THREE.BufferGeometry[] = [], rang = (y0: number, z0: number, haut: number, n: number, large: number, courbe: number, s: number) => {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * large, q = 1 - 0.45 * Math.abs(x / large) * 2, h = haut * q * (0.86 + 0.28 * gr(i * 3.1 + y0 * 900)), w = (large / n) * 0.97, g = new THREE.BoxGeometry(w, h, 0.005, 2, 2, 1), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getX(k) / (w / 2), v = (p.getY(k) / (h / 2)) * s; p.setX(k, p.getX(k) * (v > 0 ? 0.74 : 1)); if (v < -0.5 && Math.abs(u) > 0.5) p.setY(k, p.getY(k) * 0.82); if (p.getZ(k) > 0) p.setZ(k, 0.0025 - u * u * 0.0014); }
      l.push(g.rotateZ((gr(i * 7.7) - 0.5) * 0.2).rotateY(Math.atan(x * 26)).translate(x, y0 + x * x * courbe, z0 - x * x * 13)); // la racine est plus étroite que le bord
    }
  };
  if (ouverte) { rang(-0.0665, 0.0915, 0.0145, 13, 0.06, 13, 1); rang(-0.1165, 0.0735, 0.012, 11, 0.046, 6, -1); } else { rang(-0.0608, 0.0945, 0.0115, 16, 0.098, 15, 1); rang(-0.0712, 0.093, 0.0105, 16, 0.092, 15, -1); }
  return mergeGeometries(l.map((g) => g.toNonIndexed()));
}
function iris() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#b9bcae'; x.fillRect(0, 0, 128, 64); x.strokeStyle = 'rgba(120,30,28,.55)'; for (let i = 0; i < 26; i++) { x.lineWidth = 0.6 + gr(i) * 0.7; x.beginPath(); const a = gr(i * 3) * 128; x.moveTo(a, gr(i * 5) * 64); for (let k = 0; k < 4; k++) x.lineTo(a + (gr(i * 7 + k) - 0.5) * 30, 32 + (gr(i * 11 + k) - 0.5) * 50); x.stroke(); } const g = x.createRadialGradient(32, 32, 0, 32, 32, 9); g.addColorStop(0, '#040404'); g.addColorStop(0.3, '#040404'); g.addColorStop(0.36, '#8d938b'); g.addColorStop(0.85, '#a9aea4'); g.addColorStop(1, 'rgba(169,174,164,0)'); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 9, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** Avant-bras, poignet, cinq doigts trop longs aux phalanges noueuses. */
function sculpterMain(s: number) {
  const seg: [P, P, number, number][] = [[[0, 0, 0], [0.004, -0.3, 0.004], 0.026, 0.019], [[0.004, -0.3, 0.004], [0, -0.58, 0.01], 0.019, 0.0145], [[0, -0.58, 0.01], [0, -0.67, 0.016], 0.02, 0.026]];
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.0165, l = [0.066, 0.076, 0.072, 0.055][i], a: P = [x, -0.685, 0.016], b: P = [x * 1.35, -0.685 - l, 0.026], c: P = [x * 1.5, -0.685 - l * 1.95, 0.02], d: P = [x * 1.45, -0.685 - l * 2.75, 0.0]; seg.push([a, b, 0.0088, 0.0066], [b, c, 0.0076, 0.0056], [c, d, 0.0066, 0.0024]); }
  seg.push([[-s * 0.02, -0.62, 0.02], [-s * 0.05, -0.68, 0.042], 0.0115, 0.0078], [[-s * 0.05, -0.68, 0.042], [-s * 0.056, -0.755, 0.05], 0.0082, 0.003]);
  const f: Champ = (x, y, z) => { let d = 9; for (const [a, b, r0, r1] of seg) d = fondre(d, os(x, y, z, a, b, r0, r1), 0.009); d = fondre(d, boule(x, y, z, [s * 0.014, -0.575, -0.004], 0.0105), 0.012); return fondre(d, boule(x, y, z, [0, 0, -0.018], 0.019), 0.02); };
  return peindre(mailler(f, [-0.08, -0.93, -0.05], [0.08, 0.035, 0.075], 0.0078), f, { creux: 0.01, sang: (x, y) => Math.max(0, Math.min(0.85, (-0.74 - y) * 6)) });
}
/** Robe noire trempée : une surface plissée, au bas déchiré. */
function robe() {
  const U = 44, V = 22, pos: number[] = [], pt = (i: number, j: number): P => { const v = j / V, a = (i / U) * Math.PI * 2, y = 0.42 - v * 1.28, w = [0.165, 0.13, 0.135, 0.19, 0.225, 0.262], k = v * 5, n = Math.min(4, Math.floor(k)), r = w[n] + (w[n + 1] - w[n]) * (k - n), pli = (Math.sin(a * 11 + v * 3) * 0.6 + Math.sin(a * 19 - v * 5) * 0.4) * (0.002 + 0.026 * v ** 1.6), bas = j === V ? (gr(i * 1.9) - 0.35) * 0.17 : 0; return [Math.sin(a) * (r + pli), y - bas, Math.cos(a) * (r * 0.66 + pli)]; };
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const [A, B, C, D] = [pt(i, j), pt(i, j + 1), pt((i + 1) % U, j + 1), pt((i + 1) % U, j)]; pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

type Etat = 'absente' | 'guette' | 'saisit' | 'fuit' | 'meurt' | 'recule';
export interface EvPenchee { craque(p: THREE.Vector3): void; glisse(p: THREE.Vector3): void; saisie(): void; fin(p: THREE.Vector3): void; touchee(p: THREE.Vector3): void }

export class Penchee {
  groupe = new THREE.Group(); taille = 1.2; etat: Etat = 'absente'; pv = 14; p = this.groupe.position; tete = new THREE.Group();
  ev: EvPenchee = { craque() {}, glisse() {}, saisie() {}, fin() {}, touchee() {} };
  /** Flammes au sol, et trêve pendant un corps à corps. */
  feux: Foyer[] = []; treve = false;
  /** Un décor coupe la vue : le regard du joueur ne la fige plus. */
  masquee = false;
  /** Vrai quand elle est en plein dans le regard. */ vue = false; brule = 0;
  private cou = new THREE.Group(); private crin = new THREE.Group(); private torse = new THREE.Group(); private bras: THREE.Group[] = []; private avant: THREE.Group[] = []; private jambes: THREE.Group[] = []; private yeux: THREE.Mesh[] = [];
  private visages: THREE.Group[] = []; private s = 0; private incl = 1.45; private phase = 0; private regardee = 0; private recul = 0; private su = new THREE.Vector3(); private perte = 0; private dir = new THREE.Vector3();

  constructor() {
    const peau = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#1c2422', shininess: 34 }), noir = new THREE.MeshPhongMaterial({ color: '#07080a', specular: '#39444a', shininess: 60, side: THREE.DoubleSide }), cheveu = new THREE.MeshPhongMaterial({ color: '#040405', specular: '#2f393d', shininess: 70, side: THREE.DoubleSide }), email = new THREE.MeshPhongMaterial({ color: '#8f8a70', specular: '#8d8d80', shininess: 80 });
    const m = (p: THREE.Object3D, g: THREE.BufferGeometry, k: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, k); o.position.set(x, y, z); o.castShadow = true; o.frustumCulled = false; p.add(o); return o; };
    const n = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    this.torse = n(this.groupe, 0, 1.3, 0); m(this.torse, robe(), noir);
    // buste : épaules pointues, clavicules, sternum
    const buste: Champ = (X, y, z) => { const x = Math.abs(X); let d = oeuf(x, y, z, [0, 0.36, -0.01], [0.135, 0.18, 0.078]); d = fondre(d, os(x, y, z, [0, 0.55, -0.02], [0.2, 0.5, -0.015], 0.05, 0.036), 0.05); d = fondre(d, os(x, y, z, [0.018, 0.522, 0.052], [0.185, 0.532, 0.014], 0.0105, 0.013), 0.016); d = fondre(d, boule(x, y, z, [0.205, 0.505, -0.008], 0.043), 0.03); for (let i = 0; i < 4; i++) d = fondre(d, os(x, y, z, [0.012, 0.47 - i * 0.034, 0.066], [0.1, 0.455 - i * 0.036, 0.03], 0.0065, 0.0065), 0.012); d = creuser(d, os(x, y, z, [0.04, 0.557, 0.03], [0.14, 0.562, 0.01], 0.014, 0.012), 0.022); return fondre(d, os(x, y, z, [0, 0.54, -0.012], [0, 0.64, -0.006], 0.05, 0.042), 0.04); };
    m(this.torse, peindre(mailler(buste, [-0.26, 0.3, -0.12], [0.26, 0.66, 0.11], 0.0125), buste, { creux: 0.016 }), peau);
    for (const s of [-1, 1]) m(this.torse, new THREE.BoxGeometry(0.02, 0.012, 0.16), noir, s * 0.12, 0.525, 0.0);
    const jambe: Champ = (x, y, z) => { let d = os(x, y, z, [0, 0, 0], [0, -0.46, 0.012], 0.062, 0.041); d = fondre(d, boule(x, y, z, [0, -0.475, 0.022], 0.044), 0.02); d = fondre(d, os(x, y, z, [0, -0.5, 0.006], [0, -0.93, -0.006], 0.04, 0.0245), 0.03); d = fondre(d, os(x, y, z, [0, -0.6, -0.022], [0, -0.74, -0.018], 0.026, 0.02), 0.03); d = fondre(d, os(x, y, z, [0, -0.955, -0.025], [0, -0.985, 0.11], 0.026, 0.017), 0.02); return fondre(d, boule(x, y, z, [0.022, -0.93, 0], 0.013), 0.014); };
    const gj = peindre(mailler(jambe, [-0.08, -1.02, -0.08], [0.08, -0.2, 0.15], 0.0125), jambe, { creux: 0.014, sang: (x, y) => Math.max(0, Math.min(0.8, (-0.8 - y) * 4)) });
    const hb: Champ = (x, y, z) => fondre(os(x, y, z, [0, 0.01, 0], [0, -0.3, 0.004], 0.036, 0.026), os(x, y, z, [0, -0.3, 0.004], [0, -0.6, 0], 0.026, 0.0245), 0.02), gb = peindre(mailler(hb, [-0.05, -0.64, -0.05], [0.05, 0.06, 0.05], 0.011), hb, { creux: 0.012 });
    for (const s of [-1, 1]) { const j = n(this.groupe, s * 0.085, 1, 0); m(j, gj, peau); this.jambes.push(j); const b = n(this.torse, s * 0.21, 0.505, -0.008); m(b, gb, peau); this.bras.push(b); const a = n(b, 0, -0.6, 0); m(a, sculpterMain(s), peau); this.avant.push(a); }
    // cou : tendons tirés, vertèbre qui pousse sous la peau
    this.cou.position.set(0, 0.6, -0.006); this.torse.add(this.cou); const gc: Champ = (X, y, z) => { const x = Math.abs(X); let d = os(x, y, z, [0, -0.02, 0], [0, 0.33, 0], 0.044, 0.038); d = fondre(d, os(x, y, z, [0.012, -0.01, 0.036], [0.034, 0.3, 0.004], 0.0085, 0.0085), 0.012); d = fondre(d, oeuf(X, y, z, [0.042, 0.17, -0.006], [0.02, 0.024, 0.022]), 0.014); d = fondre(d, oeuf(X, y, z, [0.036, 0.225, -0.012], [0.015, 0.016, 0.017]), 0.01); d = fondre(d, boule(x, y, z, [0, 0.13, 0.04], 0.0095), 0.012); return d + 0.0018 * Math.sin(y * 150 + X * 60) * (X < 0 ? 1 : 0.3) * (y > 0.1 ? 1 : 0); };
    m(this.cou, peindre(mailler(gc, [-0.075, -0.03, -0.07], [0.08, 0.35, 0.07], 0.0068), gc, { creux: 0.01, sang: (x, y) => x > 0 ? 0.62 * Math.max(0, 1 - Math.hypot(x - 0.05, y - 0.19) / 0.07) : 0 }), peau);
    this.tete.position.set(0, 0.42, 0.012); this.tete.scale.setScalar(1.18); this.cou.add(this.tete);
    for (const o of [false, true]) { const g = n(this.tete, 0, 0, 0); m(g, sculpterTete(o), peau); m(g, dents(o), email); if (o) m(g, new THREE.SphereGeometry(1, 10, 8).scale(0.034, 0.036, 0.03), new THREE.MeshBasicMaterial({ color: '#050203' }), 0, -0.088, 0.045); g.visible = !o; this.visages.push(g); }
    const oe = new THREE.MeshPhongMaterial({ map: iris(), specular: '#ffffff', shininess: 160, emissive: '#20241f' }); for (const s of [-1, 1]) this.yeux.push(m(this.tete, new THREE.SphereGeometry(0.0128, 16, 12), oe, s * 0.031, 0.0035, 0.0655));
    // cheveux mouillés : la calotte suit la tête, le rideau pend toujours droit
    m(this.tete, new THREE.SphereGeometry(1, 20, 12, 0, 6.283, 0, 1.72).scale(0.081, 0.091, 0.102).rotateX(-0.5).translate(0, 0.048, -0.02), cheveu); this.tete.add(this.crin); const r: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 96; i++) { const a = -2.35 + (i / 95) * 4.7 + (gr(i) - 0.5) * 0.08, x = Math.sin(a), z = -Math.cos(a), l = 0.42 + gr(i * 2.3) * 0.62, e = 1 + gr(i * 5.1) * 0.22; r.push(lame([x * 0.03, 0.082 + gr(i * 3) * 0.03, z * 0.04 - 0.012], [x * 0.09 * e, 0.01, z * 0.106 * e - 0.008], [x * (0.094 + gr(i * 7) * 0.07), -l, z * 0.1 + (gr(i * 9) - 0.5) * 0.06], 0.0042 + gr(i * 4) * 0.0062)); }
    m(this.crin, mergeGeometries(r), cheveu); const fr: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) { const x = (gr(i * 1.3) - 0.5) * 0.125, l = 0.03 + gr(i * 2.9) * 0.15; fr.push(lame([x * 0.5, 0.128, 0.03], [x * 0.96, 0.064, 0.083], [x * 1.15 + (gr(i) - 0.5) * 0.02, 0.05 - l, 0.104 - Math.abs(x) * 0.42], 0.0019 + gr(i * 6) * 0.0022)); } m(this.tete, mergeGeometries(fr), cheveu);
    this.groupe.scale.setScalar(1.2); this.groupe.visible = false;
  }

  get active() { return this.etat !== 'absente'; }
  apparaitre(x: number, z: number) { this.p.set(x, hauteur(x, z), z); this.etat = 'guette'; this.pv = 14; this.s = 0; this.incl = 1.1; this.regardee = 0; this.brule = 0; this.perte = 0; this.groupe.scale.setScalar(this.taille); this.groupe.visible = true; this.su.copy(this.p); }
  disparaitre() { this.etat = 'absente'; this.groupe.visible = false; }
  oeil(v = new THREE.Vector3()) { return this.tete.getWorldPosition(v); }

  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) {
    if (this.etat === 'absente' || this.etat === 'meurt') return null;
    const r = new THREE.Ray(o, d), a = new THREE.Vector3(), b = this.p.clone(), c = this.oeil(), q = new THREE.Vector3(); b.y += 0.3; const col = this.p.clone(); col.y += 2.3;
    const t = r.distanceSqToSegment(c, c.clone().add(new THREE.Vector3(0, 0.01, 0)), a, q) < 0.19 ** 2; if (!t && r.distanceSqToSegment(b, col, a, q) > 0.3 ** 2) return null; const l = a.distanceTo(o); return l < max ? { dist: l, tete: t } : null;
  }
  toucher(tete: boolean, n = 1) {
    if (this.etat === 'meurt' || this.etat === 'absente') return; const av = Math.floor(this.pv / 5); this.pv -= n * (tete ? 2 : 1); this.regardee = Math.min(this.regardee, 4); this.recul = 0.4; this.incl += (Math.random() - 0.3) * 0.8; if (n > 0.3) this.ev.touchee(this.oeil());
    if (this.pv <= 0) { this.etat = 'meurt'; this.s = 0; this.ev.fin(this.p.clone()); } else if (Math.floor(this.pv / 5) < av) { this.etat = 'fuit'; this.s = 0; }
  }
  /** Repoussée à bout de bras : elle recule, sans jamais te quitter des yeux. */
  repousser(dx: number, dz: number) { this.toucher(false, 1.5); if (this.etat === 'guette' || this.etat === 'saisit') { this.etat = 'recule'; this.s = 0; this.dir.set(dx, 0, dz); } }

  /** Renvoie la peur qu'elle inspire. `invisible` : le décor cache le joueur. */
  avancer(dt: number, t: number, j: THREE.Vector3, regard: THREE.Vector3, invisible: boolean, peur: number): number {
    if (this.etat === 'absente') return 0;
    this.s += dt; this.recul -= dt; this.perte = invisible ? this.perte + dt : 0; if (!invisible) this.su.copy(j); if (this.brule > 0) { this.brule -= dt; this.toucher(false, dt * 1.6); if (this.etat === 'guette' && dt > 0) { this.etat = 'recule'; this.s = 0; const q = Math.hypot(this.p.x - j.x, this.p.z - j.z) || 1; this.dir.set((this.p.x - j.x) / q, 0, (this.p.z - j.z) / q); } }
    const dx = j.x - this.p.x, dz = j.z - this.p.z, d = Math.hypot(dx, dz), face = -(dx * regard.x + dz * regard.z) / Math.max(d, 0.1); this.vue = face > 0.62 && d < 70 && !this.masquee;
    let v = 0; const perdue = this.perte > 1.5, sx = this.su.x - this.p.x, sz = this.su.z - this.p.z, ds = Math.hypot(sx, sz), cap = perdue && ds < 2.5 ? this.groupe.rotation.y + dt * 0.7 : Math.atan2(sx, sz);
    switch (this.etat) {
      case 'guette':
        if (this.vue && !perdue) { this.regardee += dt; if (this.regardee > 0.2 && Math.random() < dt * (0.3 + 1.2 / Math.max(3, d))) { this.incl = Math.min(2.7, this.incl + 0.14 + Math.random() * 0.2); this.ev.craque(this.oeil()); } if (d < 6 && peur > 0.85 && this.regardee > 2.2) v = 1.8; }
        else { this.regardee = 0; v = this.recul > 0 ? 0 : perdue ? (ds < 2.5 ? 0 : 1.5) : d > 9 ? 5 : 3.2; if (Math.random() < dt * 0.6) this.ev.glisse(this.p); }
        if (this.perte > 11 || this.regardee > 14) { this.etat = 'fuit'; this.s = 0; this.regardee = 0; } // perdue de vue, ou fixée trop longtemps : elle revient d'ailleurs
        if (d < 1.7 && !perdue && dt > 0 && !this.treve) { this.etat = 'saisit'; this.s = 0; this.incl = 2.1; this.dir.set(-dx / d, 0, -dz / d); this.ev.saisie(); }
        break;
      case 'saisit': { this.groupe.rotation.y = Math.atan2(dx, dz);  this.incl = 1.5 + Math.sin(t * 40) * 0.12; if (this.s > 1.35) { this.etat = 'fuit'; this.s = 0; } break; }
      case 'recule': { const f = Math.max(0, 1 - this.s / 0.7) * 9 * dt; this.p.x += this.dir.x * f; this.p.z += this.dir.z * f; this.p.y = hauteur(this.p.x, this.p.z); if (this.s > 1.4) this.etat = 'guette'; break; }
      case 'fuit': if (this.s > 0.28) { const a = Math.atan2(regard.x, regard.z) + Math.PI + (Math.random() - 0.5) * 1.6, r = 21 + Math.random() * 8; this.p.set(j.x + Math.sin(a) * r, 0, j.z + Math.cos(a) * r); this.etat = 'guette'; this.perte = 0; this.incl = 1.2; this.recul = 4; } break;
      case 'meurt': this.groupe.scale.set(this.taille * (1 + this.s), this.taille * Math.max(0.02, 1 - this.s * 1.1), this.taille); if (this.s > 0.9) { this.disparaitre(); return 0; } break;
    }
    if (this.etat !== 'saisit' && this.etat !== 'recule') { let c: number | null = cap; if (v > 0 && this.feux.length) { const b = this.feux.find((f) => Math.hypot(f.x - this.p.x, f.z - this.p.z) < f.r + 0.3); c = b ? Math.atan2(this.p.x - b.x, this.p.z - b.z) : contourner(this.feux, this.p.x, this.p.z, cap, Math.sin(this.s) > 0 ? 1 : -1, 0.6); if (c === null) v = 0; } const pas = v * dt; this.p.x += Math.sin(c ?? cap) * pas; this.p.z += Math.cos(c ?? cap) * pas; if (this.etat !== 'meurt') this.p.y = hauteur(this.p.x, this.p.z); this.groupe.rotation.y = cap; this.phase += pas * 2; }
    // posture : raide sous le regard, désarticulée quand elle avance
    const im = Math.floor(t * 11), h = (k: number) => { const s = Math.sin(im * 12.9 + k * 78.2) * 43758.5; return s - Math.floor(s) - 0.5; }, bo = v > 0.1 ? 1 : 0, sa = this.etat === 'saisit', re = this.etat === 'recule' ? 1 : 0, pas = Math.sin(this.phase), so = Math.sin(t * 1.1) * 0.015;
    this.cou.rotation.set(sa ? 0.55 : 0.1 + h(1) * 0.04 * bo - re * 0.5, 0, -this.incl * 0.56); this.tete.rotation.set(sa ? 0.2 : 0, 0, -this.incl * 0.48 + h(2) * 0.05 * bo * 3); this.crin.rotation.set(0, 0, this.incl * 1.04); this.torse.rotation.set((sa ? 0.3 : bo * 0.2 + 0.05 + so) - re * 0.6, h(3) * 0.08 * bo, 0.06 + pas * 0.08 * bo);
    this.jambes.forEach((g, i) => { g.rotation.x = pas * (i ? -1 : 1) * 0.5 * bo + re * (i ? 0.4 : -0.5); });
    this.bras.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(sa ? -1.35 : -0.05 - bo * 0.9 + h(4 + i) * 0.4 * bo - re * 1.6, 0, s * (sa ? 0.34 : 0.07 + re * 0.7)); this.avant[i].rotation.x = sa ? -0.75 : -0.1 - bo * 0.5 + h(6 + i) * 0.35 * bo; });
    if (sa) { // son visage vient se coller au tien
      const r0 = Math.max(0.44, 1.3 - this.s * 6); this.groupe.updateWorldMatrix(true, true); this.p.sub(this.oeil()).add(this.dir.clone().multiplyScalar(r0).add(j)); this.p.y += 1.56; this.groupe.updateWorldMatrix(true, true); const o = this.oeil(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(j.x, j.y + 1.6, j.z), o, new THREE.Vector3(0, 1, 0))), r = 1.25 + Math.sin(t * 37) * 0.07;
      this.tete.quaternion.copy(this.cou.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -r))); this.crin.rotation.set(0, 0, r);
    }
    // les yeux, eux, suivent toujours
    this.tete.updateWorldMatrix(true, true); const l = this.tete.worldToLocal(new THREE.Vector3(j.x, j.y + 1.55, j.z)); for (const e of this.yeux) { const a = Math.atan2(l.x - e.position.x, l.z - e.position.z), b = Math.atan2(l.y - e.position.y, Math.hypot(l.x, l.z)), k = 0.62; e.rotation.set(-Math.max(-k, Math.min(k, b)), Math.max(-k, Math.min(k, a)), 0, 'YXZ'); }
    const ou = sa || re > 0 || (d < 5.5 && this.vue && this.regardee > 0.5); this.visages[0].visible = !ou; this.visages[1].visible = ou;
    return Math.max(0, 1 - d / 26) * (this.vue ? 0.85 : 0.5) + (this.vue ? Math.min(0.3, this.regardee * 0.05) : 0);
  }
}
