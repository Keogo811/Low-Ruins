// Le relief du désert (arc I). `s` : mètres parcourus depuis le réveil ; `u` : écart au chemin.
const lisse = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const cloche = (s: number, c: number, l: number) => Math.exp(-(((s - c) / l) ** 2));
const hz = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hz(i, j) * (1 - a) + hz(i + 1, j) * a) * (1 - b) + (hz(i, j + 1) * (1 - a) + hz(i + 1, j + 1) * a) * b; };
/** Crête de dune : arête vive, flancs doux. */
const crete = (p: number) => 1 - Math.sqrt(Math.sin(p) ** 2 + 0.012);

export const Z0 = 3000, FIN = 1002, OASIS = { s: 520, u: 6, r: 12.5, y: 0.36 };
export const enSable = (z: number) => z > 1500;
export const axe = (s: number) => { const q = s < 930 ? s : 930 + 40 * (1 - Math.exp(-(s - 930) / 40)); return 22 * Math.sin(q * 0.0092) + 9 * Math.sin(q * 0.021); };
/** Demi-largeur praticable. */
export const largeur = (s: number) => 15 + 32 * cloche(s, 40, 62) + 34 * cloche(s, 295, 55) + 25 * cloche(s, 520, 48) + 20 * cloche(s, 695, 48) + 16 * cloche(s, 785, 34) - 7.5 * lisse(945, 985, s);
/** La mer rouge s'ouvre à droite. */
export const rivage = (s: number) => lisse(572, 604, s) * (1 - lisse(690, 722, s));

function brut(s: number, u: number) {
  const x = axe(s) + u, z = Z0 - s, a = Math.abs(u), w = largeur(s), cote = lisse(0, 55, a - w);
  let h = (4.6 - 3.6 * cloche(s, 38, 66) - 3.7 * cloche(s, 520, 36) - 2.2 * cloche(s, 695, 44)) * crete(s * 0.0262 + u * 0.011) + 0.22 * Math.sin(x * 0.16 + z * 0.09) + 0.7 * bruit(x * 0.09, z * 0.09);
  h += cote * (17 + 9 * bruit(x * 0.021, z * 0.021)) + lisse(30, 160, a - w) * 15 * crete(x * 0.023 + z * 0.0105 + 3 * bruit(x * 0.006, z * 0.006));
  if (u > 0) h += (-11.5 * lisse(20, 78, u) + 0.4 - h) * rivage(s) * lisse(14, 34, u);
  const r = Math.hypot(u - OASIS.u, s - OASIS.s), f = 1 - lisse(20, 36, r); if (f > 0) h += (0.42 + (r < 12.5 ? -1.2 * (1 - (r / 12.5) ** 2) : (r - 12.5) * 0.035) - h) * f;
  // la montagne, fendue par un défilé qui mène au puits
  const m = lisse(955, 1115, s) * (92 + 16 * bruit(x * 0.03, z * 0.03)) * Math.exp(-((u / 175) ** 2)); if (m > 0) { const fond = s < 1001 ? lisse(5, 15, a) : 1; h = h * (1 - lisse(960, 992, s)) + m * fond; }
  return h;
}

// Le sol affiché et le sol sous les pieds sont la même grille : rien ne flotte, rien ne s'enfonce.
export const RANGS = 470, COLS = 118; const S0 = -170, PAS = 3, DEMI = 340, EXP = 1.75;
export const rangS = (i: number) => S0 + i * PAS, colU = (j: number) => { const c = (j / COLS) * 2 - 1; return Math.sign(c) * Math.abs(c) ** EXP * DEMI; };
let grille: Float32Array | null = null;
export function relief() { if (!grille) { grille = new Float32Array((RANGS + 1) * (COLS + 1)); for (let i = 0; i <= RANGS; i++) for (let j = 0; j <= COLS; j++) grille[i * (COLS + 1) + j] = brut(rangS(i), colU(j)); } return grille; }
export function dune(x: number, z: number) {
  const g = relief(); if (Z0 - z > 1000 && Math.abs(x - axe(1000)) < 2.6 && Z0 - z < 1036) return g[390 * (COLS + 1) + COLS / 2]; // dans la galerie
  const f = Math.min(RANGS - 0.001, Math.max(0, (Z0 - z - S0) / PAS)), i = Math.floor(f), v = f - i, ax = axe(rangS(i)) * (1 - v) + axe(rangS(i + 1)) * v, u = Math.max(-DEMI + 0.01, Math.min(DEMI - 0.01, x - ax));
  const c = ((Math.sign(u) * (Math.abs(u) / DEMI) ** (1 / EXP) + 1) / 2) * COLS, j = Math.min(COLS - 1, Math.floor(c)), k = (u - colU(j)) / (colU(j + 1) - colU(j)), n = COLS + 1, A = g[i * n + j], B = g[i * n + j + 1], C = g[(i + 1) * n + j], D = g[(i + 1) * n + j + 1];
  return k + v < 1 ? A + (B - A) * k + (C - A) * v : D + (C - D) * (1 - k) + (B - D) * (1 - v);
}
export const dansOasis = (x: number, z: number) => Math.hypot(x - axe(OASIS.s) - OASIS.u, Z0 - z - OASIS.s) < OASIS.r - 0.6;
