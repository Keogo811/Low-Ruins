// Le tracé de la mine (arc II). `s` : mètres parcourus depuis la cage ; `u` : écart au milieu de la galerie.
// Tout est un seul long boyau, qui s'élargit en salles. PROFIL suffit à le redessiner.
const lisse = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hz = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hz(i, j) * (1 - a) + hz(i + 1, j) * a) * (1 - b) + (hz(i, j + 1) * (1 - a) + hz(i + 1, j + 1) * a) * b; };

/** La mine est très loin du reste, vers les z négatifs. */
export const M0 = -3000;
export const enMine = (z: number) => z < -2000 && z > -6000;
/** Les salles, dans l'ordre. */
export const ZONE = { gare: [0, 18], pendus: [74, 104], tailleurs: [152, 230], carriere: [234, 282], garde: [304, 318], cristaux: [330, 498], geode: [408, 444], caverne: [540, 812], dortoir: [878, 916], fosse: [968, 1010], vide: [1058, 1174], plage: [1226, 1370] } as const;
export const FIN_MINE = 1340;
/** [s, décalage x, demi-largeur, hauteur de voûte, altitude du sol] */
const PROFIL: [number, number, number, number, number][] = [
  [-6, 0, 5, 5.6, 0], [14, 0, 5, 5.6, 0], [21, 0, 2.3, 3.1, -0.2], [46, 8, 2.2, 3, -1.5], [66, 4, 2.2, 3, -2.6], [73, 4, 2.4, 3.2, -3], [79, 4, 8.5, 7, -3], [99, 4, 8.5, 7, -3], [106, 4, 2.2, 3, -3.2], [130, -8, 2.1, 2.8, -5], [150, -4, 2.2, 3, -6.5], [158, -4, 3.5, 4, -7],
  [190, 4, 3.4, 3.9, -8.4], [222, 10, 3.5, 4.2, -9.6], [230, 10, 3, 4, -10], [240, 10, 16, 14, -10.5], [274, 10, 16, 14, -10.5], [284, 10, 2.6, 3.4, -11], [300, 4, 2.3, 3.1, -13], [307, 4, 4.6, 4.4, -13.4], [315, 4, 4.6, 4.4, -13.4], [322, 4, 2.2, 3.2, -14],
  [334, 0, 3.6, 5, -15.4], [370, 14, 3.3, 5.5, -18], [400, -4, 3.6, 6, -20], [413, -4, 11, 11, -20.6], [438, -4, 11, 11, -20.6], [450, -4, 3.3, 5.2, -21], [480, 12, 3.2, 5, -23.4], [505, 0, 2.4, 3.2, -25.4], [532, 0, 2.4, 3.2, -26], [540, 0, 5, 5.4, -26],
  [562, 0, 46, 40, -26.5], [604, 0, 104, 88, -34], [752, 0, 104, 88, -34], [796, 0, 46, 40, -34], [810, 0, 4.2, 5.4, -34], [820, 0, 2.4, 3.2, -34.2], [850, -10, 2.6, 3.2, -34.7], [873, -6, 2.6, 3.2, -35], [881, -6, 9, 5, -35.1], [913, -6, 9, 5, -35.1], [921, -6, 2.6, 3.2, -35.3], [950, 8, 3, 3.6, -35.6], [964, 8, 3, 3.6, -35.7], [973, 8, 13, 10, -35.8], [1005, 8, 13, 10, -35.8], [1014, 4, 2.6, 3.2, -35.9], [1036, -6, 2.2, 3, -36], [1054, 0, 2.4, 3.2, -37], [1064, 0, 44, 30, -37], [1168, 0, 44, 30, -37], [1178, 0, 3, 3.6, -37], [1200, 0, 2.4, 3.2, -36.4], [1224, 0, 3.4, 4, -35.6], [1230, 0, 60, 40, -35.6], [1250, 0, 90, 40, -36.4], [1286, 0, 90, 40, -37.6], [1400, 0, 90, 40, -39],
];
const lire = (s: number, k: 1 | 2 | 3 | 4) => { let i = 0; while (i < PROFIL.length - 2 && s > PROFIL[i + 1][0]) i++; const a = PROFIL[i], b = PROFIL[i + 1]; return a[k] + (b[k] - a[k]) * lisse(a[0], b[0], s); };
export const axeM = (s: number) => lire(s, 1), large = (s: number) => lire(s, 2), voute = (s: number) => lire(s, 3), fond = (s: number) => lire(s, 4);
export const avanceM = (z: number) => M0 - z;
export const dansZone = (s: number, z: readonly [number, number]) => s > z[0] && s < z[1];

/** L'étang de la grande caverne. */
export const ETANG = { s: 622, u: 48, r: 17, y: -34.75 };
export const dansEtang = (x: number, z: number) => Math.hypot(x - axeM(ETANG.s) - ETANG.u, M0 - z - ETANG.s) < ETANG.r - 1.5;
/** Le rivage : à quelle avance commence la mer de sang. */
export const RIVE = 1291;
export function solMine(x: number, z: number) {
  const s = M0 - z, u = x - axeM(s), w = large(s), a = Math.abs(u); let h = fond(s);
  const c = lisse(548, 590, s) * (1 - lisse(778, 806, s)), v = lisse(1060, 1070, s) * (1 - lisse(1162, 1172, s)), p = lisse(1228, 1246, s);
  h += (0.09 * bruit(x * 0.9, z * 0.9) + 0.35 * lisse(w * 0.72, w, a)) * (1 - c) * (1 - v) * (1 - p);
  if (c > 0) { h += c * (3.4 * (bruit(x * 0.028, z * 0.028) - 0.4) * lisse(6, 26, a) + 9 * lisse(w * 0.72, w * 1.02, a) ** 1.5); const r = Math.hypot(u - ETANG.u, s - ETANG.s), f = 1 - lisse(ETANG.r, ETANG.r + 14, r); if (f > 0) h += (ETANG.y + 0.35 + (r < ETANG.r ? -1.5 * (1 - (r / ETANG.r) ** 2) : (r - ETANG.r) * 0.03) - h) * f; const g = 1 - lisse(24, 40, Math.hypot(u + 28, s - 700)); h += (-33.9 - h) * g; }
  if (p > 0) { const m = lisse(RIVE - 1, RIVE + 12, s); h += p * (0.5 * (bruit(x * 0.07, z * 0.07) - 0.5) * (1 - m) + 7 * lisse(34, 90, a) * (1 - lisse(RIVE - 14, RIVE + 20, s)) - 1.7 * m); }
  return h;
}
/** Demi-largeur où l'on peut marcher. */
export const limite = (s: number) => { const w = large(s); return w - (w < 6 ? 0.5 : w < 20 ? 0.9 : dansZone(s, ZONE.plage) ? 52 : 5); };
/** Garde un point dans la galerie. Renvoie de combien il dépassait. */
export function contenirMine(p: { x: number; z: number }) { const s0 = M0 - p.z, s = Math.max(0.8, Math.min(FIN_MINE, s0)); if (s !== s0) p.z = M0 - s; const c = axeM(s), u = p.x - c, l = Math.max(0.6, limite(s)); if (Math.abs(u) <= l) return s === s0 ? 0 : 0.5; p.x = c + Math.sign(u) * l; return Math.abs(u) - l; }
export const caillou = bruit;
