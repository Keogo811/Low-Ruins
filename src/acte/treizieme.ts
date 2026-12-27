// Le Treizième, ton Clone. Ton uniforme, en pierre ; sous la pierre, de la chair. Il se bat comme toi, sans rien qui le retienne.
import * as THREE from 'three';
import { Personnage } from '../perso';
import { cadence, foulee, regarder } from './allures';
import type { Chemins } from './chemins';
import { couteau } from './couteau';
import { surface } from './matieres';
import { Habit } from './modeles';
import { solActe } from './plan';

export type EtatT = 'absent' | 'pose' | 'ronde' | 'chasse' | 'arme' | 'rate' | 'inspecte' | 'saisit' | 'sonne' | 'marche';
/** Le joueur marche à 3,15 m/s et court à 6. Le Clone court par à-coups. */
export const TREIZE = { ronde: 1.35, marche: 2.5, course: 4.9, sonne: 4.5, balles: 3, degats: 4, vue: 17, entend: 11, /** Il lève la lame, puis il frappe. */ arme: 0.66, allonge: 2.25 };
export interface VuT { t: number; j: THREE.Vector3; yeux: number; cache: boolean; /** Devant la place prise. */ devant: THREE.Vector3 | null; /** Il s'est trahi. */ trahi: boolean; /** Mètres à la ronde. */ bruit: number; lampe: boolean; accroupi: boolean; /** On le regarde. */ regarde: boolean; /** Il traverse l'instant. */ elan: boolean; chemins: Chemins; couvert(a: THREE.Vector3, b: THREE.Vector3): boolean }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lisse = THREE.MathUtils.smoothstep;

/** Un œil de chair : veiné, humide, la pupille ouverte. */
function oeil() { const k = document.createElement('canvas'); k.width = 512; k.height = 256; const c = k.getContext('2d')!, X = 128, Y = 128; c.fillStyle = '#c9bca4'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 150; i++) { let a = Math.random() * 6.28, r = 116 - Math.random() * 14; c.strokeStyle = `rgba(${140 + Math.random() * 50},${14 + Math.random() * 26},16,${0.25 + Math.random() * 0.5})`; c.lineWidth = 0.5 + Math.random() * 1.8; c.beginPath(); c.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); while (r > 42 + Math.random() * 28) { r -= 6; a += (Math.random() - 0.5) * 0.16; c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } c.stroke(); } const g = c.createRadialGradient(X, Y, 10, X, Y, 40); for (const [p, q] of [[0, '#050405'], [0.4, '#050405'], [0.45, '#40555a'], [0.75, '#8fa6a4'], [0.92, '#26353a'], [1, 'rgba(60,40,36,0)']] as [number, string][]) g.addColorStop(p, q); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 40, 0, 6.3); c.fill(); c.globalAlpha = 0.35; for (let i = 0; i < 80; i++) { const a = Math.random() * 6.28; c.strokeStyle = i % 2 ? '#d5e2dc' : '#1b2a2e'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(X + Math.cos(a) * 18, Y + Math.sin(a) * 18); c.lineTo(X + Math.cos(a) * 34, Y + Math.sin(a) * 34); c.stroke(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Treizieme {
  readonly s = new Personnage('nu'); readonly habit: Habit; p = V(); etat: EtatT = 'absent'; e = 0; cap = 0; /** Où il l'a vu, ou entendu, pour la dernière fois. */ su = V(); points: THREE.Vector3[] = []; /** À quel point il l'a repéré, 0 à 1. */ alerte = 0; /** Il ne quitte jamais la trace. */ acharne = false; /** Une statue parmi d'autres, qui attend qu'on passe. */ tapi = false; /** Depuis combien de temps il court après lui. */ poursuite = 0;
  /** Combien de fois de suite on l'a paré. */ pares = 0; /** L'œil de chair est crevé. */ borgne = false;
  /** Un bruit à aller voir, une seule fois. */ private appel: THREE.Vector3 | null = null;
  private i = 0; private balles = 0; private attente = 0; private dir = V(); private a = V(); private b = V(); private fait = false; private perdu = 0; private but = V(); private fin: () => void = () => {}; private v = 0; private allure = 0; private phase = 0; private rue = 0; private rage = -1; private coups = 0; private long = TREIZE.sonne; private feinte = false;
  ev: { pas(d: number, course: boolean): void; vu(): void; perd(): void; /** Il lève la lame. */ arme(): void; /** Son coup n'a rien trouvé. */ rate(): void; saisie(): void; touche(p: THREE.Vector3): void; tombe(): void; penche(): void; repart(): void; /** Il frappe la pierre, faute de mieux. */ cogne(fort: boolean): void } = { pas() {}, vu() {}, perd() {}, arme() {}, rate() {}, saisie() {}, touche() {}, tombe() {}, penche() {}, repart() {}, cogne() {} };
  /** Son œil, sa plaie, sa lame. */ readonly globe = new THREE.Group(); private plaie!: THREE.Mesh; readonly lame = couteau(true); private poing!: THREE.Group;
  constructor() {
    // les gants, les bras et le ventre ont trempé dans quelque chose
    const S: Record<string, number> = { cuir: 0.72, gomme: 0.4, drap: 0.3, gilet: 0.44, plaque: 0.34, capote: 0.34, poche: 0.32, sangle: 0.3, acier: 0.3, casque: 0.2 };
    this.habit = new Habit('brother', true, (n) => (/lueur/.test(n) ? undefined : surface('pierre', /cuir|gomme/.test(n) ? '#4d4941' : /capote|drap/.test(n) ? '#5b574f' : '#68645b', { corps: true, e: 2.4, f: 1.25, deux: true, sang: S[n] ?? 0.26 })));
    this.habit.k = 1.14; this.habit.desarmer(); this.habit.poing(0, 1); this.habit.poing(1, 0.42); this.visage(); this.poing = this.habit.prise(0); this.poing.add(this.lame); this.tenir(false); this.habit.groupe.visible = false; this.yeux(0);
  }
  /** Lame vers l'avant, ou pointe en bas pour frapper d'en haut. */
  tenir(bas: boolean) { this.lame.position.set(0, -0.088, 0.012); this.lame.rotation.set(bas ? -2.15 : 2.35, 0, 0); }
  /** Un verre du masque a éclaté. Derrière, il y a quelqu'un. */
  private visage() {
    const H = this.habit; let m!: THREE.SkinnedMesh; H.groupe.updateMatrixWorld(true); H.groupe.traverse((o) => { if (/lueur/.test(o.userData.nom ?? '')) m = o as THREE.SkinnedMesh; }); m.skeleton.update(); const P = m.geometry.attributes.position, I = m.geometry.index!, l: THREE.Vector3[] = [], c = V(); for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i); m.applyBoneTransform(i, v); l.push(v.applyMatrix4(m.matrixWorld)); c.add(v); } c.divideScalar(P.count);
    const cote = l.filter((v) => v.x > c.x), o = cote.reduce((a, v) => a.add(v), V()).divideScalar(cote.length), r = Math.max(...cote.map((v) => Math.hypot(v.x - o.x, v.y - o.y))), ix: number[] = []; for (let i = 0; i < I.count; i += 3) if (l[I.getX(i)].x < c.x) ix.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
    const g = m.geometry.clone(); g.setIndex(ix); m.geometry = g; const t = H.os('head').getWorldPosition(V()), at = H.attache('head'), z = Math.max(...cote.map((v) => v.z)); at.position.copy(o).sub(t).applyQuaternion(H.os('head').getWorldQuaternion(new THREE.Quaternion()).invert()); // même endroit que le verre
    const boule = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 28, 20), new THREE.MeshPhysicalMaterial({ map: oeil(), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#1a1512' })); this.globe.add(boule); this.globe.position.z = z - o.z - r * 0.72; at.add(this.globe);
    const chair = surface('pierre', '#38100d', { corps: true, e: 42, rugueux: 0.3, f: 2.2, deux: true }), q = new THREE.TorusGeometry(r * 1.02, r * 0.34, 12, 40), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * (1.1 + 0.4 * Math.sin(a * 5))); } q.computeVertexNormals(); this.plaie = new THREE.Mesh(q, chair); this.plaie.position.z = z - o.z - r * 0.02; at.add(this.plaie);
    const pau = (haut: boolean) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 22, 12, 0, 6.283, 0, haut ? 0.98 : 0.8), chair); s.rotation.x = haut ? 0.32 : Math.PI - 0.24; this.globe.parent!.add(s); s.position.copy(this.globe.position); return s; }; this.paupieres = [pau(true), pau(false)];
    const j = new THREE.MeshStandardMaterial({ color: '#3a0304', roughness: 0.12 }); for (const [x, L, k] of [[-0.35, 5.2, 0.17], [0.12, 7.6, 0.21], [0.5, 3.4, 0.14]]) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(r * k, r * L, 4, 8), j); w.position.set(x * r, -r * (0.9 + L / 2), z - o.z - r * (0.1 + L * 0.07)); w.rotation.x = 0.13; w.scale.z = 0.5; at.add(w); }
    at.traverse((x) => { x.frustumCulled = false; (x as THREE.Mesh).receiveShadow = true; });
  }
  private paupieres: THREE.Mesh[] = []; private cligne = 2;
  /** L'œil se pose sur quelque chose. `ouvert` : 1 écarquillé. */
  fixer(b: THREE.Vector3, ouvert = 1) { const g = this.globe; g.parent!.updateWorldMatrix(true, false); const l = g.parent!.worldToLocal(this.a.copy(b)).sub(g.position); g.rotation.set(THREE.MathUtils.clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.5, 0.5), THREE.MathUtils.clamp(Math.atan2(l.x, l.z), -0.65, 0.65), 0); this.globe.visible = !this.borgne; this.paupieres[0].rotation.x = this.borgne ? 1.1 : 0.62 - 0.62 * ouvert; this.paupieres[1].rotation.x = Math.PI - (this.borgne ? 0.9 : 0.4 - 0.4 * ouvert); }
  get la() { return this.etat !== 'absent'; } get traque() { return this.etat === 'chasse' || this.etat === 'arme' || this.etat === 'rate' || this.etat === 'inspecte' || this.etat === 'saisit' || this.etat === 'sonne'; } get court() { return this.allure > 3.4; }
  /** Son coup part : c'est maintenant qu'on peut le parer. */ get parable() { return this.etat === 'arme' && this.e > 0.14; }
  yeux(k: number) { for (const m of this.habit.lueurs) m.emissiveIntensity = k; }
  passer(e: EtatT) { this.etat = e; this.e = 0; this.fait = false; this.tapi = false; this.rage = -1; this.habit.groupe.visible = e !== 'absent'; if (e !== 'arme') this.tenir(false); }
  vider() { this.passer('absent'); this.alerte = 0; this.acharne = false; this.poursuite = 0; this.allure = 0; }
  private placer(p: THREE.Vector3, vers: THREE.Vector3) { this.p.copy(p); this.p.y = solActe(p.x, p.z); this.cap = Math.atan2(vers.x - p.x, vers.z - p.z); this.alerte = 0; this.balles = 0; this.allure = 0; this.poursuite = 0; }
  /** Une statue comme les autres, sauf l'uniforme. */
  poser(p: THREE.Vector3, vers: THREE.Vector3, tend = false) { this.placer(p, vers); this.passer('pose'); this.yeux(0); foulee(this.s, { phase: 0.1, a: 0.15, t: 0 }); if (tend) this.s.tendreMain(1); this.s.tete.rotation.y = 0.1; this.suivre(); this.fixer(vers, 0.7); }
  /** Il se fige sur ton chemin, l'arme basse, et il attend. */
  tapir(p: THREE.Vector3, vers: THREE.Vector3) { this.poser(p, vers); this.tapi = true; }
  ronde(p: THREE.Vector3, points: THREE.Vector3[]) { if (this.etat === 'absent' || this.etat === 'pose') this.placer(p, points[0]); this.points = points; this.i = 0; this.appel = null; this.attente = 0; this.yeux(1.6); this.passer('ronde'); }
  chasser(p: THREE.Vector3 | null, j: THREE.Vector3) { if (p) this.placer(p, j); this.su.copy(j); this.perdu = 0; this.rue = -0.75; this.yeux(2.6); this.passer('chasse'); this.ev.vu(); }
  /** Il va là, sans rien regarder. */
  marcher(p: THREE.Vector3 | null, but: THREE.Vector3, v: number, fin: () => void = () => {}) { if (p) this.placer(p, but); this.but.copy(but); this.v = v; this.fin = fin; this.yeux(1.8); this.passer('marche'); }
  /** Il entend quelque chose. */
  alerter(p: THREE.Vector3) { if (this.etat !== 'ronde') return; this.appel = p.clone(); this.attente = 0; this.rage = -1; }
  /** À genoux pour un moment. */
  sonner(s: number) { this.passer('sonne'); this.long = s; this.balles = 0; }
  viser(o: THREE.Vector3, d: THREE.Vector3, max: number) { if (!this.la) return -1; let m = -1; for (const [h, r] of [[1.95, 0.22], [1.5, 0.36], [1.04, 0.32], [0.5, 0.27]]) { this.a.copy(this.p).add(this.b.set(0, h, 0)).sub(o); const l = this.a.dot(d); if (l < 0 || l > max + 0.4 || this.a.lengthSq() - l * l > r * r) continue; if (m < 0 || l < m) m = l; } return m; }
  toucher(p: THREE.Vector3, n = 1) { this.ev.touche(p); if (this.tapi) { this.passer('arme'); this.ev.arme(); return; } if (this.etat === 'pose' || this.etat === 'marche') return; this.balles += n; if (this.balles >= TREIZE.balles && this.etat !== 'sonne' && this.etat !== 'saisit') { this.sonner(TREIZE.sonne); this.ev.tombe(); } }
  private aller(b: THREE.Vector3, v: number, dt: number, c: VuT) { const ok = c.chemins.aller(this.p, b, v, dt, this.dir); this.p.y += (solActe(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 10); this.tourner(Math.atan2(this.dir.x, this.dir.z), dt * (v > 3 ? 7 : 4.5)); return ok; }
  private tourner(a: number, k: number) { const w = a - this.cap; this.cap += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, k); }
  avancer(dt: number, c: VuT) {
    if (this.etat === 'absent') return; this.e += dt; const dx = c.j.x - this.p.x, dz = c.j.z - this.p.z, d = Math.hypot(dx, dz) || 1, vers = Math.atan2(dx, dz); let v = 0, bas = 0, pen = 0;
    if (this.etat === 'pose') { if (!this.tapi) return; if (!c.cache && (d < 2.3 || (d < 3.4 && !c.regarde))) { this.yeux(3); this.passer('arme'); this.ev.arme(); } else return; }
    // voir : devant lui, sans mur entre deux ; la lampe porte loin, le corps baissé se perd
    this.a.set(this.p.x, this.p.y + 1.75, this.p.z); this.b.set(c.j.x, c.j.y + c.yeux, c.j.z); const devant = (dx * Math.sin(this.cap) + dz * Math.cos(this.cap)) / d, portee = TREIZE.vue * (c.lampe ? 1.3 : 0.8) * (c.accroupi ? 0.55 : 1), libre = d < portee && !c.couvert(this.a, this.b), voit = !c.cache && libre && (devant > 0.3 || d < 1.6), entend = !c.cache && d < c.bruit;
    if (this.etat === 'ronde') {
      if (voit) this.alerte = Math.min(1, this.alerte + dt * (d < 5 ? 2.2 : 0.75) * (c.accroupi ? 0.6 : 1)); else this.alerte = Math.max(0, this.alerte - dt * 0.25); if (entend && this.e > 0.5) { this.e = 0; this.alerter(c.j); }
      if (this.alerte >= 1) { this.chasser(null, c.j); } else if (this.alerte > 0.25 && voit) { this.rage = -1; this.tourner(vers, dt * 1.6); }
      else if (this.rage >= 0) { this.rage += dt; if (this.coups === 0 && this.rage > 0.42) { this.coups = 1; this.ev.cogne(false); } if (this.coups === 1 && this.rage > 0.98) { this.coups = 2; this.ev.cogne(true); } if (this.rage > 1.9) { this.rage = -1; this.attente = 0.7; } }
      else if (this.attente > 0) { this.attente -= dt; this.cap += Math.sin(this.e * 0.9) * dt * 0.7; } else { const q = this.appel ?? this.points[this.i]; if (!q || Math.hypot(q.x - this.p.x, q.z - this.p.z) < 0.7 || !this.aller(q, v = TREIZE.ronde, dt, c)) { if (this.appel) { this.appel = null; this.attente = 3; } else { this.i = (this.i + 1) % Math.max(1, this.points.length); if (Math.random() < 0.55) { this.rage = 0; this.coups = 0; } else this.attente = 1.2 + Math.random() * 1.8; } v = 0; } }
    } else if (this.etat === 'chasse') {
      if (voit || entend || (this.acharne && !c.cache)) { this.su.copy(c.j); this.perdu = 0; } else this.perdu += dt; this.poursuite += dt; this.rue += dt; // il se fige, puis il se rue ; il souffle, il repart
      if (c.cache) { this.passer('inspecte'); this.su.copy(c.devant ?? c.j); }
      else if (d < TREIZE.allonge && Math.abs(c.j.y - this.p.y) < 1.6 && !c.elan && this.rue > -0.3) { this.passer('arme'); this.feinte = Math.random() < 0.3; this.ev.arme(); }
      else if (this.rue < 0) this.tourner(vers, dt * 6); else { const u = this.rue % 3.1; this.aller(this.su, v = u < 2.05 || d < 4 ? TREIZE.course * (c.regarde ? 0.92 : 1.06) : TREIZE.marche, dt, c); if (this.perdu > 3 && Math.hypot(this.su.x - this.p.x, this.su.z - this.p.z) < 1.2) { this.alerte = 0; this.yeux(1.6); this.passer('ronde'); this.rage = 0; this.coups = 0; this.poursuite = 0; this.ev.perd(); } }
    } else if (this.etat === 'arme') { // la lame monte, puis tombe
      const T = TREIZE.arme + (this.feinte ? 0.2 : 0); this.tourner(vers, dt * 9); if (this.e < T && d > 1.05) { const w = Math.min(dt * (this.e < T - 0.25 ? 1.5 : 4.6), d - 1.0); c.chemins.aller(this.p, c.j, w / Math.max(dt, 0.001), dt, this.dir); }
      if (this.e >= T) { if (!c.cache && !c.elan && d < 1.75 && Math.abs(c.j.y - this.p.y) < 1.6) { this.passer('saisit'); this.pares = 0; this.ev.saisie(); } else { this.passer('rate'); this.ev.rate(); } }
    } else if (this.etat === 'rate') { if (this.e > 0.95) { this.passer('chasse'); this.rue = 0; } }
    else if (this.etat === 'inspecte') { // il vient devant la place, et il compte
      const q = c.devant ?? this.su, r = Math.hypot(q.x - this.p.x, q.z - this.p.z); if (!c.cache) { this.chasser(null, c.j); this.rue = 0; }
      else if (r > 0.32 && !this.fait && this.e < 22) this.aller(q, v = r > 4 ? TREIZE.course * 0.8 : TREIZE.ronde * 1.25, dt, c); else { if (!this.fait) { this.fait = true; this.e = 0; this.coups = 0; this.ev.penche(); } this.tourner(vers, dt * 3); pen = lisse(this.e, 0.3, 1.5) * (1 - lisse(this.e, 3.7, 4.0)); if (this.coups === 0 && this.e > 4.32) { this.coups = 1; this.ev.cogne(true); } if (c.trahi && this.e > 0.8 && this.e < 5) { this.passer('saisit'); this.ev.saisie(); } else if (this.e > 6) { this.alerte = 0; this.yeux(1.6); this.poursuite = 0; this.ev.repart(); if (this.etat === 'inspecte') { this.passer('ronde'); this.attente = 0.4; } } }
    } else if (this.etat === 'saisit') { this.tourner(vers, dt * 10); if (this.e > 6) this.sonner(1.5); } // la mise en scène prend le relais
    else if (this.etat === 'sonne') { bas = Math.min(1, this.e * 3.2) * (1 - lisse(this.e, this.long - 1.1, this.long)); if (this.e > this.long) { this.chasser(null, c.j); this.rue = -0.2; } }
    else if (this.etat === 'marche') { this.aller(this.but, v = this.v, dt, c); if (Math.hypot(this.but.x - this.p.x, this.but.z - this.p.z) < 0.4) { const f = this.fin; this.fin = () => {}; f(); } }
    this.bouger(dt, c, v, bas, pen, d, vers);
  }
  /** La pose du moment. Tout part du poids : les hanches d'abord, la lame en dernier. */
  private bouger(dt: number, c: VuT, v: number, bas: number, pen: number, d: number, vers: number) {
    const S = this.s, e = this.e, L = (a: number, b: number) => lisse(e, a, b); this.allure += (v - this.allure) * Math.min(1, dt * 9); const x = this.allure, co = lisse(x, 2.6, 4.2), av = Math.floor(this.phase * 2 + 0.1); this.phase += x * cadence(Math.max(0.6, x), 1.14) * dt; if (Math.floor(this.phase * 2 + 0.1) !== av && x > 0.4) this.ev.pas(d, co > 0.5);
    foulee(S, { phase: this.phase, a: Math.min(1, x / 0.9) * (0.92 + co * 0.08), course: co, bras: 0.75 + co * 0.75, coude: 26 + co * 58, penche: 0.12 + co * 0.36, hanche: 1.15, t: c.t }); S.epaules[0].rotation.z -= 0.14; S.epaules[1].rotation.z += 0.14; if (co > 0.3) S.epaules[0].rotation.x -= 0.25 * co; // la lame, devant
    const R = (o: THREE.Object3D, k: number, a: number, b = 0, g = 0) => { o.rotation.x += (a - o.rotation.x) * k; o.rotation.y += (b - o.rotation.y) * k; o.rotation.z += (g - o.rotation.z) * k; };
    if (this.etat === 'chasse' && this.rue < 0) { const k = lisse(this.rue, -0.75, -0.5) * (1 - lisse(this.rue, -0.12, 0)); R(S.torse, k, 0.3, 0.15); R(S.epaules[0], k, 0.35, 0, -0.62); R(S.epaules[1], k, 0.3, 0, 0.62); R(S.coudes[0], k, -0.75); R(S.coudes[1], k, -0.75); S.bassin.position.y -= 0.09 * k; } // tout son corps se serre
    if (this.etat === 'arme' || this.etat === 'rate') { const r = this.etat === 'rate', T = TREIZE.arme + (this.feinte ? 0.2 : 0), a = r ? 1 : L(0, 0.24), b = r ? 1 : L(T - 0.13, T), z = r ? L(0.45, 0.95) : 0, q = 1 - z; S.torse.rotation.set((-0.22 * a + 0.88 * b) * q, (0.62 * a - 1.15 * b) * q, 0); S.bassin.rotation.set(0.14 * b * q, (0.3 * a - 0.55 * b) * q, 0); R(S.epaules[0], a * q, -2.5 + 1.75 * b, 0.1, -0.5 + 0.75 * b); R(S.coudes[0], a * q, -1.35 + 1.15 * b); R(S.epaules[1], a * q, -1.15 - 0.2 * b, 0, 0.3); R(S.coudes[1], a * q, -0.75); R(S.hanches[1], a * q, -0.45 - 0.35 * b); R(S.genoux[1], a * q, 0.35 + 0.35 * b); R(S.hanches[0], a * q, 0.25 + 0.2 * b); S.bassin.position.y -= (0.06 * a + 0.12 * b) * q; }
    if (this.etat === 'ronde' && this.rage >= 0) { const g = this.rage, c1 = lisse(g, 0.1, 0.34) * (1 - lisse(g, 0.36, 0.43)), c2 = lisse(g, 0.6, 0.9) * (1 - lisse(g, 0.92, 0.99)), po = lisse(g, 0.36, 0.43) * (1 - lisse(g, 0.55, 0.8)) + lisse(g, 0.92, 0.99) * (1 - lisse(g, 1.4, 1.9)); S.torse.rotation.x += 0.4 * po - 0.25 * (c1 + c2); S.torse.rotation.y += -0.6 * c1 + 0.6 * c2; R(S.epaules[1], c1 + (g < 0.8 ? po : 0), c1 > 0.1 ? -2.1 : -1.35, 0, 0.35); R(S.coudes[1], c1 + (g < 0.8 ? po : 0), c1 > 0.1 ? -1.7 : -0.2); R(S.epaules[0], c2 + (g > 0.8 ? po : 0), c2 > 0.1 ? -2.6 : -1.1, 0, -0.35); R(S.coudes[0], c2 + (g > 0.8 ? po : 0), c2 > 0.1 ? -1.4 : -0.15); }
    if (this.etat === 'inspecte' && this.fait) { const a = L(3.75, 4.15), b = L(4.24, 4.32), z = L(4.9, 5.8), q = 1 - z; S.torse.rotation.x += 0.62 * pen + (-0.15 * a + 0.5 * b) * q; S.torse.rotation.y += (0.7 * a - 1.05 * b) * q; R(S.epaules[0], a * q, -1.9 + 0.35 * b, 0.35 * b, -0.6 + 0.35 * b); R(S.coudes[0], a * q, -1.9 + 1.7 * b); S.tete.rotation.set(-0.12 * pen, 0.3 * Math.sin(e * 0.8) * pen, 0.5 * pen * Math.sin(Math.min(1, e / 2) * 1.57)); }
    if (bas > 0) { S.torse.rotation.x += 0.7 * bas; S.bassin.position.y += (0.53 - S.bassin.position.y) * bas; R(S.hanches[0], bas, -1.35); R(S.genoux[0], bas, 1.45); R(S.hanches[1], bas, -0.05); R(S.genoux[1], bas, 1.45); R(S.epaules[0], bas, -0.55, 0, -0.1); R(S.epaules[1], bas, -1.9, 0, 0.25); R(S.coudes[1], bas, -1.9); S.tete.rotation.x += 0.4 * bas; }
    this.suivre(dt); if (this.traque && bas < 0.3 && this.etat !== 'inspecte') { regarder(S, this.b.set(c.j.x, c.j.y + c.yeux, c.j.z), 0.9); S.tete.rotation.z = 0.16 * Math.sin(c.t * 1.3) + (Math.sin(c.t * 17) > 0.93 ? 0.2 : 0); this.habit.suivre(S); } void vers;
    this.cligne -= dt; if (this.cligne < 0) this.cligne = 1.6 + Math.random() * 4; this.fixer(this.b.set(c.j.x, c.j.y + c.yeux, c.j.z), this.cligne < 0.12 ? 0 : this.traque ? 1.15 : 0.8);
  }
  private suivre(dt = 0) { this.s.groupe.position.copy(this.p); this.s.groupe.rotation.y = this.cap; this.habit.dt = dt; this.habit.suivre(this.s); }
  /** Après avoir touché à la pose à la main. */
  rafraichir() { this.suivre(); }
}
