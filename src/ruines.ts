// Le tracé de l'arc IV : une ville à demi tombée. Le passage est une suite de pièces rectangulaires qui se touchent.
// `n` : mètres vers le nord depuis le quai ; `x` : écart. `s` : mètres parcourus le long du chemin.
const lisse = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hz = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hz(i, j) * (1 - a) + hz(i + 1, j) * a) * (1 - b) + (hz(i, j + 1) * (1 - a) + hz(i + 1, j + 1) * a) * b; };
export const N0 = 8000, enRuines = (z: number) => z > 5000 && z < 9500, avanceN = (z: number) => N0 - z;

/** Une pièce du passage. `y1` : l'autre bout, plus haut ou plus bas, le long de `axe`. `ext` : à ciel ouvert, sol défoncé. */
export interface Piece { nom: string; x0: number; x1: number; n0: number; n1: number; y: number; y1?: number; axe?: 'x' | 'n'; ext?: boolean }
const P = (nom: string, x0: number, x1: number, n0: number, n1: number, y = 0, o: Partial<Piece> = {}): Piece => ({ nom, x0, x1, n0, n1, y, ...o }), E = { ext: true };
export const PIECES: Piece[] = [
  P('avenue', -12, 12, -6, 343, 0, E), P('rueA', -12, 178, 321, 339, 0, E), P('rueB', 161, 179, 321, 482, 0, E),
  P('porte', 167, 173, 480, 487), P('hall', 160, 180, 486, 503), P('rampe1', 171, 177, 502, 526, 0, { y1: 7, axe: 'n' }), P('etageA', 162, 178, 525, 604, 7), P('etageB', 82, 178, 590, 604, 7), P('rampe2', 84, 90, 603, 631, 7, { y1: 14, axe: 'n' }), P('etageC', 80, 100, 630, 702, 14), P('rampe3', 86, 94, 701, 748, 14, { y1: 0, axe: 'n' }),
  P('place', 40, 140, 747, 857, 0, E), P('boulevard', 47, 73, 850, 1205, 0, E),
  P('porteG', 72, 84, 1187, 1193), P('galerie', 82, 214, 1183, 1197), P('boutique1', 108, 112, 1196, 1218), P('boutique2', 148, 152, 1162, 1184), P('boutique3', 188, 192, 1196, 1218), P('atrium', 213, 253, 1168, 1212), P('rampe4', 229, 237, 1211, 1261, 0, { y1: 16, axe: 'n' }),
  P('toit1', 215, 251, 1260, 1304, 16), P('passe1', 230.9, 233.7, 1303, 1325, 16), P('toit2', 205, 250, 1324, 1372, 16), P('passe2', 178, 206, 1345.6, 1348.4, 16), P('toit3', 138, 179, 1330, 1402, 16), P('rampe5', 150, 158, 1401, 1451, 16, { y1: 0, axe: 'n' }),
  P('cour', 140, 168, 1450, 1462, 0, E), P('couloir', 152, 156, 1461, 1551), P('carrefour', 118, 192, 1550, 1634, 0, E), P('percee', 142, 168, 1632, 1668, 0, E), P('arene', 70, 240, 1666, 1876, 0, E),
];
export const piece = (n: string) => PIECES.find((p) => p.nom === n)!;
/** Le chemin, d'un bout à l'autre. */
export const CHEMIN: [number, number][] = [[0, 0], [0, 60], [-5, 92], [4, 150], [-4, 214], [2, 290], [3, 329], [60, 331], [110, 328], [166, 331], [173, 352], [165, 372], [175, 394], [164, 424], [169, 440], [166.4, 455], [166.4, 466], [170, 473], [170, 494], [174, 503], [174, 527], [170, 536], [170, 597], [87, 597], [87, 632], [90, 640], [90, 750], [90, 768], [62, 850], [56, 910], [66, 985], [54, 1050], [62, 1120], [60, 1190], [214, 1190], [233, 1190], [233, 1262], [232.3, 1300], [232.3, 1326], [226, 1347], [160, 1347], [154, 1400], [154, 1552], [155, 1590], [155, 1634], [155, 1690], [155, 1770]];
const CUMUL = CHEMIN.reduce<number[]>((l, p, i) => { l.push(i ? l[i - 1] + Math.hypot(p[0] - CHEMIN[i - 1][0], p[1] - CHEMIN[i - 1][1]) : 0); return l; }, []);
export const LONGUEUR = CUMUL[CUMUL.length - 1];
/** Mètres parcourus, d'après la position. */
export function avanceR(x: number, z: number) { const n = N0 - z; let m = 1e9, r = 0; for (let i = 0; i < CHEMIN.length - 1; i++) { const [a, b] = CHEMIN[i], [c, d] = CHEMIN[i + 1], X = c - a, Y = d - b, L = X * X + Y * Y, k = Math.min(1, Math.max(0, ((x - a) * X + (n - b) * Y) / L)), e = (a + X * k - x) ** 2 + (b + Y * k - n) ** 2; if (e < m - 1e-6) { m = e; r = CUMUL[i] + k * Math.sqrt(L); } } return r; }
/** Position sur le chemin, et direction. */
export function lieuR(s: number) { let i = 0; while (i < CHEMIN.length - 2 && s > CUMUL[i + 1]) i++; const [a, b] = CHEMIN[i], [c, d] = CHEMIN[i + 1], L = CUMUL[i + 1] - CUMUL[i], k = Math.min(1, Math.max(0, (s - CUMUL[i]) / L)); return { x: a + (c - a) * k, n: b + (d - b) * k, z: N0 - b - (d - b) * k, dx: (c - a) / L, dn: (d - b) / L }; }
/** Le mètre du chemin le plus proche d'un point du plan. */
export const metre = (x: number, n: number) => avanceR(x, N0 - n);
/** Écart d'un point au chemin. */
export function ecart(x: number, n: number) { let m = 1e9; for (let i = 0; i < CHEMIN.length - 1; i++) { const [a, b] = CHEMIN[i], [c, d] = CHEMIN[i + 1], X = c - a, Y = d - b, k = Math.min(1, Math.max(0, ((x - a) * X + (n - b) * Y) / (X * X + Y * Y))); m = Math.min(m, Math.hypot(a + X * k - x, b + Y * k - n)); } return m; }

/** Trous de bombe : place, rayon, profondeur. */
export const CRATERES: [number, number, number, number][] = [[-3, 118, 6.5, 1.9], [7, 196, 4.5, 1.2], [-8, 262, 5, 1.5], [84, 334, 5.5, 1.6], [134, 326, 4, 1.1], [170, 408, 7.5, 2.4], [174, 372, 3.2, 0.9], [66, 790, 7, 2], [116, 822, 9, 2.6], [104, 770, 4, 1.2], [58, 892, 6, 1.9], [68, 948, 5, 1.6], [52, 1010, 8, 2.6], [66, 1086, 6, 2], [54, 1150, 4.5, 1.3], [138, 1578, 7, 2.2], [174, 1604, 6, 1.8], [150, 1620, 4, 1.1], [104, 1712, 9, 2.4], [206, 1736, 10, 2.8], [150, 1786, 12, 3], [96, 1816, 8, 2.2], [214, 1822, 8, 2.4], [168, 1840, 6, 1.6]];
/** Buttes de gravats sous les pieds. */
const BUTTES: [number, number, number, number][] = [[8, 60, 7, 0.9], [-10, 160, 8, 1.4], [10, 238, 8, 1.3], [40, 324, 6, 0.9], [112, 338, 6, 0.8], [164, 436, 6, 1], [50, 812, 7, 1.2], [132, 770, 9, 1.6], [70, 918, 7, 1.2], [49, 960, 6, 1.1], [71, 1040, 7, 1.3], [48, 1100, 7, 1.2], [126, 1600, 7, 1.1], [184, 1570, 7, 1.2], [90, 1760, 12, 1.9], [222, 1780, 12, 2], [130, 1860, 14, 2.2], [190, 1866, 12, 2]];

/** Le géant abattu : son corps devient une colline. Chaque os : bout, bout, rayons, en (x, n, y). */
export const CORPS = { on: false, os: [] as { a: [number, number, number]; b: [number, number, number]; r: number; R: number }[] };
/** Hauteur du corps, et des gravats qui l'entourent. */
export function solCorps(x: number, n: number) {
  let h = 0; for (const { a, b, r, R } of CORPS.os) { const X = b[0] - a[0], Y = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * X + (n - a[1]) * Y) / (X * X + Y * Y || 1))), d = Math.hypot(a[0] + X * k - x, a[1] + Y * k - n), q = r + (R - r) * k, y = a[2] + (b[2] - a[2]) * k, bord = q * 0.8; h = Math.max(h, d < bord ? y + Math.sqrt(q * q - d * d) : y + q * 0.6 - (d - bord) * 0.95); }
  return h;
}
/** Les gravats soulevés par la chute, seuls : ce qu'on voit autour du corps. */
export function solGravats(x: number, n: number) { let h = -9; for (const { a, b, r, R } of CORPS.os) { const X = b[0] - a[0], Y = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * X + (n - a[1]) * Y) / (X * X + Y * Y || 1))), d = Math.hypot(a[0] + X * k - x, a[1] + Y * k - n), q = r + (R - r) * k; h = Math.max(h, a[2] + (b[2] - a[2]) * k + q * 0.6 - Math.max(0, d - q * 0.8) * 0.95); } return h; }
const sommet = (x: number, n: number) => { let h = 0.1 * bruit(x * 0.35, n * 0.35) + 0.16 * bruit(x * 0.11, n * 0.11) - 0.1; for (const [a, b, r, H] of BUTTES) { const d = Math.hypot(x - a, n - b) / r; if (d < 1) h += H * (1 - d * d) ** 1.4 * (0.75 + 0.5 * bruit(x * 0.6, n * 0.6)); } for (const [a, b, r, p] of CRATERES) { const d = Math.hypot(x - a, n - b) / r; if (d < 1.5) h += d < 1 ? -p * (1 - d * d) + 0.3 * lisse(0.6, 1, d) : 0.3 * (1 - lisse(1, 1.5, d)); } return h; };
/** Le bord des murs est plat : rien ne flotte aux portes. */
const plat = (x: number, n: number) => { let k = 1; for (const p of PIECES) if (!p.ext && Math.abs(p.y) + Math.abs(p.y1 ?? 0) < 30) { const dx = Math.max(p.x0 - x, 0, x - p.x1), dn = Math.max(p.n0 - n, 0, n - p.n1); k = Math.min(k, lisse(0, 3, Math.hypot(dx, dn))); } return k; };
/** Le terrain nu, dehors. */
export const terrain = (x: number, n: number) => sommet(x, n) * plat(x, n);
const dans = (p: Piece, x: number, n: number, m = 0) => x >= p.x0 - m && x <= p.x1 + m && n >= p.n0 - m && n <= p.n1 + m;
const niveau = (p: Piece, x: number, n: number) => { if (p.ext) return terrain(x, n); if (p.y1 === undefined) return p.y; const k = p.axe === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (n - p.n0 - 1) / (p.n1 - p.n0 - 2); return p.y + (p.y1 - p.y) * Math.min(1, Math.max(0, k)); };
let derniere: Piece = PIECES[0];
export function pieceEn(x: number, z: number): Piece | null { const n = N0 - z; if (dans(derniere, x, n)) return derniere; for (const p of PIECES) if (dans(p, x, n)) return derniere = p; return null; }
export function solRuines(x: number, z: number) {
  const n = N0 - z; let h = -1e9; for (const p of PIECES) if (dans(p, x, n, 0.01)) h = Math.max(h, niveau(p, x, n)); if (h < -1e8) { let m = 1e9; for (const p of PIECES) { const dx = Math.max(p.x0 - x, 0, x - p.x1), dn = Math.max(p.n0 - n, 0, n - p.n1), d = dx * dx + dn * dn; if (d < m) { m = d; h = niveau(p, Math.min(p.x1, Math.max(p.x0, x)), Math.min(p.n1, Math.max(p.n0, n))); } } }
  return CORPS.on ? Math.max(h, solCorps(x, n)) : h;
}
/** Ramène un point dans le passage. Renvoie l'écart corrigé. */
export function contenirRuines(p: { x: number; z: number }) {
  const n = N0 - p.z; if (dans(derniere, p.x, n)) return 0; let m = 1e9, X = p.x, N = n; for (const q of PIECES) { const x = Math.min(q.x1, Math.max(q.x0, p.x)), k = Math.min(q.n1, Math.max(q.n0, n)), d = (x - p.x) ** 2 + (k - n) ** 2; if (d < m) { m = d; X = x; N = k; if (d === 0) { derniere = q; return 0; } } } p.x = X; p.z = N0 - N; return Math.sqrt(m);
}
/** Y a-t-il un toit au-dessus ? */
export const abrite = (x: number, z: number) => { const p = pieceEn(x, z); return !!p && !p.ext && !/^(toit|passe|rampe4|rampe5|rampe3|etageC)/.test(p.nom); };
