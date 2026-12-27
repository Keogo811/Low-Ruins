// Trouver son chemin entre les murs : on inonde une grille depuis le but, puis on descend la pente.
import * as THREE from 'three';
import type { Obstacle } from '../monde';
import { ZA } from './plan';

const PAS = 0.25;
export class Chemins {
  private x0 = 0; private n0 = 0; private w = 0; private h = 0; private mur = new Uint8Array(0); private d = new Int16Array(0); private file = new Int32Array(0); private but = new THREE.Vector3(1e9); private reste = 0;
  private derniere: [number, number, number, number, number] | null = null;
  constructor(private obstacles: Obstacle[]) {}
  /** Une porte a bougé : on relit les murs de la zone en cours. */ refaire() { if (this.derniere) this.zone(...this.derniere); }
  /** La zone où l'on se déplace. À refaire quand une porte s'ouvre. */
  zone(x0: number, x1: number, n0: number, n1: number, R = 0.36) {
    this.derniere = [x0, x1, n0, n1, R]; this.x0 = x0; this.n0 = n0; this.w = Math.ceil((x1 - x0) / PAS); this.h = Math.ceil((n1 - n0) / PAS); const N = this.w * this.h; this.mur = new Uint8Array(N); this.d = new Int16Array(N).fill(-1); this.file = new Int32Array(N); this.but.x = 1e9;
    for (const o of this.obstacles) { const n = ZA - o.z, m = (o.r ?? Math.hypot(o.dx!, o.dz!)) + R; if (o.mou || o.haut > 800 || o.x + m < x0 || o.x - m > x1 || n + m < n0 || n - m > n1 || o.haut - o.bas < 0.6) continue; const c = Math.cos(o.lacet ?? 0), s = Math.sin(o.lacet ?? 0);
      for (let j = Math.max(0, Math.floor((n - m - n0) / PAS)); j <= Math.min(this.h - 1, Math.floor((n + m - n0) / PAS)); j++) for (let i = Math.max(0, Math.floor((o.x - m - x0) / PAS)); i <= Math.min(this.w - 1, Math.floor((o.x + m - x0) / PAS)); i++) { const dx = x0 + (i + 0.5) * PAS - o.x, dz = o.z ? ZA - (n0 + (j + 0.5) * PAS) - o.z : 0; if (o.r !== undefined ? Math.hypot(dx, dz) < o.r + R : Math.abs(dx * c - dz * s) < o.dx! + R && Math.abs(dx * s + dz * c) < o.dz! + R) this.mur[j * this.w + i] = 1; } }
  }
  private case_(p: THREE.Vector3) { const i = Math.floor((p.x - this.x0) / PAS), j = Math.floor((ZA - p.z - this.n0) / PAS); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  /** On peut s'y tenir, et en venir. */
  praticable(p: THREE.Vector3) { const c = this.case_(p); return c >= 0 && !this.mur[c] && this.d[c] >= 0; }
  /** La case libre la plus proche. */
  private libre(c: number) { if (c < 0 || !this.mur[c]) return c; const i0 = c % this.w, j0 = Math.floor(c / this.w); for (let r = 1; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= this.w || b >= this.h) continue; if (!this.mur[b * this.w + a]) return b * this.w + a; } return c; }
  private inonder(b: THREE.Vector3) { this.but.copy(b); const s = this.libre(this.case_(b)); this.d.fill(-1); if (s < 0) return; let q = 0, f = 0; this.file[f++] = s; this.d[s] = 0; while (q < f) { const c = this.file[q++], i = c % this.w, e = this.d[c] + 1; for (const v of [i > 0 ? c - 1 : -1, i < this.w - 1 ? c + 1 : -1, c - this.w, c + this.w]) if (v >= 0 && v < this.d.length && this.d[v] < 0 && !this.mur[v]) { this.d[v] = e; this.file[f++] = v; } } }
  /** Un pas vers `b`. Rend faux s'il n'y a pas de passage. */
  aller(p: THREE.Vector3, b: THREE.Vector3, v: number, dt: number, dir: THREE.Vector3) {
    this.reste -= dt; const D = Math.hypot(b.x - p.x, b.z - p.z); if (this.but.distanceToSquared(b) > 0.3 && this.reste <= 0) { this.reste = 0.18; this.inonder(b); }
    let x = b.x - p.x, z = b.z - p.z; const c = this.libre(this.case_(p)); if (c >= 0 && this.d[c] < 0 && D > 1.2) return false;
    if (c >= 0 && this.d[c] > 3) { let m = this.d[c], tx = 0, tz = 0, k = 0; const i0 = c % this.w, j0 = Math.floor(c / this.w); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const a = i0 + i, e = j0 + j; if (a < 0 || e < 0 || a >= this.w || e >= this.h) continue; const q = this.d[e * this.w + a]; if (q < 0 || !this.vue(i0, j0, a, e)) continue; if (q < m) { m = q; tx = tz = k = 0; } if (q === m) { tx += this.x0 + (a + 0.5) * PAS; tz += ZA - (this.n0 + (e + 0.5) * PAS); k++; } } if (k) { x = tx / k - p.x; z = tz / k - p.z; } }
    const l = Math.hypot(x, z); if (l < 0.03) return true; dir.set(x / l, 0, z / l); const s = Math.min(l, v * dt); p.x += dir.x * s; p.z += dir.z * s; return true;
  }
  private vue(i0: number, j0: number, i1: number, j1: number) { const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0)); for (let k = 1; k <= n; k++) if (this.mur[Math.round(j0 + ((j1 - j0) * k) / n) * this.w + Math.round(i0 + ((i1 - i0) * k) / n)]) return false; return true; }
}
