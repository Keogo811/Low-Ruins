// Fabrique de sons : chaque bruit est calculé échantillon par échantillon,
// en imitant ce qui le produit (onde de choc, métal qui vibre, cordes vocales).
export const SR = 44100;
export type Onde = Float32Array[]; // une voie, ou deux

const passeBas = (f: number) => 1 - Math.exp((-2 * Math.PI * Math.min(f, SR * 0.45)) / SR);
function des(g: number) { return () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function normer(o: Onde, crete = 0.97) { let m = 1e-6; for (const v of o) for (const x of v) m = Math.max(m, Math.abs(x)); for (const v of o) for (let i = 0; i < v.length; i++) v[i] *= crete / m; return o; }

// ------------------------------------------------------------------ Armes
export interface Tir {
  /** Durée de la surpression, en ms : court = sec, long = canon. */
  choc: number; crack: number; corps: number; hf: number; basse: number; f0: number; tau: number;
  queue: number; traine: number; sature: number; mec: [number, number, number][];
}
export function coupDeFeu(p: Tir, graine: number): Onde {
  const r = des(graine), b = () => r() * 2 - 1, n = Math.floor(SR * 0.4), sec = new Float32Array(n);
  let l1 = 0, l2 = 0, hp = 0, ph = 0; const T = (p.choc / 1000) * (0.92 + r() * 0.16), f0 = p.f0 * (0.94 + r() * 0.12);
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / T;
    // onde de Friedlander : montée instantanée, puis dépression
    const souffle = u < 6 ? (1 - u) * Math.exp(-1.15 * u) * 1.7 : 0;
    const w = b(), fc = p.hf * Math.exp(-t / (p.tau * 1.3)) + 420, a = passeBas(fc); l1 += a * (w - l1); l2 += a * (l1 - l2); hp += 0.35 * (w - hp);
    const env = Math.exp(-t / p.tau) + 0.3 * Math.exp(-t / (p.tau * 4.5)), claque = (w - hp) * Math.exp(-t / 0.0016) * p.crack + (r() < 0.05 * Math.exp(-t / 0.02) ? b() * 0.9 : 0);
    ph += (2 * Math.PI * (f0 * (0.42 + 0.58 * Math.exp(-t / 0.035)))) / SR; const grave = Math.sin(ph) * Math.exp(-t / (p.tau * 3.2)) * p.basse;
    sec[i] = Math.tanh((souffle + claque + l2 * env * p.corps * 3.4 + grave) * p.sature);
  }
  for (const [t0, f, g] of p.mec) metal(sec, t0, [f, f * 1.47, f * 2.09, f * 2.83], 0.016, g, r);
  const N = Math.floor(SR * p.traine), G = new Float32Array(N), D = new Float32Array(N); for (let i = 0; i < n; i++) { G[i] += sec[i]; D[i] += sec[i]; }
  // premières réflexions : le sol, puis les façades, chacune plus sourde que la précédente
  for (let k = 0; k < 13; k++) { const tau = k === 0 ? 0.0045 : 0.02 * 1.42 ** k * (0.75 + r() * 0.5), d = Math.floor(tau * SR), g = (k === 0 ? 0.35 : 0.4 / (1 + tau * 9)) * p.queue, pan = r(), a = passeBas(5200 / (1 + tau * 9)); let y = 0, z = 0; for (let i = 0; i < n && i + d < N; i++) { y += a * (sec[i] - y); z += a * (y - z); G[i + d] += z * g * (1.3 - pan); D[i + d] += z * g * (0.3 + pan); } }
  // grondement diffus qui roule au loin
  for (const v of [G, D]) { let y = 0, z = 0, m = 0, mc = 0; for (let i = 0; i < N; i++) { const t = i / SR; if (i % 1800 === 0) mc = 0.55 + r() * 0.9; m += 0.0007 * (mc - m); const a = passeBas(2300 * Math.exp(-t * 2.4) + 150); y += a * (b() - y); z += a * (y - z); v[i] += z * 2.1 * p.queue * m * (1 - Math.exp(-t / 0.05)) * Math.exp(-t / (p.traine * 0.23)); } }
  return normer([G, D]);
}

/** Choc métallique : modes inharmoniques amortis, ajoutés dans `o` à l'instant `t0`. */
export function metal(o: Float32Array, t0: number, modes: number[], amorti: number, gain: number, r: () => number) {
  const d = Math.floor(t0 * SR), n = Math.min(o.length - d, Math.floor(SR * amorti * 7)), ph = modes.map(() => r() * 6.28), k = modes.map((f) => (2 * Math.PI * f * (0.985 + r() * 0.03)) / SR);
  for (let i = 0; i < n; i++) { const t = i / SR; let s = (r() * 2 - 1) * Math.exp(-t / 0.0012) * 0.9; for (let m = 0; m < modes.length; m++) s += Math.sin(k[m] * i + ph[m]) * Math.exp((-t * (1 + m * 0.55)) / amorti) / (1 + m * 0.6); if (d + i >= 0) o[d + i] += s * gain * 0.4; }
}
/** Frottement : bruit filtré, entre deux instants. */
function frotte(o: Float32Array, t0: number, d: number, f: number, gain: number, r: () => number) { let a = 0, b = 0; const k = passeBas(f), h = passeBas(f * 0.35), i0 = Math.floor(t0 * SR), n = Math.floor(d * SR); for (let i = 0; i < n && i0 + i < o.length; i++) { const w = r() * 2 - 1; a += k * (w - a); b += h * (a - b); o[i0 + i] += (a - b) * Math.sin((Math.PI * i) / n) ** 0.7 * gain * (0.7 + 0.3 * Math.sin(i * 0.02 + r() * 0.4)); } }

const ACIER = [1450, 2380, 3720, 5150], TOLE = [620, 1130, 1890, 3050, 4400], FIN = [3100, 4650, 6900, 9200];
type Piece = (o: Float32Array, r: () => number) => void;
/** Gestes mécaniques. Chacun a une durée et une suite de chocs. */
export const GESTES: Record<string, [number, Piece]> = {
  tissu: [0.35, (o, r) => { frotte(o, 0, 0.3, 2600, 0.35, r); frotte(o, 0.08, 0.2, 900, 0.3, r); }],
  tire: [0.35, (o, r) => { frotte(o, 0, 0.09, 5200, 0.5, r); metal(o, 0.085, ACIER, 0.02, 1, r); metal(o, 0.1, TOLE, 0.03, 0.4, r); }],
  lache: [0.4, (o, r) => { frotte(o, 0, 0.03, 6000, 0.6, r); metal(o, 0.03, ACIER, 0.022, 1.5, r); metal(o, 0.034, TOLE, 0.045, 0.9, r); metal(o, 0.06, FIN, 0.012, 0.3, r); }],
  lame: [0.3, (o, r) => { metal(o, 0, FIN, 0.018, 0.7, r); metal(o, 0.045, ACIER, 0.012, 0.6, r); }],
  pousse: [0.55, (o, r) => { for (let i = 0; i < 10; i++) { metal(o, 0.02 + i * 0.036 + r() * 0.008, [2100 + i * 60, 3300, 5200], 0.007, 0.55 + r() * 0.3, r); } frotte(o, 0, 0.42, 4200, 0.5, r); metal(o, 0.44, TOLE, 0.02, 0.8, r); }],
  culasse: [0.4, (o, r) => { metal(o, 0, FIN, 0.01, 0.4, r); metal(o, 0.03, ACIER, 0.026, 1.6, r); metal(o, 0.036, TOLE, 0.04, 1, r); }],
  // enrayage : la culasse bute, la cartouche se tord, tout résonne et s'arrête net
  enraye: [1.1, (o, r) => { metal(o, 0, ACIER, 0.016, 1, r); metal(o, 0.028, [410, 687, 1213, 1960, 2875], 0.13, 2.4, r); metal(o, 0.052, [530, 905, 1530, 2210], 0.09, 1.7, r); frotte(o, 0.05, 0.16, 3600, 1.1, r); metal(o, 0.21, FIN, 0.05, 0.8, r); metal(o, 0.34, [2730, 4120, 5830], 0.16, 0.35, r); }],
  sec: [0.25, (o, r) => { metal(o, 0, ACIER, 0.009, 0.8, r); metal(o, 0.012, FIN, 0.008, 0.6, r); }],
  tape: [0.3, (o, r) => { frotte(o, 0, 0.05, 700, 1.6, r); metal(o, 0.004, TOLE, 0.02, 0.9, r); }],
  chargeurOut: [0.4, (o, r) => { metal(o, 0, ACIER, 0.01, 0.8, r); frotte(o, 0.02, 0.17, 2600, 0.7, r); metal(o, 0.17, TOLE, 0.025, 0.5, r); }],
  chargeurIn: [0.45, (o, r) => { frotte(o, 0, 0.13, 2400, 0.7, r); metal(o, 0.13, TOLE, 0.035, 1.5, r); metal(o, 0.145, ACIER, 0.015, 1.2, r); }],
  chute: [0.8, (o, r) => { metal(o, 0.1, TOLE, 0.05, 1.3, r); metal(o, 0.29, TOLE, 0.04, 0.7, r); metal(o, 0.42, ACIER, 0.02, 0.4, r); }],
  pompe1: [0.35, (o, r) => { frotte(o, 0, 0.1, 3000, 0.9, r); metal(o, 0.1, [780, 1390, 2250, 3600], 0.03, 1.9, r); }],
  pompe2: [0.35, (o, r) => { frotte(o, 0, 0.08, 3600, 0.9, r); metal(o, 0.08, [980, 1720, 2800, 4300], 0.028, 2.1, r); }],
  cartouche: [0.35, (o, r) => { frotte(o, 0, 0.09, 1500, 0.7, r); metal(o, 0.1, ACIER, 0.012, 0.9, r); metal(o, 0.125, [900, 1650], 0.02, 0.7, r); }],
  verrou1: [0.5, (o, r) => { metal(o, 0, ACIER, 0.02, 1.2, r); frotte(o, 0.05, 0.17, 3300, 0.9, r); metal(o, 0.22, TOLE, 0.03, 1.2, r); }],
  verrou2: [0.5, (o, r) => { frotte(o, 0, 0.15, 3600, 0.8, r); metal(o, 0.15, TOLE, 0.03, 1.4, r); metal(o, 0.25, ACIER, 0.024, 1.4, r); }],
  capot: [0.5, (o, r) => { metal(o, 0, ACIER, 0.014, 0.9, r); metal(o, 0.05, [340, 610, 1040, 1720], 0.07, 2, r); }],
  bande: [0.8, (o, r) => { for (let i = 0; i < 17; i++) metal(o, r() * 0.6, FIN, 0.012, 0.35 + r() * 0.35, r); frotte(o, 0, 0.6, 2800, 0.5, r); }],
  gaz: [1.4, (o, r) => { frotte(o, 0, 1.3, 7800, 1.1, r); metal(o, 0, ACIER, 0.02, 1, r); }],
  visse: [0.6, (o, r) => { for (let i = 0; i < 5; i++) { frotte(o, i * 0.1, 0.08, 4200, 0.6, r); metal(o, i * 0.1 + 0.07, ACIER, 0.006, 0.4, r); } }],
  douille: [0.6, (o, r) => { const m = [4350, 6720, 8900, 11800]; metal(o, 0, m, 0.055, 1, r); metal(o, 0.13 + r() * 0.04, m, 0.045, 0.5, r); metal(o, 0.22 + r() * 0.04, m, 0.03, 0.25, r); }],
  etui: [0.5, (o, r) => { frotte(o, 0, 0.04, 1300, 1, r); metal(o, 0, [1900, 2700], 0.012, 0.7, r); frotte(o, 0.15, 0.03, 1100, 0.5, r); }],
  // corps à corps : air fendu, impact mou, os
  fend: [0.4, (o, r) => { frotte(o, 0, 0.26, 1500, 1.5, r); frotte(o, 0.05, 0.16, 3800, 0.6, r); }],
  choc: [0.7, (o, r) => { let p = 0; for (let i = 0; i < SR * 0.3; i++) { const t = i / SR; p += (6.283 * (46 + 95 * Math.exp(-t / 0.018))) / SR; o[i] += Math.sin(p) * Math.exp(-t / 0.06) * 2; } frotte(o, 0, 0.07, 1300, 3.2, r); for (let i = 0; i < 5; i++) frotte(o, 0.012 + r() * 0.07, 0.008, 5200, 2.4, r); frotte(o, 0.09, 0.3, 700, 0.8, r); }],
};
export function geste(nom: string, graine: number): Onde { const [d, f] = GESTES[nom], o = new Float32Array(Math.floor(SR * d)), r = des(graine); f(o, r); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.2) * Math.min(1, (o.length - i) / 400); return normer([o], 0.9); }

/** Pas dans les gravats : une poignée de petits chocs, pas un seul bruit. */
export function pas(graine: number, lourd: number): Onde {
  const r = des(graine), o = new Float32Array(Math.floor(SR * 0.42)); let p = 0;
  for (let i = 0; i < SR * 0.09; i++) { const t = i / SR; p += (6.283 * (52 + 60 * Math.exp(-t / 0.01))) / SR; o[i] += Math.sin(p) * Math.exp(-t / 0.022) * lourd; }
  const grains = 26 + Math.floor(r() * 22); for (let k = 0; k < grains; k++) { const t0 = (k < grains * 0.6 ? r() * 0.055 : 0.1 + r() * 0.13), f = 900 + r() * 4200, g = (0.2 + r() * 0.8) * (t0 > 0.09 ? 0.4 : 1); frotte(o, t0, 0.003 + r() * 0.012, f, g, r); }
  return normer([o], 0.85);
}
/** Vertèbres : claquements secs et humides. */
export function os(graine: number): Onde { const r = des(graine), o = new Float32Array(Math.floor(SR * 0.9)), n = 3 + Math.floor(r() * 7); let t = 0; for (let i = 0; i < n; i++) { frotte(o, t, 0.004, 5200, 3.2, r); metal(o, t, [820 + r() * 500, 1530 + r() * 700], 0.006, 1.5, r); frotte(o, t + 0.003, 0.03, 480, 1.7, r); t += 0.02 + r() ** 2 * 0.16; } return normer([o], 0.92); }

// ------------------------------------------------------------------ Voix
export interface Voix {
  d: number; f0: (t: number) => number; form: (t: number) => number[]; env: (t: number) => number;
  /** Part d'air, 0 à 1. */ air: (t: number) => number; rugueux?: number; tremble?: number; graine: number; largeur?: number;
}
/** Conduit vocal : impulsions des cordes vocales, plus du souffle, dans quatre résonances mobiles. */
export function voix(v: Voix): Onde {
  const r = des(v.graine), N = Math.floor(SR * v.d), o = new Float32Array(N), y1 = [0, 0, 0, 0], y2 = [0, 0, 0, 0], a1 = [0, 0, 0, 0], a2 = [0, 0, 0, 0], b0 = [0, 0, 0, 0], G = [1, 0.75, 0.42, 0.26];
  let ph = 0, gp = 0, jit = 0, sh = 1, f0 = 200, e = 0, air = 0, pr = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (i % 48 === 0) { f0 = v.f0(t); e = v.env(t); air = v.air(t); v.form(t).forEach((f, k) => { const bw = (60 + f * 0.045) * (v.largeur ?? 1), R = Math.exp((-Math.PI * bw) / SR), w = (2 * Math.PI * f) / SR; a1[k] = 2 * R * Math.cos(w); a2[k] = -R * R; b0[k] = (1 - R * R) * Math.sin(w); }); }
    ph += (f0 * (1 + jit)) / SR; if (ph >= 1) { ph -= 1; jit = (r() - 0.5) * 2 * (v.tremble ?? 0.02); sh = 1 - r() * (v.tremble ?? 0.02) * 3; }
    const g = ph < 0.42 ? 0.5 * (1 - Math.cos((Math.PI * ph) / 0.42)) : ph < 0.58 ? Math.cos(((Math.PI / 2) * (ph - 0.42)) / 0.16) : 0, dg = (g - gp) * (SR / f0) * 0.09; gp = g;
    pr += (6.283 * (68 + 22 * Math.sin(t * 9))) / SR; const ru = 1 - (v.rugueux ?? 0) * (0.5 + 0.5 * Math.sin(pr)) ** 1.6;
    const s = (dg * sh * (1 - air) + (r() * 2 - 1) * air * (0.35 + g * 0.65) * 0.55) * ru * e; let q = 0;
    for (let k = 0; k < 4; k++) { const y = b0[k] * s + a1[k] * y1[k] + a2[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; q += y * G[k]; } o[i] = q;
  }
  return normer([o], 0.9);
}
const mel = (l: number[][], u: number) => { const x = Math.max(0, Math.min(l.length - 1.001, u * (l.length - 1))), i = Math.floor(x), f = x - i; return l[i].map((a, k) => a + (l[i + 1][k] - a) * f); };
// voyelles d'un conduit vocal d'enfant
const A = [1030, 1560, 3300, 4600], I = [400, 3250, 3850, 5200], OU = [450, 1050, 3150, 4500], E = [640, 2720, 3550, 4900], U = [420, 2350, 3200, 4700];

export const CRIS: Record<string, (g: number) => Onde> = {
  /** Rire d'enfant, trop régulier pour être joyeux. */
  rire: (g) => { const r = des(g), n = 6 + Math.floor(r() * 4), p = 0.165 + r() * 0.03, h = 400 + r() * 90; return voix({ d: n * p + 0.35, graine: g, tremble: 0.018, f0: (t) => { const k = Math.floor(t / p), u = (t % p) / p; return h * (1.24 - k * 0.055) * (1.12 - u * 0.3); }, form: (t) => mel([I, E, A], ((t % p) / p) * 0.6 + (t / (n * p)) * 0.4), env: (t) => { const k = Math.floor(t / p), u = (t % p) / p; return k >= n ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, u / 0.62))) * (1 - k / (n + 3)); }, air: (t) => (t % p) / p < 0.14 ? 0.9 : 0.16 }); },
  /** Sanglots lointains. */
  pleurs: (g) => { const r = des(g), h = 350 + r() * 60; return voix({ d: 3, graine: g, tremble: 0.035, f0: (t) => h * (1.18 - 0.09 * t) * (1 + 0.035 * Math.sin(t * 34)) * (t % 0.95 < 0.14 ? 1.25 : 1), form: (t) => mel([A, E, A, OU], t / 3), env: (t) => { const u = t % 0.95; return (u < 0.1 ? u * 6 : u < 0.62 ? 1 - (u - 0.1) * 0.6 : Math.max(0, 0.68 - (u - 0.62) * 3)) * (0.7 + 0.3 * Math.sin(t * 25)) * Math.min(1, (3 - t) * 2); }, air: (t) => (t % 0.95 < 0.1 ? 0.85 : 0.24) }); },
  /** « Où es-tu ? », dit par une bouche qui apprend à parler. */
  ouEsTu: (g) => { const r = des(g), h = 330 + r() * 60; return voix({ d: 1.5, graine: g, tremble: 0.02, f0: (t) => h * (t < 0.42 ? 1 : t < 0.78 ? 1.12 : 1.05 + (t - 0.86) * 0.75), form: (t) => t < 0.36 ? OU : t < 0.48 ? mel([OU, E], (t - 0.36) / 0.12) : t < 0.8 ? E : U, env: (t) => t < 0.05 ? t * 20 : t < 0.74 ? 1 : t < 0.83 ? 0 : t < 0.88 ? 1.5 : Math.max(0, 1 - (t - 0.95) * 2), air: (t) => t > 0.82 && t < 0.89 ? 1 : 0.2 }); },
  souffleOuEsTu: (g) => voix({ d: 1.6, graine: g, f0: () => 200, form: (t) => t < 0.4 ? OU : t < 0.85 ? E : U, env: (t) => t < 0.08 ? t * 12 : t < 0.78 ? 1 : t < 0.87 ? 0 : t < 0.92 ? 1.6 : Math.max(0, 1 - (t - 1) * 1.8), air: () => 1, largeur: 1.5 }),
  /** Chantonnement faux. */
  chant: (g) => { const r = des(g), m = [76, 74, 71, 74, 76, 81, 79.3, 71.4].map((x) => 440 * 2 ** ((x - 74) / 12) * 0.9); return voix({ d: 5.2, graine: g, tremble: 0.012, f0: (t) => { const k = Math.min(7, Math.floor(t / 0.62)); return m[k] * (1 + 0.012 * Math.sin(t * 33)) * (1 - 0.05 * Math.exp(-(t % 0.62) * 22)) * (1 + r() * 0.002); }, form: (t) => mel([OU, A, A, OU], (t % 0.62) / 0.62), env: (t) => t > 4.96 ? 0 : Math.min(1, (t % 0.62) * 14) * Math.min(1, (0.62 - (t % 0.62)) * 9), air: () => 0.3 }); },
  /** Cri suraigu et râpeux : la rugosité entre 60 et 100 Hz est ce que l'oreille supporte le moins. */
  cri: (g) => { const r = des(g), h = 1050 + r() * 350, d = 1.15 + r() * 0.4; const a = voix({ d, graine: g, tremble: 0.06, rugueux: 0.85, f0: (t) => h * (0.55 + 1.1 * Math.min(1, t / 0.09)) * (1 - 0.32 * (t / d) ** 2) * (1 + 0.05 * Math.sin(t * 51)), form: () => [1450, 2900, 4100, 6200], env: (t) => Math.min(1, t * 45) * Math.max(0, 1 - (t / d) ** 3), air: () => 0.26, largeur: 2 })[0], b = voix({ d, graine: g + 9, tremble: 0.12, rugueux: 0.95, f0: (t) => h * 0.483 * (1.1 - 0.3 * (t / d)), form: () => [1050, 1900, 3300, 5000], env: (t) => Math.min(1, t * 30) * Math.max(0, 1 - (t / d) ** 2), air: () => 0.4, largeur: 2.4 })[0]; for (let i = 0; i < a.length; i++) a[i] = Math.tanh((a[i] + b[i] * 0.7) * 2.1); return normer([a]); },
  /** Râle de gorge : les cordes vocales claquent une à une. */
  gorge: (g) => { const r = des(g), h = 26 + r() * 12, d = 1.7 + r() * 0.9; return voix({ d, graine: g, tremble: 0.42, f0: (t) => h * (1.5 - 0.55 * (t / d)), form: (t) => mel([[620, 1150, 2500, 3500], [760, 1300, 2600, 3700], [500, 1000, 2400, 3400]], t / d), env: (t) => Math.min(1, t * 5) * Math.min(1, (d - t) * 2.4), air: () => 0.07, largeur: 0.8 }); },
  /** Inspiration à l'envers, comme une bande rembobinée. */
  aspire: (g) => { const o = CRIS.cri(g + 40)[0].slice().reverse(); let y = 0; for (let i = 0; i < o.length; i++) { y += 0.3 * (o[i] - y); o[i] = y * (i / o.length) ** 2.4; } return normer([o], 0.85); },
  /** Métal frotté à l'archet : jamais juste, jamais stable. */
  archet: (g) => { const r = des(g), N = SR * 4, o = new Float32Array(N), m = Array.from({ length: 9 }, () => ({ f: 640 + r() ** 1.4 * 3900, p: 0, v: 0.2 + r() * 0.9, d: r() * 6, a: 0.3 + r() * 0.7 })); let n1 = 0; for (let i = 0; i < N; i++) { const t = i / SR; let s = 0; for (const q of m) { q.p += (6.283 * q.f * (1 + 0.028 * Math.sin(t * q.v * 2 + q.d) + 0.05 * (t / 4) ** 2)) / SR; s += Math.sin(q.p) * q.a * Math.max(0, Math.sin(t * q.v * 1.6 + q.d)) ** 2; } n1 += 0.2 * (r() * 2 - 1 - n1); o[i] = s * (0.75 + n1 * 1.5) * Math.sin((Math.PI * t) / 4) ** 1.3; } return normer([o], 0.8); },
  /** Dents qui claquent. */
  dents: (g) => { const r = des(g), o = new Float32Array(SR * 1.3); let t = 0; while (t < 1.15) { metal(o, t, [2300 + r() * 600, 3900 + r() * 500], 0.0035, 0.5 + r() * 0.6, r); t += 0.035 + r() ** 3 * 0.25; } return normer([o], 0.8); },
};

/** Bruit de gorge et d'air dans un conduit : `f` donne les résonances, `env` le débit. */
function air(g: number, d: number, f: (t: number) => number[], env: (t: number) => number, serre = 1): Onde {
  const r = des(g), N = Math.floor(SR * d), o = new Float32Array(N), y1 = [0, 0, 0, 0], y2 = [0, 0, 0, 0], a1 = [0, 0, 0, 0], a2 = [0, 0, 0, 0], b0 = [0, 0, 0, 0], G = [1, 0.62, 0.3, 0.16]; let e = 0, m = 0, c = 1, p = 0, l = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR; if (i % 64 === 0) { e = Math.max(0, env(t)); f(t).forEach((h, k) => { const R = Math.exp((-Math.PI * (140 + h * 0.16) * serre) / SR), w = (2 * Math.PI * h) / SR; a1[k] = 2 * R * Math.cos(w); a2[k] = -R * R; b0[k] = (1 - R) * 1.6; }); } if (i % 700 === 0) c = 0.72 + r() * 0.5;
    m += 0.002 * (c - m); const w = r() * 2 - 1; p += 0.12 * (w - p); l += e * 0.02 - l * 0.02; const s = (p * 1.5 + w * 0.3) * l * m; let q = 0; for (let k = 0; k < 4; k++) { const y = b0[k] * s + a1[k] * y1[k] + a2[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; q += y * G[k]; } o[i] = q;
  }
  return normer([o], 0.9);
}
const meler = (...l: [number, number, Onde][]): Onde => { const n = Math.max(...l.map(([t, , o]) => Math.floor(t * SR) + o[0].length)), s = new Float32Array(n); for (const [t, g, o] of l) { const d = Math.floor(t * SR); for (let i = 0; i < o[0].length; i++) s[d + i] += o[0][i] * g; } return normer([s], 0.9); };

/** Respiration du soldat. Chaque allure a son conduit : le nez au calme, la bouche ouverte en course, la gorge serrée dans la peur. */
export type Souffle = 'calme' | 'marche' | 'course' | 'peur' | 'retenu';
export function haleine(genre: Souffle, inspire: boolean, g: number): Onde { return masquer(poumons(genre, inspire, g)[0], inspire, genre === 'course' || genre === 'peur', g); }
/** Le masque à gaz : l'air est tiré à travers la cartouche, puis chassé par une soupape qui claque et grésille. */
function masquer(o: Float32Array, inspire: boolean, fort: boolean, g: number): Onde {
  const r = des(g + 77), N = o.length + Math.floor(SR * 0.12), s = new Float32Array(N), D = Math.floor(SR * (inspire ? 0.00235 : 0.0036)), bp = passeBas(inspire ? 3100 : 1250), bh = passeBas(inspire ? 420 : 110); let a = 0, b = 0, c = 0, e = 0;
  for (let i = 0; i < N; i++) {
    const x = i < o.length ? o[i] : 0, t = i / SR; a += bp * (x - a); b += bp * (a - b); c += bh * (b - c); e += 0.004 * (Math.abs(x) - e);
    const grille = inspire ? (r() * 2 - 1) * e * 0.3 : 0, soupape = inspire ? 1 : 0.72 + 0.28 * Math.sin(t * 6.283 * (fort ? 46 : 31) + Math.sin(t * 21) * 2); // la membrane vibre
    s[i] = (b - c) * 1.6 * soupape + grille * 0.5 + (i >= D ? s[i - D] * (inspire ? 0.52 : 0.6) : 0); // cavité devant la bouche
  }
  normer([s], 0.86); const clic = (t: number, f: number, k: number) => { const d = Math.floor(t * SR); for (let i = 0; i < SR * 0.02 && d + i < N; i++) { const u = i / SR; s[d + i] += (Math.sin(6.283 * f * u) * Math.exp(-u / 0.0035) + (r() * 2 - 1) * 0.5 * Math.exp(-u / 0.0012)) * k; } };
  clic(0.012, inspire ? 820 : 610, fort ? 0.3 : 0.2); clic(o.length / SR - 0.05, inspire ? 640 : 900, fort ? 0.22 : 0.14); return normer([s], 0.9);
}
function poumons(genre: Souffle, inspire: boolean, g: number): Onde {
  const r = des(g), k = 0.95 + r() * 0.1, bosse = (t: number, d: number, m: number) => { const u = t / d; return u < m ? Math.sin((Math.PI / 2) * (u / m)) : Math.cos((Math.PI / 2) * ((u - m) / (1 - m))) ** 1.4; };
  switch (genre) {
    case 'calme': return inspire ? air(g, 1.5 * k, (t) => [850 + t * 130, 1850, 2900, 4300], (t) => bosse(t, 1.5 * k, 0.6), 0.9) : air(g, 1.7 * k, (t) => [430 - t * 50, 1150, 2300, 3300], (t) => bosse(t, 1.7 * k, 0.16));
    case 'retenu': return inspire ? air(g, 0.9, () => [1100, 2300, 3400, 4700], (t) => bosse(t, 0.9, 0.7), 0.7) : air(g, 1.1, () => [380, 1000, 2100, 3000], (t) => bosse(t, 1.1, 0.1) * (0.8 + 0.2 * Math.sin(t * 40)));
    case 'marche': return inspire ? air(g, 0.95 * k, (t) => [760 + t * 260, 1750, 2750, 4000], (t) => bosse(t, 0.95 * k, 0.62)) : air(g, 1.05 * k, (t) => [560 - t * 110, 1300, 2450, 3500], (t) => bosse(t, 1.05 * k, 0.17));
    case 'course': { // il aspire à pleine bouche, et l'air ressort avec un bout de voix
      if (inspire) return air(g, 0.4 * k, (t) => [820 + t * 900, 1650 + t * 500, 2800, 4100], (t) => bosse(t, 0.4 * k, 0.66), 1.2); const d = 0.44 * k, h = 104 + r() * 16;
      return meler([0, 1, air(g, d, (t) => [690 - t * 300, 1220, 2500, 3600], (t) => bosse(t, d, 0.14), 1.2)], [0, 0.13, voix({ d, graine: g, tremble: 0.09, f0: (t) => h * (1.15 - t * 0.6), form: () => [640, 1180, 2450, 3400], env: (t) => bosse(t, d, 0.1) ** 1.5, air: () => 0.5, largeur: 1.6 })]);
    }
    case 'peur': { // hachée, la gorge se ferme
      const n = 2 + Math.floor(r() * 3), d = inspire ? 0.62 : 0.72, tr = 7.5 + r() * 3;
      if (inspire) return air(g, d, (t) => [1050 + t * 500, 2150 + t * 300, 3200, 4600], (t) => bosse(t, d, 0.72) * (0.35 + 0.65 * Math.abs(Math.sin((Math.PI * t * n) / d + 0.4))), 0.7);
      return meler([0, 1, air(g, d, (t) => [600 - t * 120, 1420, 2600, 3700], (t) => bosse(t, d, 0.1) * (0.65 + 0.35 * Math.sin(t * tr * 6.28)), 0.9)], [0.02, 0.2, voix({ d: d * 0.8, graine: g + 3, tremble: 0.13, f0: (t) => (158 + r() * 2) * (1.12 - t * 0.35) * (1 + 0.05 * Math.sin(t * tr * 6.28)), form: () => [520, 1350, 2500, 3500], env: (t) => bosse(t, d * 0.8, 0.15) * (0.5 + 0.5 * Math.sin(t * tr * 6.28)), air: () => 0.42, largeur: 1.5 })]);
    }
  }
}
Object.assign(CRIS, {
  /** Plusieurs bouches trop près du sol. */
  murmure: (g: number) => { const r = des(g); return meler(...Array.from({ length: 6 }, (_, i): [number, number, Onde] => [r() * 1.7, 0.4 + r() * 0.6, air(g + i * 7, 0.9 + r() * 0.7, (t) => mel([OU, E, A, U, I], (t * (0.6 + r() * 0.02) + i * 0.17) % 1).map((x) => x * (0.72 + i * 0.07)), (t) => Math.abs(Math.sin(t * (9 + i))) ** 0.7 * Math.min(1, t * 6) * Math.max(0, 1 - t / 1.5), 0.6)])); },
  /** L'air passe par un trou qui ne devrait pas être là. */
  sifflement: (g: number) => { const r = des(g), h = 1500 + r() * 900, d = 2 + r(); return air(g, d, (t) => [h * (1 + 0.16 * Math.sin(t * 2.1) - 0.1 * t), h * 1.52, 3600, 5200], (t) => Math.sin((Math.PI * t) / d) ** 1.3 * (0.7 + 0.3 * Math.sin(t * 13)), 0.13); },
  /** Berceuse, bouche fermée. */
  fredon: (g: number) => { const r = des(g), m = [71, 74, 72, 69, 71, 66.6, 69, 64].map((x) => 220 * 2 ** ((x - 69) / 12) * 0.94); return voix({ d: 5.6, graine: g, tremble: 0.016, f0: (t) => { const k = Math.min(7, Math.floor(t / 0.68)); return m[k] * (1 + 0.009 * Math.sin(t * 29)) * (1 - 0.07 * Math.exp(-(t % 0.68) * 14)) * (1 + r() * 0.002); }, form: () => [290, 1150, 2350, 3300], env: (t) => t > 5.44 ? 0 : Math.min(1, (t % 0.68) * 9) * Math.min(1, (0.72 - (t % 0.68)) * 6), air: () => 0.12, largeur: 1.3 }); },
  /** Un rire qu'on avale au lieu de le pousser. */
  hoquet: (g: number) => { const o = CRIS.rire(g + 21)[0].slice().reverse(), r = des(g), n = Math.floor(SR * 0.24), l: [number, number, Onde][] = []; let t = 0; for (let i = 0; i + n < o.length && l.length < 6; i += n) { l.push([t, 0.5 + r() * 0.5, [o.slice(i, i + n).map((x, k) => x * Math.sin((Math.PI * k) / n))]]); t += 0.24 + r() ** 2 * 0.5; } return meler(...l); },
  /** Des ongles sur la pierre : ça accroche, ça lâche. */
  ongles: (g: number) => { const r = des(g), d = 1.2 + r() * 0.8, N = Math.floor(SR * d), o = new Float32Array(N), M = [2150, 3380, 4720, 6900].map((f) => ({ f: f * (0.9 + r() * 0.2), x: 0, v: 0 })); let q = 0, h = 90; for (let i = 0; i < N; i++) { const t = i / SR, e = Math.sin((Math.PI * t) / d) ** 0.6 * (0.6 + 0.4 * Math.sin(t * 9 + g)); if (--q < 0) { h += (r() - 0.45) * 26; h = Math.max(50, Math.min(190, h)); q = (SR / h) * (0.7 + r() * 0.6); for (const m of M) m.v += (r() - 0.3) * e; } let s = (r() * 2 - 1) * 0.05 * e; for (const m of M) { const w = (6.283 * m.f) / SR; m.v -= w * w * m.x + 0.02 * m.v; m.x += m.v; s += m.x * w * 4; } o[i] = s; } return normer([o], 0.8); },
  /** Quelque chose d'énorme respire. */
  colosse: (g: number) => { const r = des(g), d = 3.4; return meler([0, 1, air(g, d, (t) => [150 + 60 * Math.sin(t * 1.6), 390, 820, 1500], (t) => (t < 1.5 ? Math.sin((Math.PI * t) / 1.5) * 0.7 : t < 1.8 ? 0 : Math.sin((Math.PI * (t - 1.8)) / 1.6)), 0.8)], [1.8, 0.6, voix({ d: 1.6, graine: g, tremble: 0.3, rugueux: 0.6, f0: (t) => 34 + r() * 0.5 - t * 4, form: () => [260, 640, 1300, 2300], env: (t) => Math.sin((Math.PI * t) / 1.6), air: () => 0.2, largeur: 1.4 })]); },
  /** Cloche fêlée. */
  cloche: (g: number) => { const r = des(g), N = SR * 5, o = new Float32Array(N), h = 146 + r() * 30; for (const [k, a, q] of [[0.5, 0.5, 4], [1, 0.8, 2.6], [1.013, 0.6, 2.4], [1.19, 0.6, 1.8], [1.51, 0.45, 1.3], [2.03, 0.5, 1], [2.74, 0.3, 0.6], [3.76, 0.22, 0.4], [5.1, 0.15, 0.2]]) { const p = r() * 6; for (let i = 0; i < N; i++) { const t = i / SR; o[i] += Math.sin(6.283 * h * k * t + p) * a * Math.exp(-t / q); } } for (let i = 0; i < 900; i++) o[i] *= i / 900; for (let i = 0; i < SR * 0.4; i++) o[i] += (r() * 2 - 1) * 0.12 * Math.exp(-i / 2500); return normer([o], 0.8); },
} satisfies Record<string, (g: number) => Onde>);

/** Souffle de flammes, bouclé. */
// ------------------------------------------------------------------ Ce qui rôde au loin
const lent = (o: Float32Array, k: number) => { const n = new Float32Array(Math.floor(o.length / k)); for (let i = 0; i < n.length; i++) { const x = i * k, a = Math.floor(x), f = x - a; n[i] = (o[a] ?? 0) * (1 - f) + (o[a + 1] ?? 0) * f; } return n; };
Object.assign(CRIS, {
  /** Sirène d'alerte à bout de souffle : elle monte, hésite, retombe faux. */
  sirene: (g: number) => { const r = des(g), N = SR * 9, o = new Float32Array(N); let p = 0, q = 0, m = 0; for (let i = 0; i < N; i++) { const t = i / SR, u = Math.min(1, t / 3.2), f = (120 + 300 * u ** 1.6) * (t > 5 ? Math.exp(-(t - 5) * 0.42) : 1) * (1 + 0.012 * Math.sin(t * 5.1) + 0.02 * Math.sin(t * 0.9)); p += f / SR; q += (f * 1.189) / SR; const a = 2 * Math.abs((p % 1) * 2 - 1) - 1, b = 2 * Math.abs((q % 1) * 2 - 1) - 1; m += 0.09 * (Math.tanh(a * 2.4) + Math.tanh(b * 2.4) * 0.75 - m); o[i] = (m + (r() - 0.5) * 0.04) * Math.min(1, t) * Math.min(1, (9 - t) / 3); } return normer([o], 0.8); },
  /** Un nourrisson, quelque part, qui n'a pas de mère. */
  nourrisson: (g: number) => { const r = des(g), h = 430 + r() * 70, p = 1.15 + r() * 0.2; return voix({ d: p * 3 + 0.3, graine: g, tremble: 0.05, rugueux: 0.35, f0: (t) => { const u = (t % p) / p; return h * (0.82 + 0.42 * Math.sin(Math.min(1, u * 1.35) * Math.PI)) * (1 + 0.03 * Math.sin(t * 41)); }, form: (t) => mel([E, A, A, OU], (t % p) / p), env: (t) => { const u = (t % p) / p; return u < 0.72 ? Math.sin((u / 0.72) * Math.PI) ** 0.6 : u < 0.8 ? 0 : 0.28; }, air: (t) => ((t % p) / p > 0.8 ? 0.95 : 0.16) }); },
  /** Beaucoup de gens murmurent la même chose, pas ensemble. */
  foule: (g: number) => meler(...Array.from({ length: 9 }, (_, i) => [i * 0.31 + (i % 3) * 0.17, 0.35 + (i % 4) * 0.16, [lent(CRIS.souffleOuEsTu(g + i * 7)[0], 0.72 + (i % 5) * 0.09)]] as [number, number, Onde])),
  /** Choeur sans paroles, à un demi-ton de la beauté. */
  choeur: (g: number) => { const n = [196, 207.6, 293.7, 311.1, 392], l = n.map((f, k) => [k * 0.35, 0.5, voix({ d: 6.5 - k * 0.35, graine: g + k * 13, tremble: 0.012, f0: (t) => f * (1 + 0.006 * Math.sin(t * 4.6 + k) - 0.012 * t * (k % 2)), form: (t) => mel([OU, OU, A, OU], t / 6.5), env: (t) => Math.min(1, t / 1.8) * Math.min(1, Math.max(0, 6.3 - k * 0.35 - t) / 2), air: () => 0.3, largeur: 1.3 })] as [number, number, Onde]); return meler(...l); },
  /** Un pic sur la roche, et la galerie qui répond. */
  pioche: (g: number) => { const r = des(g), o = new Float32Array(Math.floor(SR * 1.1)); metal(o, 0, [1720 + r() * 260, 2890, 4630, 6120], 0.05, 1, r); metal(o, 0.002, [610, 940], 0.03, 0.5, r); let l = 0; for (let i = 0; i < SR * 0.12; i++) { l += 0.3 * (r() * 2 - 1 - l); o[i] += l * 1.6 * Math.exp((-i / SR) * 42); } for (let k = 0; k < 5; k++) metal(o, 0.09 + r() * 0.5, [900 + r() * 1800], 0.012, 0.12, r); return normer([o], 0.85); },
  /** Un cristal que l'on frôle : des verres d'eau, très loin. */
  cristal: (g: number) => { const r = des(g), D = 3.4, o = new Float32Array(Math.floor(SR * D)), b = [523.3, 587.3, 698.5, 783.99, 1046.5][Math.floor(r() * 5)]; for (const [k, a, d] of [[1, 0.6, 1.4], [2.01, 0.4, 1.9], [2.99, 0.25, 2.6], [4.24, 0.16, 3.4], [6.8, 0.08, 5]]) { const f = b * k * (1 + (r() - 0.5) * 0.004), p = r() * 6; for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.sin(6.283 * f * t + p) * a * Math.exp(-t * d) * Math.min(1, t * 60) * (1 + 0.25 * Math.sin(t * 31 * k)); } } return normer([o], 0.7); },
  /** Une goutte, dans une flaque, dans le noir. */
  goutte: (g: number) => { const r = des(g), o = new Float32Array(Math.floor(SR * 0.5)), f = 700 + r() * 700; let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += (6.283 * f * (1 + 1.6 * Math.min(1, t * 24))) / SR; o[i] = Math.sin(p) * Math.exp(-t * 38) * Math.min(1, t * 500); } return normer([o], 0.6); },
  /** Le bois d'étai qui travaille, et qui pourrait lâcher. */
  boisage: (g: number) => { const r = des(g), D = 2.1, o = new Float32Array(Math.floor(SR * D)); let p = 0, f = 90 + r() * 50, e = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; if (i % 900 === 0) { f = 70 + r() * 120; e = r() < 0.62 ? 0.4 + r() * 0.6 : 0; } p += f / SR; if (p > 1) p -= 1; o[i] = (p < 0.12 ? 1 : -0.14) * e * Math.exp(-p * 9) * Math.sin(Math.min(1, t / D) * Math.PI); } return normer([o], 0.75); },
  /** Une rame entre dans l'eau, tire, et goutte. */
  rame: (g: number) => { const r = des(g), D = 1.5, o = new Float32Array(Math.floor(SR * D)); let l = 0, m = 0, p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, n = r() * 2 - 1, e = Math.min(1, t * 26) * Math.exp(-t * 5) + 0.55 * Math.exp(-(((t - 0.42) / 0.2) ** 2)); l += (0.05 + 0.1 * Math.exp(-t * 6)) * (n - l); m += 0.35 * (n - m); o[i] = (l * 2.6 + (m - l) * 0.28) * e; p += (110 + 26 * Math.sin(t * 19)) / SR; if (p > 1) p -= 1; if (t < 0.22) o[i] += (p < 0.1 ? 0.35 : -0.03) * Math.sin((t / 0.22) * Math.PI) * 0.5; } for (let k = 0; k < 5; k++) { const d = Math.floor((0.75 + r() * 0.6) * SR), f = 800 + r() * 900; let q = 0; for (let i = 0; i < SR * 0.05 && d + i < o.length; i++) { q += (6.283 * f * (1 + i / 1800)) / SR; o[d + i] += Math.sin(q) * 0.1 * Math.exp(-i / 420); } } return normer([o], 0.7); },
  /** Une baleine, très haut. */
  baleine: (g: number) => { const r = des(g), D = 7, N = SR * D, o = new Float32Array(N), n = 3; for (let k = 0; k < n; k++) { const t0 = k * 2.1 + r() * 0.3, d = 1.7 + r() * 0.6, f0 = 95 + r() * 160, f1 = f0 * (0.6 + r() * 1.5); let p = 0; for (let i = 0; i < d * SR; i++) { const j = Math.floor(t0 * SR) + i; if (j >= N) break; const u = i / (d * SR), f = f0 + (f1 - f0) * u * u + 9 * Math.sin(u * 21); p += (6.283 * f) / SR; o[j] += (Math.sin(p) * 0.6 + Math.sin(p * 2.01) * 0.22 + Math.sin(p * 3.02) * 0.1) * Math.sin(u * Math.PI) ** 0.8; } } for (const [d, a] of [[0.31, 0.45], [0.53, 0.32], [0.97, 0.22]]) { const q = Math.floor(d * SR); for (let i = q; i < N; i++) o[i] += o[i - q] * a * 0.6; } return normer([o], 0.8); },
  /** Corne de brume : tout le navire parle. */
  corne: (g: number) => { const r = des(g), D = 6, N = SR * D, o = new Float32Array(N); let a = 0, b = 0, c = 0, l = 0; for (let i = 0; i < N; i++) { const t = i / SR, e = Math.min(1, t * 5) * (t > 4 ? Math.exp(-(t - 4) * 2.6) : 1); a += (73.4 * (1 - 0.04 * Math.exp(-t * 7))) / SR; b += 74.1 / SR; c += 110.2 / SR; const s = Math.tanh(((a % 1) - 0.5) * 3) + Math.tanh(((b % 1) - 0.5) * 3) + 0.6 * ((c % 1) - 0.5) + (r() - 0.5) * 0.3; l += 0.16 * (s - l); o[i] = Math.tanh(l * 1.6) * e; } return normer([o], 0.95); },
  /** Quelque chose respire, tout au fond. Il lui faut six secondes. */
  abysse: (g: number) => { const r = des(g), D = 6.5, N = Math.floor(SR * D), o = new Float32Array(N); let p = 0, q = 0, l = 0, l2 = 0; for (let i = 0; i < N; i++) { const t = i / SR, e = Math.sin((t / D) * Math.PI) ** 1.3, f = 34 - 9 * (t / D) + 3 * Math.sin(t * 2.1); p += (6.283 * f) / SR; q += (6.283 * f * 2.98) / SR; l += 0.02 * (r() * 2 - 1 - l); l2 += 0.3 * (l - l2); o[i] = Math.tanh((Math.sin(p) + 0.35 * Math.sin(q) * (0.5 + 0.5 * Math.sin(t * 23)) + l2 * 5) * 1.5) * e; } return normer([o], 0.92); },
  /** Un sous-marin cherche encore. */
  sonar: (g: number) => { const r = des(g), N = Math.floor(SR * 3.6), o = new Float32Array(N), f = 1180 + r() * 60; for (let i = 0; i < N; i++) { const t = i / SR; o[i] = Math.sin(6.283 * f * t) * Math.min(1, t * 200) * Math.exp(-t * 3.2) + (t > 0.62 ? 0.28 * Math.sin(6.283 * f * 0.993 * t) * Math.exp(-(t - 0.62) * 2.2) : 0) + (t > 1.4 ? 0.12 * Math.sin(6.283 * f * 0.985 * t) * Math.exp(-(t - 1.4) * 1.8) : 0); } return normer([o], 0.6); },
  /** Une coque de deux cents mètres travaille. */
  coque: (g: number) => { const r = des(g), D = 4.4, N = Math.floor(SR * D), o = new Float32Array(N), M = [83, 127, 211, 346, 518].map((f) => ({ f: f * (0.9 + r() * 0.25), y1: 0, y2: 0 })); let p = 0, f = 14; for (let i = 0; i < N; i++) { const t = i / SR; if (i % 1500 === 0) f = 9 + r() * 34; p += f / SR; let x = (r() - 0.5) * 0.02; if (p > 1) { p -= 1; x += 0.7 + r() * 0.6; } x *= Math.sin((t / D) * Math.PI); for (const m of M) { const R = 0.9993, w = (6.283 * m.f * (1 + 0.05 * Math.sin(t * 1.3))) / SR, y = x + 2 * R * Math.cos(w) * m.y1 - R * R * m.y2; m.y2 = m.y1; m.y1 = y; o[i] += y; } } return normer([o], 0.85); },
  /** Beaucoup de mains nues courent sur la pierre, et s'arrêtent ensemble. */
  pattes: (g: number) => { const r = des(g), D = 2.4, o = new Float32Array(Math.floor(SR * D)); for (let k = 0; k < 46; k++) { const t0 = (k / 46) ** 0.8 * 1.7 + r() * 0.03, d = Math.floor(t0 * SR), a = 0.35 + r() * 0.65; let l = 0, h = 0; for (let i = 0; i < SR * 0.07 && d + i < o.length; i++) { const n = r() * 2 - 1; l += 0.12 * (n - l); h += 0.5 * (n - h); o[d + i] += (l * 2.4 + (h - l) * 0.35 * (k % 3 ? 0 : 1)) * a * Math.exp((-i / SR) * 70); } } return normer([o], 0.85); },
  /** Un wagonnet roule tout seul, quelque part devant. */
  wagonnet: (g: number) => { const r = des(g), D = 4.6, o = new Float32Array(Math.floor(SR * D)); let l = 0, q = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, e = Math.sin(Math.min(1, t / D) * Math.PI) ** 0.7; l += 0.035 * (r() * 2 - 1 - l); q += (1900 + 260 * Math.sin(t * 7)) / SR; o[i] = (l * 3.2 + 0.05 * Math.sin(q * 6.283) * Math.max(0, Math.sin(t * 5.1)) ** 3) * e; } for (let k = 0; k < 11; k++) metal(o, k * 0.4 + 0.1, [240, 410, 720], 0.05, 0.4 * Math.sin((k / 11) * Math.PI), r); return normer([o], 0.85); },
  /** Le treuil de la cage. */
  treuil: (g: number) => { const r = des(g), D = 5, o = new Float32Array(Math.floor(SR * D)); let l = 0, p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; l += 0.05 * (r() * 2 - 1 - l); p += (46 + 2 * Math.sin(t * 3)) / SR; o[i] = (l * 1.6 + 0.35 * Math.tanh(3 * Math.sin(p * 6.283))) * Math.min(1, t * 2) * Math.min(1, D - t); } for (let k = 0; k < 24; k++) metal(o, k * 0.2, [380 + (k % 2) * 90, 790, 1460], 0.03, 0.35, r); return normer([o], 0.8); },
  /** Un cantique à l'unisson, sa quinte, et une voix qui n'est pas dans le ton. La mélodie est à nous. */
  cantique: (g: number) => { const m = [0, 1, 3, 1, 0, -2, 0, 5, 3, 1, 0], du = [0.5, 0.36, 0.7, 0.36, 0.5, 0.36, 0.6, 0.9, 0.4, 0.4, 1.3], deb = du.map((_, i) => du.slice(0, i).reduce((a, b) => a + b, 0)), D = 6.4, note = (t: number) => { let i = deb.length - 1; while (i > 0 && deb[i] > t) i--; return i; }, v = [E, I, E, A, E, I, E, OU, A, I, OU];
    const ligne = (f: number, k: number, faux: (t: number) => number) => voix({ d: D, graine: g + k * 17, tremble: 0.012, f0: (t) => { const i = note(t), u = Math.min(1, (t - deb[i]) / 0.07), a = i ? m[i - 1] : m[i]; return f * 2 ** ((a + (m[i] - a) * u) / 12) * (1 + 0.007 * Math.sin(t * 31 + k * 2)) * faux(t); }, form: (t) => { const i = note(t); return mel([v[i], v[Math.min(10, i + 1)]], Math.max(0, (t - deb[i]) / du[i] - 0.75) * 4 * 0.6); }, env: (t) => { const i = note(t), u = t - deb[i]; return Math.min(1, t * 5) * (0.72 + 0.28 * Math.min(1, u * 9)) * Math.min(1, Math.max(0, D - t) / 1); }, air: () => 0.26, largeur: 1.25 });
    return meler([0, 0.6, ligne(293.7, 0, () => 1)], [0.03, 0.42, ligne(293.7, 1, (t) => 1.006 + 0.002 * t)], [0.05, 0.5, ligne(440, 2, () => 0.998)], [0.02, 0.45, ligne(146.8, 3, () => 1)], [0.12, 0.4, ligne(311.1, 4, (t) => 1 - 0.011 * Math.max(0, t - 2.2))]); },
  /** Un homme hurle, très loin, et s'arrête net. */
  homme: (g: number) => { const r = des(g), h = 210 + r() * 60, d = 1.6 + r() * 0.8; return voix({ d: d + 0.1, graine: g, tremble: 0.05, rugueux: 0.55, f0: (t) => h * (0.8 + 0.75 * Math.min(1, t * 3)) * (1 - 0.12 * (t / d)) * (1 + 0.02 * Math.sin(t * 37)), form: () => [820, 1380, 2600, 3500], env: (t) => (t > d ? 0 : Math.min(1, t * 9) * (0.85 + 0.15 * Math.sin(t * 23))), air: () => 0.2 }); },
  /** La carcasse du monde qui plie : plainte de métal, plus baleine que machine. */
  plainte: (g: number) => { const r = des(g), N = SR * 6, o = new Float32Array(N), m = [1, 1.49, 2.24, 3.1, 4.4].map((k) => ({ k, p: 0, a: 0.6 / k ** 0.8 })), h = 58 + r() * 26, w = r() * 6; for (let i = 0; i < N; i++) { const t = i / SR, f = h * (1.6 - 0.5 * Math.sin(Math.min(1, t / 4.4) * Math.PI * 0.8) + 0.06 * Math.sin(t * 2.3 + w)); let s = 0; for (const q of m) { q.p += (6.283 * f * q.k) / SR; s += Math.sin(q.p + Math.sin(q.p * 0.5) * 1.8) * q.a; } o[i] = Math.tanh(s * 1.3) * Math.min(1, t / 0.9) * Math.min(1, (6 - t) / 2.2) * (0.8 + 0.2 * Math.sin(t * 17)); } return normer([o], 0.85); },
  /** Tambour enterré : quatre coups, puis un de trop. */
  /** Un immeuble qui s'écroule : le grondement d'abord, puis mille chocs. */
  effondre: (g: number) => { const r = des(g), D = 5, N = Math.floor(SR * D), o = new Float32Array(N); let l = 0, l2 = 0, q = 0; for (let i = 0; i < N; i++) { const t = i / SR, e = Math.min(1, t * 2.2) * Math.exp(-Math.max(0, t - 1.9) * 1.25), b = r() * 2 - 1; l += (0.012 + 0.02 * e) * (b - l); l2 += 0.22 * (b - l2); q = r() < 0.0018 * e ? 1 : q * 0.9965; o[i] = Math.tanh((l * 9 + l2 * q * 1.5 + l2 * 0.12) * 1.5) * e; } return normer([o], 0.95); },
  /** Le même, lu à l'envers : tout remonte. */
  rebours: (g: number) => { const [a] = CRIS.effondre(g + 5), n = a.length, o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (6.283 * (90 + 160 * (t / 5) ** 2)) / SR; o[i] = a[n - 1 - i] + 0.1 * Math.sin(p) * (t / 5) ** 2 * (t > 4.8 ? (5 - t) * 5 : 1); } return normer([o], 0.9); },
  /** Un obus qui touche. */
  explose: (g: number) => { const r = des(g), D = 3.6, N = Math.floor(SR * D), o = new Float32Array(N); let l = 0, l2 = 0, p = 0; for (let i = 0; i < N; i++) { const t = i / SR, b = r() * 2 - 1; p += (6.283 * (30 + 90 * Math.exp(-t * 14))) / SR; l += 0.05 * (b - l); l2 += 0.35 * (b - l2); o[i] = Math.tanh((Math.sin(p) * Math.exp(-t * 3.2) * 1.4 + l * 7 * Math.exp(-t * 2) + l2 * 1.6 * Math.exp(-t * 16)) * 2.2); } return normer([o], 0.97); },
  tambour: (g: number) => { const r = des(g), N = Math.floor(SR * 4.6), o = new Float32Array(N); for (const [t0, a] of [[0, 1], [0.78, 0.8], [1.56, 0.9], [2.34, 0.75], [3.55, 1.15]]) { let p = 0, l = 0; const d = Math.floor((t0 + r() * 0.02) * SR); for (let i = 0; i < SR * 0.95 && d + i < N; i++) { const t = i / SR; p += (6.283 * (34 + 46 * Math.exp(-t * 17))) / SR; l += 0.05 * (r() * 2 - 1 - l); o[d + i] += (Math.sin(p) + l * 2.4 * Math.exp(-t * 30)) * Math.exp(-t * 4.4) * a; } } return normer([o], 0.92); },
  /** Un téléphone de campagne. */
  sonnerie: (g: number) => { const r = des(g), N = SR * 2, o = new Float32Array(N); for (let i = 0; i < N; i++) { const t = i / SR; if (t > 1.25) { o[i] = o[i - 1] * 0.999; } } for (let k = 0; k < 27; k++) metal(o, k * 0.046, [1980 + (k % 2) * 260, 3120 + (k % 2) * 190, 5230], 0.13, 0.5 + r() * 0.2, r); return normer([o], 0.7); },
  /** Verre et terre cuite. */
  verre: (g: number) => { const r = des(g), o = new Float32Array(SR); for (let k = 0; k < 26; k++) metal(o, r() ** 2.2 * 0.55, [1900 + r() * 5200, 3600 + r() * 5200], 0.02 + r() * 0.07, (0.3 + r() * 0.7) * (k ? 0.6 : 1.4), r); return normer([o], 0.85); },
});

export function brasier(graine: number): Onde { const r = des(graine), N = SR * 2, v = [0, 1].map(() => { const o = new Float32Array(N + 4000); let a = 0, b = 0, m = 0, c = 0.5; for (let i = 0; i < o.length; i++) { if (i % 500 === 0) c = 0.35 + r() * 0.75; m += 0.004 * (c - m); a += 0.09 * (r() * 2 - 1 - a); b += 0.02 * (a - b); o[i] = (a * 0.7 + b * 2.6) * m + (r() < 0.0009 ? (r() - 0.5) * 1.3 : 0); } for (let i = 0; i < 4000; i++) o[i] = o[i] * (i / 4000) + o[N + i] * (1 - i / 4000); return o.slice(0, N); }); return normer(v, 0.8); }
