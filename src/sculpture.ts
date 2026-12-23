// Les corps sont sculptés par le calcul : on décrit une pose par ses articulations,
// on enrobe le squelette de matière, puis on en extrait une surface.
import * as THREE from 'three';

type P = [number, number, number];
type Champ = (x: number, y: number, z: number) => number;

export interface Pose {
  tete: P; visage: P; cou: P; torse: P; bassin: P;
  epaules: [P, P]; coudes: [P, P]; mains: [P, P];
  hanches: [P, P]; genoux: [P, P]; pieds: [P, P]; pointes: [P, P];
  /** Point bas du drapé, et son rayon. Absent = corps nu. */
  drape?: { bas: P; rayon: number };
}

/** Union douce de deux volumes. */
export function fondre(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Distance à un segment dont le rayon varie. Renvoie aussi l'avancée sur le segment. */
export function os(x: number, y: number, z: number, a: P, b: P, ra: number, rb: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const l = bx * bx + by * by + bz * bz || 1e-6;
  const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / l));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}

const vers = (a: P, d: P, l: number): P => [a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l];
const milieu = (a: P, b: P, t = 0.5): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function corps(p: Pose): Champ {
  const n = Math.hypot(...p.visage);
  const f: P = [p.visage[0] / n, p.visage[1] / n, p.visage[2] / n];
  const bout = [0, 1].map((i) => {
    const c = p.coudes[i], m = p.mains[i];
    const l = Math.hypot(m[0] - c[0], m[1] - c[1], m[2] - c[2]);
    return vers(m, [(m[0] - c[0]) / l, (m[1] - c[1]) / l, (m[2] - c[2]) / l], 0.12);
  });
  const ventre = milieu(p.torse, p.bassin, 0.6);

  return (x, y, z) => {
    let d = os(x, y, z, p.cou, p.tete, 0.05, 0.04);
    d = fondre(d, os(x, y, z, p.epaules[0], p.epaules[1], 0.066, 0.066), 0.06);
    d = fondre(d, os(x, y, z, p.torse, ventre, 0.128, 0.1), 0.09);
    d = fondre(d, os(x, y, z, ventre, p.bassin, 0.1, 0.118), 0.06);
    d = fondre(d, os(x, y, z, p.hanches[0], p.hanches[1], 0.09, 0.09), 0.06);
    for (let i = 0; i < 2; i++) {
      d = fondre(d, os(x, y, z, p.epaules[i], p.coudes[i], 0.055, 0.041), 0.04);
      d = fondre(d, os(x, y, z, p.coudes[i], p.mains[i], 0.043, 0.027), 0.02);
      d = fondre(d, os(x, y, z, p.mains[i], bout[i], 0.033, 0.017), 0.02);
      d = fondre(d, os(x, y, z, p.hanches[i], p.genoux[i], 0.092, 0.058), 0.04);
      d = fondre(d, os(x, y, z, p.genoux[i], p.pieds[i], 0.06, 0.036), 0.025);
      d = fondre(d, os(x, y, z, p.pieds[i], p.pointes[i], 0.042, 0.028), 0.02);
    }
    if (p.drape) {
      const b = p.drape.bas, a = p.bassin;
      const h = Math.min(1, Math.max(0, (a[1] + 0.12 - y) / (a[1] + 0.12 - b[1])));
      const cx = a[0] + (b[0] - a[0]) * h, cz = a[2] + (b[2] - a[2]) * h;
      const ang = Math.atan2(z - cz, x - cx);
      const plis = Math.sin(ang * 9 + h * 2.5) * 0.6 + Math.sin(ang * 17 - h * 4) * 0.4;
      const r = 0.145 + (p.drape.rayon - 0.145) * h + plis * (0.008 + 0.034 * h);
      const cote = (Math.hypot(x - cx, z - cz) - r) * 0.8;
      d = fondre(d, Math.max(cote, y - a[1] - 0.12, b[1] - 0.05 - y), 0.05);
      // l'étoffe remonte en écharpe sur une épaule
      const e = os(x, y, z, vers(p.hanches[0], f, 0.06), vers(p.epaules[1], f, 0.03), 0.075, 0.05);
      d = fondre(d, e + Math.sin((x - y) * 70) * 0.006, 0.03);
    }
    return d;
  };
}

/** Extraction de surface (« surface nets ») : simple, et sans tables. */
export function mailler(champ: Champ, min: P, max: P, pas: number): THREE.BufferGeometry {
  const nx = Math.ceil((max[0] - min[0]) / pas) + 1;
  const ny = Math.ceil((max[1] - min[1]) / pas) + 1;
  const nz = Math.ceil((max[2] - min[2]) / pas) + 1;
  const v = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    v[id(i, j, k)] = champ(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);

  const sommets: number[] = [], faces: number[] = [];
  const idx = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    const arete = (a: number, b: number, c: number, axe: number) => {
      const p = v[id(i + a, j + b, k + c)];
      const q = v[id(i + a + +(axe === 0), j + b + +(axe === 1), k + c + +(axe === 2))];
      if (p < 0 === q < 0) return;
      const t = p / (p - q);
      sx += a + (axe === 0 ? t : 0); sy += b + (axe === 1 ? t : 0); sz += c + (axe === 2 ? t : 0); n++;
    };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { arete(0, a, b, 0); arete(a, 0, b, 1); arete(a, b, 0, 2); }
    if (!n) continue;
    idx[id(i, j, k)] = sommets.length / 3;
    sommets.push(min[0] + (i + sx / n) * pas, min[1] + (j + sy / n) * pas, min[2] + (k + sz / n) * pas);
  }
  const quad = (a: number, b: number, c: number, d: number, inv: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (inv) faces.push(a, c, b, a, d, c); else faces.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(idx[id(i, j - 1, k - 1)], idx[id(i, j, k - 1)], idx[id(i, j, k)], idx[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(idx[id(i - 1, j, k - 1)], idx[id(i - 1, j, k)], idx[id(i, j, k)], idx[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(idx[id(i - 1, j - 1, k)], idx[id(i, j - 1, k)], idx[id(i, j, k)], idx[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sommets, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- Les poses
// Mètres, y vers le haut, le personnage regarde vers +z.

/** Bras levés vers le ciel. */
const implorant: Pose = {
  tete: [0, 1.6, -0.07], visage: [0.05, 0.8, 0.7], cou: [0, 1.47, 0], torse: [0, 1.27, 0.04], bassin: [0.02, 0.95, 0],
  epaules: [[-0.17, 1.42, 0], [0.17, 1.44, 0]], coudes: [[-0.31, 1.64, 0.1], [0.27, 1.71, 0.06]], mains: [[-0.27, 1.89, 0.2], [0.2, 1.98, 0.13]],
  hanches: [[-0.09, 0.9, 0], [0.1, 0.93, 0]], genoux: [[-0.13, 0.5, 0.12], [0.11, 0.49, 0.02]],
  pieds: [[-0.15, 0.07, 0], [0.12, 0.07, -0.04]], pointes: [[-0.19, 0.03, 0.15], [0.14, 0.03, 0.12]],
  drape: { bas: [0, 0.02, 0.02], rayon: 0.27 },
};
/** À genoux, mains jointes. */
const priant: Pose = {
  tete: [0, 1.17, 0.12], visage: [0, -0.55, 0.85], cou: [0, 1.05, 0.04], torse: [0, 0.85, 0.02], bassin: [0, 0.52, -0.1],
  epaules: [[-0.17, 1, 0.02], [0.17, 1, 0.02]], coudes: [[-0.2, 0.75, 0.16], [0.2, 0.75, 0.16]], mains: [[-0.035, 0.89, 0.32], [0.035, 0.89, 0.32]],
  hanches: [[-0.09, 0.48, -0.1], [0.09, 0.48, -0.1]], genoux: [[-0.12, 0.08, 0.14], [0.12, 0.08, 0.14]],
  pieds: [[-0.1, 0.07, -0.32], [0.1, 0.07, -0.32]], pointes: [[-0.1, 0.03, -0.46], [0.1, 0.03, -0.46]],
  drape: { bas: [0, 0.02, -0.1], rayon: 0.33 },
};
/** Se protège du ciel, un bras devant le visage. */
const protecteur: Pose = {
  tete: [0.06, 1.55, -0.1], visage: [-0.5, -0.1, 0.8], cou: [0.03, 1.43, -0.05], torse: [0, 1.24, -0.03], bassin: [-0.04, 0.92, 0.03],
  epaules: [[-0.15, 1.4, 0], [0.19, 1.36, -0.09]], coudes: [[-0.26, 1.57, 0.23], [0.4, 1.17, -0.2]], mains: [[-0.02, 1.71, 0.24], [0.53, 1.31, -0.04]],
  hanches: [[-0.13, 0.9, 0.02], [0.06, 0.88, 0.03]], genoux: [[-0.15, 0.48, 0.1], [0.17, 0.5, 0.2]],
  pieds: [[-0.14, 0.07, -0.06], [0.24, 0.07, 0.08]], pointes: [[-0.2, 0.03, 0.1], [0.31, 0.03, 0.23]],
};
/** Fuit, une main tendue. */
const fuyard: Pose = {
  tete: [0.03, 1.45, 0.3], visage: [0.75, 0.3, 0.45], cou: [0.01, 1.34, 0.22], torse: [0, 1.17, 0.13], bassin: [0, 0.88, 0],
  epaules: [[-0.14, 1.31, 0.25], [0.15, 1.31, 0.1]], coudes: [[-0.2, 1.33, 0.52], [0.31, 1.13, -0.1]], mains: [[-0.15, 1.47, 0.74], [0.4, 1.23, -0.32]],
  hanches: [[-0.09, 0.85, 0.02], [0.09, 0.85, -0.02]], genoux: [[-0.1, 0.62, 0.38], [0.1, 0.46, -0.2]],
  pieds: [[-0.1, 0.2, 0.3], [0.11, 0.13, -0.56]], pointes: [[-0.1, 0.1, 0.44], [0.11, 0.02, -0.46]],
};
/** Assis, la tête dans les mains. */
const accable: Pose = {
  tete: [0, 1.02, 0.34], visage: [0, -0.8, 0.6], cou: [0, 0.95, 0.22], torse: [0, 0.8, 0.1], bassin: [0, 0.52, -0.06],
  epaules: [[-0.16, 0.9, 0.18], [0.16, 0.9, 0.18]], coudes: [[-0.17, 0.62, 0.38], [0.17, 0.62, 0.38]], mains: [[-0.07, 0.87, 0.45], [0.07, 0.87, 0.45]],
  hanches: [[-0.1, 0.49, -0.05], [0.1, 0.49, -0.05]], genoux: [[-0.17, 0.52, 0.37], [0.17, 0.52, 0.37]],
  pieds: [[-0.15, 0.07, 0.3], [0.16, 0.07, 0.24]], pointes: [[-0.18, 0.03, 0.46], [0.19, 0.03, 0.4]],
};
/** Pietà : une femme assise porte un corps sur ses genoux. */
const pietaMere: Pose = {
  tete: [0.02, 1.24, 0.12], visage: [-0.35, -0.65, 0.7], cou: [0, 1.12, 0.04], torse: [0, 0.92, 0], bassin: [0, 0.56, -0.08],
  epaules: [[-0.17, 1.07, 0.02], [0.17, 1.07, 0.02]], coudes: [[-0.36, 0.86, 0.12], [0.36, 0.84, 0.1]], mains: [[-0.32, 0.76, 0.34], [0.42, 0.86, 0.34]],
  hanches: [[-0.1, 0.52, -0.05], [0.1, 0.52, -0.05]], genoux: [[-0.2, 0.54, 0.38], [0.2, 0.5, 0.38]],
  pieds: [[-0.2, 0.07, 0.36], [0.2, 0.07, 0.34]], pointes: [[-0.22, 0.03, 0.5], [0.22, 0.03, 0.48]],
  drape: { bas: [0, 0.02, 0.12], rayon: 0.42 },
};
const pietaFils: Pose = {
  tete: [-0.56, 0.86, 0.3], visage: [-0.3, 0.7, 0.6], cou: [-0.43, 0.82, 0.29], torse: [-0.24, 0.76, 0.3], bassin: [0.08, 0.68, 0.34],
  epaules: [[-0.36, 0.8, 0.14], [-0.37, 0.76, 0.45]], coudes: [[-0.38, 0.9, 0], [-0.44, 0.48, 0.5]], mains: [[-0.2, 0.98, 0.06], [-0.42, 0.24, 0.56]],
  hanches: [[0.12, 0.68, 0.26], [0.12, 0.66, 0.43]], genoux: [[0.48, 0.74, 0.3], [0.47, 0.67, 0.47]],
  pieds: [[0.63, 0.35, 0.32], [0.65, 0.27, 0.46]], pointes: [[0.73, 0.25, 0.36], [0.75, 0.17, 0.5]],
};

/** Où poser la tête d'une pose, et dans quelle direction. */
function repereTete(p: Pose) {
  const z = new THREE.Vector3(...p.visage).normalize(), u = new THREE.Vector3(...p.tete).sub(new THREE.Vector3(...p.cou)).normalize();
  if (Math.abs(u.dot(z)) > 0.9) u.set(0, 1, 0);
  const x = new THREE.Vector3().crossVectors(u, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p.tete[0] + y.x * 0.035, p.tete[1] + y.y * 0.035, p.tete[2] + y.z * 0.035);
}

/** `fin` : taille de maille en mètres. */
export function sculpter(fin: number) {
  const solo = (p: Pose, m: P, M: P) => ({ geo: mailler(corps(p), m, M, fin), tetes: [repereTete(p)] });
  const siege: Champ = (x, y, z) => Math.max(Math.abs(x) - 0.26, Math.abs(y - 0.2) - 0.2, Math.abs(z + 0.1) - 0.2) - 0.015;
  const a = corps(accable), m = corps(pietaMere), f = corps(pietaFils);
  return {
    implorant: solo(implorant, [-0.5, -0.06, -0.45], [0.5, 2.25, 0.5]),
    priant: solo(priant, [-0.5, -0.06, -0.62], [0.5, 1.4, 0.55]),
    protecteur: solo(protecteur, [-0.45, -0.06, -0.4], [0.78, 1.95, 0.5]),
    fuyard: solo(fuyard, [-0.38, -0.06, -0.72], [0.62, 1.7, 1]),
    accable: { geo: mailler((x, y, z) => fondre(a(x, y, z), siege(x, y, z), 0.02), [-0.42, -0.06, -0.42], [0.42, 1.25, 0.6], fin), tetes: [repereTete(accable)] },
    pieta: { geo: mailler((x, y, z) => fondre(m(x, y, z), f(x, y, z), 0.012), [-0.8, -0.06, -0.55], [0.95, 1.5, 0.8], fin), tetes: [repereTete(pietaMere), repereTete(pietaFils)] },
  };
}
export type NomPose = keyof ReturnType<typeof sculpter>;

/** Une main fermée sur une crosse, pour la vue à la première personne. */
export function sculpterMain(bras = true) {
  const d: Champ = (x, y, z) => {
    let r = os(x, y, z, [0.012, 0, 0.02], [0.008, -0.055, 0.035], 0.03, 0.028);
    for (let i = 0; i < 4; i++) {
      const h = 0.012 - i * 0.021;
      r = fondre(r, os(x, y, z, [0.03, h, 0.01], [0.024, h - 0.002, -0.034], 0.011, 0.0105), 0.008);
      r = fondre(r, os(x, y, z, [0.024, h - 0.002, -0.034], [-0.014, h - 0.004, -0.036], 0.0105, 0.009), 0.006);
    }
    r = fondre(r, os(x, y, z, [-0.012, 0.004, 0.028], [-0.022, 0.022, -0.02], 0.014, 0.01), 0.01);
    r = fondre(r, bras ? os(x, y, z, [0.01, -0.04, 0.045], [0.02, -0.12, 0.3], 0.029, 0.045) : os(x, y, z, [0.01, -0.04, 0.045], [0.012, -0.055, 0.085], 0.029, 0.031), 0.03);
    return r;
  };
  return mailler(d, [-0.06, -0.2, -0.07], [0.09, 0.05, 0.36], 0.0085);
}

/** Fond ensemble les sommets trop proches : le même modèle, en bien plus léger. `pas` : finesse, en mètres. */
export function alleger(g: THREE.BufferGeometry, pas: number) {
  const noms = Object.keys(g.attributes), P = g.attributes.position, I = g.index, n = I ? I.count : P.count, cle = new Map<number, number>(), rep = new Int32Array(P.count), K = 1 / pas;
  for (let i = 0; i < P.count; i++) { const k = (Math.round(P.getX(i) * K) + 4096) * 67108864 + (Math.round(P.getY(i) * K) + 4096) * 8192 + Math.round(P.getZ(i) * K) + 4096, r = cle.get(k); if (r === undefined) { cle.set(k, i); rep[i] = i; } else rep[i] = r; }
  const l: number[] = []; for (let i = 0; i + 2 < n; i += 3) { const a = rep[I ? I.getX(i) : i], b = rep[I ? I.getX(i + 1) : i + 1], c = rep[I ? I.getX(i + 2) : i + 2]; if (a !== b && b !== c && a !== c) l.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const m of noms) { const A = g.attributes[m], t = A.itemSize, v = new Float32Array(l.length * t); l.forEach((i, k) => { for (let j = 0; j < t; j++) v[k * t + j] = A.getComponent(i, j); }); o.setAttribute(m, new THREE.BufferAttribute(v, t)); }
  if (o.attributes.normal && l.length) o.computeVertexNormals(); return o;
}
