// La lame de tranchée de Brother : garde en poing de fer, lame à deux tranchants. Le Clone a la même.
import * as THREE from 'three';
import { surface } from './matieres';

/** La lame vers +y, le tranchant vers ±z, le poing de fer du côté +z. `sale` : du sang séché dessus. */
export function couteau(sale = false) {
  const g = new THREE.Group(), acier = new THREE.MeshStandardMaterial({ color: sale ? '#6d6660' : '#a9afb4', metalness: 0.9, roughness: sale ? 0.42 : 0.26 }), bronze = surface('metal', '#6a5a3c', { corps: true, e: 6, metal: 0.75, rugueux: 0.45, f: 0.5 }), bois = surface('bois', '#4a3324', { corps: true, e: 9, rugueux: 0.6, f: 0.6 }), m = (q: THREE.BufferGeometry, k: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(q, k); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; };
  { // une lame à section en losange, avec sa gouttière
    const L = 0.215, N = 22, p: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const t = i / N, l = 0.0155 * (t < 0.62 ? 1 - t * 0.12 : (1 - 0.0744) * Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 1.7))), e = 0.0034 * (1 - t * 0.55), c = t < 0.6 ? 0.45 : 1, y = t * L; p.push(0, y, l, e, y, l * 0.4, e * c, y, 0, e, y, -l * 0.4, 0, y, -l, -e, y, -l * 0.4, -e * c, y, 0, -e, y, l * 0.4); } for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + ((k + 1) % 8); ix.push(a, a + 8, b, b, a + 8, b + 8); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); const f = q.toNonIndexed(); f.computeVertexNormals(); acier.side = THREE.DoubleSide; m(f, acier); }
  m(new THREE.CylinderGeometry(0.0125, 0.0135, 0.105, 12).scale(0.8, 1, 1), bois, 0, -0.06, 0); for (let i = 0; i < 5; i++) m(new THREE.TorusGeometry(0.0128, 0.0011, 5, 14).scale(0.8, 1, 1), bronze, 0, -0.026 - i * 0.017, 0, Math.PI / 2);
  m(new THREE.BoxGeometry(0.013, 0.009, 0.06), bronze, 0, -0.004, 0.006); m(new THREE.ConeGeometry(0.0125, 0.026, 8), bronze, 0, -0.126, 0, Math.PI); for (let i = 0; i < 4; i++) { m(new THREE.TorusGeometry(0.0125, 0.0042, 7, 14), bronze, 0, -0.022 - i * 0.0245, 0.029, 0, Math.PI / 2); m(new THREE.ConeGeometry(0.0045, 0.011, 4), bronze, 0, -0.022 - i * 0.0245, 0.049, Math.PI / 2); }
  if (sale) { const s = new THREE.MeshStandardMaterial({ color: '#3a0405', roughness: 0.16 }); for (let i = 0; i < 9; i++) m(new THREE.SphereGeometry(1, 8, 6).scale(0.0046, 0.006 + (i % 3) * 0.009, 0.0045 + (i % 4) * 0.0022), s, 0, 0.02 + i * 0.019, ((i * 7) % 5 - 2) * 0.0042); m(new THREE.SphereGeometry(0.0033, 8, 6).scale(1, 2, 1), s, 0, 0.216, 0); }
  return g;
}
