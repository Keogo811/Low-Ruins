// Ce qui bouge à l'horizon : roues couvertes d'yeux, procession de géants voilés, nuées.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BRUME } from './ciel';
import { volume } from './perso';
import { SORTIE } from './retro';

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

function textureOeil() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = '#0a0d14'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#b9bcb4'; x.beginPath(); x.ellipse(32, 32, 30, 17, 0, 0, 7); x.fill();
  x.fillStyle = '#a57c33'; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.fill(); x.fillStyle = '#05060a'; x.beginPath(); x.arc(32, 32, 7, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(24, 23, 6, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

/** Géant voilé sur de longues jambes, trompe au poing. Hauteur 100 dans son repère. */
export class Geant {
  groupe = new THREE.Group();
  phase = Math.random() * 6;
  surPas: (x: number, z: number) => void = () => {};
  private corps = new THREE.Group(); private tete = new THREE.Group(); private halo: THREE.Mesh; private os: THREE.Mesh[] = [];
  private pose = [new THREE.Vector3(), new THREE.Vector3()]; private appui = 0;

  constructor(mat: THREE.Material, clair: THREE.Material, trompe: boolean) {
    const m = (g: THREE.BufferGeometry, p: THREE.Object3D = this.corps, k = mat) => { const o = new THREE.Mesh(g, k); o.frustumCulled = false; p.add(o); return o; };
    // robe en lambeaux : la base est irrégulière
    const robe = volume([[-6, 13, 11, -12], [6, 11, 9, -10], [22, 8, 6.5, -8], [34, 9.5, 5.5, -7.5], [40, 4, 3, -4]], 11), q = robe.attributes.position;
    for (let i = 0; i < q.count; i++) if (q.getY(i) < -5.9) q.setY(i, -6 - 13 * Math.abs(Math.sin(Math.atan2(q.getX(i), q.getZ(i)) * 5.3)));
    m(robe);
    for (const s of [-1, 1]) { const b = m(volume([[0, 2.2, 2.2, -2.2], [-22, 1.5, 1.5, -1.5], [-48, 0.8, 0.8, -0.8]], 5)); b.position.set(s * 9, 36, 0); b.rotation.set(trompe && s > 0 ? -1.9 : 0.1, 0, s * 0.12); }
    this.tete.position.set(0, 42, 1); this.corps.add(this.tete);
    m(volume([[-6, 3.4, 3, -4], [1, 4.2, 4, -4.6], [8, 3, 3, -3.4], [13, 0.6, 0.6, -1]], 8), this.tete);
    this.halo = m(new THREE.TorusGeometry(9.5, 0.45, 5, 28), this.tete, clair); this.halo.position.z = -4;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, r = m(new THREE.BoxGeometry(0.35, i % 3 ? 3 : 6, 0.35), this.halo, clair); r.position.set(Math.cos(a) * 12, Math.sin(a) * 12, 0); r.rotation.z = a - Math.PI / 2; }
    if (trompe) { const t = m(volume([[0, 0.5, 0.5, -0.5], [-34, 1, 1, -1], [-42, 4, 4, -4]], 8)); t.position.set(3, 40, 6); t.rotation.set(-1.75, -0.25, 0); }
    for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(volume([[0, 1, 1, -1], [1, i % 2 ? 0.55 : 1.1, 0.8, -0.8]], 5), mat); o.frustumCulled = false; this.groupe.add(o); this.os.push(o); }
    this.groupe.add(this.corps);
  }

  /** `v` : cadence. Le géant avance vers +x de son repère ; ses pieds restent plantés. */
  marcher(dt: number, v: number, regard = 0) {
    this.phase += dt * v; const E = 26, hanche = 56, f = this.phase % 2, i = Math.floor(this.phase) % 2;
    if (Math.floor(this.phase) !== this.appui) { this.appui = Math.floor(this.phase); const p = this.pose[1 - i], w = this.groupe.localToWorld(p.clone().setY(0)); this.surPas(w.x, w.z); }
    for (const k of [0, 1]) {
      const u = (f + k) % 2, leve = u < 1; // une moitié du cycle en l'air
      const x = leve ? -E / 2 + E * THREE.MathUtils.smootherstep(u, 0, 1) : E / 2 - E * (u - 1), y = leve ? Math.sin(u * Math.PI) * 13 : 0, z = k ? 5 : -5;
      this.pose[k].set(x, y, z);
      const h = new THREE.Vector3(0, hanche, z * 0.7), p = this.pose[k], d = h.distanceTo(p), L = 31, mi = h.clone().add(p).multiplyScalar(0.5); mi.x += Math.sqrt(Math.max(0, L * L - (d * d) / 4));
      for (const [n, a, b] of [[0, h, mi], [1, mi, p]] as const) { const o = this.os[k * 2 + n], dir = b.clone().sub(a), l = dir.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); o.scale.set(n ? 1.6 : 2.3, l, n ? 1.6 : 2.3); }
    }
    this.corps.position.y = 55 + Math.sin(this.phase * Math.PI * 2) * 1.1; this.corps.rotation.set(Math.sin(this.phase * Math.PI) * 0.03, Math.PI / 2, 0.05 * Math.sin(this.phase * Math.PI));
    this.tete.rotation.set(regard * 0.75, -regard * 1.35, 0); this.halo.rotation.z += dt * 0.12;
  }
}

export class Lointain {
  groupe = new THREE.Group();
  /** Le géant qui enjambe la mer de verre. */
  passeur: Geant;
  private roues: { g: THREE.Group; a: THREE.Group[]; p: THREE.Vector3 }[] = [];
  private procession: { g: Geant; x: number }[] = [];
  private uT = { value: 0 };

  constructor(alea: () => number) {
    const tex = textureOeil();
    for (const [x, y, z, s, f] of [[330, 300, -560, 1, 0.8], [-430, 210, -330, 0.6, 0.55], [470, 170, 180, 0.7, 0.5]]) {
      const g = new THREE.Group(), a: THREE.Group[] = [], mat = silhouette(f, -400, -300), oeil = new THREE.MeshBasicMaterial({ map: tex, fog: false, side: THREE.DoubleSide, color: new THREE.Color().setScalar(0.35 + f * 0.6) });
      for (let k = 0; k < 4; k++) {
        const an = new THREE.Group(), R = 78 - k * 15, n = 22 - k * 3;
        an.add(new THREE.Mesh(mergeGeometries([new THREE.TorusGeometry(R, 3.4, 5, 30).toNonIndexed(), new THREE.TorusGeometry(R - 6.5, 1.1, 4, 30).toNonIndexed()]), mat));
        const ye = new THREE.InstancedMesh(new THREE.CircleGeometry(3.3, 9), oeil, n * 2), M = new THREE.Matrix4(), q = new THREE.Quaternion();
        for (let i = 0; i < n; i++) for (const c of [0, 1]) { const t = (i / n) * 6.283; q.setFromEuler(new THREE.Euler(0, c ? Math.PI : 0, 0)); M.compose(new THREE.Vector3(Math.cos(t) * R, Math.sin(t) * R, c ? -3.8 : 3.8), q, new THREE.Vector3(1, 1, 1)); ye.setMatrixAt(i * 2 + c, M); }
        ye.frustumCulled = false; an.add(ye); an.rotation.set(k * 0.9, k * 1.1, 0); g.add(an); a.push(an);
      }
      const co = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), oeil); co.userData.face = true; g.add(co);
      // ailes : trois paires de lames
      for (let k = 0; k < 6; k++) { const s2 = k % 2 ? 1 : -1, w = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(46, 16), new THREE.Vector2(112, 8), new THREE.Vector2(70, -6), new THREE.Vector2(52, -20), new THREE.Vector2(30, -12)])), mat); w.scale.x = s2; w.rotation.z = s2 * (0.75 - (k >> 1) * 0.72); w.position.z = -18 - k; w.userData.aile = k; g.add(w); }
      g.position.set(x, y, z); g.scale.setScalar(s); this.roues.push({ g, a, p: g.position.clone() }); this.groupe.add(g);
    }
    // les sept sonneurs
    for (let i = 0; i < 7; i++) { const g = new Geant(silhouette(0.5, 10, 130), silhouette(0.2, 10, 130), i % 2 === 0); g.groupe.scale.setScalar(1.9 + alea() * 0.7); g.groupe.position.set(0, -12, -500 - alea() * 50); this.procession.push({ g, x: -640 + i * 200 }); this.groupe.add(g.groupe); }
    this.passeur = new Geant(new THREE.MeshLambertMaterial({ color: '#a9a79f', flatShading: true, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ color: '#8d7c55', emissive: '#2a2212', flatShading: true }), false);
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
      r.g.children.forEach((c) => { if (c.userData.face) c.lookAt(cam); if (c.userData.aile !== undefined) { const k = c.userData.aile as number, s = k % 2 ? 1 : -1; c.rotation.z = s * (0.75 - (k >> 1) * 0.72 + Math.sin(t * 0.7 + (k >> 1)) * 0.14); } });
    });
    this.procession.forEach((p, i) => { p.x += dt * 3.4; if (p.x > 760) p.x -= 1400; p.g.groupe.position.x = p.x; p.g.marcher(dt, 0.13 + i * 0.002); });
  }
}
