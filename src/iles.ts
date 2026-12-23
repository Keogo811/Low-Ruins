// Le tracé de l'arc V : des îles de pierre dans le ciel, face à l'oeil. Tout se pose bout à bout, dans l'ordre où l'on marche.
// `n` : mètres vers l'oeil ; `x` : écart ; `y` : hauteur. `a` : direction en radians (0 : vers l'oeil, positif : à droite).
// Une île est ronde (bord irrégulier) ou rectangulaire (ponts, escaliers, nefs). Entre deux îles : le vide. On saute, ou l'on tombe.
export const C0 = 12000, enCieux = (z: number) => z > 9500, avanceN5 = (z: number) => C0 - z;
export interface Ile {
  nom: string; x: number; n: number; y: number; /** Direction de sa longueur. */ a: number; /** Ronde : rayon moyen. */ r: number; /** Rectangle : demi-largeur, demi-longueur. */ l: number; p: number; /** Hauteur au bout, si elle monte. */ y1: number; g: number;
  /** 1 : solide. Moins : en train de venir, ou de partir. */ k: number; /** Dalle qui monte quand on approche. */ leve?: boolean; /** Hors du chemin : décor où l'on peut aller. */ hors?: boolean;
}
/** Rayon d'une île ronde dans une direction du plan (x, n). */
export const bordIle = (i: Ile, t: number) => i.r * (1 + 0.085 * Math.sin(2 * t + i.g) + 0.06 * Math.sin(3 * t + i.g * 2.3) + 0.035 * Math.sin(5 * t + i.g * 3.7));
export const ILES: Ile[] = [], CHEMIN5: [number, number][] = [];
const parNom = new Map<string, Ile>(); export const ile = (n: string) => { const i = parNom.get(n); if (!i) throw new Error('île inconnue : ' + n); return i; };
let cx = 0, cn = 0, cy = 0, sortie = (a: number) => { void a; return 0; }, graine = 1;
const ajouter = (i: Partial<Ile> & { nom: string }) => { const q: Ile = { x: 0, n: 0, y: 0, a: 0, r: 0, l: 0, p: 0, y1: 0, g: graine++, k: 1, ...i }; ILES.push(q); parNom.set(q.nom, q); return q; };
/** Distance du centre au bord d'un rectangle, dans une direction. */
const bordRect = (l: number, p: number, d: number) => Math.min(l / Math.max(1e-6, Math.abs(Math.sin(d))), p / Math.max(1e-6, Math.abs(Math.cos(d))));
const poser = (i: Ile, chemin = true) => { cx = i.x; cn = i.n; cy = i.y1; if (chemin) CHEMIN5.push([i.x, i.n]); sortie = i.r ? (a) => bordIle(i, Math.atan2(Math.cos(a), Math.sin(a))) : (a) => bordRect(i.l, i.p, a - i.a); return i; };
/** Une île ronde, à `vide` mètres du bord de la précédente. */
const rond = (nom: string, a: number, vide: number, r: number, dy = 0, o: Partial<Ile> = {}) => { const i = ajouter({ nom, a, r, ...o }), t = Math.atan2(-Math.cos(a), -Math.sin(a)), d = sortie(a) + vide + bordIle(i, t); i.x = cx + Math.sin(a) * d; i.n = cn + Math.cos(a) * d; i.y = i.y1 = cy + dy; return poser(i); };
/** Un pont, une nef, un escalier : `L` de long dans la direction `a`, `W` de large ; il monte de `dy`. `u` : décalage de côté. */
const long = (nom: string, a: number, vide: number, L: number, W: number, dy = 0, saut = 0, u = 0, chemin = true) => { const d = sortie(a) + vide + L / 2, i = ajouter({ nom, a, l: W / 2, p: L / 2, x: cx + Math.sin(a) * d + Math.cos(a) * u, n: cn + Math.cos(a) * d - Math.sin(a) * u, y: cy + saut, y1: cy + saut + dy }); if (!chemin) return i; const e = L / 2; CHEMIN5.push([i.x - Math.sin(a) * e * 0.9, i.n - Math.cos(a) * e * 0.9]); return poser(i); };
/** Une volée de dalles qui montent du vide à ton approche. */
const dalles = (nom: string, l: number[], dy: number, r = 2.1, vide = 1.55) => l.forEach((a, k) => rond(nom + k, a, vide, r * (0.92 + 0.16 * ((k * 7) % 3) / 2), dy, { leve: true }));
/** Une île posée à part, hors du chemin. */
const apart = (nom: string, x: number, n: number, y: number, r: number) => ajouter({ nom, x, n, y, y1: y, r, hors: true });

// ------------------------------------------------------------------ I. Le parvis
{ const i = ajouter({ nom: 'seuil', r: 13, a: 0 }); poser(i); }
dalles('pas', [0.12, -0.22, 0.05, 0.26, -0.1, 0.1], 0.38);
rond('portail', 0.05, 1.6, 17, 0.3); long('pont1', 0.05, 0.1, 13, 2.6, 0.9); long('pont1b', 0.05, 1.9, 13, 2.6, -0.6);
long('narthex', 0, 0.1, 58, 18, 0); { // deux ponts de verre et de pierre : l'un des deux ment
  const c = [cx, cn, cy] as const, s = sortie; long('fork1a', 0, 0.05, 26, 2.8, 1.4, 0, -5.4, false); [cx, cn, cy] = c; sortie = s; long('fork1b', 0, 0.05, 26, 2.8, 1.4, 0, 5.4, false); [cx, cn, cy] = c; sortie = s; const i = ajouter({ nom: 'jonction', a: 0, r: 15.5 }); i.x = cx; i.n = cn + 29 + 26.1 + 12.6; i.y = i.y1 = cy + 1.4; poser(i); }
long('pont0', 0.35, 0.05, 30, 2.8, 1.2); rond('calvaire', 0.35, 0.05, 13, 0);
// ------------------------------------------------------------------ II. Le cloître, le clocher, la nef brisée
dalles('vers', [0.2, -0.3, -0.6, -0.3, 0.1], 0.42); long('cloitre', 0, 1.5, 46, 46, 0, 0.2);
dalles('haut', [-0.3, -0.7, -0.5, 0.1], 0.5); rond('clocher', -0.2, 1.5, 15, 0.3); long('marches1', -0.55, 0.05, 25, 4.4, 8.5); rond('palier1', -0.55, 0.05, 10.5, 0);
dalles('gue', [-0.1, 0.35, 0.5, 0.15], 0.3); long('nef', 0, 1.6, 70, 24, 0, 0.2);
// ------------------------------------------------------------------ III. Les marches, l'horloge, le jardin de verre
long('marches2', 0, 0.05, 23, 4.4, 8.5); rond('palier2', 0, 0.05, 9.5, 0); long('marches3', 1.15, 0.05, 23, 4, 8.5); rond('horloge', 1.15, 0.05, 14, 0); long('marches4', -0.85, 0.05, 25, 4, 9); rond('palier3', -0.85, 0.05, 11, 0);
long('pont4', -0.2, 0.05, 32, 2.8, 2.4); rond('girouette', -0.2, 0.05, 12.5, 0); long('pont5', 0.3, 0.05, 30, 2.8, 2.4); rond('palier4', 0.3, 0.05, 10, 0);
dalles('vent', [-0.5, -0.2, 0.25, 0.5, 0.2, -0.15], 0.55, 2); rond('jardin', 0, 1.6, 27, 0.2);
{ const c = [cx, cn, cy] as const, s = sortie; long('fork2a', -0.42, -0.6, 30, 2.8, 1.2, 0, 0, false); [cx, cn, cy] = c; sortie = s; long('fork2b', 0.42, -0.6, 30, 2.8, 1.2, 0, 0, false); [cx, cn, cy] = c; sortie = s; const i = ajouter({ nom: 'terrasse', a: 0, l: 26, p: 9 }); i.x = cx; const bout = (q: string) => ile(q).n + Math.cos(ile(q).a) * ile(q).p; i.n = Math.min(bout('fork2a'), bout('fork2b')) - 1 + 9; i.y = i.y1 = cy + 1.2; poser(i); }
// ------------------------------------------------------------------ IV. Le lac : un éclat du ciel, tombé à plat
long('rampe', 0, 0.05, 16, 5, 1.4); rond('lac', 0, 0.02, 66, 0);
// ------------------------------------------------------------------ entre les deux : les campaniles, dans le vent
rond('greve', 0.25, -1, 14, 0.5); long('marches7', 0.5, 0.05, 26, 4.2, 9); rond('campanile1', 0.5, 0.05, 14.5, 0); long('pont6', -0.35, 0.05, 36, 3, 1.5); dalles('cloche', [-0.35, -0.15, 0.1], 0.6); rond('campanile2', -0.3, 1.5, 15, 0.3);
// ------------------------------------------------------------------ V. La cathédrale
long('marches5', 0, -0.8, 22, 7, 7); long('parvis', 0, 0.02, 14, 26, 0); long('cathedrale', 0, 0.02, 96, 26, 0); long('transept', 0, -52, 18, 66, 0, 0, 0, false); long('choeur', 0, 0.02, 22, 26, 0);
// ------------------------------------------------------------------ VI. Le chemin des éclats, le dernier autel
dalles('eclat', [0.1, 0.4, 0.2, -0.3, -0.5, -0.1], 0.5); rond('souvenir1', 0, 1.5, 12, 0.2); long('pont2', -0.25, 0.05, 32, 3.2, 2); rond('souvenir2', -0.25, 0.05, 13, 0); dalles('eclat_', [0.2, 0.6, 0.4, 0.1], 0.5); rond('souvenir3', 0.2, 1.5, 12, 0.2); long('pont7', -0.4, 0.05, 36, 3, 2.4); rond('souvenir4', -0.4, 0.05, 12.5, 0); dalles('fin', [0, 0.35, 0.5], 0.5); long('pont3', 0.2, 1.5, 34, 3.4, 2, 0.2); rond('autel', 0.2, 0.05, 31, 0);
// ------------------------------------------------------------------ VII. La salle des doubles, et la fin
long('marches6', 0, -0.7, 30, 6.5, 8); long('doubles', 0, 0.02, 92, 34, 0); long('dernier', 0, 0.05, 26, 3.4, 1.2); rond('pupille', 0, 0.05, 20, 0);

// une chapelle au flanc de la cathédrale : un couloir sans issue
{ const c = ile('cathedrale'); ajouter({ nom: 'chapelle', x: c.x - 13 - 11, n: c.n - 27, y: c.y, y1: c.y, a: -Math.PI / 2, l: 2.3, p: 11.2, hors: true }); }
// nids des tireurs, et quelques îlots où rien n'oblige à aller
{ const p = (n: string) => ile(n); apart('nid1', p('narthex').x - 30, p('narthex').n + 6, p('narthex').y + 3, 4.5); apart('nid2', p('jonction').x + 34, p('jonction').n + 4, p('jonction').y + 4, 4.5); apart('nid3', p('nef').x - 32, p('nef').n + 20, p('nef').y + 5, 5); apart('nid4', p('nef').x + 33, p('nef').n - 6, p('nef').y + 6, 5); apart('nid5', p('horloge').x + 30, p('horloge').n + 12, p('horloge').y + 5, 5); apart('nid10', p('campanile1').x + 32, p('campanile1').n + 10, p('campanile1').y + 6, 5); apart('nid11', p('souvenir4').x + 34, p('souvenir4').n + 4, p('souvenir4').y + 6, 5); apart('nid6', p('palier3').x - 26, p('palier3').n + 14, p('palier3').y + 7, 5); apart('nid7', p('souvenir1').x + 34, p('souvenir1').n + 16, p('souvenir1').y + 4, 5); apart('nid8', p('autel').x - 52, p('autel').n + 6, p('autel').y + 8, 5.5); apart('nid9', p('autel').x + 54, p('autel').n - 8, p('autel').y + 9, 5.5); }

const CUMUL = CHEMIN5.reduce<number[]>((l, p, i) => { l.push(i ? l[i - 1] + Math.hypot(p[0] - CHEMIN5[i - 1][0], p[1] - CHEMIN5[i - 1][1]) : 0); return l; }, []);
export const LONG5 = CUMUL[CUMUL.length - 1];
/** Mètres parcourus, d'après la position. */
export function avance5(x: number, z: number) { const n = C0 - z; let m = 1e9, r = 0; for (let i = 0; i < CHEMIN5.length - 1; i++) { const [a, b] = CHEMIN5[i], [c, d] = CHEMIN5[i + 1], X = c - a, Y = d - b, L = X * X + Y * Y || 1, k = Math.min(1, Math.max(0, ((x - a) * X + (n - b) * Y) / L)), e = (a + X * k - x) ** 2 + (b + Y * k - n) ** 2; if (e < m - 1e-6) { m = e; r = CUMUL[i] + k * Math.sqrt(L); } } return r; }
/** Position sur le chemin, et direction. */
export function lieu5(s: number) { let i = 0; while (i < CHEMIN5.length - 2 && s > CUMUL[i + 1]) i++; const [a, b] = CHEMIN5[i], [c, d] = CHEMIN5[i + 1], L = CUMUL[i + 1] - CUMUL[i] || 1, k = Math.min(1, Math.max(0, (s - CUMUL[i]) / L)); return { x: a + (c - a) * k, n: b + (d - b) * k, z: C0 - b - (d - b) * k, dx: (c - a) / L, dn: (d - b) / L }; }
/** Le mètre du chemin où commence une île. */
export const debut5 = (nom: string) => { const i = ile(nom); return avance5(i.x - Math.sin(i.a) * (i.r || i.p), C0 - i.n + Math.cos(i.a) * (i.r || i.p)); };
/** Repère d'une île : `u` à droite, `v` en avant depuis son centre. */
export const local = (i: Ile, u: number, v: number) => ({ x: i.x + Math.cos(i.a) * u + Math.sin(i.a) * v, n: i.n - Math.sin(i.a) * u + Math.cos(i.a) * v });
const dans = (i: Ile, x: number, n: number, m = 0) => { const X = x - i.x, Y = n - i.n; if (i.r) { const d = Math.hypot(X, Y); return d < i.r * 0.8 + m || d < bordIle(i, Math.atan2(Y, X)) + m; } const c = Math.cos(i.a), s = Math.sin(i.a); return Math.abs(X * c - Y * s) <= i.l + m && Math.abs(X * s + Y * c) <= i.p + m; };
const niveau = (i: Ile, x: number, n: number) => { if (i.y === i.y1) return i.y; const v = (x - i.x) * Math.sin(i.a) + (n - i.n) * Math.cos(i.a); return i.y + (i.y1 - i.y) * Math.min(1, Math.max(0, (v + i.p) / (2 * i.p))); };
/** Le point de l'île le plus proche. */
const ramener = (i: Ile, x: number, n: number, m: number): [number, number] => { const X = x - i.x, Y = n - i.n; if (i.r) { const t = Math.atan2(Y, X), R = Math.max(0.3, bordIle(i, t) - m), d = Math.hypot(X, Y); return d <= R ? [x, n] : [i.x + Math.cos(t) * R, i.n + Math.sin(t) * R]; } const c = Math.cos(i.a), s = Math.sin(i.a), l = Math.max(0.2, i.l - m), p = Math.max(0.2, i.p - m), u = Math.max(-l, Math.min(l, X * c - Y * s)), v = Math.max(-p, Math.min(p, X * s + Y * c)); return [i.x + c * u + s * v, i.n - s * u + c * v]; };
let derniere = ILES[0];
export function ileEn(x: number, z: number): Ile | null { const n = C0 - z; if (derniere.k > 0.9 && dans(derniere, x, n)) return derniere; for (const i of ILES) if (i.k > 0.9 && dans(i, x, n)) return derniere = i; return null; }
/** Sol sous un point ; dans le vide, celui de l'île la plus proche : c'est ce que voient monstres et particules. */
export function solCieux(x: number, z: number) {
  const n = C0 - z; let h = -1e9; for (const i of ILES) if (i.k > 0.9 && dans(i, x, n)) h = Math.max(h, niveau(i, x, n)); if (h > -1e8) return h;
  let m = 1e9; for (const i of ILES) { if (i.k < 0.9) continue; const [a, b] = ramener(i, x, n, 0), d = (a - x) ** 2 + (b - n) ** 2; if (d < m) { m = d; h = niveau(i, a, b); } } return h;
}
/** Sol sous les pieds du joueur : le vide est le vide. `y` : ses pieds. On se rattrape à un bord manqué de peu. */
export function solPieds(x: number, z: number, y: number) { const n = C0 - z; let h = -1e9; for (const i of ILES) if (i.k > 0.9 && dans(i, x, n)) { const q = niveau(i, x, n); if (q < y + 1.35) h = Math.max(h, q); } return h; }
/** Ramène un point sur l'île la plus proche. Renvoie l'écart corrigé. */
export function contenirCieux(p: { x: number; z: number }) { const n = C0 - p.z; let m = 1e9, X = p.x, N = n; for (const i of ILES) { if (i.k < 0.9) continue; if (dans(i, p.x, n, -0.3)) return 0; const [a, b] = ramener(i, p.x, n, 0.35), d = (a - p.x) ** 2 + (b - n) ** 2; if (d < m) { m = d; X = a; N = b; } } p.x = X; p.z = C0 - N; return Math.sqrt(m); }
/** Un point au hasard sur une île, à l'écart du bord. */
export function auHasard(i: Ile, m = 1.5) { for (let k = 0; k < 20; k++) { const R = i.r || Math.max(i.l, i.p), x = i.x + (Math.random() - 0.5) * 2 * R, n = i.n + (Math.random() - 0.5) * 2 * R; if (dans(i, x, n, -m)) return { x, z: C0 - n }; } return { x: i.x, z: C0 - i.n }; }
