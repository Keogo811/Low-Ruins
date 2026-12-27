// Le corps du joueur : déplacements, collisions, regard, jambes visibles, souffle et peur.
import * as THREE from 'three';
import { hauteur, dansEau, DEPART, type Obstacle } from './monde';
import { enActe } from './acte/plan';
import { contenir } from './bornes';
import { enMine } from './galeries';
import { enMer } from './large';
import { enRuines } from './ruines';
import { enCieux, solPieds } from './iles';
import { Arme } from './arme';
import { Personnage } from './perso';
import type { Souffle } from './synthese';

const DEBOUT = 1.62, ACCROUPI = 0.92, REDRESSE = 1.3, RAYON = 0.32, MARCHE = 0.6;
export const VIE_MAX = 10;

export class Joueur {
  /** Position des pieds. */
  p = DEPART.clone();
  lacet = 0; tangage = 0.02;
  touches = new Set<string>();
  vise = false;
  arme: Arme;
  /** Il a ramassé l'éclat de ciel. */ aMiroir = true;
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
  surSouffle: (inspire: boolean, genre: Souffle, force: number) => void = () => {};
  /** Coup de pied dans le vide, de 0 à 1 ; négatif : aucun. */
  ruade = -1;
  /** Secondes d'esquive restantes, puis de repos. */
  elan = 0; reposElan = 0; private dirElan = new THREE.Vector3(); private sonne = 0;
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
    cam.add(this.arme.groupe, this.arme.eclair); cam.rotation.order = 'YXZ';
  }

  /** Une caméra qui a un poids : pas lourds, tête qui penche, regard qui se pose. */ cinema = false; /** Le regard est retenu par quelque chose : 0 à 1, pour l'image. */ plan = 0;
  private appel: { p: THREE.Vector3; t: number; d: number; f: number; large: boolean } | null = null; private av0 = 0; private penche = 0; private tour = 0; private pasAlea = 1; /** Retard de la lampe sur la tête. */ balance = new THREE.Vector2(); private bv = new THREE.Vector2(); /** Il pousse une porte. */ geste = 0;
  /** Son regard est attiré, doucement. La souris reste maîtresse. */ attirer(p: THREE.Vector3, d = 2.2, f = 1, large = true) { this.appel = { p: p.clone(), t: 0, d, f, large }; }
  /** Ses jambes s'arrêtent net. */ stopper() { this.v.set(0, 0, 0); }
  /** La jambe de pierre : 1 = normal. */ entrave = 1;
  /** On lui demande de regarder avant de marcher. */ lie = false;
  /** L'arme est rangée : il tient les rames. */ range = false;
  /** Assis dans la barque : sa place, et rien d'autre ne le déplace. */ abord: THREE.Vector3 | null = null;
  /** Assez près d'un point du sol. */ auSolA(p: THREE.Vector3) { return Math.abs(p.y - this.p.y) < 1 && !this.abord && !this.pris; }
  replacer(z: number, x = 0) { this.p.set(x, hauteur(x, z), z); this.v.set(0, 0, 0); this.lacet = this.lacetCorps = 0; this.tangage = 0.02; this.arme.remplir(); this.stress = 0; this.accroupi = false; }

  tourner(dx: number, dy: number, s: number) {
    const k = s * (1 - this.arme.visee * (this.arme.fiche.lunette ? 0.8 : 0.45));
    this.lacet -= dx * k; this.tangage = Math.max(-1.32, Math.min(1.5, this.tangage - dy * k)); this.dx += dx; this.dy += dy;
  }

  /** Recul encaissé par l'épaule : la caméra monte, une partie seulement revient. */
  tirer() {
    const r = this.arme.tirer(this.stress); if (r !== 'feu') return r; const f = this.arme.fiche.recul;
    const k = f.cam * (1 - this.arme.visee * 0.38) * (1 + this.stress * 0.3) * (this.accroupi ? 0.75 : 1); this.vCoup += 1.95 * k; this.vCoupY += (Math.random() - 0.4) * 1.5 * k; this.tangage = Math.min(1.5, this.tangage + 0.019 * k); this.lacet += (Math.random() - 0.5) * 0.02 * k; this.secousse = Math.max(this.secousse, f.secousse); this.choc = Math.min(1.6, Math.max(this.choc, f.cam)); this.vFlexion -= 0.12 * f.cam; this.bruit = 3; return r;
  }

  /** Esquive dans une direction du clavier (droite, arrière). */
  esquiver(ax: number, az: number) {
    if (this.reposElan > 0 || this.pris || this.abord || !this.auSol) return false; const s = Math.sin(this.lacet), c = Math.cos(this.lacet); this.dirElan.set(ax * c + az * s, 0, -ax * s + az * c); this.elan = 0.27; this.reposElan = 0.8; this.accroupi = false; this.vFlexion -= 0.75; this.vCoupY -= ax * 0.35; this.vCoup += az * 0.35; this.bruit = Math.max(this.bruit, 0.4); this.essouffle = Math.min(1, this.essouffle + 0.07); return true;
  }
  /** Encaisse un coup venu de (dx, dz) : il recule, la tête part, l'arme aussi. */
  heurter(dx: number, dz: number, f: number) {
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet), cote = dx * c - dz * s, av = dx * s + dz * c; this.v.x -= dx * 5.2 * f; this.v.z -= dz * 5.2 * f; this.vCoup += (av < 0 ? 2.6 : -2.2) * f; this.vCoupY += cote * 2.6 * f + (Math.random() - 0.5); this.vFlexion -= 1.15 * f; this.secousse = Math.max(this.secousse, 0.62 + 0.3 * f); this.sonne = 0.4; this.arme.secouer(cote, f); return cote;
  }

  avancer(dt: number, t: number, libre: boolean) {
    const k = (c: string) => libre && !this.pris && !this.abord && !this.lie && this.touches.has(c) ? 1 : 0;
    const ax = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), az = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp');
    const vise = this.vise && libre && !this.miroir, n = Math.hypot(ax, az) || 1, course = !!(k('ShiftLeft') || k('ShiftRight')) && az < 0 && !vise; if (course) this.accroupi = false;
    if (this.appel && libre) { const a = this.appel, e = a.p, x = e.x - this.p.x, z = e.z - this.p.z; a.t += dt; const m = Math.hypot(this.dx, this.dy), q = Math.sin(Math.min(1, a.t / a.d) * Math.PI), k = 1 - Math.exp(-dt * 3.4 * a.f * q * Math.max(0, 1 - m / 14)); const w = Math.atan2(-x, -z) - this.lacet; this.lacet += Math.atan2(Math.sin(w), Math.cos(w)) * k; this.tangage += (Math.atan2(e.y - this.p.y - this.yeux, Math.hypot(x, z)) - this.tangage) * k; if (a.t > a.d) this.appel = null; }
    this.plan += ((this.appel?.large && libre ? 1 : 0) - this.plan) * (1 - Math.exp(-dt * 2.6)); this.geste = Math.max(0, this.geste - dt);
    const eau = dansEau(this.p.z, this.p.x), vit = (this.cinema ? (course ? 6 : this.accroupi ? 1.55 : vise ? 1.8 : 3.15) * (this.geste > 0 ? 0.25 : 1) : course ? 6.4 : this.accroupi ? 1.55 : vise ? 2 : 3.6) * (eau ? 0.9 : 1) * (0.5 + this.arme.fiche.poids * 0.5) * (this.sonne > 0 ? 0.45 : 1) * (this.entrave < 1 ? this.entrave * (1 - 0.22 * Math.max(0, Math.sin(t * 6.2))) : 1); this.sonne -= dt; this.reposElan -= dt;
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    const vx = ((ax * c + az * s) / n) * vit, vz = ((-ax * s + az * c) / n) * vit;
    const acc = 1 - Math.exp(-dt * (this.auSol ? 8.5 : 1.8));
    this.v.x += (vx - this.v.x) * acc; this.v.z += (vz - this.v.z) * acc;
    if (this.elan > 0) { this.elan -= dt; const e = 19.5 * (0.45 + 0.55 * Math.min(1, this.elan / 0.1)); this.v.x = this.dirElan.x * e; this.v.z = this.dirElan.z * e; }
    if (k('Space') && this.auSol) { if (this.accroupi) this.accroupi = false; else { this.v.y = 5.1; this.auSol = false; this.vFlexion = 0.6; } this.touches.delete('Space'); }
    this.v.y -= 13.5 * dt;
    this.p.addScaledVector(this.v, dt);

    const lim = this.p.z < -20 && this.p.z > -112 ? 17 : this.p.z > -20 ? 23.4 : 42;
    const L = this.limites ?? (enMine(this.p.z) || enMer(this.p.z) || enRuines(this.p.z) || enCieux(this.p.z) || enActe(this.p.z) ? { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9 } : null) ?? { x0: -lim, x1: lim, z0: -314, z1: 122 }; this.p.x = Math.max(L.x0, Math.min(L.x1, this.p.x)); this.p.z = Math.max(L.z0, Math.min(L.z1, this.p.z));
    if (enMine(this.p.z) || ((enMer(this.p.z) || enRuines(this.p.z)) && !this.abord)) contenir(this.p);
    const vide = enCieux(this.p.z); if (vide) this.v.y = Math.max(-24, this.v.y); let sol = vide ? solPieds(this.p.x, this.p.z, this.p.y) : hauteur(this.p.x, this.p.z);
    const tete = enActe(this.p.z) ? this.yeux + 0.18 : 1.8; // baissé, il passe sous une poutre
    for (const o of this.obstacles) {
      const dx = this.p.x - o.x, dz = this.p.z - o.z;
      if (o.mou || Math.abs(dx) > 14 || Math.abs(dz) > 14 || o.bas > this.p.y + tete) continue;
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
    if (vide && !this.auSol && sol - this.p.y > 0.3 && this.v.y < 2) { this.p.y = Math.min(sol, this.p.y + dt * 7); this.v.y = 0; if (sol - this.p.y < 0.02) this.auSol = true; } // le bord, du bout des doigts : il se hisse
    else if (this.p.y <= sol) { this.p.y = this.auSol ? Math.min(sol, this.p.y + dt * 5 + Math.max(0, sol - this.p.y - MARCHE)) : sol; this.v.y = 0; this.auSol = true; }
    else if (this.auSol && this.v.y <= 0 && this.p.y - sol < 0.35) { this.p.y = sol; this.v.y = 0; }
    else if (this.p.y - sol > 0.05) this.auSol = false;
    if (etaitEnLair && this.auSol && chute > 2) { this.vFlexion -= Math.min(2.4, chute * 0.32); this.surChute(chute); }

    if (this.abord) { this.p.copy(this.abord); this.v.set(0, 0, 0); this.auSol = true; this.accroupi = false; }
    // ---- la peur et le souffle
    this.essouffle = Math.max(0, Math.min(1, this.essouffle + dt * (course && this.vitesse > 4 ? 0.16 : -0.12)));
    const effort = Math.min(1, Math.max(this.stress, this.essouffle * 0.8));
    // l'allure du souffle : la course l'emporte, puis la peur, puis la marche
    const E = this.essouffle, genre: Souffle = E > 0.3 ? 'course' : this.accroupi && this.stress > 0.22 ? 'retenu' : this.stress > 0.5 ? 'peur' : this.vitesse > 1 || E > 0.1 ? 'marche' : 'calme', rythme = { calme: 0.24, marche: 0.36, course: 0.72 + E * 0.42, peur: (0.52 + this.stress * 0.3) * (0.8 + 0.4 * Math.abs(Math.sin(t * 1.7))), retenu: 0.3 }[genre], force = { calme: 0.07, marche: 0.13, course: 0.16 + E * 0.3, peur: 0.12 + this.stress * 0.36, retenu: 0.14 }[genre];
    const av = Math.floor(this.cycle * 2); this.cycle += dt * rythme; if (Math.floor(this.cycle * 2) > av) this.surSouffle(av % 2 === 1, genre, force);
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
    if (this.auSol && vh > 0.4) { const a = Math.floor(this.pas); this.pas += vh * dt * (course ? 0.42 : 0.56); if (Math.floor(this.pas) > a) { this.pasAlea = 0.8 + Math.random() * 0.4; if (course) this.bruit = Math.max(this.bruit, 0.6); this.surPas(course, eau); this.vFlexion -= course ? 0.16 : 0.07; } }
    const f = Math.min(1.5, vh / 3.6) * (1 - this.arme.visee * 0.7), b = Math.sin(this.pas * Math.PI * 2), b2 = Math.sin(this.pas * Math.PI);
    this.vFlexion += (-this.flexion * 130 - this.vFlexion * 15) * dt; this.flexion += this.vFlexion * dt;
    const lat = this.v.x * c - this.v.z * s; this.roulis += (-lat * 0.0075 - this.roulis) * (1 - Math.exp(-dt * 7));
    this.vCoup += (-this.coup * 210 - this.vCoup * 17) * dt; this.coup += this.vCoup * dt; this.vCoupY += (-this.coupY * 190 - this.vCoupY * 15) * dt; this.coupY += this.vCoupY * dt; this.choc *= Math.exp(-dt * 12);
    // houle : le corps tangue comme sur un pont de bateau, de plus en plus avec la peur
    const am = 1 + this.stress * 4.4 * maitrise, houle = (Math.sin(t * 0.83) * 0.0085 + Math.sin(t * 0.51 + 1.3) * 0.007) * am, houle2 = (Math.sin(t * 0.67 + 0.6) * 0.005 + Math.sin(t * 1.13) * 0.003) * am;
    const souffle = Math.sin(this.cycle * Math.PI * 2), q = this.secousse * this.secousse; this.secousse = Math.max(0, this.secousse - dt * 1.3);
    const al = (a: number) => (Math.sin(t * a) + Math.sin(t * a * 1.73 + 1)) * 0.5;
    this.cam.position.set(this.p.x + c * (b2 * 0.034 * f + houle * 1.6) + al(41) * q * 0.09, this.p.y + this.yeux + b * 0.026 * f + souffle * (0.006 + effort * 0.014) + this.flexion + al(47) * q * 0.12, this.p.z - s * (b2 * 0.034 * f + houle * 1.6));
    const tr = tremble * 0.0015; let cr = 0, cp = 0, cf = 0;
    if (this.cinema) { // le poids du corps : chaque pas tombe, chaque départ tire, chaque virage penche
      const cx = this.pas * Math.PI, F = f * this.pasAlea, monte = Math.pow(Math.abs(Math.sin(cx)), 0.75), av = -(this.v.x * s + this.v.z * c), acc_ = (av - this.av0) / Math.max(dt, 0.001); this.av0 = av; this.penche += (Math.max(-1, Math.min(1, acc_ / 26)) - this.penche) * (1 - Math.exp(-dt * 5)); const wy = this.dx / Math.max(dt, 0.004) / 1000; this.tour += (Math.max(-1, Math.min(1, wy * 0.55)) - this.tour) * (1 - Math.exp(-dt * 6));
      const lent = (a: number, b: number) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 2.3 + b * 3) * 0.3 + Math.sin(t * a * 4.9 + b) * 0.1, calme_ = 1 - this.arme.visee * 0.75;
      this.cam.position.y += (monte - 0.62) * 0.052 * F * (course ? 1.35 : 1); this.cam.position.x += c * Math.sin(cx) * 0.03 * F; this.cam.position.z -= s * Math.sin(cx) * 0.03 * F;
      cr = Math.sin(cx) * 0.011 * F - lat * 0.009 - this.tour * 0.05 * calme_ + lent(0.37, 2) * 0.006 * calme_; cp = -this.penche * 0.05 + (monte - 0.6) * -0.012 * F + lent(0.53, 0) * 0.0055 * calme_ - (this.geste > 0 ? 0.05 * Math.sin((this.geste / 0.9) * Math.PI) : 0); cf = -6 - this.plan * 9 - (this.geste > 0 ? 5 * Math.sin((this.geste / 0.9) * Math.PI) : 0) + (course ? 3 : 0);
      this.bv.x += (-this.balance.x * 60 - this.bv.x * 9 + this.dx * 1.5) * dt; this.bv.y += (-this.balance.y * 60 - this.bv.y * 9 + this.dy * 1.5) * dt; this.balance.x = Math.max(-2.6, Math.min(2.6, this.balance.x + this.bv.x * dt * 6)); this.balance.y = Math.max(-1.8, Math.min(1.8, this.balance.y + this.bv.y * dt * 6));
    }
    this.cam.rotation.set(this.tangage + cp + souffle * (0.0015 + effort * 0.006) + al(23) * tr + al(53) * q * 0.03 + this.flexion * 0.12 + this.coup + houle2, this.lacet + this.coupY + Math.sin(t * 0.43) * 0.004 * am + al(19) * tr + al(37) * q * 0.02, this.roulis + cr + houle + b2 * (0.013 + this.stress * 0.014) * f + this.coupY * 0.6 + al(29) * q * 0.03);
    const fov = 70 + cf - this.arme.visee * this.arme.fiche.zoom + (course ? 5 : 0) + (this.elan > 0 ? 9 : 0) - this.battement * this.stress * 2.6 - this.stress * 5 + this.choc * 5; this.cam.fov += (Math.max(9, fov) - this.cam.fov) * (1 - Math.exp(-dt * 12)); this.cam.updateProjectionMatrix();

    const idx = this.dx, idy = this.dy; this.dx = this.dy = 0;
    this.arme.avancer(dt, t, { vise, vitesse: this.auSol ? vh : 0, course: course && vh > 4, pas: this.pas, stress: effort, dx: idx, dy: idy, libre: libre && !this.pris, vy: this.v.y, tremble, roulis: this.roulis + houle * 0.7, miroir: this.miroir });

    // ---- le corps suit la tête avec un temps de retard
    let dif = Math.atan2(Math.sin(this.lacet - this.lacetCorps), Math.cos(this.lacet - this.lacetCorps));
    if (vh > 0.5 || Math.abs(dif) > 0.7) this.lacetCorps += dif * (1 - Math.exp(-dt * 8)); dif = 0;
    const bas = THREE.MathUtils.smoothstep(-this.tangage, 0.3, 1.1), rec = 0.2 + bas * 0.03;
    this.corps.groupe.position.set(this.p.x + Math.sin(this.lacetCorps) * rec, this.p.y + this.flexion * 0.5 - (DEBOUT - this.yeux) * 0.75, this.p.z + Math.cos(this.lacetCorps) * rec); this.corps.groupe.rotation.y = this.lacetCorps + Math.PI;
    this.corps.animer(t, { v: this.auSol ? vh * (az > 0 ? 0.8 : 1) : 1.5, phase: this.auSol ? this.pas : 0.28, vent: 0.6 }); this.corps.groupe.visible = libre && !this.abord;
    if (this.ruade >= 0) { const q = this.ruade, a = THREE.MathUtils.smoothstep(q, 0, 0.3), b = THREE.MathUtils.smoothstep(q, 0.3, 0.46), z = THREE.MathUtils.smoothstep(q, 0.6, 1); this.corps.hanches[0].rotation.set((-1.75 - 0.12 * b) * a * (1 - z), 0, 0.05); this.corps.genoux[0].rotation.set((1.9 * a - 1.85 * b) * (1 - z), 0, 0); this.corps.pieds[0].rotation.x = -0.4 * b * (1 - z); this.corps.groupe.position.y += 0.34 * a * (1 - z); const av_ = 0.22 * b * (1 - z); this.corps.groupe.position.x -= Math.sin(this.lacet) * av_; this.corps.groupe.position.z -= Math.cos(this.lacet) * av_; this.cam.rotation.x -= 0.2 * b * (1 - z); this.cam.rotation.z += 0.05 * b * (1 - z); }
    this.arme.groupe.visible = (libre && !this.range) || this.cam.userData.main === true;
  }
}
