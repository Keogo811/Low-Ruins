// Le bac à sable : une cour fermée pour essayer armes, monstres et couvertures sans refaire la traversée.
import * as THREE from 'three';
import { matiere } from './retro';
import type { Obstacle, Perchoir } from './monde';
import type { Couloir } from './bestiaire';
import { construire, NOMS, type NomArme } from './arsenal';

export const Z_BAC = 640;
export const LIMITES_BAC = { x0: -27, x1: 27, z0: Z_BAC - 62, z1: Z_BAC + 14 };

export class Bac {
  groupe = new THREE.Group(); obstacles: Obstacle[] = []; perchoirs: Perchoir[] = []; solides: THREE.Mesh[] = [];
  /** Armes posées sur la table. */
  etal: { nom: NomArme; g: THREE.Group; p: THREE.Vector3 }[] = [];
  /** Couloir sans issue, contre le mur de droite : la place de l'Appât. */
  couloir: Couloir = { a: new THREE.Vector3(23.3, 0, Z_BAC - 14), b: new THREE.Vector3(23.3, 0, Z_BAC - 46), l: 1.75, h: 3.4 };
  private mannequins: { g: THREE.Group; a: number; v: number }[] = [];

  constructor() {
    const beton = matiere('#6f7876'), sombre = matiere('#4a5352'), bois = matiere('#6a5442'), rouille = matiere('#6e4636');
    const bloc = (l: number, h: number, p: number, x: number, z: number, m: THREE.Material, ry = 0, y = 0, solide = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m); o.position.set(x, y + h / 2, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; this.groupe.add(o); this.solides.push(o); if (solide) this.obstacles.push({ x, z, dx: l / 2, dz: p / 2, lacet: ry, bas: y - 1, haut: y + h }); return o; };
    // sol gradué : une ligne par mètre, un chiffre tous les dix
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1400; const x = c.getContext('2d')!, k = 1024 / 58; x.fillStyle = '#5d6664'; x.fillRect(0, 0, 1024, 1400); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,28,28' : '130,142,138'},.12)`; x.fillRect(Math.random() * 1024, Math.random() * 1400, 3 + Math.random() * 26, 2 + Math.random() * 9); }
    x.strokeStyle = 'rgba(20,28,28,.35)'; x.lineWidth = 1; for (let i = 0; i <= 80; i++) { x.beginPath(); x.moveTo(0, i * k); x.lineTo(1024, i * k); x.stroke(); if (i <= 58) { x.beginPath(); x.moveTo(i * k, 0); x.lineTo(i * k, 1400); x.stroke(); } }
    x.fillStyle = '#d6dcd6'; x.font = '700 58px Arial, sans-serif'; x.textAlign = 'center'; const z1 = LIMITES_BAC.z1 + 1; for (const m of [10, 20, 30, 40, 50]) { const y = 1400 - (z1 - (Z_BAC - m)) * k; x.fillRect(0, y - 2, 1024, 4); x.fillText(m + ' m', 512, y - 14); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const h = 1400 / k, sol = new THREE.Mesh(new THREE.PlaneGeometry(58, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tx })); sol.position.set(0, 0.002, z1 - h / 2); sol.receiveShadow = true; this.groupe.add(sol); this.solides.push(sol);
    const L = LIMITES_BAC, zm = (L.z0 + L.z1) / 2, P = L.z1 - L.z0 + 2; bloc(58, 6, 1, 0, L.z0 - 1, sombre); bloc(58, 6, 1, 0, L.z1 + 1, sombre); bloc(1, 6, P, L.x0 - 1, zm, sombre); bloc(1, 6, P, L.x1 + 1, zm, sombre);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (s < 0 || i < 1 || i > 4) this.perchoirs.push({ p: new THREE.Vector3(s * 26.4, 2.4, Z_BAC - 6 - i * 9), n: new THREE.Vector3(-s, 0, 0), haut: 2.6 });
    { const K = this.couloir, lg = K.a.z - K.b.z, zc = (K.a.z + K.b.z) / 2, mur = matiere('#5f625c'); for (const s of [-1, 1]) bloc(0.3, K.h, lg, K.a.x + s * (K.l + 0.15), zc, mur); bloc(K.l * 2 + 0.6, K.h, 0.3, K.a.x, K.b.z - 0.15, mur); bloc(K.l * 2 + 0.6, 0.25, lg + 0.3, K.a.x, zc, sombre, 0, K.h, false); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) bloc(0.14, K.h, 0.26, K.a.x + s * (K.l - 0.06), K.a.z - 0.4 - i * (lg / 8), rouille, 0, 0, false); for (const [l, h, e] of [[-0.95, 0.16, 0.1], [-0.7, 0.1, 0.06], [0.42, 0.12, 0.07]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(e, e, lg - 0.4, 9).rotateX(Math.PI / 2), l < 0 ? rouille : sombre); t.position.set(K.a.x + l, K.h - h, zc); this.groupe.add(t); } }
    // couvertures : murets bas, caisses, piliers
    bloc(4, 1.05, 0.5, -5, Z_BAC - 6, beton); bloc(3, 1.05, 0.5, 6, Z_BAC - 9, beton, 0.3); bloc(5, 1.05, 0.6, 0, Z_BAC - 18, beton); bloc(1.5, 1.5, 1.5, -11, Z_BAC - 13, bois, 0.4); bloc(1.5, 1.5, 1.5, -9.2, Z_BAC - 13.6, bois, -0.1); bloc(1.2, 1.2, 1.2, -10.2, Z_BAC - 13.2, bois, 0.8, 1.5, false); bloc(6, 2.4, 0.5, 13, Z_BAC - 18, beton, -0.4); bloc(2.4, 2.4, 6, -17, Z_BAC - 28, rouille, 0.1); bloc(5, 1.05, 0.5, 9, Z_BAC - 32, beton);
    for (const [a, b] of [[-7, 24], [7, 24], [-14, 38], [14, 38], [-4, 42], [4, 42], [20, 10], [-21, 9]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 6, 12), beton); o.position.set(a, 3, Z_BAC - b); o.castShadow = o.receiveShadow = true; this.groupe.add(o); this.solides.push(o); this.obstacles.push({ x: a, z: Z_BAC - b, r: 0.85, bas: -1, haut: 6 }); this.perchoirs.push({ p: new THREE.Vector3(a, 2.4, Z_BAC - b + 0.8), n: new THREE.Vector3(0, 0, 1), haut: 2 }); }
    // mannequins basculants
    for (const [a, b] of [[0, 10], [-3, 20], [3, 20], [0, 30], [-2, 50], [2, 50]]) {
      const g = new THREE.Group(), i = this.mannequins.length, m = matiere('#a98d5f'), r = matiere('#8e2d26'); g.position.set(a, 0, Z_BAC - b);
      for (const [geo, mat, y, z] of [[new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), sombre, 0.45, 0], [new THREE.BoxGeometry(0.46, 0.7, 0.1), m, 1.22, 0], [new THREE.SphereGeometry(0.13, 8, 7), m, 1.72, 0], [new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14).rotateX(Math.PI / 2), r, 1.28, 0.055]] as const) { const o = new THREE.Mesh(geo, mat); o.position.set(0, y, z); o.castShadow = true; o.userData.mannequin = i; g.add(o); this.solides.push(o); }
      this.groupe.add(g); this.mannequins.push({ g, a: 0, v: 0 });
    }
    // table aux armes, à droite du départ
    const X = 5.2, Z = Z_BAC - 1.2; bloc(0.9, 0.06, 7.4, X, Z, bois, 0, 0.9, false); this.obstacles.push({ x: X, z: Z, dx: 0.45, dz: 3.7, lacet: 0, bas: -1, haut: 0.96 }); for (const z of [-3.4, 0, 3.4]) bloc(0.8, 0.9, 0.08, X, Z + z, sombre, 0, 0, false);
    NOMS.forEach((nom, i) => { const g = new THREE.Group(), a = construire(nom), z = Z + 3 - i * 1.2; a.rotation.set(0, Math.PI / 2, 0); a.position.set(-0.15, 0.03, 0); const c = new THREE.Group(); c.add(a); c.rotation.x = 1.25; g.add(c); g.position.set(X, 1.02, z); this.groupe.add(g); this.etal.push({ nom, g, p: new THREE.Vector3(X, 1, z) }); });
    this.groupe.visible = false;
  }
  /** Un mannequin encaisse et bascule. */
  frapper(i: number, force: number) { this.mannequins[i].v -= 3 + Math.min(9, force * 3); }
  /** Mannequins devant le joueur, pour le corps à corps. */
  proche(j: THREE.Vector3, dx: number, dz: number, portee: number) { return this.mannequins.findIndex((m) => { const x = m.g.position.x - j.x, z = m.g.position.z - j.z, d = Math.hypot(x, z); return d < portee && (x * dx + z * dz) / d > 0.6; }); }
  avancer(dt: number) { for (const m of this.mannequins) { m.v += (-m.a * 26 - m.v * 3.2) * dt; m.a = Math.max(-1.45, Math.min(0.4, m.a + m.v * dt)); m.g.rotation.x = m.a; } }
}
