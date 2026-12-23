// Ce qui bouge à l'horizon : roues ailées, nuées, et le géant qui traverse la mer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BRUME } from './ciel';
import { volume, type P } from './perso';
import { fondre, mailler, os } from './sculpture';
import { paliers, SORTIE } from './retro';


const bruVec = () => { const c = BRUME.clone().convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };

/** Silhouette mangée par la brume : `force` 0 = invisible, 1 = nette. */
function silhouette(force: number, bas = 0, haut = 60) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uB: { value: bruVec() }, uF: { value: force }, uY: { value: new THREE.Vector2(bas, haut) } },
    vertexShader: 'varying vec3 vW,vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'.replace(',vV', ''),
    fragmentShader: `varying vec3 vW; uniform vec3 uB; uniform float uF; uniform vec2 uY; void main(){
      vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float l=.5+.5*smoothstep(-.1,.1,dot(n,normalize(vec3(.1,.42,-1.))));
      vec3 c=vec3(.055,.075,.105)*(.7+.9*l); float k=uF*smoothstep(uY.x,uY.y,vW.y); gl_FragColor=vec4(mix(uB,c,k),1.);\n${SORTIE}\n}`,
  });
}

/** Marbre fendu, à demi mangé par la brume seulement : on doit le voir de très loin. */
export function marbre(loin = 0.42) { const m = new THREE.MeshLambertMaterial({ color: '#b3aea2', flatShading: true }); m.onBeforeCompile = (s) => { paliers(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <fog_vertex>', `#include <fog_vertex>\nvOb=position;\n#ifdef USE_FOG\nvFogDepth*=${loin.toFixed(3)};\n#endif`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; float hc(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5); } float bc(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hc(i),hc(i+vec3(1,0,0)),f.x),mix(hc(i+vec3(0,1,0)),hc(i+vec3(1,1,0)),f.x),f.y),mix(mix(hc(i+vec3(0,0,1)),hc(i+vec3(1,0,1)),f.x),mix(hc(i+vec3(0,1,1)),hc(i+vec3(1,1,1)),f.x),f.y),f.z); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ float n=bc(vOb*.35)*.6+bc(vOb*1.1)*.4; diffuseColor.rgb*=.62+.55*n; float f=abs(bc(vOb*.16+n*.6)-.5); diffuseColor.rgb*=1.-.75*smoothstep(.022,.004,f); }'); }; m.customProgramCacheKey = () => 'marbre' + loin; return m; }
/** Taille des colosses qui marchent, en mètres pour 1 : 100 unités dans leur repère. */
export const COLOSSE = 1.9, ENJAMBEE = 30;
type Champ = (x: number, y: number, z: number) => number;
const oeuf = (x: number, y: number, z: number, c: P, r: P) => (Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) - 1) * Math.min(...r);
let moules: Record<string, THREE.BufferGeometry> | undefined;
/** Morceaux d'une statue antique, cassée aux articulations. Hauteur 100. */
export function tailler() {
  if (moules) return moules; const taille = (f: Champ, a: P, b: P, n: number) => { const g = mailler(f, a, b, n).toNonIndexed(); g.computeVertexNormals(); return g; }, pli = (x: number, y: number, z: number, k: number) => Math.sin(Math.atan2(x, z) * 9 + y * 0.12) * k;
  return moules = {
    torse: taille((x, y, z) => { const X = Math.abs(x); let d = fondre(oeuf(x, y, z, [0, 21, 0], [12.5, 11, 7.6]), oeuf(x, y, z, [0, 8, 0], [9, 10, 6.3]), 5); d = fondre(d, oeuf(X, y, z, [5.2, 23, 5.6], [5, 3.6, 2.8]), 2.4); d = fondre(d, os(x, y, z, [-13, 28, 0], [13, 28, 0], 4.4, 4.4), 4); d = fondre(d, os(x, y, z, [11, 32, 3], [-9, 6, 8], 2.8, 3.4) + pli(x, y, z, 0.5), 2); return d + 0.35 * Math.sin(y * 0.9) * Math.exp(-(((y - 12) / 6) ** 2)) * (z > 3 ? 1 : 0); }, [-20, -4, -11], [20, 36, 13], 1.1),
    bassin: taille((x, y, z) => { let d = oeuf(x, y, z, [0, 0, 0], [10.5, 8, 7.4]); d = fondre(d, Math.max(Math.hypot(x / (1 + 0.012 * (4 - y)), z * 1.25 / (1 + 0.012 * (4 - y))) - 11.2 + pli(x, y, z, 0.7), Math.abs(y + 9) - 13), 3); return d; }, [-15, -23, -12], [15, 9, 12], 1.1),
    tete: taille((x, y, z) => { let d = oeuf(x, y, z, [0, 6, 0], [5.3, 7.2, 6.1]); d = fondre(d, os(x, y, z, [0, -6, -1], [0, 1, -0.6], 3.5, 3.4), 2); d = fondre(d, os(x, y, z, [0, 8, 5.4], [0, 4.2, 6.6], 0.5, 0.95), 1.1); d = fondre(d, oeuf(x, y, z, [0, 8.8, 4.8], [4.3, 0.8, 1.5]), 0.9); for (const c of [-1, 1]) d = -fondre(-d, oeuf(x, y, z, [c * 2.1, 6.9, 5.9], [1.35, 0.95, 1.5]), 0.6); d = fondre(d, oeuf(x, y, z, [0, 2.2, 5.4], [1.8, 0.55, 0.8]), 0.5); return Math.min(d, Math.max(Math.hypot(x, (z + 0.4) * 0.87) - 6.2, Math.abs(y - 11 - 0.05 * z) - 0.9)); }, [-9, -11, -9], [9, 15, 10], 0.62),
    haut: taille((x, y, z) => fondre(os(x, y, z, [0, 0, 0], [0, -9, 0], 4.1, 3.7), os(x, y, z, [0, -9, 0], [0, -21, 0], 3.7, 2.8), 1.5), [-5, -24.5, -5], [5, 4.8, 5], 0.85),
    avant: taille((x, y, z) => { let d = os(x, y, z, [0, 0, 0], [0, -17, 0], 3.1, 2.1); d = fondre(d, oeuf(x, y, z, [0, -21.5, 0.4], [2.7, 3.6, 1.5]), 1.2); for (let i = 0; i < 4; i++) d = fondre(d, os(x, y, z, [-1.9 + i * 1.25, -24, 0.4], [-2.2 + i * 1.45, -29.5 - (i === 1 || i === 2 ? 1 : 0), 1.8], 0.72, 0.5), 0.5); return fondre(d, os(x, y, z, [2.2, -20.5, 0.6], [4.2, -25, 2.2], 0.85, 0.6), 0.6); }, [-5, -32.5, -4], [6, 4, 4.5], 0.6),
    cuisse: taille((x, y, z) => os(x, y, z, [0, 0, 0], [0, 0.9, 0], 5.6, 4.1) , [-7, -7, -7], [7, 7, 7], 1),
  };
}
/** Une statue vraiment géante, qui marche. Ses pieds restent plantés ; la pierre grince et s'effrite à chaque pas. */
export class Colosse {
  groupe = new THREE.Group(); phase = Math.random() * 6; surPas: (x: number, z: number) => void = () => {};
  corps = new THREE.Group(); tete = new THREE.Group(); epaules: THREE.Group[] = []; coudes: THREE.Group[] = []; protected os: THREE.Mesh[] = [];
  protected pose = [new THREE.Vector3(), new THREE.Vector3()]; private appui = 0;
  constructor(mat: THREE.Material) {
    const G = tailler(), m = (g: THREE.BufferGeometry, p: THREE.Object3D) => { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.castShadow = false; p.add(o); return o; }, n = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    this.groupe.add(this.corps); m(G.bassin, this.corps); m(G.torse, this.corps); this.tete.position.set(0, 38, 0); this.tete.rotation.order = 'YXZ'; this.corps.add(this.tete); m(G.tete, this.tete);
    for (const s of [-1, 1]) { const e = n(this.corps, s * 15.5, 27.5, 0), c = n(e, 0, -21.5, 0); m(G.haut, e); const a = m(G.avant, c); a.scale.x = s; this.epaules.push(e); this.coudes.push(c); if (s > 0) { a.visible = true; } }
    const cuisse = volume([[0, 0.75, 0.75, -0.75], [0.12, 1.0, 1.05, -1.0], [0.55, 0.92, 0.95, -0.92], [1, 0.66, 0.7, -0.66]], 12), tibia = volume([[0, 0.7, 0.78, -0.7], [0.1, 0.78, 0.8, -0.9], [0.35, 0.74, 0.6, -1.05], [0.9, 0.44, 0.44, -0.46], [1, 0.5, 0.5, -0.5]], 12), pied = volume([[0, 0.62, 1.5, -0.75], [0.35, 0.6, 1.25, -0.72], [0.8, 0.5, 0.4, -0.55], [1.1, 0.44, 0.4, -0.46]], 12);
    for (const g of [cuisse, tibia]) { g.scale(1, -1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const v = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, v[0], v[1], v[2]); } g.computeVertexNormals(); }
    for (let i = 0; i < 2; i++) { this.os.push(m(cuisse, this.groupe), m(tibia, this.groupe), m(pied, this.groupe)); }
  }
  /** `v` : cadence. Avance vers +x de son repère. `regard` de 0 à 1 : il s'arrête et se penche vers `vers`. */
  marcher(dt: number, v: number, regard = 0, vers?: THREE.Vector3) {
    this.phase += dt * v; if (this.phase < 0) { this.phase += 1000; this.appui += 1000; } const E = ENJAMBEE, hanche = 47, f = this.phase % 2, i = Math.floor(this.phase) % 2; if (Math.floor(this.phase) !== this.appui) { this.appui = Math.floor(this.phase); const w = this.groupe.localToWorld(this.pose[1 - i].clone().setY(0)); this.surPas(w.x, w.z); }
    const bas = 1.6 * Math.abs(Math.sin(this.phase * Math.PI)) + regard * 5; for (const k of [0, 1]) { const u = (f + k) % 2, leve = u < 1, x = leve ? -E / 2 + E * THREE.MathUtils.smootherstep(u, 0, 1) : E / 2 - E * (u - 1), y = leve ? Math.sin(u * Math.PI) * 8 : 0, z = k ? 6.4 : -6.4; this.pose[k].set(x, y, z); this.jambe(k, new THREE.Vector3(0, hanche - bas, z * 0.8), this.pose[k]); }
    const s = Math.sin(this.phase * Math.PI); this.corps.position.y = hanche - bas; this.corps.rotation.set(0, Math.PI / 2, 0, 'YXZ'); this.corps.rotation.x = 0.04 + regard * 0.34; this.corps.rotation.y += s * 0.07; for (const k of [0, 1]) { const d = k ? -1 : 1; this.epaules[k].rotation.set(s * d * 0.3 - regard * (k ? 0.9 : 0.1), 0, (k ? 1 : -1) * 0.07); this.coudes[k].rotation.x = -0.25 - Math.max(0, s * d) * 0.25 - regard * (k ? 0.5 : 0); } this.suivre(dt, vers);
  }
  protected jambe(k: number, h: THREE.Vector3, p: THREE.Vector3, L = 25.2) { const c = p.clone().setY(p.y + 3), d = h.distanceTo(c), m = h.clone().add(c).multiplyScalar(0.5); m.x += Math.sqrt(Math.max(0, L * L - (d * d) / 4)) * 0.9; for (const [n, a, b, r] of [[0, h, m, 5.4], [1, m, c, 4.3]] as const) { const o = this.os[k * 3 + n], v = b.clone().sub(a), l = v.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)); o.scale.set(r, l, r); } const q = this.os[k * 3 + 2]; q.position.copy(p); q.rotation.set(0, Math.PI / 2, p.y > 0.3 ? -0.18 : 0, 'YXZ'); q.scale.set(4.6, 4.2, 5.4); }
  /** Assis en tailleur, il joue. `mains` : où vont ses deux mains, dans le monde. */
  asseoir(mains: THREE.Vector3[], tete: THREE.Vector3, dt: number, t: number) {
    const h = 11 + Math.sin(t * 0.5) * 0.25; this.corps.position.set(0, h, 0); this.corps.rotation.set(0.2 + Math.sin(t * 0.5) * 0.012, Math.PI / 2, 0, 'YXZ'); for (const i of [0, 1]) { const c = i ? 1 : -1; this.pose[i].set(20, 1, c * -11); this.jambe(i, new THREE.Vector3(2, h - 1, c * 6), this.pose[i]); const m = new THREE.Vector3(17, 9, c * 25), P = new THREE.Vector3(18, 2, c * -9); for (const [n, a, b, r] of [[0, new THREE.Vector3(1, h - 2, c * 7), m, 5.6], [1, m, P, 4.4]] as const) { const o = this.os[i * 3 + n], v = b.clone().sub(a), l = v.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize()); o.scale.set(r, l, r); } const q = this.os[i * 3 + 2]; q.position.copy(P); q.rotation.set(0, Math.PI / 2 + c * 1.1, 0); }
    this.corps.updateWorldMatrix(true, false); for (const i of [0, 1]) { const e = this.epaules[i], c = this.coudes[i], b = this.corps.worldToLocal(mains[i].clone()).sub(e.position), L1 = 21.5, L2 = 27, d = Math.min(L1 + L2 - 0.5, Math.max(10, b.length())), u = b.clone().normalize(), cote = i ? 1 : -1, plan = new THREE.Vector3(cote * 0.75, -0.55, -0.35).addScaledVector(u, -new THREE.Vector3(cote * 0.75, -0.55, -0.35).dot(u)).normalize(), x = (d * d + L1 * L1 - L2 * L2) / (2 * d), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), k = u.clone().multiplyScalar(x).addScaledVector(plan, y), bas = new THREE.Vector3(0, -1, 0); e.quaternion.setFromUnitVectors(bas, k.clone().normalize()); const q = u.clone().multiplyScalar(d).sub(k).normalize().applyQuaternion(e.quaternion.clone().invert()); c.quaternion.setFromUnitVectors(bas, q); }
    const l = this.corps.worldToLocal(tete.clone()).sub(this.tete.position), y = Math.max(-1, Math.min(1, Math.atan2(l.x, l.z))), x = Math.max(-0.3, Math.min(0.95, -Math.atan2(l.y, Math.hypot(l.x, l.z)))), k = 1 - Math.exp(-dt * 1.4); this.tete.rotation.y += (y - this.tete.rotation.y) * k; this.tete.rotation.x += (x - this.tete.rotation.x) * k;
  }
  /** La tête ne quitte jamais le joueur. */
  suivre(dt: number, vers?: THREE.Vector3) { if (!vers) return; this.corps.updateWorldMatrix(true, false); const l = this.corps.worldToLocal(vers.clone()).sub(this.tete.position), y = Math.max(-1.35, Math.min(1.35, Math.atan2(l.x, l.z))), x = Math.max(-0.4, Math.min(0.75, -Math.atan2(l.y, Math.hypot(l.x, l.z)))), k = 1 - Math.exp(-dt * 0.8); this.tete.rotation.y += (y - this.tete.rotation.y) * k; this.tete.rotation.x += (x - this.tete.rotation.x) * k; }
  /** Debout ou enfoncé, il ne marche pas : il change de geste, très lentement. `g` : [épaule x, épaule z, coude] pour chaque bras, puis inclinaison du buste. */
  poser(dt: number, g: number[], vers?: THREE.Vector3, h = 47) { const k = 1 - Math.exp(-dt * 0.22); this.corps.position.y = h; this.corps.rotation.x += (g[6] - this.corps.rotation.x) * k; for (const i of [0, 1]) { const e = this.epaules[i].rotation, c = this.coudes[i].rotation; e.x += (g[i * 3] - e.x) * k; e.z += (g[i * 3 + 1] - e.z) * k; c.x += (g[i * 3 + 2] - c.x) * k; this.pose[i].set(0, 0, i ? 7 : -7); this.jambe(i, new THREE.Vector3(0, h, i ? 5.4 : -5.4), this.pose[i]); } this.suivre(dt, vers); }
}

export class Lointain {
  groupe = new THREE.Group();
  /** Le géant qui enjambe la mer de verre. */
  passeur: Colosse;
  private roues: { g: THREE.Group; a: THREE.Group[]; p: THREE.Vector3 }[] = [];
  private uT = { value: 0 };

  constructor(alea: () => number) {
    for (const [x, y, z, s, f] of [[330, 300, -560, 1, 0.8], [-430, 210, -330, 0.6, 0.55], [470, 170, 180, 0.7, 0.5]]) {
      const g = new THREE.Group(), a: THREE.Group[] = [], mat = silhouette(f, -400, -300);
      for (let k = 0; k < 4; k++) {
        const an = new THREE.Group(), R = 78 - k * 15;
        an.add(new THREE.Mesh(mergeGeometries([new THREE.TorusGeometry(R, 3.4, 5, 30).toNonIndexed(), new THREE.TorusGeometry(R - 6.5, 1.1, 4, 30).toNonIndexed()]), mat));
        an.rotation.set(k * 0.9, k * 1.1, 0); g.add(an); a.push(an);
      }
      // ailes : trois paires de lames
      for (let k = 0; k < 6; k++) { const s2 = k % 2 ? 1 : -1, w = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(46, 16), new THREE.Vector2(112, 8), new THREE.Vector2(70, -6), new THREE.Vector2(52, -20), new THREE.Vector2(30, -12)])), mat); w.scale.x = s2; w.rotation.z = s2 * (0.75 - (k >> 1) * 0.72); w.position.z = -18 - k; w.userData.aile = k; g.add(w); }
      g.position.set(x, y, z); g.scale.setScalar(s); this.roues.push({ g, a, p: g.position.clone() }); this.groupe.add(g);
    }
    this.passeur = new Colosse(marbre());
    this.passeur.groupe.visible = false;
    // nuées de sauterelles
    const n = 1500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([alea(), alea(), alea()], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const nu = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uT: this.uT, uB: { value: bruVec() } },
      vertexShader: `uniform float uT; varying float vD; void main(){ float s=floor(position.x*3.); float t=uT*.055+s*2.1; vec3 c=vec3(sin(t)*150.,19.+9.*sin(t*1.7),-150.+cos(t*.8)*70.);
        float a=position.y*6.283+uT*(.9+position.z*1.4), r=(6.+34.*position.z)*(1.+.35*sin(uT*.5+s)); vec3 p=c+vec3(cos(a)*r*1.9,sin(a*1.6+position.x*20.)*r*.45,sin(a)*r);
        vec4 m=modelViewMatrix*vec4(p,1.); vD=length(m.xyz); gl_Position=projectionMatrix*m; gl_PointSize=1.+step(vD,110.)+step(vD,60.); }`,
      fragmentShader: `varying float vD; uniform vec3 uB; void main(){ float f=vD*.005; gl_FragColor=vec4(mix(uB,vec3(.01,.014,.02),exp(-f*f)),1.);\n${SORTIE}\n}`,
    })); nu.frustumCulled = false; this.groupe.add(nu);
  }

  avancer(dt: number, t: number, cam: THREE.Vector3) {
    this.uT.value = t;
    // le lointain recule avec le joueur : on ne l'atteint jamais
    this.groupe.position.set(cam.x * 0.6, 0, cam.z * 0.82);
    this.roues.forEach((r, i) => {
      r.a.forEach((a, k) => { a.rotation.x += dt * (0.05 + k * 0.035) * (k % 2 ? -1 : 1); a.rotation.y += dt * 0.07 * (k + 1) * (i % 2 ? -1 : 1); });
      r.g.position.y = r.p.y + Math.sin(t * 0.22 + i * 2) * 14; r.g.position.x = r.p.x + Math.sin(t * 0.05 + i) * 30;
      r.g.children.forEach((c) => { if (c.userData.aile !== undefined) { const k = c.userData.aile as number, s = k % 2 ? 1 : -1; c.rotation.z = s * (0.75 - (k >> 1) * 0.72 + Math.sin(t * 0.7 + (k >> 1)) * 0.14); } });
    });
  }
}
