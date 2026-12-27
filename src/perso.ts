// Personnages à l'ancienne : des pièces à facettes articulées, un visage peint.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { habillerSoeur, habillerSoldat } from './costumes';

/** Tranche d'un volume : hauteur, demi-largeur, avant, arrière. */
type Anneau = [y: number, w: number, avant: number, arriere: number];
export type P = [number, number, number];

/** Volume tendu entre des tranches. `plat` < 1 aplatit la face avant. */
export function volume(a: Anneau[], n = 7, plat = 1): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [];
  const pt = (k: number, i: number) => {
    const [y, w, zf, zb] = a[k], t = (i / n) * Math.PI * 2 + (n % 2 ? 0 : Math.PI / n), c = Math.cos(t), m = (zf + zb) / 2;
    const x = w * Math.sin(t), z = m + (c > 0 ? (zf - m) * c ** plat : (zb - m) * -c);
    return { p: [x, y, z], u: [c > 0.02 ? 0.5 + x / 0.17 : x < 0 ? 0.02 : 0.98, (y + 0.125) / 0.25] };
  };
  const tri = (...s: ReturnType<typeof pt>[]) => s.forEach((q) => { pos.push(...q.p); uv.push(...q.u); });
  for (let k = 0; k < a.length - 1; k++) for (let i = 0; i < n; i++) {
    const A = pt(k, i), B = pt(k, i + 1), C = pt(k + 1, i + 1), D = pt(k + 1, i);
    if (a[k + 1][0] > a[k][0]) tri(A, B, C, A, C, D); else tri(A, C, B, A, D, C);
  }
  for (const k of [0, a.length - 1]) {
    const [y, , zf, zb] = a[k], c = { p: [0, y, (zf + zb) / 2], u: [0.02, 0.98] };
    const haut = (k === 0) !== (a[1][0] > a[0][0]);
    for (let i = 0; i < n; i++) { const A = pt(k, i), B = pt(k, i + 1); A.u = B.u = c.u; if (haut) tri(c, A, B); else tri(c, B, A); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const membre = (l: number, r0: number, r1: number, renfle = 0, n = 6) => volume([[0, r0, r0, -r0], [-l * 0.35, r0 * (1 + renfle), r0 * (1 + renfle), -r0 * (1 + renfle)], [-l, r1, r1, -r1]], n);

/** Mèche de cheveux : une lame triangulaire qui se courbe et finit en pointe. */
export function meche(a: P, b: P, c: P, w: number): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
  const dehors = A.clone().setY(A.y * 0.2).normalize(), pos: number[] = [];
  const coupe = (p: THREE.Vector3, d: THREE.Vector3, k: number) => {
    const s = new THREE.Vector3().crossVectors(d, dehors).normalize().multiplyScalar(w * k);
    return [p.clone().add(s), p.clone().addScaledVector(dehors, w * 0.7 * k), p.clone().sub(s)];
  };
  const s0 = coupe(A, B.clone().sub(A).normalize(), 1), s1 = coupe(B, C.clone().sub(A).normalize(), 0.85);
  const tri = (...v: THREE.Vector3[]) => v.forEach((q) => pos.push(q.x, q.y, q.z));
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri(s0[i], s0[j], s1[j], s0[i], s1[j], s1[i], s1[i], s1[j], C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2).map((_, i) => (i & 1 ? 0.98 : 0.02)), 2));
  g.computeVertexNormals(); return g;
}

export type Coiffure = 'heros' | 'soeur' | 'longs' | 'courts';

const CRANE: Anneau[] = [[-0.12, 0.013, 0.086, 0.045], [-0.1, 0.036, 0.093, 0.01], [-0.062, 0.06, 0.093, -0.03], [-0.015, 0.073, 0.09, -0.075], [0.03, 0.078, 0.089, -0.098], [0.075, 0.075, 0.08, -0.1], [0.108, 0.057, 0.055, -0.08], [0.127, 0.026, 0.02, -0.04]];
/** Crâne sans visage. */
export const geoCrane = () => volume(CRANE, 12, 0.5);
export function geoTete() { return mergeGeometries([geoCrane(), meche([0, -0.018, 0.088], [0, -0.04, 0.098], [0, -0.052, 0.09], 0.007)]); }

/** Point de la surface avant du crâne, à l'angle `t` et à la hauteur `y`. */
function surface(t: number, y: number, dehors = 0) {
  let k = 0; while (k < CRANE.length - 2 && CRANE[k + 1][0] < y) k++;
  const A = CRANE[k], B = CRANE[k + 1], u = (y - A[0]) / (B[0] - A[0]), [w, zf, zb] = [1, 2, 3].map((i) => A[i] + (B[i] - A[i]) * u), m = (zf + zb) / 2, c = Math.max(0, Math.cos(t));
  const n = new THREE.Vector3(Math.sin(t) / Math.max(w, 0.02), 0, c / Math.max(zf - m, 0.02)).normalize();
  return { p: new THREE.Vector3(w * Math.sin(t), y, m + (zf - m) * Math.sqrt(c)).addScaledVector(n, dehors), n };
}

/** Tête au sourire figé, fendu jusqu'aux oreilles. Même taille que `geoTete`. */
export function teteCauchemar(peau: THREE.Material, noir: THREE.Material, email: THREE.Material, coiffe?: Coiffure) {
  const g = new THREE.Group(), dents: THREE.BufferGeometry[] = [], trous: THREE.BufferGeometry[] = [];
  g.add(new THREE.Mesh(geoCrane(), peau)); if (coiffe) g.add(new THREE.Mesh(geoCheveux(coiffe), peau));
  const N = 22, T = 1.32, arc = (t: number) => -0.066 + 0.052 * (t / T) ** 2, ouvert = (t: number) => 0.021 * Math.sqrt(Math.max(0, 1 - (t / T) ** 2)) + 0.004;
  // la gueule : une bande noire qui suit la peau
  const pos: number[] = [];
  for (let i = 0; i < 24; i++) { const a = -T + (i / 24) * T * 2, b = a + T / 12, P = [surface(a, arc(a) - ouvert(a), 0.0015).p, surface(b, arc(b) - ouvert(b), 0.0015).p, surface(b, arc(b) + ouvert(b), 0.0015).p, surface(a, arc(a) + ouvert(a), 0.0015).p]; for (const j of [0, 1, 2, 0, 2, 3]) pos.push(P[j].x, P[j].y, P[j].z); }
  const bande = new THREE.BufferGeometry(); bande.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); trous.push(bande);
  // trop de dents, un peu de travers
  for (const haut of [1, -1]) for (let i = 0; i < N; i++) {
    const t = -T * 0.95 + ((i + 0.5) / N) * T * 1.9, h = ouvert(t) * (0.8 + 0.22 * Math.sin(i * 7.3 + haut)), s = surface(t, arc(t) + haut * (ouvert(t) - h * 0.48), 0.0035);
    const d = new THREE.CylinderGeometry(haut > 0 ? 0.0056 : 0.0036, haut > 0 ? 0.0034 : 0.0054, h, 5).toNonIndexed(); d.scale(1, 1, 0.7); d.rotateZ(Math.sin(i * 3.7) * 0.13); d.rotateY(Math.atan2(s.n.x, s.n.z)); d.translate(s.p.x, s.p.y, s.p.z); dents.push(d);
  }
  // orbites rondes, pupilles minuscules qui ne clignent jamais
  for (const c of [-1, 1]) {
    const s = surface(c * 0.44, 0.022, 0.002), ry = Math.atan2(s.n.x, s.n.z), disque = (r: number, e: number, y = 0) => new THREE.CircleGeometry(r, 12).toNonIndexed().scale(1, 1.12, 1).rotateY(ry).translate(s.p.x + s.n.x * e, s.p.y + y, s.p.z + s.n.z * e);
    trous.push(disque(0.0245, 0)); dents.push(disque(0.0068, 0.0015), new THREE.TorusGeometry(0.0195, 0.0011, 4, 14).toNonIndexed().rotateY(ry).translate(s.p.x + s.n.x * 0.001, s.p.y, s.p.z + s.n.z * 0.001));
  }
  const nu = (l: THREE.BufferGeometry[]) => { const m = mergeGeometries(l.map((x) => { const y = new THREE.BufferGeometry(); y.setAttribute('position', x.attributes.position); return y; })); m.computeVertexNormals(); return m; };
  g.add(new THREE.Mesh(nu(trous), noir), new THREE.Mesh(nu(dents), email)); g.traverse((o) => { o.frustumCulled = false; });
  return g;
}

export function geoCheveux(c: Coiffure) {
  const calotte = new THREE.SphereGeometry(1, 11, 5, 0, Math.PI * 2, 0, 1.75).toNonIndexed().scale(0.09, 0.105, 0.112).rotateX(-0.42).translate(0, 0.035, -0.014);
  calotte.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(calotte.attributes.position.count * 2).map((_, i) => (i & 1 ? 0.98 : 0.02)), 2));
  const l: THREE.BufferGeometry[] = [calotte];
  // frange
  const frange: [number, number, number][] = c === 'soeur' ? [[-0.055, -0.005, 0.02], [-0.03, 0.002, 0.021], [0, 0, 0.022], [0.03, 0.003, 0.021], [0.055, -0.004, 0.02]] : [[-0.06, -0.05, 0.02], [-0.036, -0.012, 0.022], [-0.008, -0.028, 0.02], [0.022, 0, 0.021], [0.05, -0.03, 0.021]];
  for (const [x, bas, w] of frange) l.push(meche([x * 0.7, 0.115, 0.045], [x * 1.05, 0.055, 0.1], [x * 1.3 + 0.008, bas, 0.103], w));
  // tempes
  const lt = c === 'soeur' ? -0.12 : c === 'longs' ? -0.24 : c === 'heros' ? -0.115 : -0.04;
  for (const s of [-1, 1]) { l.push(meche([s * 0.07, 0.07, 0.03], [s * 0.093, -0.01, 0.052], [s * 0.076, lt, 0.062], 0.02)); l.push(meche([s * 0.075, 0.07, -0.02], [s * 0.098, -0.03, -0.01], [s * 0.088, lt * 0.8, 0.004], 0.03)); }
  // nuque
  const long = { heros: -0.17, soeur: -0.13, longs: -0.42, courts: -0.08 }[c];
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.42, x = Math.sin(a), z = -Math.cos(a), k = 1 + 0.18 * ((i * 7) % 3);
    l.push(meche([x * 0.075, 0.06, z * 0.085], [x * 0.102, -0.05 + long * 0.2, z * 0.118], [x * 0.1, long * k, z * (c === 'heros' ? 0.15 : 0.11)], 0.036));
  }
  if (c === 'heros') { // épis
    l.push(meche([0.01, 0.13, 0.01], [0.04, 0.17, -0.02], [0.075, 0.175, -0.075], 0.018)); l.push(meche([-0.03, 0.125, -0.02], [-0.06, 0.155, -0.06], [-0.105, 0.14, -0.1], 0.02));
  }
  return mergeGeometries(l.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('normal'); return h; }));
}

/** Longs cheveux raides, en lames plates : `part` 0 ou 1 pour alterner deux teintes. */
export function cheveuxLisses(part: number, long = 0.5) {
  const l: THREE.BufferGeometry[] = [];
  if (!part) l.push(new THREE.SphereGeometry(1, 13, 6, 0, Math.PI * 2, 0, 1.72).toNonIndexed().scale(0.088, 0.1, 0.11).rotateX(-0.36).translate(0, 0.036, -0.014));
  // rideau arrière et côtés
  for (let i = 0; i < 23; i++) { if (i % 2 !== part) continue; const a = -2.02 + (i / 22) * 4.04, x = Math.sin(a), z = -Math.cos(a), k = 0.86 + 0.14 * Math.abs(Math.sin(i * 2.7)); l.push(lame([x * 0.05, 0.115, z * 0.062], [x * 0.098, 0.0, z * 0.114], [x * 0.115, -long * k, z * 0.1 - 0.012], 0.0165)); }
  // deux longues mèches devant les épaules
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if ((i + (s > 0 ? 1 : 0)) % 2 === part) l.push(lame([s * 0.05, 0.11, 0.038], [s * (0.086 - i * 0.004), -0.02, 0.05 + i * 0.013], [s * (0.088 - i * 0.012), -long * (0.92 - i * 0.12), 0.068 + i * 0.012], 0.013));
  // frange effilée, qui tombe un peu sur un oeil
  [[-0.062, -0.028], [-0.044, 0.004], [-0.026, -0.022], [-0.008, -0.036], [0.012, 0.006], [0.032, -0.008], [0.05, 0.004], [0.066, -0.03]].forEach(([x, y], i) => { if (i % 2 === part) l.push(lame([x * 0.45, 0.128, 0.03], [x * 0.95, 0.062, 0.096], [x * 1.12 + 0.006, y, 0.101], 0.0125)); });
  return mergeGeometries(l.map((g) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.computeVertexNormals(); return h; }));
}
/** Lame de cheveux : presque aussi large en bas qu'en haut, coupée en biseau. */
export function lame(a: P, b: P, c: P, w: number) {
  const [A, B, C] = [a, b, c].map((v) => new THREE.Vector3(...v)), out = B.clone().setY(0).normalize(), pos: number[] = [];
  const r = [A, B, C].map((p, i) => { const d = (i ? p.clone().sub(i === 1 ? A : B) : B.clone().sub(A)).normalize(), s = new THREE.Vector3().crossVectors(d, out).normalize().multiplyScalar(w * [0.8, 1.15, 0.62][i]); return [p.clone().add(s), p.clone().addScaledVector(out, w * 0.42), p.clone().sub(s)]; });
  r[2][0].y -= w * 1.6; const t = (...v: THREE.Vector3[]) => v.forEach((q) => pos.push(q.x, q.y, q.z));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; t(r[i][j], r[i][k], r[i + 1][k], r[i][j], r[i + 1][k], r[i + 1][j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}

/** Visage de la petite soeur : grands yeux gris, cernes légers, moue. */
export function visageSoeur() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  const halo = (a: number, b: number, r: number, k: string) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, k); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
  halo(70, 168, 34, 'rgba(205,130,120,.35)'); halo(186, 168, 34, 'rgba(205,130,120,.35)'); halo(128, 178, 14, 'rgba(190,130,120,.4)');
  for (const s of [-1, 1]) {
    x.save(); x.translate(128 + s * 50, 140); x.scale(s, 1);
    halo(0, 8, 36, 'rgba(120,84,90,.45)');
    x.fillStyle = '#dfe3e2'; x.beginPath(); x.moveTo(-25, 3); x.quadraticCurveTo(-8, -27, 25, -13); x.quadraticCurveTo(29, 10, 8, 20); x.quadraticCurveTo(-15, 21, -25, 3); x.fill(); x.save(); x.clip();
    const ir = x.createLinearGradient(0, -20, 0, 20); ir.addColorStop(0, '#2c3036'); ir.addColorStop(0.55, '#767e85'); ir.addColorStop(1, '#b4bcc0'); x.fillStyle = ir; x.beginPath(); x.ellipse(2, 0, 17, 20, 0, 0, 7); x.fill();
    x.fillStyle = '#0d0f13'; x.beginPath(); x.ellipse(2, 1, 6.5, 8.5, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(14,16,24,.55)'; x.fillRect(-30, -30, 62, 17); x.restore();
    x.fillStyle = '#fff'; x.fillRect(s > 0 ? -8 : 4, -11, 6, 6); x.strokeStyle = '#1f1d22'; x.lineCap = 'round'; x.lineWidth = 5.5; x.beginPath(); x.moveTo(-26, 4); x.quadraticCurveTo(-8, -28, 27, -13); x.stroke();
    x.lineWidth = 2; for (const k of [0, 1, 2]) { x.beginPath(); x.moveTo(19 + k * 3, -15 + k * 3); x.lineTo(28 + k * 3, -23 + k * 5); x.stroke(); } x.strokeStyle = 'rgba(70,45,50,.7)'; x.beginPath(); x.moveTo(-14, 19); x.quadraticCurveTo(4, 25, 20, 13); x.stroke();
    x.strokeStyle = 'rgba(120,112,112,.8)'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(-17, -33); x.quadraticCurveTo(6, -43, 27, -33); x.stroke(); x.restore();
  }
  x.strokeStyle = '#8a4a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(114, 213); x.quadraticCurveTo(121, 208, 128, 211); x.quadraticCurveTo(135, 208, 142, 214); x.stroke(); halo(128, 219, 12, 'rgba(190,100,100,.5)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}

/** Visage peint sur 128 pixels : grands yeux, presque pas de bouche. */
export function visage(o: { iris?: string; clos?: boolean; trait?: string; fissure?: boolean }) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const tr = o.trait ?? '#191a24'; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const s of [-1, 1]) {
    x.save(); x.translate(64 + s * 25, 72); x.scale(s, 1);
    x.strokeStyle = tr; x.fillStyle = tr;
    if (o.clos) {
      x.lineWidth = 3.4; x.beginPath(); x.moveTo(-13, 1); x.quadraticCurveTo(0, 10, 14, 0); x.stroke();
      x.lineWidth = 1.8; for (const k of [4, 9, 13]) { x.beginPath(); x.moveTo(k, 6 - k * 0.3); x.lineTo(k + 4, 10 - k * 0.3); x.stroke(); }
    } else {
      x.fillStyle = '#e9ecea'; x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(-3, -13, 13, -7); x.quadraticCurveTo(14, 5, 4, 11); x.quadraticCurveTo(-8, 11, -12, 0); x.fill();
      x.save(); x.clip();
      x.fillStyle = o.iris ?? '#8fa0a8'; x.beginPath(); x.ellipse(1, 0, 8, 12, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(10,14,26,.62)'; x.fillRect(-14, -14, 30, 11);
      x.fillStyle = '#0b0d14'; x.beginPath(); x.ellipse(1, 1, 3.4, 6, 0, 0, 7); x.fill();
      x.restore(); x.fillStyle = '#fff'; x.fillRect(-4 * s - 1, -6, 4, 4);
      x.lineWidth = 4.2; x.beginPath(); x.moveTo(-13, 1); x.quadraticCurveTo(-3, -14, 15, -7); x.stroke();
      x.lineWidth = 2.4; x.beginPath(); x.moveTo(13, -8); x.lineTo(19, -12); x.stroke();
      x.lineWidth = 1.3; x.beginPath(); x.moveTo(-5, 12); x.lineTo(5, 12); x.stroke();
    }
    x.lineWidth = 2.6; x.beginPath(); x.moveTo(-10, -19); x.quadraticCurveTo(3, -24, 15, -18); x.stroke();
    x.restore();
  }
  x.strokeStyle = tr; x.lineWidth = 1.6; x.beginPath(); x.moveTo(57, 107); x.quadraticCurveTo(64, 105.5, 71, 107); x.stroke();
  if (o.fissure) { x.lineWidth = 1.6; x.beginPath(); x.moveTo(94, 20); [[84, 38], [92, 50], [86, 64], [93, 84], [87, 98], [94, 112]].forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); x.beginPath(); x.moveTo(86, 64); x.lineTo(76, 56); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}

export type Coup = 'pied' | 'crosse' | 'casque' | 'ecrase' | 'genou' | 'coude' | 'retourne' | 'balayage' | 'epaule' | 'bout' | 'lame' | 'brise' | 'rafale' | 'projette' | 'decolle' | 'acheve';
/** Les longs enchaînements : durée en secondes, et l'instant de chaque impact (0 à 1). Le dernier est celui qui tue. */
export const LONGS: Partial<Record<Coup, { duree: number; impacts: number[] }>> = {
  lame: { duree: 1.62, impacts: [0.28, 0.45, 0.66] }, brise: { duree: 1.7, impacts: [0.28, 0.51, 0.75] }, rafale: { duree: 1.8, impacts: [0.28, 0.55, 0.64, 0.73] }, projette: { duree: 1.7, impacts: [0.24, 0.6, 0.8] }, decolle: { duree: 1.9, impacts: [0.42, 0.54, 0.74] }, acheve: { duree: 1.55, impacts: [0.32, 0.62] },
};
/** Pour chaque coup : distance de l'ennemi, hauteur de l'impact, projection en mètres, dégâts. */
export const EFFETS: Record<Coup, { dist: number; haut: number; force: number; degats: number }> = {
  pied: { dist: 1.45, haut: 1.05, force: 7, degats: 0.6 }, crosse: { dist: 1.02, haut: 1.45, force: 5, degats: 0.7 }, casque: { dist: 1.02, haut: 1.5, force: 6, degats: 0.6 }, ecrase: { dist: 0.6, haut: 0.15, force: 0, degats: 9 },
  genou: { dist: 0.86, haut: 1.1, force: 4, degats: 0.8 }, coude: { dist: 0.95, haut: 1.5, force: 5, degats: 0.7 }, retourne: { dist: 1.35, haut: 1.2, force: 9, degats: 0.8 }, balayage: { dist: 1.2, haut: 0.3, force: 2.5, degats: 0.6 }, epaule: { dist: 0.85, haut: 1.3, force: 8, degats: 0.6 }, bout: { dist: 1, haut: 1.2, force: 6, degats: 9 },
  lame: { dist: 0.82, haut: 1.4, force: 3, degats: 9 }, brise: { dist: 0.86, haut: 1.2, force: 2, degats: 9 }, rafale: { dist: 1.05, haut: 0.35, force: 0.6, degats: 9 }, projette: { dist: 0.9, haut: 0.3, force: 0.8, degats: 9 }, decolle: { dist: 1, haut: 2.1, force: 5, degats: 5 }, acheve: { dist: 1.02, haut: 0.7, force: 1.2, degats: 9 },
};
type Posture = Record<string, P>;
const GARDE: Posture = { b: [0.05, -0.3, 0], t: [0.12, -0.1, 0], h: [0, 0.35, 0], e0: [-0.9, 0, 0.1], c0: [-1.3, 0, 0], e1: [-0.7, 0, -0.15], c1: [-1.5, 0, 0], j0: [0.25, 0, 0.05], g0: [0.35, 0, 0], j1: [-0.45, 0, -0.05], g1: [0.4, 0, 0], o: [0, -0.06, 0] };
/** Garde, armé, impact, suite, garde. */
const COUPS: Record<Coup, [number, Posture, 1?][]> = {
  pied: [[0, GARDE], [0.24, { ...GARDE, b: [-0.12, 0.35, 0], t: [0.3, -0.2, 0], j0: [-1.95, 0, 0.08], g0: [2.1, 0, 0], p0: [-0.3, 0, 0], j1: [0.1, 0, 0], g1: [0.32, 0, 0], e0: [-0.5, 0, 0.7], e1: [-1.1, 0, -0.4], o: [0, -0.03, -0.05] }], [0.42, { b: [-0.5, 0.75, 0], t: [0.1, -0.35, 0], h: [0.35, -0.3, 0], j0: [-1.35, 0, 0.1], g0: [0.06, 0, 0], p0: [-0.45, 0, 0], j1: [0.42, 0, 0], g1: [0.08, 0, 0], e0: [0.5, 0, 0.75], c0: [-0.7, 0, 0], e1: [-0.9, 0, -0.9], c1: [-0.9, 0, 0], o: [0, 0.02, 0.34] }], [0.62, { b: [-0.42, 0.7, 0], t: [0.15, -0.3, 0], h: [0.3, -0.3, 0], j0: [-1.25, 0, 0.1], g0: [0.3, 0, 0], p0: [-0.4, 0, 0], j1: [0.36, 0, 0], g1: [0.14, 0, 0], e0: [0.35, 0, 0.7], c0: [-0.8, 0, 0], e1: [-0.8, 0, -0.8], c1: [-1, 0, 0], o: [0, 0, 0.34] }], [1, GARDE]],
  crosse: [[0, GARDE], [0.24, { ...GARDE, b: [0, -0.75, 0], t: [-0.05, -0.55, -0.1], h: [0, 0.9, 0], e0: [-2.6, 0, 0.75], c0: [-1.5, 0, 0], e1: [-1.4, 0, -0.1], c1: [-0.3, 0, 0], o: [0, 0.02, -0.08] }], [0.42, { b: [0.25, 0.7, 0], t: [0.35, 0.55, 0.12], h: [0.1, -0.8, 0], e0: [-1.35, 0, -0.75], c0: [-0.35, 0, 0], e1: [0.2, 0, -0.5], c1: [-1.6, 0, 0], j0: [0.55, 0, 0], g0: [0.25, 0, 0], j1: [-0.8, 0, 0], g1: [0.65, 0, 0], o: [0, -0.13, 0.36] }], [0.62, { b: [0.32, 0.95, 0], t: [0.42, 0.7, 0.18], h: [0.1, -0.9, 0], e0: [-0.7, 0, -1.05], c0: [-0.6, 0, 0], e1: [0.3, 0, -0.5], c1: [-1.6, 0, 0], j0: [0.6, 0, 0], g0: [0.25, 0, 0], j1: [-0.85, 0, 0], g1: [0.7, 0, 0], o: [0, -0.16, 0.38] }], [1, GARDE]],
  casque: [[0, GARDE], [0.24, { ...GARDE, b: [-0.15, 0, 0], t: [-0.4, 0, 0], h: [-0.45, 0, 0], e0: [-1.5, 0, 0.15], c0: [-0.75, 0, 0], e1: [-1.55, 0, -0.1], c1: [-0.35, 0, 0], o: [0, 0.03, -0.1] }], [0.42, { b: [0.35, 0, 0], t: [0.62, 0, 0], h: [0.5, 0, 0], e0: [-1.2, 0, 0.3], c0: [-1.7, 0, 0], e1: [-1.3, 0, -0.25], c1: [-1.8, 0, 0], j0: [0.5, 0, 0], g0: [0.3, 0, 0], j1: [-0.8, 0, 0], g1: [0.7, 0, 0], o: [0, -0.12, 0.38] }], [0.6, { b: [0.1, 0, 0], t: [0.1, 0, 0], h: [0.1, 0, 0], e0: [-1.55, 0, 0.1], c0: [-0.12, 0, 0], e1: [-1.55, 0, -0.1], c1: [-0.08, 0, 0], j0: [0.5, 0, 0], g0: [0.3, 0, 0], j1: [-0.7, 0, 0], g1: [0.6, 0, 0], o: [0, -0.1, 0.36] }], [1, GARDE]],
  // il l'attrape par la nuque et la descend sur son genou
  genou: [[0, GARDE], [0.24, { ...GARDE, b: [0.12, 0, 0], t: [0.2, 0, 0], e0: [-1.75, 0, 0.12], c0: [-0.35, 0, 0], e1: [-1.75, 0, -0.12], c1: [-0.3, 0, 0], j1: [0.5, 0, 0], g1: [0.5, 0, 0], j0: [-0.2, 0, 0], g0: [0.25, 0, 0], o: [0, -0.04, 0.1] }], [0.42, { b: [-0.2, 0.15, 0], t: [0.5, 0, 0], h: [0.35, 0, 0], e0: [-0.75, 0, 0.2], c0: [-1.65, 0, 0], e1: [-0.75, 0, -0.2], c1: [-1.65, 0, 0], j1: [-1.95, 0, 0.05], g1: [2.15, 0, 0], p1: [0.5, 0, 0], j0: [0.22, 0, 0], g0: [0.06, 0, 0], p0: [0.25, 0, 0], o: [0, 0.06, 0.4] }], [0.6, { b: [-0.1, 0.1, 0], t: [0.35, 0, 0], h: [0.2, 0, 0], e0: [-1.35, 0, 0.1], c0: [-0.3, 0, 0], e1: [-1.4, 0, -0.1], c1: [-0.25, 0, 0], j1: [-1.3, 0, 0.05], g1: [1.5, 0, 0], j0: [0.15, 0, 0], g0: [0.1, 0, 0], o: [0, 0, 0.38] }], [1, GARDE]],
  // coude en crochet, tout le dos derrière
  coude: [[0, GARDE], [0.24, { ...GARDE, b: [0, 0.85, 0], t: [-0.05, 0.6, 0.1], h: [0, -0.9, 0], e1: [-1.3, 0, -1.0], c1: [-2.35, 0, 0], e0: [-0.5, 0, 0.3], c0: [-1.7, 0, 0], o: [0, -0.02, -0.06] }], [0.42, { b: [0.15, -0.75, 0], t: [0.18, -0.65, -0.1], h: [0, 0.95, 0], e1: [-1.5, 0.35, 0.35], c1: [-2.45, 0, 0], e0: [0.35, 0, 0.45], c0: [-1.6, 0, 0], j1: [-0.75, 0, 0], g1: [0.6, 0, 0], j0: [0.5, 0, 0], g0: [0.25, 0, 0], o: [0, -0.12, 0.42] }], [0.6, { b: [0.18, -1.05, 0], t: [0.2, -0.8, -0.14], h: [0, 1.2, 0], e1: [-1.35, 0.4, 0.55], c1: [-2.3, 0, 0], e0: [0.4, 0, 0.45], c0: [-1.6, 0, 0], j1: [-0.8, 0, 0], g1: [0.65, 0, 0], j0: [0.55, 0, 0], g0: [0.25, 0, 0], o: [0, -0.14, 0.44] }], [1, GARDE]],
  // il pivote, et le talon part dans le dos
  retourne: [[0, GARDE], [0.24, { ...GARDE, b: [0.05, 2.1, 0], t: [0.2, 0.5, 0], h: [0, 0.9, 0], e0: [-0.5, 0, 0.3], c0: [-1.9, 0, 0], e1: [-0.5, 0, -0.3], c1: [-1.9, 0, 0], j0: [-0.9, 0, 0], g0: [1.7, 0, 0], j1: [0.05, 0, 0], g1: [0.35, 0, 0], o: [0, -0.08, 0.05] }], [0.42, { b: [-0.72, 3.14, 0], t: [0.25, 0.3, 0], h: [-0.3, 0.8, 0], e0: [0.4, 0, 0.6], c0: [-1.2, 0, 0], e1: [-0.6, 0, -0.5], c1: [-1.6, 0, 0], j0: [0.88, 0, 0], g0: [0.04, 0, 0], p0: [-0.5, 0, 0], j1: [-0.7, 0, 0], g1: [0.1, 0, 0], o: [0, 0.02, 0.3] }], [0.6, { b: [-0.6, 3.4, 0], t: [0.25, 0.3, 0], h: [-0.2, 0.8, 0], e0: [0.3, 0, 0.6], c0: [-1.3, 0, 0], e1: [-0.6, 0, -0.5], c1: [-1.6, 0, 0], j0: [0.6, 0, 0], g0: [0.5, 0, 0], j1: [-0.6, 0, 0], g1: [0.15, 0, 0], o: [0, 0, 0.28] }], [1, { ...GARDE, b: [0.05, 5.98, 0] }]],
  // un genou à terre, la jambe fauche tout
  balayage: [[0, GARDE], [0.24, { ...GARDE, b: [0.15, -1.1, 0], t: [0.35, -0.3, 0], h: [-0.2, 1.1, 0], j1: [-1.75, 0, -0.1], g1: [2.3, 0, 0], j0: [-0.7, 0, 0.5], g0: [1.2, 0, 0], e1: [-0.6, 0, -0.8], c1: [-0.6, 0, 0], e0: [-0.4, 0, 0.8], o: [0, -0.46, 0] }], [0.42, { b: [-0.1, 0.35, 0], t: [0.35, -0.4, 0], h: [-0.1, 0.1, 0], j1: [-1.75, 0, -0.15], g1: [2.35, 0, 0], j0: [-1.42, 0, 0.12], g0: [0.03, 0, 0], p0: [-0.3, 0, 0], e1: [0.5, 0, -0.9], c1: [-0.2, 0, 0], e0: [-0.5, 0, 0.9], c0: [-0.9, 0, 0], o: [0, -0.52, 0.1] }], [0.62, { b: [-0.05, 1.5, 0], t: [0.35, -0.5, 0], h: [-0.1, -1, 0], j1: [-1.75, 0, -0.15], g1: [2.3, 0, 0], j0: [-1.35, 0, 0.3], g0: [0.1, 0, 0], e1: [0.5, 0, -0.9], c1: [-0.2, 0, 0], e0: [-0.5, 0, 0.9], c0: [-0.9, 0, 0], o: [0, -0.48, 0.08] }], [1, GARDE]],
  // tout le poids dans l'épaule
  epaule: [[0, GARDE], [0.24, { ...GARDE, b: [0.25, 0.5, 0], t: [0.35, 0.3, 0], h: [-0.4, -0.6, 0], e1: [-0.7, 0, -0.1], c1: [-2.2, 0, 0], e0: [0.3, 0, 0.25], c0: [-1.5, 0, 0], j1: [-0.9, 0, 0], g1: [1.2, 0, 0], j0: [0.5, 0, 0], g0: [0.8, 0, 0], o: [0, -0.2, -0.18] }], [0.42, { b: [0.42, 1.0, 0], t: [0.4, 0.45, 0.1], h: [-0.4, -1.1, 0], e1: [-0.8, 0, -0.25], c1: [-2.3, 0, 0], e0: [0.6, 0, 0.35], c0: [-1.2, 0, 0], j1: [-1.0, 0, 0], g1: [0.7, 0, 0], j0: [0.75, 0, 0], g0: [0.12, 0, 0], p0: [0.5, 0, 0], o: [0, -0.16, 0.56] }], [0.62, { b: [0.36, 1.05, 0], t: [0.35, 0.45, 0.1], h: [-0.3, -1.1, 0], e1: [-1.1, 0, -0.5], c1: [-1.4, 0, 0], e0: [0.6, 0, 0.35], c0: [-1.2, 0, 0], j1: [-0.95, 0, 0], g1: [0.7, 0, 0], j0: [0.7, 0, 0], g0: [0.12, 0, 0], o: [0, -0.15, 0.62] }], [1, GARDE]],
  // il la tient à bout de bras, le canon contre elle
  bout: [[0, GARDE], [0.24, { ...GARDE, b: [0.05, -0.35, 0], t: [0.05, -0.15, 0], h: [0.05, 0.45, 0], e1: [-1.6, 0, 0.1], c1: [-0.1, 0, 0], e0: [0.55, 0, 0.12], c0: [-1.95, 0, 0], j1: [-0.55, 0, 0], g1: [0.4, 0, 0], j0: [0.4, 0, 0], g0: [0.2, 0, 0], o: [0, -0.07, 0.14] }], [0.42, { b: [0.05, 0.12, 0], t: [0.08, 0.1, 0], h: [0.1, -0.15, 0], e1: [-1.55, 0, 0.18], c1: [-0.35, 0, 0], e0: [-0.35, 0, 0.05], c0: [-1.2, 0, 0], j1: [-0.6, 0, 0], g1: [0.45, 0, 0], j0: [0.45, 0, 0], g0: [0.15, 0, 0], o: [0, -0.08, 0.24] }], [0.56, { b: [-0.12, -0.25, 0], t: [-0.12, -0.2, 0], h: [0.12, 0.4, 0], e1: [-1.35, 0, -0.5], c1: [-0.2, 0, 0], e0: [-0.9, 0, 0.25], c0: [-1.55, 0, 0], j1: [-0.5, 0, 0], g1: [0.35, 0, 0], j0: [0.5, 0, 0], g0: [0.25, 0, 0], o: [0, -0.04, 0.12] }], [1, GARDE]],
  // trois coups de lame : le ventre, les côtes, la gorge. Il ne la lâche pas
  lame: [[0, GARDE], [0.17, { ...GARDE, b: [0.05, 0.4, 0], t: [0.08, 0.35, 0], h: [0, -0.6, 0], e0: [-1.35, 0, 0.15], c0: [-0.95, 0, 0], e1: [0.6, 0, -0.35], c1: [-1.95, 0, 0], j1: [0.4, 0, 0], g1: [0.4, 0, 0], j0: [-0.5, 0, 0], g0: [0.5, 0, 0], o: [0, -0.08, 0.14] }], [0.28, { b: [0.12, -0.5, 0], t: [0.2, -0.45, 0], h: [0, 0.7, 0], e0: [-1.3, 0, 0.3], c0: [-1.3, 0, 0], e1: [-0.95, 0, 0.1], c1: [-0.2, 0, 0], j1: [-0.8, 0, 0], g1: [0.7, 0, 0], j0: [0.55, 0, 0], g0: [0.2, 0, 0], o: [0, -0.13, 0.38] }, 1], [0.36, { b: [0.08, 0.1, 0], t: [0.1, 0.15, 0], h: [0.1, -0.1, 0], e0: [-1.35, 0, 0.25], c0: [-1.2, 0, 0], e1: [0.45, 0, -0.45], c1: [-1.7, 0, 0], j1: [-0.7, 0, 0], g1: [0.6, 0, 0], j0: [0.45, 0, 0], g0: [0.2, 0, 0], o: [0, -0.1, 0.3] }], [0.45, { b: [-0.05, -0.65, 0], t: [-0.05, -0.55, 0.1], h: [0.1, 0.9, 0], e0: [-1.4, 0, 0.3], c0: [-1.4, 0, 0], e1: [-1.55, 0, 0.25], c1: [-0.25, 0, 0], j1: [-0.85, 0, 0], g1: [0.75, 0, 0], j0: [0.6, 0, 0], g0: [0.15, 0, 0], o: [0, -0.02, 0.42] }, 1], [0.57, { b: [-0.12, 0.35, 0], t: [-0.25, 0.35, 0], h: [0.15, -0.4, 0], e0: [-1.5, 0, 0.1], c0: [-0.9, 0, 0], e1: [-2.7, 0, -0.35], c1: [-1.25, 0, 0], j1: [-0.6, 0, 0], g1: [0.5, 0, 0], j0: [0.4, 0, 0], g0: [0.2, 0, 0], o: [0, 0.03, 0.26] }], [0.66, { b: [0.3, -0.4, 0], t: [0.5, -0.4, 0], h: [0.3, 0.5, 0], e0: [-1.15, 0, 0.35], c0: [-1.5, 0, 0], e1: [-1.1, 0, 0.3], c1: [-0.3, 0, 0], j1: [-1.05, 0, 0], g1: [1, 0, 0], j0: [0.6, 0, 0], g0: [0.5, 0, 0], o: [0, -0.26, 0.42] }, 1], [0.82, { b: [0.34, -0.15, 0], t: [0.55, -0.1, 0], h: [0.35, 0.2, 0], e0: [-1.0, 0, 0.35], c0: [-1.4, 0, 0], e1: [-0.95, 0, 0.55], c1: [-0.4, 0, 0], j1: [-1.05, 0, 0], g1: [1.1, 0, 0], j0: [0.6, 0, 0], g0: [0.6, 0, 0], o: [0, -0.3, 0.42] }], [1, GARDE]],
  // il lui prend les bras : le front, le genou, puis les deux poings sur la nuque
  brise: [[0, GARDE], [0.17, { ...GARDE, b: [-0.1, 0, 0], t: [-0.35, 0, 0], h: [-0.4, 0, 0], e0: [-1.4, 0, 0.35], c0: [-0.9, 0, 0], e1: [-1.4, 0, -0.35], c1: [-0.9, 0, 0], o: [0, 0.02, 0.02] }], [0.28, { b: [0.3, 0, 0], t: [0.6, 0, 0], h: [0.5, 0, 0], e0: [-1.0, 0, 0.45], c0: [-1.7, 0, 0], e1: [-1.0, 0, -0.45], c1: [-1.7, 0, 0], j0: [0.4, 0, 0], g0: [0.3, 0, 0], j1: [-0.7, 0, 0], g1: [0.6, 0, 0], o: [0, -0.1, 0.36] }, 1], [0.4, { b: [0.1, 0, 0], t: [0.2, 0, 0], h: [0.1, 0, 0], e0: [-1.75, 0, 0.12], c0: [-0.3, 0, 0], e1: [-1.75, 0, -0.12], c1: [-0.3, 0, 0], j1: [0.45, 0, 0], g1: [0.5, 0, 0], j0: [-0.2, 0, 0], g0: [0.2, 0, 0], o: [0, -0.03, 0.14] }], [0.51, { b: [-0.22, 0.15, 0], t: [0.5, 0, 0], h: [0.35, 0, 0], e0: [-0.7, 0, 0.2], c0: [-1.65, 0, 0], e1: [-0.7, 0, -0.2], c1: [-1.65, 0, 0], j1: [-2.0, 0, 0.05], g1: [2.2, 0, 0], p1: [0.5, 0, 0], j0: [0.22, 0, 0], g0: [0.06, 0, 0], o: [0, 0.08, 0.4] }, 1], [0.64, { b: [-0.1, 0, 0], t: [-0.35, 0, 0], h: [-0.1, 0, 0], e0: [-2.9, 0, 0.25], c0: [-0.75, 0, 0], e1: [-2.9, 0, -0.25], c1: [-0.75, 0, 0], j1: [-0.5, 0, 0], g1: [0.4, 0, 0], j0: [0.2, 0, 0], g0: [0.1, 0, 0], o: [0, 0.05, 0.2] }], [0.75, { b: [0.45, 0, 0], t: [0.75, 0, 0], h: [0.3, 0, 0], e0: [-0.9, 0, 0.2], c0: [-0.25, 0, 0], e1: [-0.9, 0, -0.2], c1: [-0.25, 0, 0], j1: [-1.3, 0, 0], g1: [1.5, 0, 0], j0: [0.2, 0, 0], g0: [1.2, 0, 0], o: [0, -0.4, 0.3] }, 1], [0.86, { b: [0.42, 0, 0], t: [0.7, 0, 0], h: [0.1, 0, 0], e0: [-0.8, 0, 0.25], c0: [-0.35, 0, 0], e1: [-0.8, 0, -0.25], c1: [-0.35, 0, 0], j1: [-1.3, 0, 0], g1: [1.5, 0, 0], j0: [0.2, 0, 0], g0: [1.2, 0, 0], o: [0, -0.38, 0.28] }], [1, GARDE]],
  // il fauche les jambes, pose la botte, et vide ce qu'il faut
  rafale: [[0, GARDE], [0.16, { ...GARDE, b: [0.15, -1.0, 0], t: [0.35, -0.3, 0], h: [-0.2, 1, 0], j1: [-1.7, 0, -0.1], g1: [2.2, 0, 0], j0: [-0.6, 0, 0.5], g0: [1.2, 0, 0], e1: [-0.6, 0, -0.8], c1: [-0.6, 0, 0], e0: [-0.4, 0, 0.8], o: [0, -0.44, 0] }], [0.28, { b: [-0.1, 0.4, 0], t: [0.35, -0.4, 0], h: [-0.1, 0.1, 0], j1: [-1.75, 0, -0.15], g1: [2.35, 0, 0], j0: [-1.42, 0, 0.12], g0: [0.03, 0, 0], e1: [0.5, 0, -0.9], c1: [-0.2, 0, 0], e0: [-0.5, 0, 0.9], c0: [-0.9, 0, 0], o: [0, -0.5, 0.1] }, 1], [0.47, { b: [0.05, -0.15, 0], t: [0.25, -0.1, 0], h: [0.45, 0.1, 0], j1: [-1.15, 0, -0.05], g1: [1.25, 0, 0], p1: [-0.1, 0, 0], j0: [0.12, 0, 0], g0: [0.12, 0, 0], e0: [-0.75, 0, 0.05], c0: [-0.2, 0, 0], e1: [-0.6, 0, -0.5], c1: [-0.9, 0, 0], o: [0, -0.04, 0.18] }], [0.55, { b: [-0.02, -0.25, 0], t: [0.1, -0.15, 0], h: [0.45, 0.1, 0], j1: [-1.15, 0, -0.05], g1: [1.25, 0, 0], j0: [0.14, 0, 0], g0: [0.12, 0, 0], e0: [-1.0, 0, 0.05], c0: [-0.3, 0, 0], e1: [-0.6, 0, -0.55], c1: [-0.9, 0, 0], o: [0, -0.04, 0.14] }, 1], [0.6, { b: [0.05, -0.15, 0], t: [0.25, -0.1, 0], h: [0.45, 0.1, 0], j1: [-1.15, 0, -0.05], g1: [1.25, 0, 0], j0: [0.12, 0, 0], g0: [0.12, 0, 0], e0: [-0.75, 0, 0.05], c0: [-0.2, 0, 0], e1: [-0.6, 0, -0.5], c1: [-0.9, 0, 0], o: [0, -0.04, 0.18] }], [0.73, { b: [-0.04, -0.28, 0], t: [0.05, -0.15, 0], h: [0.45, 0.1, 0], j1: [-1.15, 0, -0.05], g1: [1.25, 0, 0], j0: [0.14, 0, 0], g0: [0.12, 0, 0], e0: [-1.05, 0, 0.05], c0: [-0.3, 0, 0], e1: [-0.6, 0, -0.55], c1: [-0.9, 0, 0], o: [0, -0.04, 0.12] }, 1], [0.86, { b: [0.05, -0.15, 0], t: [0.15, -0.1, 0], h: [0.3, 0.1, 0], j1: [-1.1, 0, -0.05], g1: [1.2, 0, 0], j0: [0.12, 0, 0], g0: [0.12, 0, 0], e0: [-0.6, 0, 0.1], c0: [-0.5, 0, 0], e1: [-0.5, 0, -0.5], c1: [-0.9, 0, 0], o: [0, -0.03, 0.14] }], [1, GARDE]],
  // il la charge sur son dos, la fait passer par-dessus, et finit à la botte
  projette: [[0, GARDE], [0.24, { b: [0.25, 0.7, 0], t: [0.3, 0.4, 0], h: [-0.1, -0.8, 0], e0: [-1.5, 0, 0.2], c0: [-1.2, 0, 0], e1: [-1.6, 0, -0.1], c1: [-0.9, 0, 0], j0: [-0.7, 0, 0], g0: [1, 0, 0], j1: [-0.2, 0, 0], g1: [0.8, 0, 0], o: [0, -0.22, 0.3] }, 1], [0.42, { b: [0.4, 2.7, 0], t: [0.35, 0.4, 0], h: [0, 0.2, 0], e0: [-2.4, 0, 0.2], c0: [-1.4, 0, 0], e1: [-2.4, 0, -0.2], c1: [-1.4, 0, 0], j0: [-0.8, 0, 0], g0: [1.1, 0, 0], j1: [-0.5, 0, 0], g1: [1, 0, 0], o: [0, -0.28, 0.2] }], [0.6, { b: [0.75, 3.14, 0], t: [0.8, 0, 0], h: [0.3, 0, 0], e0: [-0.9, 0, 0.2], c0: [-0.2, 0, 0], e1: [-0.9, 0, -0.2], c1: [-0.2, 0, 0], j0: [-1.2, 0, 0], g0: [1.2, 0, 0], j1: [-0.6, 0, 0], g1: [0.5, 0, 0], o: [0, -0.3, 0.05] }, 1], [0.71, { b: [0.05, 3.14, 0], t: [0.25, 0, 0], h: [0.4, 0, 0], e0: [-0.3, 0, 0.7], c0: [-0.6, 0, 0], e1: [-0.4, 0, -0.7], c1: [-0.6, 0, 0], j0: [-1.75, 0, 0.05], g0: [1.8, 0, 0], j1: [0, 0, 0], g1: [0.15, 0, 0], o: [0, 0.04, 0] }], [0.8, { b: [0.25, 3.14, 0], t: [0.5, 0, 0], h: [0.45, 0, 0], e0: [0.4, 0, 0.6], c0: [-0.6, 0, 0], e1: [0.3, 0, -0.6], c1: [-0.6, 0, 0], j0: [-0.8, 0, 0.02], g0: [0.55, 0, 0], j1: [0.15, 0, 0], g1: [0.75, 0, 0], o: [0, -0.17, -0.1] }, 1], [0.9, { b: [0.25, 3.3, 0], t: [0.5, 0, 0], h: [0.4, 0, 0], e0: [0.3, 0, 0.6], c0: [-0.7, 0, 0], e1: [0.3, 0, -0.6], c1: [-0.7, 0, 0], j0: [-0.8, 0, 0.02], g0: [0.55, 0, 0], j1: [0.15, 0, 0], g1: [0.75, 0, 0], o: [0, -0.17, -0.1] }], [1, { ...GARDE, b: [0.05, 6.0, 0] }]],
  // trop grand : il lui saute à la gorge, plante deux fois, et repart d'un coup de botte
  decolle: [[0, GARDE], [0.14, { ...GARDE, b: [0.35, 0, 0], t: [0.4, 0, 0], h: [-0.5, 0, 0], e0: [0.5, 0, 0.3], c0: [-0.8, 0, 0], e1: [0.6, 0, -0.3], c1: [-0.8, 0, 0], j0: [-1.1, 0, 0], g0: [1.7, 0, 0], j1: [-0.9, 0, 0], g1: [1.7, 0, 0], o: [0, -0.42, 0] }], [0.32, { b: [-0.15, 0, 0], t: [-0.25, 0.2, 0], h: [-0.1, 0, 0], e0: [-2.6, 0, 0.2], c0: [-0.6, 0, 0], e1: [-2.9, 0, -0.4], c1: [-1.2, 0, 0], j0: [-1.6, 0, 0.35], g0: [1.7, 0, 0], j1: [-1.2, 0, -0.35], g1: [1.9, 0, 0], o: [0, 1.35, 0.55] }], [0.42, { b: [0.15, -0.3, 0], t: [0.35, -0.35, 0], h: [0.25, 0.3, 0], e0: [-1.9, 0, 0.4], c0: [-1.5, 0, 0], e1: [-1.35, 0, 0.25], c1: [-0.25, 0, 0], j0: [-1.7, 0, 0.4], g0: [1.8, 0, 0], j1: [-1.5, 0, -0.4], g1: [1.9, 0, 0], o: [0, 1.42, 0.62] }, 1], [0.48, { b: [-0.1, 0.2, 0], t: [-0.15, 0.25, 0], h: [0.1, 0, 0], e0: [-1.9, 0, 0.4], c0: [-1.4, 0, 0], e1: [-2.8, 0, -0.35], c1: [-1.2, 0, 0], j0: [-1.7, 0, 0.4], g0: [1.8, 0, 0], j1: [-1.5, 0, -0.4], g1: [1.9, 0, 0], o: [0, 1.4, 0.56] }], [0.54, { b: [0.2, -0.35, 0], t: [0.45, -0.4, 0], h: [0.3, 0.35, 0], e0: [-1.9, 0, 0.4], c0: [-1.5, 0, 0], e1: [-1.2, 0, 0.3], c1: [-0.2, 0, 0], j0: [-1.7, 0, 0.4], g0: [1.8, 0, 0], j1: [-1.5, 0, -0.4], g1: [1.9, 0, 0], o: [0, 1.36, 0.64] }, 1], [0.66, { b: [-0.35, 0, 0], t: [-0.1, 0, 0], h: [0.4, 0, 0], e0: [-0.9, 0, 0.8], c0: [-0.7, 0, 0], e1: [-0.9, 0, -0.8], c1: [-0.7, 0, 0], j0: [-1.95, 0, 0.1], g0: [2.1, 0, 0], j1: [-1.9, 0, -0.1], g1: [2.1, 0, 0], o: [0, 1.3, 0.35] }], [0.74, { b: [-0.8, 0, 0], t: [-0.2, 0, 0], h: [0.6, 0, 0], e0: [-0.5, 0, 1.1], c0: [-0.4, 0, 0], e1: [-0.5, 0, -1.1], c1: [-0.4, 0, 0], j0: [-0.9, 0, 0.1], g0: [0.1, 0, 0], j1: [-0.85, 0, -0.1], g1: [0.1, 0, 0], o: [0, 1.25, -0.05] }, 1], [0.9, { b: [0.3, 0, 0], t: [0.45, 0, 0], h: [-0.3, 0, 0], e0: [0.2, 0, 0.7], c0: [-0.5, 0, 0], e1: [-0.9, 0, -0.3], c1: [-0.2, 0, 0], j0: [-1.2, 0, 0], g0: [1.7, 0, 0], j1: [-0.8, 0, 0], g1: [1.8, 0, 0], o: [0, -0.45, -0.35] }], [1, GARDE]],
  // la crosse à deux mains, comme on abat un arbre. Deux fois
  acheve: [[0, GARDE], [0.22, { ...GARDE, b: [-0.15, 0.1, 0], t: [-0.45, 0, 0], h: [0.1, 0, 0], e0: [-2.95, 0, 0.1], c0: [-0.9, 0, 0], e1: [-2.9, 0, 0.25], c1: [-0.9, 0, 0], j1: [-0.6, 0, 0], g1: [0.5, 0, 0], j0: [0.4, 0, 0], g0: [0.2, 0, 0], o: [0, 0.05, 0.1] }], [0.32, { b: [0.4, 0, 0], t: [0.65, 0, 0], h: [0.2, 0, 0], e0: [-1.0, 0, 0.05], c0: [-0.3, 0, 0], e1: [-1.05, 0, 0.3], c1: [-0.35, 0, 0], j1: [-1.1, 0, 0], g1: [1.1, 0, 0], j0: [0.5, 0, 0], g0: [0.4, 0, 0], o: [0, -0.24, 0.36] }, 1], [0.5, { b: [-0.2, -0.1, 0], t: [-0.5, 0, 0], h: [0.15, 0, 0], e0: [-3.05, 0, 0.1], c0: [-1.0, 0, 0], e1: [-3.0, 0, 0.25], c1: [-1.0, 0, 0], j1: [-0.6, 0, 0], g1: [0.5, 0, 0], j0: [0.4, 0, 0], g0: [0.2, 0, 0], o: [0, 0.08, 0.16] }], [0.62, { b: [0.55, 0, 0], t: [0.85, 0, 0], h: [0.2, 0, 0], e0: [-0.8, 0, 0.05], c0: [-0.15, 0, 0], e1: [-0.85, 0, 0.3], c1: [-0.2, 0, 0], j1: [-1.35, 0, 0], g1: [1.5, 0, 0], j0: [0.45, 0, 0], g0: [0.9, 0, 0], o: [0, -0.4, 0.4] }, 1], [0.8, { b: [0.5, 0, 0], t: [0.75, 0, 0], h: [0, 0, 0], e0: [-0.75, 0, 0.05], c0: [-0.25, 0, 0], e1: [-0.8, 0, 0.3], c1: [-0.3, 0, 0], j1: [-1.3, 0, 0], g1: [1.45, 0, 0], j0: [0.45, 0, 0], g0: [0.9, 0, 0], o: [0, -0.38, 0.36] }], [1, GARDE]],
  ecrase: [[0, GARDE], [0.24, { ...GARDE, b: [0.1, 0, 0], t: [0.3, 0, 0], h: [0.4, 0, 0], j0: [-1.7, 0, 0.05], g0: [1.75, 0, 0], j1: [0, 0, 0], g1: [0.15, 0, 0], e0: [-0.3, 0, 0.8], e1: [-0.4, 0, -0.8], o: [0, 0.05, 0] }], [0.42, { b: [0.25, 0, 0], t: [0.5, 0, 0], h: [0.45, 0, 0], j0: [-0.75, 0, 0.02], g0: [0.55, 0, 0], j1: [0.15, 0, 0], g1: [0.75, 0, 0], e0: [0.4, 0, 0.6], c0: [-0.6, 0, 0], e1: [0.3, 0, -0.6], c1: [-0.6, 0, 0], o: [0, -0.17, 0.12] }], [0.66, { b: [0.25, 0, 0], t: [0.55, 0, 0], h: [0.45, 0, 0], j0: [-0.75, 0, 0.02], g0: [0.55, 0, 0], j1: [0.15, 0, 0], g1: [0.75, 0, 0], e0: [0.35, 0, 0.55], c0: [-0.7, 0, 0], e1: [0.3, 0, -0.55], c1: [-0.7, 0, 0], o: [0, -0.17, 0.12] }], [1, GARDE]],
};

export interface Allure { v: number; phase: number; pose?: 'marche' | 'vise' | 'genou' | 'arme'; vent?: number }

export class Personnage {
  groupe = new THREE.Group();
  bassin = new THREE.Group(); torse = new THREE.Group(); tete = new THREE.Group();
  epaules: THREE.Group[] = []; coudes: THREE.Group[] = []; mains: THREE.Group[] = [];
  hanches: THREE.Group[] = []; genoux: THREE.Group[] = []; pieds: THREE.Group[] = [];
private pans: { g: THREE.Group[]; a: number; raide?: number }[] = [];
  private k: number; private suivre: (() => void)[] = [];

  /** Lueur des lunettes, pour l'éteindre ou la faire battre. */
  lunettes?: THREE.MeshLambertMaterial;

  constructor(private type: 'heros' | 'soeur' | 'nu') {
    const H = type !== 'soeur';
    this.k = H ? 1 : 0.6;
    const noeud = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    this.groupe.scale.setScalar(this.k); this.groupe.add(this.bassin); this.bassin.position.y = 0.95; this.torse.position.y = 0.1; this.bassin.add(this.torse);
    const cou = noeud(this.torse, 0, 0.42, -0.005); this.tete.position.set(0, H ? 0.19 : 0.176, 0.015); cou.add(this.tete);
    for (const s of [-1, 1]) {
      const e = noeud(this.torse, s * (H ? 0.182 : 0.142), 0.37, -0.005), c = noeud(e, 0, -0.27, 0), m = noeud(c, 0, -0.245, 0); this.epaules.push(e); this.coudes.push(c); this.mains.push(m);
      const h = noeud(this.bassin, s * (H ? 0.085 : 0.06), -0.04, 0), g = noeud(h, 0, -0.43, 0), p = noeud(g, 0, -0.42, 0); this.hanches.push(h); this.genoux.push(g); this.pieds.push(p);
    }
    const os = { bassin: this.bassin, torse: this.torse, cou, tete: this.tete, epaules: this.epaules, coudes: this.coudes, mains: this.mains, hanches: this.hanches, genoux: this.genoux, pieds: this.pieds, pans: this.pans, suivre: this.suivre };
    if (type === 'nu') return; if (H) this.lunettes = habillerSoldat(os); else habillerSoeur(os);
  }

  animer(t: number, a: Allure) {
    const v = Math.min(1.6, a.v / 3.5), p = a.phase * Math.PI, vent = a.vent ?? 1, pose = a.pose ?? 'marche';
    const s = Math.sin(p), c = Math.cos(p);
    this.bassin.position.x = this.bassin.position.z = 0; this.bassin.position.y = 0.95 - Math.abs(s) * 0.02 * v + Math.sin(t * 1.6) * 0.003; this.bassin.rotation.set(0.05 * v, s * 0.1 * v, c * 0.035 * v);
    this.torse.rotation.set(0.07 * v + Math.sin(t * 1.6) * 0.012, -s * 0.2 * v, -c * 0.03 * v); this.tete.rotation.set(-0.05 * v, s * 0.08 * v, 0);
    for (const [i, d] of [[0, 1], [1, -1]]) {
      const b = s * d, m = Math.max(0, c * d);
      this.hanches[i].rotation.set(-b * 0.58 * v - m * 0.22 * v, 0, d * -0.02); this.genoux[i].rotation.x = 0.06 + (m * 0.95 + Math.max(0, -b) * 0.25) * v; this.pieds[i].rotation.x = b * 0.25 * v - m * 0.1;
      this.epaules[i].rotation.set(b * 0.42 * v + 0.03, 0, d * -0.1); this.coudes[i].rotation.set(-0.22 - Math.max(0, -b) * 0.4 * v, 0, 0);
    }
    if (pose === 'vise' || pose === 'arme') {
      const k = pose === 'vise' ? 1 : 0.42;
      this.epaules[0].rotation.set(-1.5 * k, 0.12, 0.1); this.coudes[0].rotation.set(pose === 'vise' ? -0.05 : -1.25, 0, 0);
    }
    if (pose === 'genou') {
      this.bassin.position.y = 0.5; this.bassin.rotation.set(0.1, 0, 0); this.torse.rotation.set(0.32 + Math.sin(t * 1.4) * 0.02, 0, 0); this.tete.rotation.set(0.34, 0, 0);
      this.hanches[0].rotation.set(-1.5, 0, 0); this.genoux[0].rotation.x = 1.5; this.hanches[1].rotation.set(-0.1, 0, 0); this.genoux[1].rotation.x = 1.62; this.pieds[1].rotation.x = 0.9; this.pieds[0].rotation.x = 0;
      for (const [i, d] of [[0, 1], [1, -1]]) { this.epaules[i].rotation.set(-0.85, 0, d * 0.12); this.coudes[i].rotation.set(-1.05, 0, d * 0.3); }
    }
    this.tendre();
    for (const [i, q] of this.pans.entries()) {
      const av = Math.cos(q.a), jambe = Math.max(0, (Math.sin(q.a) < 0 ? -s : s) * av) * 0.6 * v;
      const base = pose === 'genou' ? 0.5 : 0.16 + (av < 0 ? 0.2 * v : 0);
      const r = q.raide ?? 1; q.g.forEach((g, k) => { g.rotation.x = -(base * r * (k ? 0.45 : 1) + (k ? 0 : jambe * r)) - Math.sin(t * 3.1 + i * 0.8 - k * 0.9) * (0.05 + 0.05 * k) * (vent + v * 0.5) * (0.5 + r * 0.5); });
    }
  }

  /** Le bras droit se tend, main ouverte : il montre, ou il demande. */
  tendreMain(k: number) { this.epaules[0].rotation.set(-1.35 * k, 0.1, 0.12 * k); this.coudes[0].rotation.set(-0.12, 0, 0); }

  /** Ce qui relie deux parties du corps, comme le tuyau du masque. */
  tendre() { for (const f of this.suivre) f(); }

  /** Coup porté au corps à corps, `k` de 0 à 1 ; l'impact tombe à 0,42. */
  frapper(type: Coup, k: number) {
    const l = COUPS[type]; let i = 0; while (i < l.length - 2 && l[i + 1][0] <= k) i++; const [a, A] = l[i], [b, B, sec] = l[i + 1], u = Math.min(1, Math.max(0, (k - a) / (b - a))), e = sec || (i === 1 && !LONGS[type]) ? u * u * u : u * u * (3 - 2 * u); // le coup part lentement, arrive d'un bloc
    const v = (n: string) => { const p = A[n] ?? [0, 0, 0], q = B[n] ?? [0, 0, 0]; return p.map((x, j) => x + (q[j] - x) * e) as P; }, r = (g: THREE.Group, n: string) => g.rotation.set(...v(n));
    r(this.bassin, 'b'); r(this.torse, 't'); r(this.tete, 'h'); r(this.epaules[0], 'e0'); r(this.epaules[1], 'e1'); r(this.coudes[0], 'c0'); r(this.coudes[1], 'c1'); r(this.hanches[0], 'j0'); r(this.hanches[1], 'j1'); r(this.genoux[0], 'g0'); r(this.genoux[1], 'g1'); r(this.pieds[0], 'p0'); r(this.pieds[1], 'p1'); const o = v('o'); this.bassin.position.set(o[0], 0.95 + o[1], o[2]); this.tendre();
  }

  /** Vue à la première personne : on ne garde que ce qu'on voit de soi. */
  corpsSeul() { this.torse.visible = false; this.bassin.children.forEach((c) => { if ((c as THREE.Mesh).isMesh) c.visible = false; }); for (const q of this.pans) q.g[0].visible = false; return this; }
}
