// Ce qui est figé : la salle des doubles (toi, en pierre, des dizaines de fois), et les corps qui passent de la chair à la pierre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { construire } from './arsenal';
import type { Bestiaire, Couloir, Scene } from './bestiaire';
import { VRAI, statuaire } from './cieux';
import { T, Tas } from './atelier';
import { ile, local, C0 } from './iles';
import { accroupi, bond, debout, quatre } from './ombres';
import { Personnage, type Coup } from './perso';
import { alleger } from './sculpture';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hz = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Fond tout ce qu'on voit d'un modèle en une seule statue. */
export function mouler(o: THREE.Object3D, pas: number) {
  const vis = o.visible; o.visible = true; o.updateMatrixWorld(true); const l: THREE.BufferGeometry[] = []; const inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4();
  o.traverseVisible((q) => { const m = q as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).transparent || (m.material as THREE.ShaderMaterial).isShaderMaterial) return; const im = q as THREE.InstancedMesh, n = im.isInstancedMesh ? im.count : 1; for (let i = 0; i < n; i++) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); M.multiplyMatrices(inv, m.matrixWorld); if (im.isInstancedMesh) { const w = new THREE.Matrix4(); im.getMatrixAt(i, w); M.multiply(w); } l.push(g.applyMatrix4(M)); } });
  o.visible = vis; const e = mergeGeometries(l); e.computeBoundingBox(); const c = e.boundingBox!.getCenter(V()); e.translate(-c.x, -c.y, -c.z); const g = alleger(e, pas); g.translate(c.x, c.y, c.z); g.computeVertexNormals(); return g;
}
/** Une ombre, en pierre. */
function ombre(corps: [number, number, number][]) { const t = new Tas(), P = corps.map((c) => V(...c)), H = V(0, 1, 0), mb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), L = d.length() || 1e-3; t.a(new THREE.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0), '#fff', new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(H, d.divideScalar(L)), V(r, L, r))); }, ep = [-1, 1].map((s) => V(P[2].x + s * 0.15, P[2].y, P[2].z)), ha = [-1, 1].map((s) => V(P[0].x + s * 0.08, P[0].y, P[0].z)); mb(P[0], P[1], 0.11); mb(P[1], P[2], 0.13); mb(P[2], P[4], 0.055); for (const i of [0, 1]) { mb(ep[i], P[5 + i], 0.052); mb(P[5 + i], P[7 + i], 0.042); mb(ha[i], P[9 + i], 0.075); mb(P[9 + i], P[11 + i], 0.055); } t.a(new THREE.IcosahedronGeometry(0.125, 1).scale(0.88, 1.25, 1), '#fff', T(P[4].x, P[4].y, P[4].z)); const g = mergeGeometries(t.l); g.computeVertexNormals(); return g; }

/** La salle des doubles. Les monstres ont un reflet. Toi, non. */
export function salle(betes: Bestiaire, scene: Scene): { g: THREE.Group; obstacles: { x: number; z: number; r: number; bas: number; haut: number }[] } {
  const G = new THREE.Group(), obs: { x: number; z: number; r: number; bas: number; haut: number }[] = [], i = ile('doubles'), F: Couloir = { a: V(0, -90, 9000), b: V(0, -90, 8980), l: 2, h: 3 };
  // les postures : chaque coup que tu sais donner, et quelques façons de perdre
  const p = new Personnage('heros'), arme = new THREE.Group(); arme.position.set(0, -0.075, 0.035); arme.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); arme.scale.setScalar(1.15); p.mains[0].add(arme); const poses: THREE.BufferGeometry[] = [], prendre = (f: () => void, n?: 'mosin' | 'c96' | 'stg44' | 'pompe' | 'mg42') => { arme.clear(); if (n) arme.add(construire(n)); p.animer(0.4, { v: 0, phase: 0, pose: 'arme', vent: 0.4 }); f(); poses.push(mouler(p.groupe, 0.036)); };
  const coup = (c: Coup, k: number, n?: 'mosin' | 'c96' | 'stg44' | 'pompe' | 'mg42') => prendre(() => p.frapper(c, k), n);
  coup('pied', 0.43, 'c96'); coup('acheve', 0.24, 'mosin'); coup('acheve', 0.6, 'mosin'); coup('lame', 0.57); coup('lame', 0.67); coup('brise', 0.63); coup('retourne', 0.43, 'c96'); coup('rafale', 0.55, 'stg44'); coup('epaule', 0.43, 'pompe'); coup('decolle', 0.5);
  for (const n of ['mg42', 'stg44', 'mosin'] as const) prendre(() => { p.animer(0.4, { v: 0, phase: 0, pose: 'vise', vent: 0.3 }); p.epaules[1].rotation.set(-1.25, 0.35, 0.3); p.coudes[1].rotation.x = -0.5; }, n);
  prendre(() => { p.animer(0.4, { v: 0, phase: 0, pose: 'genou', vent: 0.2 }); p.epaules[1].rotation.set(-2.4, 0, -0.5); p.coudes[1].rotation.x = -0.6; p.tete.rotation.x = -0.4; }); prendre(() => { p.animer(0.4, { v: 3, phase: 0.4, pose: 'arme', vent: 1 }); }, 'c96');
  const lots: THREE.Matrix4[][] = poses.map(() => []), OMB = [ombre(debout(0.8, 1) as never), ombre(quatre(0.7, 1) as never), ombre(bond as never), ombre(accroupi as never)], lo: THREE.Matrix4[][] = OMB.map(() => []);
  const mettre = (k: number, u: number, v: number, ry: number) => { const q = local(i, u, v), z = C0 - q.n; lots[k].push(T(q.x, i.y - 0.02, z, 0, ry)); obs.push({ x: q.x, z, r: 0.36, bas: i.y - 0.5, haut: i.y + 1.7 }); }, contre = (k: number, u: number, v: number, ry: number, e: number, y = 0) => { const q = local(i, u, v); lo[k].push(T(q.x, i.y + y, C0 - q.n, 0, ry, 0, e)); };
  // la mêlée : contre des ombres
  for (let n = 0; n < 34; n++) { const u = (hz(n) * 2 - 1) * 12.6, v = -40 + (n / 34) * 78 + hz(n + 50) * 2; if (Math.abs(u) < 1.6) continue; const ry = hz(n + 9) * 6.28, k = Math.floor(hz(n + 21) * poses.length); mettre(k, u, v, ry); const nb = 1 + Math.floor(hz(n + 33) * 3); for (let q = 0; q < nb; q++) { const a = ry + (q ? (hz(n * 7 + q) - 0.5) * 3.4 : 0), d = 1.15 + hz(n * 3 + q) * 0.8, e = 1.1 + hz(n * 5 + q) * 1.2, w = Math.floor(hz(n * 11 + q) * 4), pu = u + Math.sin(a) * d * (0.6 + e * 0.4), pv = v - Math.cos(a) * d * (0.6 + e * 0.4); if (Math.abs(pu) > 14.4) continue; contre(w, pu, pv, a + Math.PI, e, w === 2 ? 0.5 : 0); } }
  // et contre tout ce que tu as croisé
  const grands: [string, number, number, number, number, [number, number, number][]][] = [['sonneur', -8.5, -31, 2.4, 0.6, [[0, -1.9, 1.6], [10, 1.8, 2.2]]], ['couseuse', 8, -24, 2.6, -0.7, [[8, -1.6, 1.9]]], ['crieur', -7.6, -12, 2.6, 1, [[11, 1.6, 4.4], [1, -2, 2]]], ['tireur', 9, -4, 2.3, -1.2, [[4, -1.4, 0.9]]], ['epingleuse', -8.4, 8, 1.7, 0.8, [[9, 2.2, 1.7], [12, 3.6, 3.4], [13, 0.4, 3.2]]], ['vitrier', 7.6, 15, 2.6, -0.9, [[6, -1.7, 0.6]]], ['echo', -7, 25, 2.5, 0.9, [[5, 1.3, 1.2]]], ['veilleur', 6.6, 31, 2.1, -0.8, [[2, -3.6, 1.5], [10, -4, -1.4], [7, -2.6, 4]]]];
  for (const [n, u, v, e, ry, toi] of grands) { const m = betes.naitre(n, 0, 12000 - i.n, F); m.f = { ...m.f, taille: 1 }; for (let k = 0; k < 6; k++) m.avancer(0.05, scene); m.groupe.position.set(0, 0, 0); m.groupe.updateMatrixWorld(true); const g = mouler(m.groupe, 0.05); g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(V()); g.translate(-c.x, -b.min.y, -c.z); betes.retirer(m); const q = local(i, u, v), o = new THREE.Mesh(g, statuaire); o.position.set(q.x, i.y - (n === 'veilleur' ? 0.9 : 0.05), C0 - q.n); o.rotation.set(n === 'veilleur' ? 0.5 : 0, ry, n === 'veilleur' ? 0.35 : 0, 'YXZ'); o.scale.setScalar(e); o.castShadow = o.receiveShadow = true; G.add(o); obs.push({ x: q.x, z: C0 - q.n, r: 0.55 * e, bas: i.y - 0.5, haut: i.y + 2 * e }); for (const [k, du, dv] of toi) { const a = Math.atan2(-du, dv); mettre(k, u + du, v + dv, a); } }
  poses.forEach((g, k) => { if (!lots[k].length) return; const im = new THREE.InstancedMesh(g, statuaire, lots[k].length); lots[k].forEach((m, q) => im.setMatrixAt(q, m)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.layers.set(VRAI); G.add(im); });
  OMB.forEach((g, k) => { if (!lo[k].length) return; const im = new THREE.InstancedMesh(g, statuaire, lo[k].length); lo[k].forEach((m, q) => im.setMatrixAt(q, m)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); });
  return { g: G, obstacles: obs };
}

/** Un corps que la pierre gagne, ou quitte. `depuis` : l'endroit d'où elle part. */
export class Chair {
  private l: { m: THREE.Mesh; chair: THREE.Material | THREE.Material[]; d: number }[] = []; k = 0;
  constructor(public p: Personnage) {}
  /** À refaire quand la posture a changé : mesure la distance de chaque morceau. `sauf` : ce qui ne durcit qu'à la toute fin. */
  mesurer(depuis: THREE.Vector3, sauf?: THREE.Object3D) { this.rendre(); this.p.groupe.updateMatrixWorld(true); const l: { m: THREE.Mesh; d: number }[] = []; const c = V(); this.p.groupe.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.computeBoundingSphere(); c.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld); let d = c.distanceTo(depuis), a: THREE.Object3D | null = m; if (sauf) { while (a && a !== sauf) a = a.parent; d = a ? 0 : d + 0.05; } l.push({ m, d }); }); const M = Math.max(...l.map((q) => q.d)) || 1; this.l = l.map((q) => ({ m: q.m, chair: q.m.material, d: q.d / M })); this.k = 0; }
  /** 0 : pierre partout. 1 : chair partout. La chair gagne depuis le point mesuré. Renvoie vrai si un morceau vient de changer. */
  chair(k: number) { let ch = false; for (const q of this.l) { const m = q.d <= k ? q.chair : statuaire; if (q.m.material !== m) { q.m.material = m; ch = true; } } this.k = k; return ch; }
  /** L'inverse : la pierre gagne depuis le point mesuré. */
  pierre(k: number) { let ch = false; for (const q of this.l) { const m = q.d < k ? statuaire : q.chair; if (q.m.material !== m) { q.m.material = m; ch = true; } } return ch; }
  rendre() { for (const q of this.l) q.m.material = q.chair; this.l = []; }
}
