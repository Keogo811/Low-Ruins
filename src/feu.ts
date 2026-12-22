// Le feu qui reste : il colle au décor, noircit la pierre, et rien ne le traverse.
import * as THREE from 'three';
import { hauteur } from './monde';

export interface Foyer { x: number; z: number; r: number }
const MAX = 54, LANGUES = 3, TRACES = 90;

/**
 * Cap à suivre pour contourner les flammes. Regarde quelques mètres devant ; si ça brûle, longe par le côté `sens`,
 * sinon par l'autre. Renvoie null si tout est en feu autour.
 */
export function contourner(feux: Foyer[], x: number, z: number, cap: number, sens: number, large = 0.55): number | null {
  const pres = feux.filter((f) => Math.abs(f.x - x) < 7 && Math.abs(f.z - z) < 7); if (!pres.length) return cap;
  const libre = (a: number) => { const s = Math.sin(a), c = Math.cos(a); for (const d of [0.7, 1.5, 2.4, 3.4, 4.4]) for (const f of pres) if (Math.hypot(x + s * d - f.x, z + c * d - f.z) < f.r + large) return false; return true; };
  if (libre(cap)) return cap; for (const k of [0.4, 0.8, 1.2, 1.6, 2, 2.5]) for (const s of [sens, -sens]) if (libre(cap + s * k)) return cap + s * k; return null;
}
/** Le trajet a→b passe-t-il dans les flammes ? */
export const traverse = (feux: Foyer[], ax: number, az: number, bx: number, bz: number) => feux.some((f) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.z - az) * dz) / L)); return Math.hypot(ax + dx * u - f.x, az + dz * u - f.z) < f.r + 0.35; });

export class Brasiers {
  groupe = new THREE.Group();
  /** Ce que les monstres évitent : les foyers à portée du sol. */
  foyers: Foyer[] = [];
  liste: { p: THREE.Vector3; n: THREE.Vector3; vie: number; max: number; r: number; g: number }[] = [];
  private langues: THREE.InstancedMesh; private don: THREE.InstancedBufferAttribute; private traces: THREE.InstancedMesh; private brulures: { m: THREE.Matrix4; vie: number }[] = []; private mat: THREE.ShaderMaterial;

  constructor() {
    const g = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0); this.don = new THREE.InstancedBufferAttribute(new Float32Array(MAX * LANGUES * 2), 2); g.setAttribute('don', this.don);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
      vertexShader: 'attribute vec2 don; varying vec2 vU; varying vec2 vD; uniform float t; void main(){ vU=uv; vD=don; vec4 c=instanceMatrix*vec4(0.,0.,0.,1.); float l=length(instanceMatrix[0].xyz),h=length(instanceMatrix[1].xyz); vec3 d=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); d=normalize(d); float o=sin(t*7.+don.x*40.+uv.y*4.)*.14*uv.y*l; vec3 p=c.xyz+d*(position.x*l+o)+vec3(0.,position.y*h,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 vU; varying vec2 vD; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float b(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 u=vU; float s=vD.x*37.; float n=b(vec2(u.x*4.+s,u.y*3.-t*2.9+s))*.6+b(vec2(u.x*9.-s,u.y*7.-t*5.3))*.4; float x=abs(u.x-.5)*2.; float f=(1.-x*x)*(1.15-u.y)-u.y*.55+(n-.5)*1.05*(.35+u.y); f*=smoothstep(0.,.09,u.y+.05)*vD.y; if(f<.2) discard;
        vec3 c=f>.72?vec3(2.6,1.9,.85):f>.46?vec3(2.1,.86,.16):vec3(1.05,.2,.03); gl_FragColor=vec4(c,min(1.,.72+f*.4));
        #include <colorspace_fragment>
        }`,
    });
    this.langues = new THREE.InstancedMesh(g, this.mat, MAX * LANGUES);
    const s = new THREE.CircleGeometry(1, 13), q = s.attributes.position; for (let i = 1; i < q.count; i++) { const k = 0.72 + 0.28 * Math.sin(i * 5.3); q.setXY(i, q.getX(i) * k, q.getY(i) * k); }
    this.traces = new THREE.InstancedMesh(s, new THREE.MeshBasicMaterial({ color: '#050606', transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), TRACES);
    for (const m of [this.traces, this.langues]) { m.count = 0; m.frustumCulled = false; this.groupe.add(m); }
  }
  vider() { this.liste = []; this.foyers = []; this.brulures = []; this.langues.count = this.traces.count = 0; }

  allumer(p: THREE.Vector3, n: THREE.Vector3) {
    const v = this.liste.find((b) => b.p.distanceTo(p) < 0.75); if (v) { v.vie = Math.max(v.vie, v.max * 0.8); v.r = Math.min(1.15, v.r + 0.05); return; }
    if (this.liste.length >= MAX) this.liste.shift(); const max = 12 + Math.random() * 7; this.liste.push({ p: p.clone(), n: n.clone(), vie: max, max, r: 0.45, g: Math.random() });
    const m = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.012), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 6)), new THREE.Vector3(0.75, 0.75, 1).multiplyScalar(0.8 + Math.random() * 0.7)); this.brulures.push({ m, vie: 70 }); if (this.brulures.length > TRACES) this.brulures.shift();
  }

  avancer(dt: number, t: number) {
    this.mat.uniforms.t.value = t; this.liste = this.liste.filter((b) => (b.vie -= dt) > 0); this.brulures = this.brulures.filter((b) => (b.vie -= dt) > 0); let k = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    for (const b of this.liste) {
      const nee = Math.min(1, (b.max - b.vie) * 3), fin = Math.min(1, b.vie / 3.5), f = nee * (0.35 + 0.65 * fin);
      for (let i = 0; i < LANGUES; i++) { const a = b.g * 9 + i * 2.1, e = b.r * 0.55, h = (0.8 + 0.5 * Math.sin(b.g * 50 + i * 2.7)) * (0.9 + b.r * 0.5) * f; P.copy(b.p).addScaledVector(b.n, 0.06); P.x += Math.sin(a) * e * (1 - Math.abs(b.n.x)); P.z += Math.cos(a) * e * (1 - Math.abs(b.n.z)); P.y -= b.n.y > 0.5 ? 0.05 : 0.15; this.langues.setMatrixAt(k, M.compose(P, Q.identity(), S.set((0.55 + b.r * 0.45) * (0.7 + 0.3 * f), h * 1.35, 1))); this.don.setXY(k, (b.g + i * 0.31) % 1, 0.75 + 0.35 * f); k++; }
    }
    this.langues.count = k; this.langues.instanceMatrix.needsUpdate = true; this.don.needsUpdate = true; this.traces.count = this.brulures.length; this.brulures.forEach((b, i) => this.traces.setMatrixAt(i, b.m)); this.traces.instanceMatrix.needsUpdate = true;
    this.foyers = this.liste.filter((b) => b.vie > 0.8 && b.p.y - hauteur(b.p.x, b.p.z) < 1.3).map((b) => ({ x: b.p.x, z: b.p.z, r: b.r * 0.75 + 0.2 }));
  }
}
