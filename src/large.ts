// Le tracé de l'arc III : une route sur l'eau. `s` : mètres ramés depuis la plage ; `u` : écart à la route.
const lisse = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const O0 = -7000, enMer = (z: number) => z < -6000, avanceO = (z: number) => O0 - z;
/** Les eaux, dans l'ordre. */
export const EAUX = { mirages: [180, 1480], fonds: [1480, 2760], flotte: [2760, 4420], sang: [4420, 5560] } as const, PORT = 5600;
/** La route : c'est elle que la petite soeur montre du doigt. */
export const axeO = (s: number) => (70 * Math.sin(s * 0.0021) + 24 * Math.sin(s * 0.0067 + 1)) * lisse(120, 420, s) * (1 - lisse(5250, 5540, s));
/** Force de la houle, selon l'endroit. */
export const force = (s: number) => 0.38 + 0.3 * lisse(150, 420, s) + 0.27 * lisse(1100, 1500, s) + 0.5 * lisse(1520, 1720, s) * (1 - lisse(2380, 2480, s)) - 0.75 * lisse(2430, 2500, s) * (1 - lisse(2600, 2690, s)) + 1.05 * lisse(4480, 4760, s) * (1 - lisse(5330, 5480, s)) - 0.6 * lisse(5380, 5540, s);
/** Hauteur de l'eau. La même formule est dans le nuanceur de la mer. */
export const houle = (x: number, z: number, t: number, a: number) => a * (Math.sin(x * 0.045 + t * 0.62) + 0.8 * Math.sin(z * 0.061 - t * 0.71 + x * 0.018) + 0.5 * Math.sin((x + z) * 0.11 + t * 1.13) + 0.34 * Math.sin(z * 0.17 - x * 0.07 + t * 1.75) + 0.16 * Math.sin(x * 0.29 + z * 0.13 + t * 2.4)) + lame(x, z);
/** Une lame de fond : un mur d'eau qui avance d'un bloc. Direction, position du front, hauteur. */
export const LAME = { dx: 0, dz: 1, p: 0, h: 0 };
const lame = (x: number, z: number) => { if (LAME.h <= 0) return 0; const q = x * LAME.dx + z * LAME.dz - LAME.p; return LAME.h * Math.exp(-(q * q) / (q > 0 ? 46 : 260)); };

/** Les deux navires où l'on monte : un plan en lettres, une case fait deux mètres. */
export interface Pont { nom: string; s: number; x: number; y: number; plan: string[] }
// # cloison   . intérieur   , pont   = bastingage   x tourelle   o caisse   b couchette   t table   p pilier   ~ eau du bassin
// Majuscules (dedans) et chiffres (dehors) : repères lus par arc3.ts.
export const PONTS: Pont[] = [
  { nom: 'cuirasse', s: 3440, x: 0, y: 11, plan: [
    '==============', '=,,,,,1,,,,,,=', '=,,o,,,,,,o,,=', '=,,,,,,,,,,,,=', '=,,,,xxxx,,,,=', '=,,,,xxxx,,,,=', '=,o,,xxxx,,,,=', '=,,,,,,,,,o,,=', '=,,,,,2,,,,,,=',
    '######.#######', '#..t...t..#..#', '#.....A...#o.#', '#..t...t.....#', '#.........#..#', '#..t...t..#.B#', '#.........####', '#####..#..#..#', '#.b.#..#..#b.#', '#...#..#.....#', '#b..#..#..#b.#', '#...#..#..####', '#b..#..#..#..#', '#..........o.#', '####D#####...#', '#..#..#..#..o#', '#..#..#E.#...#',
    '#..#..#...F..#', '#..#..#..#####', '#..#..#......#', '#..#..#.p..p.#', '#..#..#......#', '#..#..#..G...#', '#..#..#.p..p.#', '#..#..#......#', '#..#..###.####', '#..#..#......#', '#..#C.#..o...#', '#######......#', '#......#..o..#', '#.p..p.#.....#', '#......#..H..#', '#.p..p.......#', '#............#', '#######.######',
    '=,,,,,,3,,,,,=', '=,,o,,,,,,,,,=', '=,,,,xxxx,,,,=', '=,,,,xxxx,,,,=', '=,,,,xxxx,,o,=', '=,,,,,,,,,,,,=', '=,,,,,4,,,,,,=', '=,,,,,,,,,,,,=', '==============' ] },
  { nom: 'paquebot', s: 4240, x: -30, y: 14, plan: [
    '==============', '=,,,,,1,,,,,,=', '=,,t,,,,,t,,,=', '=,,,,,,,,,,,,=', '=,,,,,2,,,,,,=',
    '######.#######', '#............#', '#.p..A....p..#', '#............#', '#............#', '#.p.......p..#', '#.....B......#', '#............#', '#.p.......p..#', '#............#', '#............#', '#####..#######',
    '#..b#..#b...##', '#...#..#....##', '#b.....#b...##', '#...#.......##', '#####..#######', '#..b#..#b...##', '#......#....##', '#b..#.......##', '#...#..#b...##', '#####..#######', '#...........##', '#.C.........##',
    '#.~~~~~~~~..##', '#.~~~~~~~~.D##', '#.~~~~~~~~..##', '#.~~~~~~~~..##', '#...........##', '#.........E.##', '######..######', '#####...######', '#..........t##', '#.t...F.....##', '#...........##', '#######.######',
    '=,,,,,,3,,,,,=', '=,,o,,,,,,o,,=', '=,,,,,4,,,,,,=', '=,,,,,,,,,,,,=', '==============' ] },
];
export const CASE = 2;
/** Position, dans le monde, du milieu d'une case. */
export const caseDe = (p: Pont, l: number, c: number) => ({ x: p.x + (c - 6.5) * CASE, z: O0 - p.s + (p.plan.length / 2 - l - 0.5) * CASE * 1 });
export const repereDe = (p: Pont, m: string) => { for (let l = 0; l < p.plan.length; l++) { const c = p.plan[l].indexOf(m); if (c >= 0) return caseDe(p, l, c); } throw new Error('Repère ' + m + ' absent de ' + p.nom); };
/** Où pend l'échelle : au flanc droit, à la hauteur d'une rangée du pont. */
export const echelle = (p: Pont, l: number) => { const z = caseDe(p, l, 0).z, d = z - (O0 - p.s), t = Math.abs(d) / (p.nom === 'cuirasse' ? 118 : 125); return { x: p.x + 16.5 * (1 - t ** (d < 0 ? 2.2 : 3.4)) * 1.09 + 0.3, z }; };
export const signe = (p: Pont, x: number, z: number) => { const c = Math.floor((x - p.x) / CASE + 7), l = Math.floor(p.plan.length / 2 - (z - (O0 - p.s)) / CASE); return p.plan[l]?.[c] ?? ''; };
export const dedans = (k: string) => k !== '' && !'#,=x'.includes(k) && !/[0-9]/.test(k);
export const pontSous = (x: number, z: number) => PONTS.find((p) => Math.abs(x - p.x) < 14 && Math.abs(z - (O0 - p.s)) < p.plan.length);
/** Le sol, en mer : un pont s'il y en a un, sinon la surface. */
export const solMer = (x: number, z: number) => { const p = pontSous(x, z); return p ? p.y - (signe(p, x, z) === '~' ? 0.4 : 0) : 0; };
export function contenirMer(p: { x: number; z: number }) { const q = PONTS.find((o) => Math.abs(p.x - o.x) < 17 && Math.abs(p.z - (O0 - o.s)) < o.plan.length + 3); if (!q) return 0; const x = Math.max(q.x - 12.4, Math.min(q.x + 12.4, p.x)), h = q.plan.length - 1.6, z0 = O0 - q.s, z = Math.max(z0 - h, Math.min(z0 + h, p.z)), d = Math.hypot(p.x - x, p.z - z); p.x = x; p.z = z; return d; }
