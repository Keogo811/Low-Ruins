// La salle de la galerie : des murs, une estrade, trois lumières.
import type { Decor } from './decor';
import { ZA } from './plan';

/** Où elle est : derrière le réveil, là où l'on ne va jamais. */
export const N = -60;
export function salle(d: Decor) {
  const s = d.sec(N - 12, N + 12, 'galerie'); d.b(s, 'dalle', '#4c4a46', 24, 0.2, 24, 0, -0.1, N); d.t(s, 'dalle').r(1.9, 2.05, 0.16, '#5a564e', 0, 0.0, ZA - N, 0, 0, 0, 48); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.2, r = 6.2; d.b(s, 'pierre', '#5b574f', 0.7, 6, 0.7, Math.sin(a) * r, 2.9, N + Math.cos(a) * r, 0, a); d.b(s, 'platre', '#37322c', 4.6, 6, 0.2, Math.sin(a + 0.35) * r * 1.02, 2.9, N + Math.cos(a + 0.35) * r * 1.02, 0, -(a + 0.35)); }
    d.lampe(-1.9, 3.7, N - 2.6, '#ffdcb4', 26, 13, 1); d.lampe(2.7, 2.9, N + 2.4, '#7f9dff', 15, 11, 0); d.lampe(-2.8, 1.2, N + 1.2, '#ff8a5c', 5, 8, 2);
}
