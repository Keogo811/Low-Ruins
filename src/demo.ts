// La démo : l'ancienne ville, resserrée. Une dizaine de minutes pour voir un peu de tout, avant les vrais arcs.
// La géographie vient de monde.ts ; ici, ce qu'on y a ajouté, et ce qui s'y passe. `z` descend de 112 (réveil) à -302 (le ruban).
import * as THREE from 'three';
import type { Regie } from './arc1';
import { construire, type NomArme } from './arsenal';
import { Veilleur, type Bestiaire, type Couloir, type Mob, type NomMob, type Scene } from './bestiaire';
import type { Guetteuse } from './bestiaire2';
import type { Plan } from './cine';
import { beton, enseigne, ETAGE, figer, marbreGris, module_, TRAVEE } from './cite';
import { T, Tas, tube } from './atelier';
import { Horizon } from './geant';
import { hauteur, RUBAN, SEUIL_NEF, type Obstacle, type Perchoir } from './monde';
import type { Airs } from './musique';
import type { Objet } from './objets';
import { N0 } from './ruines';

export interface RegieDemo extends Regie { betes: Bestiaire; eteindre(s: number): void; scene_(): Scene; scenes: { ouverture(): Plan[]; vallee(): Plan[]; fin(): Plan[] }; silhouette(d: number): void }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hz = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const NOMS: Partial<Record<NomArme, string>> = { c96: 'Mauser', pompe: 'Winchester', stg44: 'StG 44' }, ORDRE: NomArme[] = ['c96', 'pompe', 'stg44'];
/** L'abri : un couloir de béton, un vieux disque, et une petite fille au fond. */
const ABRI = { x: 12, z0: 62, z1: 40.5, l: 2, h: 3, y: 0.34 }, COULOIR: Couloir = { a: V(ABRI.x, ABRI.y, ABRI.z0 - 0.4), b: V(ABRI.x, ABRI.y, ABRI.z1 + 0.4), l: ABRI.l, h: ABRI.h };
/** Ce qui se déclenche en passant sous cette ligne. */
const MOMENTS: Record<string, number> = { entree: 95, guetteuse: 84, loin: 79, abri: 70, premiere: 58, vitrier: 40, ville: 33, penchee: 14, vallee: -12, sonneur: -26, os: -48, couseuse: -58, stg: -82, sortie: -116, mer: -156, passeur: -160, veilleur: -174, maree: -206, crieur: -214, nef: SEUIL_NEF - 2, elle: -276, plusElle: -289 };
const REPRISES = [96, 71, 41, 15, -11, -24, -56, -80, -114, -155, -204, SEUIL_NEF - 3];

export class Demo {
  actif = false; objets: Objet[] = []; groupe = new THREE.Group(); /** La ville ajoutée : on l'efface une fois au large. */ private ville = new THREE.Group(); private facades: THREE.InstancedMesh[] = []; obstacles: Obstacle[] = []; perchoirs: Perchoir[] = []; solides: THREE.Mesh[] = [];
  private vus = new Set<string>(); private lus = new Set<string>(); private reprise = REPRISES[0]; private possede = new Set<NomArme>(['c96']); private horizon: Horizon; private flottants: Veilleur[] = []; private pompe = new THREE.Group(); private stg = new THREE.Group(); private neon: THREE.Mesh; private lampe = new THREE.PointLight('#ffb45a', 0, 17, 1.4); private assaut = 0; private fausse = false; private r!: RegieDemo;
  constructor() {
    this.decor(); this.neon = enseigne('SHELTER', 0.62, '#ffb52f'); this.neon.position.set(ABRI.x, ABRI.y + ABRI.h + 0.75, ABRI.z0 + 0.2); this.groupe.add(this.neon, this.lampe); this.lampe.position.set(ABRI.x, 2.5, ABRI.z0 - 4);
    const n = enseigne('NOT HER', 1.5, '#ff2f4a'); n.position.set(ABRI.x + 1.86, 1.9, ABRI.z1 + 3); n.scale.setScalar(0.42); n.rotation.y = -Math.PI / 2; this.groupe.add(n);
    // les géants, derrière la ville puis derrière la mer. Les coordonnées de geant.ts partent du quai de l'arc IV.
    const q = (x: number, z: number): [number, number] => [x, N0 - z]; this.horizon = new Horizon([{ s0: 0, s1: 128, a: q(-300, -150), b: q(290, -190), e: 1.25, v: 0.2, k: 0.22 }, { s0: 60, s1: 300, a: q(230, 40), b: q(150, -260), e: 0.95, v: 0.16 }, { s0: 210, s1: 500, a: q(-260, -330), b: q(240, -390), e: 1.9, v: 0.16, k: 0.3 }]); this.groupe.add(this.horizon.groupe);
  }
  brancher(r: RegieDemo) {
    this.r = r; this.horizon.surPas = (p, e) => { if (!this.actif || !r.jouable()) return; const d = Math.hypot(p.x - r.joueur.p.x, p.z - r.joueur.p.z); if (d < 420) { r.son.seisme(Math.max(0, 0.7 - d / 440) * Math.min(1, e)); r.joueur.secousse = Math.max(r.joueur.secousse, 0.32 - d / 1000); } };
    const voir = (n: string, p: THREE.Vector3, invite: string, dit: string, suite?: () => void, portee = 2.6) => this.objets.push({ p, portee, texte: () => invite, actif: () => this.actif && !this.lus.has(n), faire: () => { this.lus.add(n); r.dire(dit, 6); r.peur.defouler(0.3); suite?.(); } });
    this.objets.push({ p: V(ABRI.x - 1.2, ABRI.y + 0.8, ABRI.z0 - 3.4), portee: 2.4, texte: () => 'Prendre la Winchester', actif: () => this.actif && !this.possede.has('pompe'), faire: () => { this.prendre('pompe'); r.dire('Au fond, quelqu’un chantonne.', 4.5); r.plusTard(3, () => r.ici(COULOIR.b, 40, () => r.son.enfant('ouEsTu', 1))); } });
    this.objets.push({ p: V(3.4, hauteur(3.4, -91) + 1.3, -91), portee: 2.8, texte: () => 'Prendre la StG 44', actif: () => this.actif && !this.possede.has('stg44'), faire: () => { this.prendre('stg44'); r.dire('Ses doigts s’ouvrent. Il attendait la relève.', 5); r.plusTard(3.5, () => { r.son.cri(); r.son.trompe(1); }); } });
    voir('ordres', V(-4.4, 1, 3.4), 'Lire le carnet', '« Ça sort de la bouche de la bête. Ça a nos voix. »', undefined, 3); voir('disque', V(ABRI.x + 1.1, ABRI.y + 1.1, ABRI.z0 - 7), 'Regarder le disque', 'Il tourne à l’envers. Il n’y a pas d’aiguille.', () => r.plusTard(2, () => r.eteindre(1.2)));
  }
  private prendre(n: NomArme) { const r = this.r; this.possede.add(n); (n === 'pompe' ? this.pompe : this.stg).visible = false; r.joueur.arme.changer(n); r.cine.equiper(n); r.son.mecanique('manche'); r.plusTard(5.5, () => r.dire('Molette, ou 1 à 3 pour changer d’arme.', 4.5)); }

  // ------------------------------------------------------------ ce qu'on a ajouté à la ville
  private decor() {
    let g = 1; const R = () => hz(g++), e = (a: number, b: number) => a + R() * (b - a), un = <A>(l: readonly A[]) => l[Math.floor(R() * l.length)], lots = new Map<string, { m: THREE.Matrix4[]; c: THREE.Color[] }>(), t = new Tas(), S = new Tas(), poser = (n: string, m: THREE.Matrix4, c: THREE.Color) => { let q = lots.get(n); if (!q) lots.set(n, q = { m: [], c: [] }); q.m.push(m); q.c.push(c); };
    const bloc = (x: number, z: number, l: number, p: number, y0: number, y1: number, ry = 0) => { this.obstacles.push({ x, z, dx: l / 2, dz: p / 2, lacet: ry, bas: y0, haut: y1 }); S.b(l, y1 - y0, p, '#fff', x, (y0 + y1) / 2, z, 0, ry); };
    // des façades éventrées referment la rue
    const rang = (x: number, z0: number, z1: number, cote: number, F0: number, F1: number) => { const ry = cote * Math.PI / 2, n = Math.round((z0 - z1) / TRAVEE); let F = 0, reste = 0, style = ['mur']; const K = new THREE.Color(); for (let i = 0; i < n; i++) { if (reste-- <= 0) { reste = Math.floor(e(2, 5)); F = Math.round(e(F0, F1)); style = un([['mur', 'balcon'], ['bande', 'bande'], ['mur2', 'mur']]); K.set(un(['#ffffff', '#dfe6e4', '#c9d0ce'])).multiplyScalar(e(0.75, 1)); } const z = z0 - (i + 0.5) * TRAVEE, y = Math.min(hauteur(x, z), hauteur(x - cote * 6, z)) - 0.5, top = Math.max(1, F - Math.floor(R() ** 2 * 4)); for (let f = 0; f < top; f++) poser(R() < 0.3 || f === top - 1 && R() < 0.5 ? (R() < 0.5 ? 'troue' : 'dechire') : f === 0 ? un(['rez', 'rez2']) : un(style), T(x, y + f * ETAGE, z, 0, ry), K.clone()); poser('crete', T(x, y + top * ETAGE, z, 0, ry), K.clone()); t.b(5, top * ETAGE, TRAVEE, '#1b1a1e', x - cote * 8.2, y + top * ETAGE / 2, z); bloc(x - cote * 5.4, z, 10.8, TRAVEE, y - 1, y + top * ETAGE); if (i % 2) this.perchoirs.push({ p: V(x + cote * 0.05, hauteur(x, z), z), n: V(cote, 0, 0), haut: Math.min(8, top * ETAGE) }); } };
    rang(-25, 118, 106, 1, 3, 6); rang(-25, 98, 74, 1, 4, 8); rang(-25, 52, 24, 1, 3, 7); rang(-26, 12, -4, 1, 2, 4); rang(25, 116, 80, -1, 4, 8); rang(25, 62, 42, -1, 3, 7); rang(26, 16, -4, -1, 2, 5);
    // l'abri
    const { x, z0, z1, l, h, y } = ABRI, L = z0 - z1, m = (z0 + z1) / 2, G = '#8f8f8a'; t.b(l * 2 + 1, 0.5, L + 0.6, '#77777a', x, y - 0.25, m).b(l * 2 + 1.2, 0.45, L + 1, '#6e6f70', x, y + h + 0.22, m); for (const k of [-1, 1]) { t.b(0.4, h, L, G, x + k * (l + 0.2), y + h / 2, m); bloc(x + k * (l + 0.2), m, 0.4, L, y - 1, y + h + 0.4); } t.b(l * 2 + 0.8, h, 0.4, G, x, y + h / 2, z1 - 0.1); bloc(x, z1 - 0.1, l * 2 + 0.8, 0.4, y - 1, y + h); this.obstacles.push({ x, z: m, dx: l + 0.5, dz: L / 2 + 0.3, lacet: 0, bas: y - 2, haut: y }, { x, z: m, dx: l + 0.5, dz: L / 2 + 0.4, lacet: 0, bas: y + h, haut: y + h + 0.5 });
    for (let i = 0; i < 6; i++) t.b(l * 2, 0.24, 0.3, '#5c5d60', x, y + h - 0.1, z0 - 1.5 - i * 3.6); t.b(5.2, 1.1, 0.24, '#23211f', x, y + h + 0.75, z0 + 0.05).b(0.7, 0.62, 1.1, '#5b4632', x - 1.45, y + 0.31, z0 - 3.4).b(0.6, 0.8, 0.5, '#4e3a2c', x + 1.5, y + 0.4, z0 - 7).a(new THREE.ConeGeometry(0.3, 0.5, 12, 1, true), '#a5823f', T(x + 1.45, y + 1.2, z0 - 7, -1, 0.6)).r(0.2, 0.2, 0.03, '#141416', x + 1.5, y + 0.82, z0 - 7); for (let i = 0; i < 26; i++) t.b(0.02, 0.3, 0.22, '#c9c2b2', x + (i % 2 ? 1.98 : -1.98), y + e(0.5, 1.9), z0 - 2 - i * 0.7, e(-0.1, 0.1)); this.pompe.add(construire('pompe')); this.pompe.position.set(x - 1.45, y + 0.7, z0 - 3.4); this.pompe.rotation.set(0, 0.25, Math.PI / 2); this.pompe.scale.setScalar(1.15);
    // la barricade : ils visaient la vallée
    const sacs = (X: number, Z: number, n: number, H: number) => { const b = hauteur(X, Z); for (let j = 0; j < H; j++) for (let i = 0; i < n - j; i++) t.a(new THREE.SphereGeometry(1, 8, 6).scale(0.33, 0.13, 0.2), i % 3 ? '#8a7d62' : '#7c7056', T(X + (i - (n - j) / 2 + 0.5) * 0.56, b + 0.1 + j * 0.2, Z + e(-0.04, 0.04), 0, e(-0.15, 0.15), e(-0.06, 0.06))); bloc(X, Z, n * 0.56, 0.5, b - 0.5, b + H * 0.21); }; sacs(-5.6, 2.4, 8, 5); sacs(-11.4, 1.2, 8, 5); sacs(3.4, 6.2, 6, 5); sacs(-3.4, -87, 6, 4);
    const soldats: Record<'droit' | 'bas', THREE.Matrix4[]> = { droit: [], bas: [] }, garde = (X: number, Z: number, ry: number, bas: boolean) => { const b = hauteur(X, Z); soldats[bas ? 'bas' : 'droit'].push(T(X, b - 0.02, Z, 0, ry)); this.obstacles.push({ x: X, z: Z, r: 0.34, bas: b - 1, haut: b + (bas ? 1.3 : 1.75) }); }; for (const [X, Z, b] of [[-7, 3.3, 0], [-5.4, 3.4, 1], [-4, 3.3, 0], [-12.6, 2.1, 1], [-11, 2.1, 0], [2.8, 7.1, 1], [4.2, 7.1, 0]] as const) garde(X, Z, Math.PI + e(-0.25, 0.25), !!b); garde(3.4, -91.6, 0, false); garde(-3, -88.2, 0.2, true); garde(-4.4, -88.4, -0.2, false); garde(1.6, -96.8, 0.3, true); this.stg.add(construire('stg44')); this.stg.scale.setScalar(1.15); this.stg.position.set(3.45, hauteur(3.4, -91) + 1.42, -91.05); this.stg.rotation.set(0.04, Math.PI, 0);
    // fils tombés, gravats, papiers
    for (let i = 0; i < 9; i++) { const a = V(-24, e(9, 16), 110 - i * 12), b = V(24, e(9, 16), 106 - i * 12), c = a.clone().lerp(b, 0.5).setY(e(6.5, 10)); t.a(tube([[a.x, a.y, a.z], [c.x, c.y, c.z], [b.x, b.y, b.z]], 0.05, 0.05, 14, 4), '#141416'); } for (let i = 0; i < 260; i++) { const X = e(-23, 23), Z = e(-4, 118), b = hauteur(X, Z), k = 0.08 + R() ** 3 * 0.5; if (Math.abs(X - x) < 3 && Z < z0 + 1 && Z > z1 - 1) continue; R() < 0.35 ? t.b(0.26, 0.012, 0.34, '#a8a79c', X, b + 0.02, Z, e(-0.15, 0.15), R() * 6) : t.b(k * e(1, 2.4), k, k * e(1, 1.8), un(['#8a8f8c', '#6d7372', '#5a6060']), X, b + k * 0.3, Z, R(), R() * 6, R()); }
    const o = t.fin(beton); this.groupe.add(this.ville); this.ville.add(o); const s = S.fin(new THREE.MeshBasicMaterial()); s.visible = false; this.groupe.add(s, this.pompe, this.stg); this.solides.push(s); for (const [n, q] of lots) { const i = new THREE.InstancedMesh(module_(n), beton, q.m.length); q.m.forEach((M, k) => { i.setMatrixAt(k, M); i.setColorAt(k, q.c[k]); }); i.castShadow = i.receiveShadow = true; i.computeBoundingSphere(); this.ville.add(i); this.facades.push(i); } for (const [n, q] of Object.entries(soldats)) { const i = new THREE.InstancedMesh(figer(n === 'bas')[0], marbreGris, q.length); q.forEach((M, k) => i.setMatrixAt(k, M)); i.castShadow = i.receiveShadow = true; i.computeBoundingSphere(); this.ville.add(i); }
  }

  // ------------------------------------------------------------ pour l'orchestre
  get armes() { return ORDRE.filter((n) => this.possede.has(n)); }
  hud() { return this.armes.length > 1 ? this.armes.map((n, i) => `${i + 1} ${NOMS[n]}`).join('   ') : ''; }
  choisir(i: number) { const n = this.armes[i], a = this.r.joueur.arme; if (!n || n === a.nom) return; a.changer(n); this.r.cine.equiper(n); }
  tourner(d: number) { const l = this.armes; if (l.length > 1) this.choisir((l.indexOf(this.r.joueur.arme.nom) + d + l.length) % l.length); }
  /** La musique que réclame l'endroit : un disque dans l'abri, un assaut, et le ruban. */
  airs(): Airs { const z = this.r.joueur.p.z, a: Airs = {}, d = Math.hypot(this.r.joueur.p.x - ABRI.x - 1.4, z - ABRI.z0 + 7); if (z > 30 && this.vus.has('guetteuse')) a.bal = 0.8 * Math.max(0, 1 - d / 34); if (this.assaut > 0) a.tenir = 0.85; if (z < SEUIL_NEF) a.main = 0.85; return a; }
  commencer() { const r = this.r; this.vus.clear(); this.lus.clear(); this.reprise = REPRISES[0]; this.possede = new Set<NomArme>(['c96']); this.pompe.visible = this.stg.visible = true; r.joueur.aMiroir = true; r.joueur.arme.forcer('c96'); r.cine.equiper('c96'); this.remettre(); r.joueur.replacer(this.reprise); r.changer('cine'); r.cine.jouer(r.scenes.ouverture(), () => { r.joueur.replacer(REPRISES[0]); r.joueur.arme.jouer('sortie'); r.changer('jeu'); r.titre('Low Ruins', 'Démo', 5); r.plusTard(6, () => r.dire('Retrouve-la. N’écoute pas les voix.', 4.5)); }); }
  reprendre() { const r = this.r, a = r.joueur.arme; for (const [n, z] of Object.entries(MOMENTS)) if (z < this.reprise + 5) this.vus.delete(n); this.remettre(); r.joueur.replacer(this.reprise); a.forcer(a.nom); a.remplir(); a.jouer('sortie'); }
  private remettre() { const r = this.r; r.betes.vider(); this.assaut = 0; this.fausse = false; r.soeur.groupe.visible = false; for (const f of this.flottants) this.groupe.remove(f.groupe); this.flottants = []; }
  quitter() { if (!this.actif) return; this.actif = false; this.remettre(); }
  private monstre(n: string, x: number, z: number) { return this.r.betes.naitre(n as NomMob, x, z, COULOIR) as Mob; }
  /** Ce qu'on a laissé loin derrière ne suit pas. */
  private semer(d = 34) { for (const m of this.r.betes.liste) if (m.p.z - this.r.joueur.p.z > d) m.mort = true; }
  private passe(n: string) { if (this.vus.has(n) || this.r.joueur.p.z > MOMENTS[n]) return false; this.vus.add(n); return true; }

  // ------------------------------------------------------------ ce qui se passe
  private scenario() {
    const r = this.r, { son } = r, j = r.joueur;
    // I. la rue : on t'appelle de partout
    if (this.passe('entree')) { son.silence(4); r.plusTard(2.6, () => r.ici(V(-8, 1, 74), 60, () => son.enfant('rire', 0.9))); }
    if (this.passe('guetteuse')) { const m = this.monstre('guetteuse', -10, 66) as Guetteuse; m.appel = V(-10, 0, 66); r.dire('E : l’éclat de miroir montre ce qui te suit.', 5); }
    if (this.passe('loin')) r.silhouette(30);
    if (this.passe('abri')) { this.monstre('appat', ABRI.x, 45); r.dire('Un abri. Quelqu’un y a laissé un disque et un fusil.', 5); }
    if (this.passe('premiere')) { r.rythmer(1, 1); r.surgir({ cachees: 1 }); }
    if (this.passe('vitrier')) { this.monstre('vitrier', -9, 22); son.silence(3); r.dire('Un éclat de ciel vient de te sourire. Il n’avance que si tu bouges.', 5.5); }
    if (this.passe('ville')) { r.rythmer(2, 1); r.surgir({ murs: 1, courent: 2 }); r.plusTard(7, () => r.dire('Ctrl pour t’accroupir. Le décor te cache.', 5)); }
    // II. une seule, mais elle
    if (this.passe('penchee')) { r.betes.vider(); r.calmer(); son.silence(4); r.plusTard(2.4, () => { r.penchee.apparaitre(j.p.x + 5, j.p.z - 24); son.craque(); r.dire('Ne la quitte pas des yeux.', 4); }); }
    // III. la vallée des os : ils visaient ce qui en sortait
    if (this.passe('vallee')) { r.calmer(); if (!this.lus.has('vueVallee')) { this.lus.add('vueVallee'); const z = j.p.z; r.changer('cine'); r.cine.jouer(r.scenes.vallee(), () => { j.replacer(z); r.changer('jeu'); }); return; } }
    if (this.passe('sonneur')) { this.monstre('sonneur', 3, -60); r.dire('Il n’a pas de tête, mais il entend. Accroupis-toi, ou cours.', 5.5); }
    if (this.passe('os')) { r.ici(V(j.p.x - 6, 1, j.p.z - 18), 60, () => son.enfant('pleurs', 0.9)); r.rythmer(1, 1); r.plusTard(5, () => r.surgir({ murs: 1 })); }
    if (this.passe('couseuse')) { this.semer(26); r.eteindre(1.4); r.plusTard(1.2, () => { this.monstre('couseuse', -4, j.p.z - 19); son.cri_('ongles', 1, 0.7); r.dire('Garde ta lampe sur elle.', 4.5); }); }
    if (this.passe('stg')) { this.semer(26); son.cri_('tambour', 0.8, 0.8); r.dire('Des soldats, dans la gueule de la bête. L’un d’eux tient encore son arme.', 5.5); }
    if (this.passe('sortie')) { r.betes.vider(); this.assaut = 58; son.trompe(1.3); r.rythmer(5, 2); r.surgir({ courent: 6, cachees: 1 }); r.dire('Dehors, ils t’attendaient.', 4); r.plusTard(4, () => { if (this.assaut > 0) { this.monstre('tireur', -13, j.p.z - 34); r.dire('Un fil rouge. Quelqu’un te vise. Quand il blanchit, esquive.', 5); } }); r.plusTard(9, () => { if (this.assaut > 0) { const o = r.ombres.naitre(j.p.x + 6, j.p.z - 28); if (o) r.ombres.grandir(o); } }); }
    // IV. la mer de verre
    if (this.passe('mer')) { this.assaut = 0; r.calmer(); r.betes.vider(); this.monstre('echo', j.p.x, j.p.z + 7); r.dire('L’eau n’a pas de fond. Et tes pas ont du retard.', 5); }
    if (this.passe('passeur')) r.traverser(j.p.z - 60);
    if (this.passe('veilleur')) { const v = this.monstre('veilleur', 13, -196) as Veilleur; v.f = { ...v.f, taille: 2.1, vitesse: 2.6, pv: 40 }; v.ronde = [V(13, 0, -196), V(-10, 0, -186), V(-14, 0, -206), V(8, 0, -212)]; r.dire('Son regard pèse : sors du faisceau. Ou lève les yeux et vise les siens.', 5.5); }
    if (this.passe('maree')) { this.semer(8); this.assaut = 62; son.archet(1.6); r.rythmer(4, 2); r.surgir({ courent: 6, cachees: 1, murs: 1 }); r.dire('La porte est droit devant.', 4); }
    if (this.passe('crieur')) r.plusTard(2, () => { if (j.p.z > SEUIL_NEF) { this.monstre('crieur', j.p.x > 0 ? -12 : 12, j.p.z - 16); r.dire('Tire quand il ouvre la bouche.', 4); } });
    // V. la nef
    if (this.passe('nef')) { this.assaut = 0; r.calmer(); r.betes.vider(); son.silence(5); r.dire('Les ombres n’entrent pas ici.', 4); }
    if (this.passe('elle')) { this.fausse = true; r.soeur.groupe.visible = true; r.soeur.groupe.position.set(0.3, hauteur(0, -299), -299.4); r.soeur.groupe.rotation.set(0, Math.PI, 0); r.dire('Elle est là.', 3.5); }
    if (this.passe('plusElle')) { r.eteindre(1.1); son.parasite(0.4); r.retro.parasites = 0.2; r.sursaut(0.2); this.fausse = false; r.soeur.groupe.visible = false; r.plusTard(2.2, () => r.dire('Elle n’a jamais été là. Mais quelque chose, si.', 4.5)); }
    if (Math.hypot(j.p.x - RUBAN.x, j.p.z - (RUBAN.z - 2)) < 3.8 && this.vus.has('plusElle')) { r.calmer(); r.betes.vider(); r.changer('fin'); r.cine.equiper('c96'); r.cine.jouer(r.scenes.fin(), () => { r.paupieres(0); r.titre('Fin de la démo', 'Quatre arcs t’attendent.', 6); r.plusTard(7, () => { r.paupieres(1); r.fin(); }); }); }
  }
  avancer(dt: number, t: number) {
    const r = this.r, j = r.joueur, c = r.cam.position; this.assaut -= dt; this.horizon.avancer(dt, 122 - c.z, c); this.ville.visible = c.z > -150; for (const f of this.facades) f.castShadow = c.z > -24; const o = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 5.1) - (Math.sin(t * 2.3) + Math.sin(t * 7.7) > 1.75 ? 0.7 : 0); (this.neon.material as THREE.MeshBasicMaterial).opacity = o; this.lampe.intensity = Math.abs(c.z - 52) < 60 ? 15 * o : 0;
    if (!this.flottants.length) for (const [x, z, k] of [[-120, -150, 8], [150, -270, 11]]) { const v = new Veilleur(x, z); v.aveugle = true; v.f = { ...v.f, taille: k, vitesse: 1.4 }; v.ronde = [0, 1, 2].map((i) => V(x + Math.cos(i * 2.1) * 26, 0, z + Math.sin(i * 2.1) * 26)); this.groupe.add(v.groupe); this.flottants.push(v); } const S = r.scene_(); S.son = () => {}; for (const f of this.flottants) { f.groupe.visible = c.z < -40 && c.distanceTo(f.p) < 330; if (f.groupe.visible) f.avancer(dt, S); }
    if (this.fausse) { r.soeur.animer(t, { v: 0, phase: 0, vent: 1 }); r.soeur.groupe.visible = true; }
    if (!r.jouable()) return; for (const q of REPRISES) if (q < this.reprise && j.p.z <= q && this.assaut < 30) this.reprise = q; this.scenario();
  }
}
