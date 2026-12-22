// Le corps du joueur : déplacements, collisions, regard, jambes visibles, souffle et peur.
import * as THREE from 'three';
import { hauteur, dansEau, DEPART, type Obstacle } from './monde';
import { Arme } from './arme';
import { Personnage } from './perso';

const DEBOUT = 1.62, ACCROUPI = 0.92, REDRESSE = 1.3, RAYON = 0.32, MARCHE = 0.6;
export const VIE_MAX = 10;

export class Joueur {
  /** Position des pieds. */
  p = DEPART.clone();
  lacet = 0; tangage = 0.02;
  touches = new Set<string>();
  vise = false;
  arme: Arme;
  /** Éclat de miroir levé. */
  miroir = false;
  accroupi = false;
  /** Hauteur actuelle des yeux. */
  yeux = DEBOUT;
  /** Secondes pendant lesquelles on l'entend de loin. */
  bruit = 0;
  /** Combat en cours, 0 à 1 : le corps se maîtrise pour agir. */
  combat = 0;
  /** Zone où il peut marcher, si elle n'est pas celle de la traversée. */
  limites?: { x0: number; x1: number; z0: number; z1: number };
  /** Immobilisé par une étreinte. */
  pris = false;
  coeurBat = 0;
  corps = new Personnage('heros').corpsSeul();
  /** Peur, de 0 à 1 : elle monte vite et redescend lentement. */
  stress = 0;
  /** Secousse de caméra, à alimenter depuis l'extérieur. */
  secousse = 0;
  vitesse = 0;
  surPas: (course: boolean, eau: boolean) => void = () => {};
  surSouffle: (inspire: boolean, stress: number) => void = () => {};
  surCoeur: (stress: number) => void = () => {};
  surChute: (force: number) => void = () => {};
  private v = new THREE.Vector3();
  private auSol = true;
  private pas = 0; private cycle = 0; private coeur = 0; private battement = 0;
  private flexion = 0; private vFlexion = 0; private roulis = 0; private lacetCorps = 0;
  private coup = 0; private vCoup = 0; private coupY = 0; private vCoupY = 0; private choc = 0;
  private dx = 0; private dy = 0; private tenue = 0; private essouffle = 0;

  constructor(private cam: THREE.PerspectiveCamera, private obstacles: Obstacle[], glace: THREE.Texture) {
    this.arme = new Arme(glace);
    cam.add(this.arme.groupe); cam.rotation.order = 'YXZ';
  }

  replacer(z: number) { this.p.set(0, hauteur(0, z), z); this.v.set(0, 0, 0); this.lacet = this.lacetCorps = 0; this.tangage = 0.02; this.arme.remplir(); this.stress = 0; this.accroupi = false; }

  tourner(dx: number, dy: number, s: number) {
    const k = s * (1 - this.arme.visee * (this.arme.fiche.lunette ? 0.8 : 0.45));
    this.lacet -= dx * k; this.tangage = Math.max(-1.32, Math.min(1.5, this.tangage - dy * k)); this.dx += dx; this.dy += dy;
  }

  /** Recul encaissé par l'épaule : la caméra monte, une partie seulement revient. */
  tirer() {
    const r = this.arme.tirer(this.stress); if (r !== 'feu') return r; const f = this.arme.fiche.recul;
    const k = f.cam * (1 - this.arme.visee * 0.38) * (1 + this.stress * 0.3) * (this.accroupi ? 0.75 : 1); this.vCoup += 1.95 * k; this.vCoupY += (Math.random() - 0.4) * 1.5 * k; this.tangage = Math.min(1.5, this.tangage + 0.019 * k); this.lacet += (Math.random() - 0.5) * 0.02 * k; this.secousse = Math.max(this.secousse, f.secousse); this.choc = Math.min(1.6, Math.max(this.choc, f.cam)); this.vFlexion -= 0.12 * f.cam; this.bruit = 3; return r;
  }

  avancer(dt: number, t: number, libre: boolean) {
    const k = (c: string) => libre && !this.pris && this.touches.has(c) ? 1 : 0;
    const ax = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), az = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp');
    const vise = this.vise && libre && !this.miroir, n = Math.hypot(ax, az) || 1, course = !!(k('ShiftLeft') || k('ShiftRight')) && az < 0 && !vise; if (course) this.accroupi = false;
    const eau = dansEau(this.p.z), vit = (course ? 6.4 : this.accroupi ? 1.55 : vise ? 2 : 3.6) * (eau ? 0.9 : 1) * (0.5 + this.arme.fiche.poids * 0.5);
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    const vx = ((ax * c + az * s) / n) * vit, vz = ((-ax * s + az * c) / n) * vit;
    const acc = 1 - Math.exp(-dt * (this.auSol ? 8.5 : 1.8));
    this.v.x += (vx - this.v.x) * acc; this.v.z += (vz - this.v.z) * acc;
    if (k('Space') && this.auSol) { if (this.accroupi) this.accroupi = false; else { this.v.y = 5.1; this.auSol = false; this.vFlexion = 0.6; } this.touches.delete('Space'); }
    this.v.y -= 13.5 * dt;
    this.p.addScaledVector(this.v, dt);

    const lim = this.p.z < -20 && this.p.z > -112 ? 17 : 42;
    const L = this.limites ?? { x0: -lim, x1: lim, z0: -314, z1: 122 }; this.p.x = Math.max(L.x0, Math.min(L.x1, this.p.x)); this.p.z = Math.max(L.z0, Math.min(L.z1, this.p.z));
    let sol = hauteur(this.p.x, this.p.z);
    for (const o of this.obstacles) {
      const dx = this.p.x - o.x, dz = this.p.z - o.z;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || o.bas > this.p.y + 1.8) continue;
      const dessus = this.p.y > o.haut - MARCHE;
      if (o.r !== undefined) {
        const d = Math.hypot(dx, dz), R = o.r + RAYON;
        if (d >= R) continue;
        if (dessus) { sol = Math.max(sol, o.haut); continue; }
        const f = d > 1e-4 ? R / d : 0; this.p.x = o.x + (f ? dx * f : R); this.p.z = o.z + dz * f;
      } else {
        const cl = Math.cos(o.lacet!), sl = Math.sin(o.lacet!);
        let lx = dx * cl - dz * sl, lz = dx * sl + dz * cl;
        const ex = o.dx! + RAYON - Math.abs(lx), ez = o.dz! + RAYON - Math.abs(lz);
        if (ex <= 0 || ez <= 0) continue;
        if (dessus) { sol = Math.max(sol, o.haut); continue; }
        if (ex < ez) lx += Math.sign(lx || 1) * ex; else lz += Math.sign(lz || 1) * ez;
        this.p.x = o.x + lx * cl + lz * sl; this.p.z = o.z - lx * sl + lz * cl;
      }
    }
    const etaitEnLair = !this.auSol, chute = -this.v.y;
    if (this.p.y <= sol) { this.p.y = this.auSol ? Math.min(sol, this.p.y + dt * 5 + Math.max(0, sol - this.p.y - MARCHE)) : sol; this.v.y = 0; this.auSol = true; }
    else if (this.auSol && this.v.y <= 0 && this.p.y - sol < 0.35) { this.p.y = sol; this.v.y = 0; }
    else if (this.p.y - sol > 0.05) this.auSol = false;
    if (etaitEnLair && this.auSol && chute > 2) { this.vFlexion -= Math.min(2.4, chute * 0.32); this.surChute(chute); }

    // ---- la peur et le souffle
    this.essouffle = Math.max(0, Math.min(1, this.essouffle + dt * (course && this.vitesse > 4 ? 0.16 : -0.12)));
    const effort = Math.min(1, Math.max(this.stress, this.essouffle * 0.8));
    const av = Math.floor(this.cycle * 2); this.cycle += dt * (0.24 + effort * 0.62); if (Math.floor(this.cycle * 2) > av) this.surSouffle(av % 2 === 1, effort);
    this.coeur -= dt * (0.95 + this.stress * 1.35); if (this.coeur < 0) { this.coeur = 1; this.battement = 1; if (this.stress > 0.18) this.surCoeur(this.stress); }
    this.battement *= Math.exp(-dt * 7); this.coeurBat = this.battement;
    // viser depuis une couverture : on se redresse juste assez
    this.bruit = Math.max(0, this.bruit - dt); const hy = this.accroupi ? ACCROUPI + (REDRESSE - ACCROUPI) * this.arme.visee : DEBOUT; this.yeux += (hy - this.yeux) * (1 - Math.exp(-dt * 9)); const maitrise = 1 - this.combat * 0.6;
    // viser, c'est tenir bon : la main se calme un moment, puis fatigue
    this.tenue = vise ? this.tenue + dt : Math.max(0, this.tenue - dt * 2);
    const calme = vise ? THREE.MathUtils.smoothstep(this.tenue, 0.2, 1.1) * (1 - THREE.MathUtils.smoothstep(this.tenue, 4, 7) * 0.7) : 0;
    const crise = Math.max(0, Math.sin(t * 0.8) * Math.sin(t * 2.9)) * this.stress * this.stress; // les tremblements viennent par vagues
    const tremble = (0.18 + (this.stress * 3.4 + crise * 4) * maitrise + this.essouffle * 0.8) * (1 - calme * 0.8) * (this.accroupi ? 0.8 : 1);

    // ---- la tête
    const vh = this.vitesse = Math.hypot(this.v.x, this.v.z);
    if (this.auSol && vh > 0.4) { const a = Math.floor(this.pas); this.pas += vh * dt * (course ? 0.42 : 0.56); if (Math.floor(this.pas) > a) { if (course) this.bruit = Math.max(this.bruit, 0.6); this.surPas(course, eau); this.vFlexion -= course ? 0.16 : 0.07; } }
    const f = Math.min(1.5, vh / 3.6) * (1 - this.arme.visee * 0.7), b = Math.sin(this.pas * Math.PI * 2), b2 = Math.sin(this.pas * Math.PI);
    this.vFlexion += (-this.flexion * 130 - this.vFlexion * 15) * dt; this.flexion += this.vFlexion * dt;
    const lat = this.v.x * c - this.v.z * s; this.roulis += (-lat * 0.0075 - this.roulis) * (1 - Math.exp(-dt * 7));
    this.vCoup += (-this.coup * 210 - this.vCoup * 17) * dt; this.coup += this.vCoup * dt; this.vCoupY += (-this.coupY * 190 - this.vCoupY * 15) * dt; this.coupY += this.vCoupY * dt; this.choc *= Math.exp(-dt * 12);
    // houle : le corps tangue comme sur un pont de bateau, de plus en plus avec la peur
    const am = 1 + this.stress * 4.4 * maitrise, houle = (Math.sin(t * 0.83) * 0.0085 + Math.sin(t * 0.51 + 1.3) * 0.007) * am, houle2 = (Math.sin(t * 0.67 + 0.6) * 0.005 + Math.sin(t * 1.13) * 0.003) * am;
    const souffle = Math.sin(this.cycle * Math.PI * 2), q = this.secousse * this.secousse; this.secousse = Math.max(0, this.secousse - dt * 1.3);
    const al = (a: number) => (Math.sin(t * a) + Math.sin(t * a * 1.73 + 1)) * 0.5;
    this.cam.position.set(this.p.x + c * (b2 * 0.034 * f + houle * 1.6) + al(41) * q * 0.09, this.p.y + this.yeux + b * 0.026 * f + souffle * (0.006 + effort * 0.014) + this.flexion + al(47) * q * 0.12, this.p.z - s * (b2 * 0.034 * f + houle * 1.6));
    const tr = tremble * 0.0015;
    this.cam.rotation.set(this.tangage + souffle * (0.0015 + effort * 0.006) + al(23) * tr + al(53) * q * 0.03 + this.flexion * 0.12 + this.coup + houle2, this.lacet + this.coupY + Math.sin(t * 0.43) * 0.004 * am + al(19) * tr + al(37) * q * 0.02, this.roulis + houle + b2 * (0.013 + this.stress * 0.014) * f + this.coupY * 0.6 + al(29) * q * 0.03);
    const fov = 70 - this.arme.visee * this.arme.fiche.zoom + (course ? 5 : 0) - this.battement * this.stress * 2.6 - this.stress * 5 + this.choc * 5; this.cam.fov += (Math.max(9, fov) - this.cam.fov) * (1 - Math.exp(-dt * 12)); this.cam.updateProjectionMatrix();

    const idx = this.dx, idy = this.dy; this.dx = this.dy = 0;
    this.arme.avancer(dt, t, { vise, vitesse: this.auSol ? vh : 0, course: course && vh > 4, pas: this.pas, stress: effort, dx: idx, dy: idy, libre: libre && !this.pris, vy: this.v.y, tremble, roulis: this.roulis + houle * 0.7, miroir: this.miroir });

    // ---- le corps suit la tête avec un temps de retard
    let dif = Math.atan2(Math.sin(this.lacet - this.lacetCorps), Math.cos(this.lacet - this.lacetCorps));
    if (vh > 0.5 || Math.abs(dif) > 0.7) this.lacetCorps += dif * (1 - Math.exp(-dt * 8)); dif = 0;
    const bas = THREE.MathUtils.smoothstep(-this.tangage, 0.3, 1.1), rec = 0.2 + bas * 0.03;
    this.corps.groupe.position.set(this.p.x + Math.sin(this.lacetCorps) * rec, this.p.y + this.flexion * 0.5 - (DEBOUT - this.yeux) * 0.75, this.p.z + Math.cos(this.lacetCorps) * rec); this.corps.groupe.rotation.y = this.lacetCorps + Math.PI;
    this.corps.animer(t, { v: this.auSol ? vh * (az > 0 ? 0.8 : 1) : 1.5, phase: this.auSol ? this.pas : 0.28, vent: 0.6 }); this.corps.groupe.visible = libre;
    this.arme.groupe.visible = libre || this.cam.userData.main === true;
  }
}
