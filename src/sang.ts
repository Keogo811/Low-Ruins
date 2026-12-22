// Le sang sur l'écran : un vrai relief de liquide (épaisseur, bord sombre, reflet), qui monte depuis le bas de l'écran, à l'envers, puis s'efface.
const L = 640, H = 360;

function eclabousser(graine: number): HTMLCanvasElement {
  let g = graine * 7919 + 13; const r = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, h = new Float32Array(L * H);
  const goutte = (x: number, y: number, R: number, f = 1, ex = 1, ey = 1) => { const X0 = Math.max(0, Math.floor(x - R * ex)), X1 = Math.min(L - 1, Math.ceil(x + R * ex)), Y0 = Math.max(0, Math.floor(y - R * ey)), Y1 = Math.min(H - 1, Math.ceil(y + R * ey)); for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) { const d = ((i - x) / (R * ex)) ** 2 + ((j - y) / (R * ey)) ** 2; if (d < 1) h[j * L + i] += (1 - d) ** 2 * f; } };
  // l'impact vient de la gauche ; l'image est retournée pour les autres côtés
  const cx = L * (0.08 + r() * 0.24), cy = H * (0.01 + r() * 0.07);
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() ** 0.7 * 74; goutte(cx - 8 + Math.cos(a) * d * 0.7, cy + Math.sin(a) * d, 5 + r() ** 2 * 21, 0.45 + r() * 0.6); }
  for (let i = 0; i < 60; i++) { const a = (r() - 0.5) * 3, d = 55 + r() * 60, e = r(); for (let k = 0; k < 6; k++) goutte(cx + Math.cos(a) * (d + k * 3.5), cy + Math.sin(a) * (d + k * 3.5), (2 + e * 5) * (1 - k * 0.13), 0.6); } // couronne d'éclats
  for (let i = 0; i < 95; i++) { // projections : fines et étirées dans le sens du jet
    const a = (r() - 0.5) * 2.5, d = 60 + r() ** 1.7 * 330, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8, R = 1.2 + r() ** 3 * 13 * (1 - d / 480); if (x > L * 0.36 && x < L * 0.64 && y > H * 0.25 && y < H * 0.75 && R > 3) continue; goutte(x, y, R, 0.9); for (let k = 1; k < 5; k++) goutte(x - Math.cos(a) * k * R * 0.6, y - Math.sin(a) * k * R * 0.5, R * (1 - k * 0.19), 0.7); }
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = r() * 300; goutte(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, 0.8 + r() * 1.5, 1); }
  for (let i = 0; i < 19; i++) { let x = cx + (r() - 0.35) * 330, y = -6 + r() * 26, R = 2.2 + r() * 3.8; const n = 22 + r() ** 1.6 * 125; for (let k = 0; k < n; k++) { y += 1.7; x += (r() - 0.5) * 0.7; goutte(x, y, R * (1 - (k / n) * 0.45), 0.42); } goutte(x, y, R * 1.35, 0.9, 1, 1.35); } // coulures
  for (let i = 0; i < 60; i++) goutte(cx + (r() - 0.35) * 340, r() * 5, 6 + r() * 11, 0.6, 1.5, 0.8); // nappe au bord
  h.reverse(); for (let j = 0; j < H; j++) h.subarray(j * L, (j + 1) * L).reverse(); // tête en bas : ce qui coulait grimpe
  const c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d')!, im = x.createImageData(L, H), D = im.data, v = (i: number, j: number) => Math.min(1.5, h[Math.max(0, Math.min(H - 1, j)) * L + Math.max(0, Math.min(L - 1, i))]);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const e = v(i, j); if (e < 0.1) continue; const a = Math.min(1, (e - 0.1) / 0.14), gx = v(i + 1, j) - v(i - 1, j), gy = v(i, j + 1) - v(i, j - 1), n = Math.hypot(gx * 5, gy * 5, 1), bord = Math.max(0, 1 - (e - 0.1) / 0.16), ep = Math.min(1, e), lum = (-gx * 5 * 0.55 - gy * 5 * 0.75 + 0.38) / n, spec = Math.max(0, lum) ** 22, k = 0.75 + 0.35 * Math.max(0, lum);
    const o = (j * L + i) * 4; D[o] = Math.min(255, (118 - 66 * ep) * k * (1 - bord * 0.45) + spec * 190); D[o + 1] = Math.min(255, (7 - 4 * ep) * k + spec * 150); D[o + 2] = Math.min(255, (8 - 3 * ep) * k + spec * 145); D[o + 3] = 255 * a * (0.72 + 0.24 * ep);
  }
  x.putImageData(im, 0, 0); return c;
}

export class Sang {
  private motifs: HTMLCanvasElement[] = []; private vitres: HTMLCanvasElement[] = []; private i = 0; private n = 0;
  constructor(private hote: HTMLElement, private ombre: HTMLElement) {
    for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = L; c.height = H; hote.append(c); this.vitres.push(c); }
    const f = () => { this.motifs.push(eclabousser(this.motifs.length + 1)); if (this.motifs.length < 5) setTimeout(f, 200); }; setTimeout(f, 900);
  }
  /** `cote` : -1 à gauche, 1 à droite, d'où vient le coup. `f` : gravité, 0 à 1. */
  gicler(cote: number, f: number) {
    this.ombre.animate([{ opacity: 0.35 + f * 0.35 }, { opacity: 0.25 + f * 0.25, offset: 0.35 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out' });
    const m = this.motifs[this.n++ % Math.max(1, this.motifs.length)]; if (!m) return; const c = this.vitres[this.i = (this.i + 1) % this.vitres.length], x = c.getContext('2d')!, k = 0.9 + f * 0.35; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, L, H); if (cote > 0) { x.translate(L, 0); x.scale(-1, 1); } x.drawImage(m, 0, H * (1 - k), L * k, H * k);
    for (const a of c.getAnimations()) a.cancel(); c.animate([{ clipPath: 'inset(82% 0 0 0)' }, { clipPath: 'inset(45% 0 0 0)', offset: 0.12 }, { clipPath: 'inset(0 0 0 0)' }], { duration: 3800, easing: 'ease-out', fill: 'forwards' }); // il grimpe
    c.animate([{ opacity: 0.94, transform: 'translateY(1.5%)' }, { opacity: 0.86, offset: 0.4 }, { opacity: 0, transform: 'translateY(-3%)' }], { duration: 10000 + f * 5000, easing: 'ease-in-out', fill: 'forwards' });
  }
  vider() { for (const c of this.vitres) { for (const a of c.getAnimations()) a.cancel(); c.getContext('2d')!.clearRect(0, 0, L, H); } }
}
