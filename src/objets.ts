// Ce qu'on peut toucher : un objet à portée de main, une phrase, une action.
import * as THREE from 'three';
import { matiere } from './retro';

export interface Objet { p: THREE.Vector3; portee: number; texte: () => string; faire: () => void; actif: () => boolean }

/** Poste de radio de campagne. Allumé, il attire les ombres. */
export class Poste {
  groupe = new THREE.Group(); reste = 0; attente = 0; private cadran: THREE.MeshBasicMaterial;
  constructor(public p: THREE.Vector3, lacet: number) {
    const g = this.groupe, m = (geo: THREE.BufferGeometry, k: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, k); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; }, bois = matiere('#5b3d2a'), olive = matiere('#4a5039'), noir = matiere('#14171a'), laiton = matiere('#a5823f');
    m(new THREE.BoxGeometry(0.78, 0.42, 0.5), bois, 0, 0.21, 0); for (const x of [-0.3, 0.3]) m(new THREE.BoxGeometry(0.05, 0.44, 0.52), noir, x, 0.21, 0); // caisse
    m(new THREE.BoxGeometry(0.52, 0.34, 0.24), olive, 0, 0.59, 0); m(new THREE.BoxGeometry(0.48, 0.3, 0.02), noir, 0, 0.59, 0.121); for (let i = 0; i < 6; i++) m(new THREE.BoxGeometry(0.17, 0.008, 0.012), olive, -0.12, 0.52 + i * 0.026, 0.135);
    this.cadran = new THREE.MeshBasicMaterial({ color: '#2a2c22' }); m(new THREE.PlaneGeometry(0.17, 0.07), this.cadran, 0.12, 0.66, 0.133); for (const x of [0.06, 0.13, 0.2]) m(new THREE.CylinderGeometry(0.018, 0.021, 0.03, 12), laiton, x, 0.53, 0.145, Math.PI / 2);
    m(new THREE.TorusGeometry(0.13, 0.009, 5, 14, Math.PI), noir, 0, 0.76, 0); m(new THREE.CylinderGeometry(0.003, 0.006, 1.05, 5), laiton, 0.21, 1.25, -0.06, -0.12, -0.16); g.position.copy(p); g.rotation.y = lacet;
  }
  avancer(dt: number, t: number) { if (this.reste > 0) this.reste -= dt; this.cadran.color.set(this.reste > 0 ? (Math.sin(t * 23) + Math.sin(t * 7.3) > -1.2 ? '#ffc56a' : '#8a5a22') : '#2a2c22'); }
}
