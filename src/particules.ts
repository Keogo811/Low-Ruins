// Un seul nuage de points pour tous les effets : poussière, encre, étincelles, eau, fumée, braises.
import * as THREE from 'three';
import { BRUME } from './ciel';

const MAX = 2600;
export interface Jet { n: number; couleur: string; taille: number; vie: number; vitesse: number; etale?: number; dir?: THREE.Vector3; poids?: number; frein?: number; rayon?: number; eclat?: number }

export class Particules {
  points: THREE.Points;
  private pos = new Float32Array(MAX * 3); private coul = new Float32Array(MAX * 3); private don = new Float32Array(MAX * 2);
  private v = new Float32Array(MAX * 3); private vie = new Float32Array(MAX); private max = new Float32Array(MAX).fill(1); private poids = new Float32Array(MAX); private frein = new Float32Array(MAX); private t0 = new Float32Array(MAX);
  private i = 0; private c = new THREE.Color();

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('couleur', new THREE.BufferAttribute(this.coul, 3)); g.setAttribute('don', new THREE.BufferAttribute(this.don, 2));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uB: { value: BRUME }, uH: { value: 480 } },
      vertexShader: 'attribute vec3 couleur; attribute vec2 don; varying vec3 vC; varying float vA,vF; uniform float uH; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vC=couleur; vA=don.y; float f=length(m.xyz)*.0068; vF=exp(-f*f); gl_Position=projectionMatrix*m; gl_PointSize=don.x<=0.?0.:clamp(don.x*uH*projectionMatrix[1][1]*.5/max(.2,-m.z),1.,46.); }',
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
