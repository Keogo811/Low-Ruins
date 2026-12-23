import { contenirMine, enMine } from './galeries';
import { contenirMer, enMer } from './large';
import { contenirRuines, enRuines } from './ruines';
import { contenirCieux, enCieux } from './iles';
// Le relief du désert (arc I). `s` : mètres parcourus depuis le réveil ; `u` : écart au chemin.
const lisse = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const cloche = (s: number, c: number, l: number) => Math.exp(-(((s - c) / l) ** 2));
const hz = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hz(i, j) * (1 - a) + hz(i + 1, j) * a) * (1 - b) + (hz(i, j + 1) * (1 - a) + hz(i + 1, j + 1) * a) * b; };
/** Crête de dune : arête vive, flancs doux. */
const crete = (p: number) => 1 - Math.sqrt(Math.sin(p) ** 2 + 0.012);

/** Les lieux fermés : début et fin. */
export const LIEU = { tranchee: [118, 244], train: [490, 634], village: [698, 834], gorge: [998, 1186], boyaux: [1384, 1484], blockhaus: [1646, 1750] } as const;
/** Décalage des lieux ouverts, par rapport à leur dessin d'origine. */
export const D = { collines: 140, oasis: 396, mer: 610, montagne: 876 };
export const Z0 = 3000, BOUCHE = 1876, FIN = 1878, OASIS = { s: 916, u: 6, r: 12.5, y: 0.36 }, PLAT = 0.45;
export const enSable = (z: number) => z > 1000 && z < 5000;
/** Fenêtre douce : 1 dans le lieu, 0 dehors. */
const dans = (s: number, l: readonly [number, number], bord = 8) => lisse(l[0] - bord, l[0], s) * (1 - lisse(l[1], l[1] + bord, s));

// Tracé du chemin : droit là où l'on construit, sinueux là où l'on doit se perdre.
const TRACE: [number, number][] = [[-400, 0], [25, 0], [70, 7], [112, 1], [126, 5], [140, -3], [154, 6], [168, -1], [182, 7], [196, 0], [210, 8], [224, 2], [240, 5], [300, -10], [376, 8], [440, -4], [482, -8], [640, -8], [672, 0], [844, 0], [900, 6], [946, 8], [992, 0], [1022, 9], [1044, -4], [1068, 8], [1092, -6], [1118, 6], [1142, -5], [1168, 4], [1188, 0], [1240, -8], [1330, 4], [1370, 0], [1496, 0], [1522, 7], [1545, -8], [1595, 6], [1636, 0], [1786, 0], [1830, 4], [1868, 0], [2400, 0]];
export const axe = (s: number) => { let i = 0; while (i < TRACE.length - 2 && s > TRACE[i + 1][0]) i++; const [a, x] = TRACE[i], [b, y] = TRACE[i + 1]; return x + (y - x) * lisse(a, b, s); };
/** Demi-largeur du fond de vallée. */
/** Entonnoirs : là où il n'y a qu'un passage, le sable le montre. */
const COLS_ = [114, 249, 486, 638, 694, 839, 992, 1191, 1380, 1489, 1641, 1756];
const serre = (s: number) => { let k = 0; for (const c of COLS_) k = Math.max(k, 1 - lisse(3, 17, Math.abs(s - c))); return k; };
export const largeur = (s: number) => { const l = ouverte(s), k = serre(s); return l + (Math.min(l, 4.2) - l) * k; };
const ouverte = (s: number) => 11 + 34 * cloche(s, 40, 58) + 26 * cloche(s, 436, 44) + 25 * cloche(s, 916, 44) + 12 * cloche(s, 1305, 44) + 9 * dans(s, LIEU.village) + 8 * dans(s, LIEU.blockhaus) + 8 * dans(s, LIEU.boyaux) - 4 * lisse(1828, 1862, s);
const gorge = (s: number) => 3.0 + 1.6 * bruit(s * 0.09, 4.2);
export const NICHES: [number, number][] = [[147, 1], [161, -1], [189, -1], [203, 1], [231, -1]];
/** Jusqu'où l'on peut s'écarter du chemin, à gauche (-1) ou à droite (1). */
export const bord = (s: number, c: number) => { let b = largeur(s) + 9 - 5.5 * serre(s); const f = (l: readonly [number, number], v: number, m = 6) => { b += (v - b) * dans(s, l, m); }; f(LIEU.tranchee, 1.35 + (NICHES.some(([n, k]) => k === c && Math.abs(s - n) < 1.9) ? 2.3 : 0)); f(LIEU.train, 1.75); f(LIEU.village, 15.6, 12); f(LIEU.gorge, gorge(s) + 0.5); f(LIEU.blockhaus, 14.4, 12); f(LIEU.boyaux, 15.4, 8); return b; };
/** La mer rouge s'ouvre à droite. */
export const rivage = (s: number) => lisse(1182, 1214, s) * (1 - lisse(1306, 1334, s));
const CRETES: [number, number, number][] = [[294, 3.4, 34], [372, 4.6, 40], [662, 2.2, 22], [872, 4, 30], [1206, 4.4, 34], [1262, 2.6, 26], [1560, 2.4, 26], [1812, 2.6, 26]];

function brut(s: number, u: number) {
  const x = axe(s) + u, z = Z0 - s, a = Math.abs(u), w = largeur(s), cote = lisse(0, 46, a - w), plat = Math.max(dans(s, LIEU.train, 10), dans(s, LIEU.village, 14), dans(s, LIEU.blockhaus, 14), dans(s, LIEU.boyaux, 10));
  let h = 0.22 * Math.sin(x * 0.16 + z * 0.09) + 0.7 * bruit(x * 0.09, z * 0.09); for (const [c, H, L] of CRETES) { const k = 1 - Math.sqrt(((s + u * 0.12 - c) / L) ** 2 + 0.012); if (k > 0) h += H * k ** 1.25; }
  h += (PLAT - h) * plat * (1 - lisse(w - 2, w + 8, a));
  h += (4.5 + 5 * serre(s)) * lisse(0, 9 - 4 * serre(s), a - w); // le bord se voit : une pente qu'on ne gravit pas
  h += cote * (17 + 9 * bruit(x * 0.021, z * 0.021)) + lisse(30, 160, a - w) * 15 * crete(x * 0.023 + z * 0.0105 + 3 * bruit(x * 0.006, z * 0.006));
  // tranchées : le sol monte de part et d'autre, plus haut que les yeux
  const t = dans(s, LIEU.tranchee, 9); if (t > 0) { const n = NICHES.some(([q, k]) => k * u > 0 && Math.abs(s - q) < 2.2) ? 2.5 : 0; h += t * (2.75 * lisse(1.8 + n, 2.6 + n, a) + 0.4 * bruit(x * 0.4, z * 0.4) * lisse(3, 5, a)); }
  h += dans(s, LIEU.train, 7) * 6.5 * lisse(2.1, 9, a);
  const g = dans(s, LIEU.gorge, 7); if (g > 0) h += g * (17 + 7 * bruit(x * 0.05, z * 0.05)) * lisse(gorge(s), gorge(s) + 4.5, a);
  if (u > 0) h += (-11.5 * lisse(16, 70, u) + 0.4 - h) * rivage(s) * lisse(12, 28, u);
  const r = Math.hypot(u - OASIS.u, s - OASIS.s), f = 1 - lisse(20, 36, r); if (f > 0) h += (0.42 + (r < 12.5 ? -1.2 * (1 - (r / 12.5) ** 2) : (r - 12.5) * 0.035) - h) * f;
  // la montagne, fendue par un défilé qui mène au puits
  const m = lisse(BOUCHE - 45, BOUCHE + 115, s) * (92 + 16 * bruit(x * 0.03, z * 0.03)) * Math.exp(-((u / 175) ** 2)); if (m > 0) { const fond = s < BOUCHE + 1 ? lisse(5, 15, a) : 1; h = h * (1 - lisse(BOUCHE - 40, BOUCHE - 8, s)) + m * fond; }
  return h;
}

// Le sol affiché et le sol sous les pieds sont la même grille : rien ne flotte, rien ne s'enfonce.
export const RANGS = 744, COLS = 118; const S0 = -170, PAS = 3, DEMI = 340, EXP = 1.75;
export const RANG_BOUCHE = (BOUCHE - S0) / PAS;
export const rangS = (i: number) => S0 + i * PAS, colU = (j: number) => { const c = (j / COLS) * 2 - 1; return Math.sign(c) * Math.abs(c) ** EXP * DEMI; };
let grille: Float32Array | null = null; const axes = new Float32Array(RANGS + 1);
export function relief() { if (!grille) { grille = new Float32Array((RANGS + 1) * (COLS + 1)); for (let i = 0; i <= RANGS; i++) { axes[i] = axe(rangS(i)); for (let j = 0; j <= COLS; j++) grille[i * (COLS + 1) + j] = brut(rangS(i), colU(j)); } } return grille; }
export function dune(x: number, z: number) {
  const g = relief(); if (Z0 - z > BOUCHE && Math.abs(x - axes[RANG_BOUCHE]) < 2.6 && Z0 - z < BOUCHE + 36) return g[RANG_BOUCHE * (COLS + 1) + COLS / 2]; // dans la galerie
  const f = Math.min(RANGS - 0.001, Math.max(0, (Z0 - z - S0) / PAS)), i = Math.floor(f), v = f - i, ax = axes[i] * (1 - v) + axes[i + 1] * v, u = Math.max(-DEMI + 0.01, Math.min(DEMI - 0.01, x - ax));
  const c = ((Math.sign(u) * (Math.abs(u) / DEMI) ** (1 / EXP) + 1) / 2) * COLS, j = Math.min(COLS - 1, Math.floor(c)), k = (u - colU(j)) / (colU(j + 1) - colU(j)), n = COLS + 1, A = g[i * n + j], B = g[i * n + j + 1], C = g[(i + 1) * n + j], E = g[(i + 1) * n + j + 1];
  return k + v < 1 ? A + (B - A) * k + (C - A) * v : E + (C - E) * (1 - k) + (B - E) * (1 - v);
}
export const dansOasis = (x: number, z: number) => Math.hypot(x - axe(OASIS.s) - OASIS.u, Z0 - z - OASIS.s) < OASIS.r - 0.6;
/** Ramène un point dans le passage. Renvoie l'écart corrigé. */
export function contenir(p: { x: number; z: number }) { if (enMine(p.z)) return contenirMine(p); if (enMer(p.z)) return contenirMer(p); if (enRuines(p.z)) return contenirRuines(p); if (enCieux(p.z)) return contenirCieux(p); const s = Z0 - p.z, c = axe(s), u = p.x - c, l = bord(s, u < 0 ? -1 : 1); if (Math.abs(u) <= l) return 0; p.x = c + Math.sign(u) * l; return Math.abs(u) - l; }
