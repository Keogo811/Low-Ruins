// Le plan de l'arc I. `n` : mètres vers l'avant depuis le réveil ; `x` : à droite. Tout l'arc tient en quatre cents mètres.
import * as THREE from 'three';

export const ZA = 3000;
export const enActe = (z: number) => z > 2400 && z < 3100;
const lisse = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const hz = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hz(i, j) * (1 - a) + hz(i + 1, j) * a) * (1 - b) + (hz(i, j + 1) * (1 - a) + hz(i + 1, j + 1) * a) * b; };

/** Le fond de la tranchée, de coude en coude. */
export const TRANCHEE: [number, number][] = [[0, -3], [0, 10], [5, 16], [5, 28], [-1.5, 34], [-1.5, 53]];
/** Les lieux, de n à n. */
export const LIEUX = { tranchee: [-4, 53], abri: [53, 63], escalier: [63, 71], front: [71, 135], maison: [135, 173], cour: [173, 186], eglise: [186, 226], descente: [226, 237], crypte: [237, 310], sortie: [310, 322], tempete: [322, 380], puits: [380, 430], rue: [430, 512], immeuble: [512, 541], marche: [541, 600] } as const;
export type Lieu = keyof typeof LIEUX;
export const lieuDe = (n: number): Lieu => { for (const k of Object.keys(LIEUX) as Lieu[]) if (n < LIEUX[k][1]) return k; return 'marche'; };
/** Le sol s'ouvre : on ne passe que d'un élan. */
export const FAILLES: [number, number][] = [[334, 337.4], [347, 350.6], [360, 363.8]];
export const dansFaille = (n: number) => FAILLES.some(([a, b]) => n > a && n < b);
export const HAUT_ = 2.4, BAS = -1.6;

/** Le relief du dehors : le front, la cour, la tempête. */
export function dehors(x: number, n: number) {
  const a = Math.abs(x), front = lisse(68, 76, n) * (1 - lisse(131, 135, n)), sable = lisse(318, 326, n);
  let h = HAUT_ + (bruit(x * 0.11, n * 0.11) - 0.5) * 0.9 * Math.max(front, sable * (1 - lisse(376, 384, n))) + (bruit(x * 0.5, n * 0.5) - 0.5) * 0.1;
  h += 0.55 * Math.exp(-(((x - 2) / 3.4) ** 2 + ((n - 106) / 3.4) ** 2)) * front;
  // cratères : on les contourne ou on descend dedans
  for (const [cx, cn, r, p] of [[-9, 90, 4.5, 1.1], [11, 98, 5, 1.3], [-12, 116, 6, 1.5], [9, 121, 4, 0.9]]) { const d = Math.hypot(x - cx, n - cn) / r; if (d < 1.5) h += d < 1 ? -p * (1 - d * d) : p * 0.28 * Math.max(0, 1 - (d - 1) / 0.5) * 0.6; }
  h += lisse(19, 34, a) * (4 + 9 * bruit(x * 0.03, n * 0.03)) * front; // les dunes ferment la plaine
  h += lisse(8, 17, a) * (5 + 8 * bruit(x * 0.04, n * 0.04)) * sable * (1 - lisse(376, 386, n)); h += lisse(15, 27, a) * (6 + 6 * bruit(x * 0.04, n * 0.04)) * lisse(376, 386, n);
  h += lisse(404, 424, n) * (10 + 14 * bruit(x * 0.03, n * 0.03)) * lisse(-1, 6, n - 402 - 0 * a);
  return h;
}
/** Le sol sous les pieds. */
export function solActe(x: number, z: number) {
  const n = ZA - z; if (n > 440) return 0; // la rue de la démo : à plat
  if (n < 63) return 0; if (n < 71) return HAUT_ * Math.min(1, Math.max(0, (n - 63) / 7.6)); if (n < 135) return dehors(x, n) * lisse(71, 73, n) + HAUT_ * (1 - lisse(71, 73, n));
  if (n < 173) return HAUT_ + 0.1; if (n < 186) return HAUT_ + (bruit(x * 0.5, n * 0.5) - 0.5) * 0.1;
  if (n < 226) return HAUT_ + 0.1 + (n > 214 && Math.abs(x) < 8 ? 0.3 : 0); if (n < 237) return Math.abs(x) < 1.6 ? HAUT_ + 0.4 + (BAS - HAUT_ - 0.4) * Math.min(1, Math.max(0, (n - 226.5) / 10)) : HAUT_ + 0.4;
  if (n < 311) return BAS; if (n < 322) return BAS + (dehors(x, 322) - BAS) * lisse(311, 322, n);
  if (dansFaille(n)) return -9; return dehors(x, n);
}
/** Un point du sol. */
export const lieu = (n: number, x = 0, y = 0) => new THREE.Vector3(x, solActe(x, ZA - n) + y, ZA - n);
export const avance = (z: number) => ZA - z;
/** Ce qu'on foule. */
export const matiereSol = (x: number, n: number): 'terre' | 'bois' | 'dalle' | 'sable' => n < 53 ? (n > 14 && n < 30 ? 'bois' : 'terre') : n < 71 ? 'bois' : n < 135 ? 'sable' : n < 173 ? 'bois' : n < 186 ? 'terre' : n < 311 ? 'dalle' : n < 430 ? 'sable' : n > 512 && n < 541 ? 'bois' : 'dalle';
void lisse; void hz;
