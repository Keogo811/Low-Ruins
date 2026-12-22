// Un seul nuage de points pour tous les effets : poussière, encre, étincelles, eau, fumée, braises.
import * as THREE from 'three';
import { BRUME } from './ciel';
import { hauteur } from './monde';

const MAX = 2600;
export interface Jet { n: number; couleur: string; taille: number; vie: number; vitesse: number; etale?: number; dir?: THREE.Vector3; poids?: number; frein?: number; rayon?: number; eclat?: number }

export class Particules {
  points: THREE.Points;
  /** Couleur où se perdent les particules lointaines. */
  brume(c: THREE.Color, d: number) { const u = (this.points.material as THREE.ShaderMaterial).uniforms; u.uB.value = c; u.uD.value = d; }
  private pos = new Float32Array(MAX * 3); private coul = new Float32Array(MAX * 3); private don = new Float32Array(MAX * 2);
  private v = new Float32Array(MAX * 3); private vie = new Float32Array(MAX); private max = new Float32Array(MAX).fill(1); private poids = new Float32Array(MAX); private frein = new Float32Array(MAX); private t0 = new Float32Array(MAX);
  private i = 0; private c = new THREE.Color();

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('couleur', new THREE.BufferAttribute(this.coul, 3)); g.setAttribute('don', new THREE.BufferAttribute(this.don, 2));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uB: { value: BRUME }, uH: { value: 480 }, uD: { value: 0.0068 } },
      vertexShader: 'attribute vec3 couleur; attribute vec2 don; varying vec3 vC; varying float vA,vF; uniform float uH,uD; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vC=couleur; vA=don.y; float f=length(m.xyz)*uD; vF=exp(-f*f); gl_Position=projectionMatrix*m; gl_PointSize=don.x<=0.?0.:clamp(don.x*uH*projectionMatrix[1][1]*.5/max(.2,-m.z),1.,46.); }',
      fragmentShader: 'varying vec3 vC; varying float vA,vF; uniform vec3 uB; void main(){ vec2 p=abs(gl_PointCoord-.5); if(p.x+p.y>.5) discard; gl_FragColor=vec4(mix(uB,vC,vF),vA);\n#include <colorspace_fragment>\n}',
    }));
    this.points.frustumCulled = false;
  }

  jet(p: THREE.Vector3, j: Jet) {
    this.c.set(j.couleur).multiplyScalar(j.eclat ?? 1);
    const r = () => Math.random() - 0.5;
    for (let k = 0; k < j.n; k++) {
      const i = this.i = (this.i + 1) % MAX, e = j.etale ?? 1, ra = j.rayon ?? 0, vi = j.vitesse * (0.4 + Math.random() * 0.9);
      this.pos.set([p.x + r() * ra, p.y + r() * ra * 0.6, p.z + r() * ra], i * 3);
      this.v.set([(j.dir?.x ?? 0) * vi + r() * 2 * e * j.vitesse, (j.dir?.y ?? 0) * vi + r() * 2 * e * j.vitesse, (j.dir?.z ?? 0) * vi + r() * 2 * e * j.vitesse], i * 3);
      const n = 0.75 + Math.random() * 0.5; this.coul.set([this.c.r * n, this.c.g * n, this.c.b * n], i * 3);
      this.max[i] = this.vie[i] = j.vie * (0.5 + Math.random() * 0.8); this.t0[i] = j.taille * (0.5 + Math.random()); this.poids[i] = j.poids ?? 6; this.frein[i] = j.frein ?? 0.6;
    }
  }

  avancer(dt: number) {
    for (let i = 0; i < MAX; i++) {
      if (this.vie[i] <= 0) { this.don[i * 2] = 0; continue; }
      this.vie[i] -= dt; const f = Math.exp(-dt * this.frein[i]), a = Math.max(0, this.vie[i] / this.max[i]);
      for (let k = 0; k < 3; k++) { const j = i * 3 + k; this.v[j] *= f; if (k === 1) this.v[j] -= this.poids[i] * dt; this.pos[j] += this.v[j] * dt; }
      this.don[i * 2] = this.t0[i] * (0.35 + 0.65 * a); this.don[i * 2 + 1] = Math.min(1, a * 2.2);
    }
    const g = this.points.geometry; for (const n of ['position', 'couleur', 'don']) g.attributes[n].needsUpdate = true;
  }
}

/** Vraies douilles, qui roulent et tintent. */
export class Douilles {
  objet: THREE.InstancedMesh; surChoc: (p: THREE.Vector3, force: number) => void = () => {};
  private d = Array.from({ length: 30 }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), n: 9 })); private i = 0;
  constructor() { this.objet = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0048, 0.0052, 0.025, 6), new THREE.MeshLambertMaterial({ color: '#d2a24c', emissive: '#4a3208', flatShading: true }), 30); this.objet.frustumCulled = false; }
  jeter(p: THREE.Vector3, v: THREE.Vector3) { const d = this.d[this.i = (this.i + 1) % 30]; d.p.copy(p); d.v.copy(v); d.w.set(Math.random() * 30, Math.random() * 30, Math.random() * 30); d.n = 0; }
  avancer(dt: number) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    this.d.forEach((d, i) => {
      if (d.n < 6 && d.p.y > -90) {
        d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt; const y = hauteur(d.p.x, d.p.z) + 0.006;
        if (d.p.y < y) { d.p.y = y; if (d.n < 3) this.surChoc(d.p, 1 / (d.n + 1)); d.n++; d.v.y = Math.abs(d.v.y) * 0.36; d.v.x *= 0.55; d.v.z *= 0.55; d.w.multiplyScalar(0.5); if (d.n >= 6) d.r.set(Math.PI / 2, 0, d.r.z); }
      }
      this.objet.setMatrixAt(i, M.compose(d.p, Q.setFromEuler(d.r), S));
    }); this.objet.instanceMatrix.needsUpdate = true;
  }
}
