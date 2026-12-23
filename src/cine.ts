// La mise en scène : une suite de plans, chacun avec sa caméra et ses acteurs.
import * as THREE from 'three';
import { hauteur } from './monde';
import { Personnage } from './perso';
import { construire, type NomArme } from './arsenal';

export interface Plan {
  duree: number;
  /** `k` va de 0 à 1 pendant le plan, `s` compte les secondes. */
  image: (k: number, s: number, dt: number) => void;
  debut?: () => void;
  texte?: string;
}

export class Cinema {
  heros = new Personnage('heros');
  soeur = new Personnage('soeur');
  enCours = false;
  groupe = new THREE.Group();
  /** Arme tenue par le héros. */
  arme = new THREE.Group(); private tenue?: NomArme;
  /** La lame de tranchée, dans sa main gauche : elle ne sort que pour tuer. */ lame = new THREE.Group();
  private plans: Plan[] = []; private i = 0; private s = 0; private fin: () => void = () => {};
  private phase = 0;
  private cible = new THREE.Vector3();

  constructor(private cam: THREE.PerspectiveCamera, private dire: (t: string, d: number) => void) {
    this.arme.position.set(0, -0.075, 0.035); this.arme.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); this.arme.scale.setScalar(1.15); this.heros.mains[0].add(this.arme); this.equiper('c96');
    { const fer = new THREE.MeshLambertMaterial({ color: '#aab4b6', flatShading: true, emissive: '#1a2224' }), bois = new THREE.MeshLambertMaterial({ color: '#33251a' }), a = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.003, 0.25, 4).scale(1, 1, 0.32), fer), b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.035), bois), c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.03), fer); a.position.y = -0.255; b.position.y = -0.07; c.position.y = -0.13; this.lame.add(a, b, c); this.lame.visible = false; this.heros.mains[1].add(this.lame); }
    this.groupe.add(this.heros.groupe, this.soeur.groupe); this.heros.groupe.visible = this.soeur.groupe.visible = false;
  }

  equiper(n: NomArme) { if (n === this.tenue) return; this.tenue = n; this.arme.clear(); this.arme.add(construire(n)); }
  jouer(plans: Plan[], fin: () => void) { this.plans = plans; this.fin = fin; this.i = -1; this.enCours = true; this.suivant(); }
  private suivant() {
    this.i++; this.s = 0; const p = this.plans[this.i];
    if (!p) { this.arreter(); return; }
    p.debut?.(); if (p.texte) this.dire(p.texte, p.duree - 0.7);
  }
  arreter() { if (!this.enCours) return; this.enCours = false; this.heros.groupe.visible = this.soeur.groupe.visible = false; this.fin(); }

  avancer(dt: number) { if (!this.enCours) return; this.s += dt; const p = this.plans[this.i]; p.image(Math.min(1, this.s / p.duree), this.s, dt); if (this.s >= p.duree) this.suivant(); }

  /** Place la caméra, avec un léger flottement d'épaule. */
  camera(x: number, y: number, z: number, cx: number, cy: number, cz: number, fov: number, t: number, flot = 1) {
    this.cam.position.set(x + Math.sin(t * 0.9) * 0.012 * flot, y + Math.sin(t * 1.3 + 1) * 0.012 * flot, z); this.cam.lookAt(this.cible.set(cx, cy, cz)); this.cam.rotation.z += Math.sin(t * 0.7) * 0.004 * flot; this.cam.fov = fov; this.cam.updateProjectionMatrix();
  }

  acteur(p: Personnage, x: number, z: number, angle: number, t: number, dt: number, v: number, pose?: 'marche' | 'vise' | 'genou' | 'arme', y?: number) {
    this.phase += v * dt * 0.56; if (p === this.heros) this.arme.visible = pose === 'arme' || pose === 'vise'; p.groupe.visible = true; p.groupe.position.set(x, y ?? hauteur(x, z), z); p.groupe.rotation.y = angle; p.animer(t, { v, phase: this.phase, pose, vent: 1.5 });
  }
}
