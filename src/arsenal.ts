// L'arsenal : pour chaque arme, un modèle, des réglages, et ses animations écrites comme une partition.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Tir } from './synthese';

export type NomArme = 'c96' | 'stg44' | 'pompe' | 'mosin' | 'mg42' | 'flammes';
export interface Modele { groupe: THREE.Group; pieces: Record<string, THREE.Object3D>; bouche: THREE.Object3D; ejection: THREE.Object3D }

/** Instant (0 à 1), position, rotation. */
export type Cle = [k: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
export interface Partition {
  duree: number;
  /** Écart de l'arme par rapport à sa pose. */ arme?: Cle[];
  /** Main gauche, dans le repère de l'arme. */ gauche?: Cle[];
  /** Écart de la main droite par rapport à la poignée. */ droite?: Cle[];
  /** Écart de chaque pièce mobile. */ pieces?: Record<string, Cle[]>;
  /** Pièces normalement cachées : visibles entre deux instants. */ voir?: Record<string, [number, number]>;
  /** Une pièce faite de cartouches se vide entre deux instants. */ vider?: [string, number, number];
  sons?: [number, string][];
  /** Instant où l'arme redevient prête (balles, désenrayage). */ effet?: number;
  /** Secousse sèche de l'arme : instant, force. */ coups?: [number, number][];
  /** Éjecte une douille. */ ejecte?: number[];
}
export interface Fiche {
  nom: string; creer: () => Modele; chargeur: number; mode: 'semi' | 'auto' | 'coup' | 'flammes';
  /** Secondes entre deux tirs. */ cadence: number; degats: number; plombs: number; dispersion: number; portee: number; traverse?: boolean;
  recul: { z: number; rx: number; rz: number; cam: number; secousse: number }; flamme: number; son: Tir;
  hanche: P3; visee: P3; zoom: number; lunette?: boolean; poids: number; droite?: Cle; repos: Cle; appui: Cle; manche?: number;
  recharges: { quand?: 'vide' | 'reste' | 'peur'; parUnite?: boolean; p: Partition }[]; enraye: Partition[]; tauxEnraye: number; apres?: Partition; sortie: Partition; crosse?: number; etui?: boolean;
}
type P3 = [number, number, number];

// ------------------------------------------------------------------ Matières
/** Acier, bois, laiton : usure des arêtes, rayures, veines et reflet du ciel sont calculés au pixel. */
type Genre = 'acier' | 'bois' | 'laiton' | 'mat';
export function surface(couleur: string, genre: Genre, brillant: number, o: THREE.MeshPhongMaterialParameters = {}) {
  const m = new THREE.MeshPhongMaterial({ color: couleur, specular: genre === 'bois' ? '#5a4634' : genre === 'laiton' ? '#ffe0a0' : '#b9ccd6', shininess: brillant, ...o }), G = { acier: 0, bois: 1, laiton: 2, mat: 3 }[genre];
  m.onBeforeCompile = (c) => {
    c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nattribute float usure; varying float vUs; varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUs=usure; vOb=position;');
    c.fragmentShader = c.fragmentShader.replace('#include <common>', `#include <common>
      varying float vUs; varying vec3 vOb;
      float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float bru(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float gLisse=1.;`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vOb; float n=bru(q*42.),n2=bru(q*170.);
      ${G === 1 ? `float an=length(q.xy*vec2(1.,.8)+vec2(.013*bru(q*9.),.02*bru(q.zxy*7.)))*430.+bru(q*vec3(30.,30.,4.))*5.; float v=.5+.5*sin(an); float po=smoothstep(.72,.95,bru(q*vec3(520.,520.,26.)));
        diffuseColor.rgb*=.62+.38*v+.2*n; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.27,.22),po*.75); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.03,vUs*smoothstep(.35,.7,n2)*.7); gLisse=.35+.65*v*(1.-po);`
      : `float ray=smoothstep(.79,.86,bru(q*vec3(900.,900.,16.)))*smoothstep(.45,.75,bru(q*vec3(34.)))+smoothstep(.83,.88,bru((q.yzx+q.x*.6)*vec3(26.,700.,700.)))*.6*smoothstep(.55,.8,n);
        float tache=smoothstep(.55,.85,bru(q*23.+7.)); diffuseColor.rgb*=.78+.34*n+.14*n2; ${G === 3 ? '' : `diffuseColor.rgb=mix(diffuseColor.rgb,${G === 2 ? 'vec3(.78,.56,.26)' : 'vec3(.44,.47,.49)'},clamp(ray*.45+vUs*smoothstep(.22,.62,n*.6+n2*.5)*.85,0.,1.));`} ${G === 0 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.95,.72,.55)+vec3(.012,.004,0.),tache*.45);' : ''} gLisse=(1.-tache*.6)*(.6+.5*n2)+ray*.5+vUs*.6;`} }`)
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength*=gLisse;')
      .replace('#include <opaque_fragment>', `{ vec3 r=reflect(-normalize(vViewPosition),normalize(normal)); float ciel=smoothstep(-.15,.75,r.y),fr=pow(1.-clamp(dot(normalize(vViewPosition),normalize(normal)),0.,1.),3.); float bande=smoothstep(.05,.0,abs(r.y-.32+.1*bru(r*3.)));
        outgoingLight+=mix(vec3(.004,.008,.01),vec3(.13,.21,.23),ciel)*gLisse*(${G === 0 ? '.34+fr*.9' : G === 2 ? '.5+fr' : G === 1 ? '.1+fr*.45' : '.08+fr*.3'})${G === 2 ? '*vec3(1.5,1.1,.6)' : ''}+vec3(.2,.3,.31)*bande*gLisse*${G === 0 ? '.3' : G === 2 ? '.35' : '.06'}; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'arme' + G; return m;
}
const M = () => ({ acier: surface('#3f4750', 'acier', 60), sombre: surface('#1d2127', 'acier', 38), noir: surface('#060708', 'mat', 8), bois: surface('#6b3a1f', 'bois', 26), boisClair: surface('#8a5429', 'bois', 30), laiton: surface('#a87a34', 'laiton', 80), cuivre: surface('#8f4f2c', 'laiton', 70), rouge: surface('#7c1d1a', 'mat', 30), tole: surface('#363c40', 'acier', 24), bakelite: surface('#2c1510', 'bois', 60), olive: surface('#444a34', 'mat', 18) });
type Mat = THREE.Material;

// ------------------------------------------------------------------ Atelier
/** Toute pièce sort en triangles séparés, avec une « usure » par sommet : 1 sur les arêtes. */
export function fini(g: THREE.BufferGeometry, usure?: (i: number) => number, pli = 0.62) { let s = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(s.attributes)) if (k !== 'position' && k !== 'usure') s.deleteAttribute(k); s = toCreasedNormals(s, pli); const n = s.attributes.position.count; if (!s.attributes.usure) { const u = new Float32Array(n); if (usure) for (let i = 0; i < n; i++) u[i] = usure(i); s.setAttribute('usure', new THREE.BufferAttribute(u, 1)); } return s; }
/** Bloc usiné : douze arêtes cassées, qui accrochent la lumière. */
export function bloc(l: number, h: number, p: number, c = Math.min(0.0016, Math.min(l, h, p) * 0.2)) {
  const pos: number[] = [], us: number[] = [], X = l / 2, Y = h / 2, Z = p / 2, t = (u: number, ...v: number[][]) => { const [a, b, d] = v, n = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), n1 = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), n2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), dehors = n * (a[0] + b[0] + d[0]) + n1 * (a[1] + b[1] + d[1]) + n2 * (a[2] + b[2] + d[2]) > 0; pos.push(...a, ...(dehors ? b : d), ...(dehors ? d : b)); us.push(u, u, u); }, q = (u: number, a: number[], b: number[], d: number[], e: number[]) => { t(u, a, b, d); t(u, a, d, e); };
  const S = [-1, 1]; for (const s of S) { q(0, [s * X, -Y + c, -Z + c], [s * X, Y - c, -Z + c], [s * X, Y - c, Z - c], [s * X, -Y + c, Z - c]); q(0, [-X + c, s * Y, -Z + c], [X - c, s * Y, -Z + c], [X - c, s * Y, Z - c], [-X + c, s * Y, Z - c]); q(0, [-X + c, -Y + c, s * Z], [X - c, -Y + c, s * Z], [X - c, Y - c, s * Z], [-X + c, Y - c, s * Z]); }
  for (const a of S) for (const b of S) { q(1, [a * X, b * (Y - c), -Z + c], [a * (X - c), b * Y, -Z + c], [a * (X - c), b * Y, Z - c], [a * X, b * (Y - c), Z - c]); q(1, [a * X, -Y + c, b * (Z - c)], [a * (X - c), -Y + c, b * Z], [a * (X - c), Y - c, b * Z], [a * X, Y - c, b * (Z - c)]); q(1, [-X + c, a * Y, b * (Z - c)], [-X + c, a * (Y - c), b * Z], [X - c, a * (Y - c), b * Z], [X - c, a * Y, b * (Z - c)]); for (const d of S) t(1, [a * X, b * (Y - c), d * (Z - c)], [a * (X - c), b * Y, d * (Z - c)], [a * (X - c), b * (Y - c), d * Z]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('usure', new THREE.Float32BufferAttribute(us, 1)); return fini(g, undefined, 0.1);
}
/** Corps profilé le long du canon : [z, demi-largeur, haut, bas], lissé entre les sections. `carre` : 2 = rond, 4 = tôle emboutie. */
function profil(c: [number, number, number, number][], carre = 2.3, n = 22, pas = 5) {
  const R: number[][] = [], pente = (j: number, i: number) => { if (i <= 0 || i >= c.length - 1) return 0; const a = (c[i][j] - c[i - 1][j]) / (c[i][0] - c[i - 1][0]), b = (c[i + 1][j] - c[i][j]) / (c[i + 1][0] - c[i][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  for (let i = 0; i < c.length - 1; i++) { const d = c[i + 1][0] - c[i][0], m = Math.abs(d) < 0.025 ? 1 : pas; for (let k = 0; k < m; k++) { const u = k / m; R.push([c[i][0] + d * u, ...[1, 2, 3].map((j) => { const h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, h3 = -2 * u ** 3 + 3 * u * u, h4 = u ** 3 - u * u; return m === 1 ? c[i][j] : h1 * c[i][j] + h2 * d * pente(j, i) + h3 * c[i + 1][j] + h4 * d * pente(j, i + 1); })]); } } R.push(c[c.length - 1]);
  const e = 2 / carre, P = (r: number[], k: number) => { const t = (k / n) * 6.28319, C = Math.cos(t), S = Math.sin(t), h = (r[2] - r[3]) / 2; return [r[1] * Math.sign(C) * Math.abs(C) ** e, (r[2] + r[3]) / 2 + h * Math.sign(S) * Math.abs(S) ** e, r[0]]; }, pos: number[] = [], us: number[] = [], inv = c[c.length - 1][0] > c[0][0];
  const tri = (a: number[], b: number[], d: number[], u: number) => { pos.push(...a, ...(inv ? b : d), ...(inv ? d : b)); us.push(u, u, u); };
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const a = P(R[i], k), b = P(R[i], k + 1), d = P(R[i + 1], k + 1), f = P(R[i + 1], k), u = carre > 3 && Math.abs(Math.sin((k / n) * 12.566)) > 0.75 ? 0.35 : 0; tri(a, b, d, u); tri(a, d, f, u); }
  for (const [r, s] of [[R[0], 1], [R[R.length - 1], -1]] as const) { const o = [0, (r[2] + r[3]) / 2, r[0]]; for (let k = 0; k < n; k++) { const a = P(r, k), b = P(r, k + 1); if (s > 0) tri(o, b, a, 0.25); else tri(o, a, b, 0.25); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('usure', new THREE.Float32BufferAttribute(us, 1)); return fini(g);
}
/** Cylindre aux bouts chanfreinés, éventuellement creux. */
export function rond(r0: number, r1: number, l: number, n = 20, creux = 0) {
  const c = Math.min(0.0012, l * 0.2, r1 * 0.25), pts = [[creux, -l / 2], [r0 - c, -l / 2], [r0, -l / 2 + c], [r1, l / 2 - c], [r1 - c, l / 2], [creux, l / 2]]; if (creux) pts.push([creux, -l / 2]);
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0.00001, x), y)), n).toNonIndexed(), p = g.attributes.position, us = new Float32Array(p.count); for (let i = 0; i < p.count; i += 3) { const y = [0, 1, 2].map((k) => p.getY(i + k)), b = Math.max(...y) - Math.min(...y); if (b > 1e-6 && b < c * 1.5) us[i] = us[i + 1] = us[i + 2] = 1; } g.setAttribute('usure', new THREE.BufferAttribute(us, 1)); return fini(g);
}
class Atelier {
  g = new THREE.Group(); pieces: Record<string, THREE.Object3D> = {}; m = M(); private ou: THREE.Object3D = this.g;
  /** Les pièces suivantes appartiennent à ce morceau mobile, pivot en (x, y, z). */
  piece(nom: string, x = 0, y = 0, z = 0) { const p = new THREE.Group(), i = new THREE.Group(); p.position.set(x, y, z); p.add(i); this.g.add(p); this.pieces[nom] = i; this.ou = i; return this; }
  fixe() { this.ou = this.g; return this; }
  pose(geo: THREE.BufferGeometry, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo.attributes.usure ? geo : fini(geo), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); this.ou.add(o); return this; }
  boite(l: number, h: number, p: number, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { return this.pose(bloc(l, h, p), m, x, y, z, rx, ry, rz); }
  /** Tube le long du canon, de z0 (arrière) à z1 (avant). */
  tube(r0: number, r1: number, z0: number, z1: number, m: Mat, y: number, x = 0, n = 20, creux = 0) { return this.pose(rond(r0, r1, z0 - z1, n, creux), m, x, y, (z0 + z1) / 2, -Math.PI / 2); }
  long(c: [number, number, number, number][], m: Mat, carre = 2.3) { return this.pose(profil(c, carre), m, 0, 0, 0); }
  /** Poignée ou garde : même profil, mais le long d'un axe incliné. [longueur, demi-largeur, avant, arrière] */
  poignee(c: [number, number, number, number][], m: Mat, x: number, y: number, z: number, rx: number, carre = 2.5) { return this.pose(profil(c, carre), m, x, y, z, -Math.PI / 2 + rx); }
  /** Vis à tête fendue, sur le flanc `s`. */
  vis(x: number, y: number, z: number, r = 0.0032, m: Mat = this.m.acier, a = 0.6) { const s = Math.sign(x) || 1; this.pose(rond(r, r, 0.0016, 14), m, x, y, z, 0, 0, Math.PI / 2); return this.pose(bloc(0.0006, r * 0.42, r * 1.7, 0), this.m.noir, x + s * 0.00065, y, z, a); }
  /** Rivet ou goupille. */
  rivet(x: number, y: number, z: number, r = 0.002, m: Mat = this.m.acier) { return this.pose(new THREE.SphereGeometry(r, 10, 6).scale(0.45, 1, 1), m, x, y, z); }
  /** Stries de préhension. */
  stries(n: number, x: number, y: number, z: number, h: number, pas: number, m: Mat, inclin = 0) { for (let i = 0; i < n; i++) this.boite(0.0016, h, pas * 0.45, m, x, y, z + i * pas, inclin); return this; }
  /** Pontet : une lame de métal courbée. */
  pontet(y: number, z: number, r: number, l: number, m: Mat, e = 0.0022) { const f = new THREE.CatmullRomCurve3([[0, y, z + l * 0.5], [0, y - r * 0.8, z + l * 0.42], [0, y - r, z + l * 0.1], [0, y - r * 0.96, z - l * 0.22], [0, y - r * 0.5, z - l * 0.46], [0, y, z - l * 0.5]].map((p) => new THREE.Vector3(...p))); return this.pose(new THREE.TubeGeometry(f, 26, e, 7).scale(1.9, 1, 1), m, 0, 0, 0); }
  detente(y: number, z: number, m: Mat = this.m.acier) { const f = new THREE.CatmullRomCurve3([[0, y, z], [0, y - 0.008, z + 0.002], [0, y - 0.016, z - 0.0015], [0, y - 0.021, z - 0.006]].map((p) => new THREE.Vector3(...p))); return this.pose(new THREE.TubeGeometry(f, 12, 0.0019, 7).scale(1.6, 1, 1), m, 0, 0, 0); }
  /** Marquage frappé dans le métal. */
  grave(texte: string, l: number, x: number, y: number, z: number, ry: number, rx = 0) { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const k = c.getContext('2d')!; k.font = '600 44px Georgia, serif'; k.textAlign = 'center'; k.fillStyle = '#000'; k.fillText(texte, 256, 48); k.fillStyle = '#8d979c'; k.globalAlpha = 0.5; k.fillText(texte, 257.5, 50); const t = new THREE.CanvasTexture(c), o = new THREE.Mesh(new THREE.PlaneGeometry(l, l / 8), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); this.ou.add(o); return this; }
  cartouche(m: Mat, balle: Mat, x: number, y: number, z: number, l = 0.045, r = 0.0052, dir = -1) {
    // étui à gorge, collet resserré, ogive : une seule pièce par matière
    const e = new THREE.LatheGeometry([[0, -0.5], [1, -0.5], [1, -0.47], [0.86, -0.455], [0.86, -0.435], [1, -0.42], [0.95, 0.1], [0.66, 0.17], [0.64, 0.28], [0, 0.28]].map(([a, b]) => new THREE.Vector2(a * r, b * l)), 12), o = new THREE.LatheGeometry([[0.6, 0.26], [0.6, 0.33], [0.5, 0.41], [0.3, 0.47], [0.05, 0.5]].map(([a, b]) => new THREE.Vector2(a * r, b * l)), 12), g = new THREE.Group(), A = (q: THREE.BufferGeometry, k: Mat) => { const w = new THREE.Mesh(fini(q), k); g.add(w); }; A(e, m); A(o, balle); g.position.set(x, y, z); g.rotation.x = (Math.PI / 2) * dir; this.ou.add(g); return this;
  }
  /** Soude les pièces fixes par matière : même image, vingt fois moins d'appels au rendu. */
  fini(b: P3, e: P3): Modele {
    const lots = new Map<Mat, THREE.BufferGeometry[]>(); for (const o of [...this.g.children]) if (o instanceof THREE.Mesh && !(o.material as THREE.MeshBasicMaterial).map && o.geometry.attributes.usure) { o.updateMatrix(); const l = lots.get(o.material as Mat) ?? []; l.push(o.geometry.clone().applyMatrix4(o.matrix)); lots.set(o.material as Mat, l); this.g.remove(o); } for (const [m, l] of lots) this.g.add(new THREE.Mesh(mergeGeometries(l), m));
    const bouche = new THREE.Object3D(), ejection = new THREE.Object3D(); bouche.position.set(...b); ejection.position.set(...e); this.g.add(bouche, ejection); this.g.traverse((o) => { o.frustumCulled = false; }); return { groupe: this.g, pieces: this.pieces, bouche, ejection };
  }
}

/** Mauser C96 : canon étagé, hausse graduée, magasin devant la détente, crosse « manche à balai ». */
function c96(): Modele {
  const a = new Atelier(), { acier, sombre, noir, bois, laiton, cuivre } = a.m;
  // canon : trois diamètres, bourrelet, âme rayée
  a.tube(0.0068, 0.0062, -0.17, -0.25, acier, 0.074, 0, 22).tube(0.0092, 0.0074, -0.115, -0.172, acier, 0.074, 0, 22).tube(0.0118, 0.0112, -0.1, -0.118, sombre, 0.074, 0, 22).tube(0.0073, 0.0073, -0.246, -0.252, sombre, 0.074, 0, 22, 0.0042).tube(0.0041, 0.0041, -0.249, -0.2505, noir, 0.074);
  a.pose(profil([[-0.232, 0.0028, 0.0815, 0.078], [-0.246, 0.0024, 0.0815, 0.078]], 4), sombre, 0, 0, 0).pose(bloc(0.0018, 0.0095, 0.009), sombre, 0, 0.0858, -0.2405, 0.12);
  // extension du canon, usinée d'une pièce
  a.long([[0.023, 0.0108, 0.0865, 0.06], [-0.06, 0.0108, 0.0865, 0.06], [-0.096, 0.0106, 0.085, 0.062], [-0.104, 0.0098, 0.083, 0.065]], acier, 7).boite(0.0238, 0.005, 0.1, sombre, 0, 0.0628, -0.03);
  for (const s of [-1, 1]) a.boite(0.0012, 0.0085, 0.052, sombre, s * 0.0109, 0.0755, -0.052).boite(0.0014, 0.0022, 0.07, acier, s * 0.0112, 0.068, -0.03);
  // hausse tangente : planche graduée, curseur à deux boutons
  a.boite(0.0125, 0.004, 0.056, sombre, 0, 0.0885, -0.066, 0.045).boite(0.0098, 0.0014, 0.05, acier, 0, 0.0908, -0.067, 0.045); for (let i = 0; i < 9; i++) a.boite(i % 2 ? 0.004 : 0.0075, 0.0005, 0.0008, noir, 0, 0.0918 - (i - 4) * 0.00024, -0.0865 + i * 0.0046, 0.045);
  a.boite(0.0165, 0.0052, 0.007, sombre, 0, 0.0912, -0.058); for (const s of [-1, 1]) a.tube(0.0026, 0.0026, -0.0555, -0.0605, acier, 0.0912, s * 0.0092, 12).boite(0.0042, 0.0062, 0.0036, sombre, s * 0.0041, 0.0952, -0.042);
  // carcasse : flancs creusés, goupilles, marquages
  a.boite(0.0238, 0.031, 0.128, acier, 0, 0.0438, -0.0225).boite(0.0205, 0.03, 0.036, acier, 0, 0.0385, 0.047, -0.3);
  for (const s of [-1, 1]) { a.boite(0.0012, 0.0175, 0.036, sombre, s * 0.0119, 0.0462, -0.002).boite(0.0012, 0.0175, 0.026, sombre, s * 0.0119, 0.0462, -0.0395).boite(0.0012, 0.005, 0.07, sombre, s * 0.0119, 0.0315, -0.02).rivet(s * 0.0121, 0.055, 0.034, 0.0022).rivet(s * 0.0121, 0.0335, 0.028, 0.0018); }
  a.grave('WAFFENFABRIK MAUSER', 0.05, 0.0126, 0.0462, -0.019, Math.PI / 2).grave('No 81 214', 0.022, -0.0126, 0.0462, -0.002, -Math.PI / 2);
  // boîtier-chargeur, semelle à verrou, arêtes marquées
  a.boite(0.0232, 0.058, 0.049, acier, 0, 0.0115, -0.0715, 0.02).boite(0.0252, 0.0052, 0.0535, sombre, 0, -0.0185, -0.0715, 0.02).boite(0.006, 0.0032, 0.012, acier, 0, -0.0222, -0.052); for (const s of [-1, 1]) a.boite(0.0014, 0.0345, 0.0325, sombre, s * 0.0115, 0.0135, -0.0715, 0.02).boite(0.0012, 0.0285, 0.0265, acier, s * 0.0119, 0.0135, -0.0715, 0.02);
  a.pontet(0.0285, -0.0275, 0.0275, 0.042, sombre, 0.0019);
  a.piece('detente', 0, 0.029, -0.026).detente(0, 0);
  // crosse : noyer à douze stries, vis, dragonne
  a.fixe(); const cr = new THREE.Group(); cr.position.set(0, 0.032, 0.022); cr.rotation.x = -0.2; a.g.add(cr); const p = (g: THREE.BufferGeometry, m: Mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(g.attributes.usure ? g : fini(g), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); cr.add(o); };
  const co = (c: [number, number, number, number][], m: Mat) => p(profil(c, 2.35, 26), m, 0, 0, 0, -Math.PI / 2); co([[0.006, 0.0106, 0.0155, -0.0165], [-0.02, 0.0118, 0.0162, -0.0165], [-0.05, 0.0138, 0.0178, -0.0182], [-0.08, 0.0158, 0.0204, -0.0208], [-0.098, 0.0166, 0.022, -0.0222], [-0.106, 0.0148, 0.0195, -0.0197], [-0.109, 0.0105, 0.0145, -0.0147]], bois);
  p(bloc(0.0118, 0.112, 0.004), acier, 0, -0.05, -0.0185, -0.045); p(bloc(0.0118, 0.108, 0.004), acier, 0, -0.05, 0.0192, 0.045);
  for (let i = 0; i < 11; i++) { const y = -0.018 - i * 0.0073, w = 0.0121 + i * 0.00046, z = 0.0168 + i * 0.00052; for (const s of [-1, 1]) p(bloc(0.0012, 0.0021, z * 1.5, 0.0004), noir, s * w, y, 0, 0, s * -0.06); }
  for (const s of [-1, 1]) { p(rond(0.0036, 0.0036, 0.0022, 16), acier, s * 0.0142, -0.052, 0, 0, Math.PI / 2); p(bloc(0.0005, 0.0012, 0.006, 0), noir, s * 0.0154, -0.052, 0, 0.7); }
  p(new THREE.TorusGeometry(0.0078, 0.0015, 8, 20), acier, 0, -0.1165, 0.01); p(rond(0.0032, 0.0032, 0.006, 12), acier, 0, -0.1095, 0.01);
  // culasse carrée, oreilles striées, percuteur
  a.piece('culasse').boite(0.0128, 0.0136, 0.066, acier, 0, 0.0755, 0.044).tube(0.0034, 0.0034, 0.08, 0.076, sombre, 0.0765, 0, 12).boite(0.004, 0.0016, 0.03, sombre, 0, 0.0828, 0.03); for (const s of [-1, 1]) { a.boite(0.0072, 0.0118, 0.0098, acier, s * 0.0094, 0.0755, 0.072); for (let i = 0; i < 4; i++) a.boite(0.0012, 0.011, 0.001, noir, s * 0.0131, 0.0755, 0.0686 + i * 0.0023); }
  // chien à grand anneau
  a.piece('chien', 0, 0.052, 0.057).pose(new THREE.TorusGeometry(0.0076, 0.0026, 10, 22), sombre, 0, 0.022, 0.017, 0, Math.PI / 2, 0).boite(0.0058, 0.021, 0.0078, sombre, 0, 0.008, 0.0082, 0.62).boite(0.0062, 0.0016, 0.006, noir, 0, 0.0305, 0.0175);
  // lame-chargeur de dix cartouches : tôle nervurée, puis les cartouches
  const lame = a.piece('lame'); { const t = new THREE.Group(); for (const [l, h, q, x, z] of [[0.0022, 0.09, 0.0125, 0, -0.0165], [0.0062, 0.09, 0.0012, 0.002, -0.0232], [0.0062, 0.09, 0.0012, 0.002, -0.0102]]) { const o = new THREE.Mesh(bloc(l, h, q), acier); o.position.set(x, 0.15, z); t.add(o); } lame.pieces.lame.add(t); } for (let i = 0; i < 10; i++) a.cartouche(laiton, cuivre, 0, 0.11 + i * 0.0088, -0.035, 0.036, 0.0042);
  a.pieces.lame.visible = false; a.fixe(); return a.fini([0, 0.074, -0.27], [0.012, 0.09, 0.02]);
}

/** StG 44 : tôle emboutie, nervures, chargeur courbe, tube de gaz au-dessus du canon. */
function stg44() {
  const a = new Atelier(), { acier, sombre, noir, bois, tole, laiton, cuivre } = a.m;
  a.tube(0.0094, 0.0088, -0.2, -0.46, acier, 0.062, 0, 24).tube(0.0112, 0.0112, -0.452, -0.482, sombre, 0.062, 0, 24, 0.0052).tube(0.0054, 0.0054, -0.478, -0.479, noir, 0.062); for (const z of [-0.459, -0.473]) a.tube(0.0115, 0.0115, z, z - 0.0014, noir, 0.062, 0, 24); // écrou de bouche
  // tube de gaz, bouchon vissé, et le bloc qui le lie au canon
  a.tube(0.0108, 0.0108, -0.16, -0.352, tole, 0.093, 0, 24).tube(0.0122, 0.0118, -0.35, -0.374, sombre, 0.093, 0, 24).tube(0.0052, 0.0046, -0.372, -0.388, acier, 0.093, 0, 16).long([[-0.336, 0.0098, 0.094, 0.053], [-0.342, 0.0112, 0.096, 0.051], [-0.364, 0.0112, 0.096, 0.051], [-0.37, 0.0098, 0.094, 0.053]], sombre, 3.2); for (const s of [-1, 1]) a.rivet(s * 0.0112, 0.0765, -0.353, 0.0026);
  // boîtier supérieur embouti, bourrelets, fenêtre d'éjection
  a.long([[-0.05, 0.0212, 0.1075, 0.035], [-0.17, 0.0212, 0.1075, 0.035]], tole, 3.6).long([[0.092, 0.02, 0.105, 0.032], [0.02, 0.0218, 0.108, 0.03], [-0.05, 0.022, 0.108, 0.03]], tole, 3.6).long([[-0.046, 0.0229, 0.109, 0.033], [-0.056, 0.0229, 0.109, 0.033]], sombre, 3.6).long([[0.078, 0.0212, 0.107, 0.034], [0.068, 0.0219, 0.1085, 0.032]], sombre, 3.6);
  for (const s of [-1, 1]) { a.long([[0.06, 0.0232, 0.0765, 0.0675], [-0.155, 0.0232, 0.0765, 0.0675]], tole, 3).boite(0.0024, 0.0045, 0.19, acier, s * 0.0222, 0.0835, -0.05).boite(0.0022, 0.0245, 0.055, sombre, s * 0.0214, 0.048, 0.02).boite(0.0022, 0.004, 0.05, acier, s * 0.0222, 0.0545, -0.135); for (const [y, z] of [[0.098, 0.05], [0.045, 0.052], [0.045, -0.018], [0.098, -0.15], [0.045, -0.15]]) a.rivet(s * 0.0218, y, z, 0.0028); }
  a.boite(0.0016, 0.021, 0.056, noir, 0.0222, 0.0785, -0.075).boite(0.003, 0.0235, 0.0028, acier, 0.0232, 0.0785, -0.105).tube(0.0035, 0.0035, 0.03, 0.024, acier, 0.05, 0.0235, 14).vis(-0.0225, 0.05, 0.027, 0.0055).grave('MP44  fxo 45', 0.052, -0.0222, 0.0655, -0.09, -Math.PI / 2);
  a.boite(0.004, 0.006, 0.016, acier, -0.0235, 0.048, 0.012, 0.5); // sélecteur
  // garde-main : une seule tôle pliée, lisse, bordée à l'avant
  a.long([[-0.17, 0.0222, 0.083, 0.035], [-0.182, 0.0234, 0.084, 0.034], [-0.3, 0.0226, 0.082, 0.036], [-0.322, 0.0212, 0.08, 0.039], [-0.33, 0.0192, 0.078, 0.042]], tole, 3.2).long([[-0.316, 0.0222, 0.0815, 0.0378], [-0.3225, 0.0218, 0.081, 0.0385]], sombre, 3.2); for (const s of [-1, 1]) { a.boite(0.0022, 0.0045, 0.118, acier, s * 0.0229, 0.0545, -0.246); for (let i = 0; i < 4; i++) a.boite(0.002, 0.0052, 0.02, noir, s * 0.0226, 0.0715, -0.2 - i * 0.03); a.rivet(s * 0.0232, 0.043, -0.186, 0.0024); }
  // guidon : embase serrée sur le canon, pied en triangle, tunnel
  a.tube(0.0132, 0.0132, -0.408, -0.436, sombre, 0.062, 0, 24); { const f = new THREE.Shape([[-0.409, 0.07], [-0.4355, 0.07], [-0.434, 0.127], [-0.4225, 0.127]].map(([z, y]) => new THREE.Vector2(-z, y))); a.pose(fini(new THREE.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: true, bevelSize: 0.0009, bevelThickness: 0.0009, bevelSegments: 1 }).rotateY(Math.PI / 2).translate(-0.003, 0, 0), undefined, 0.4), sombre, 0, 0, 0); } a.tube(0.0118, 0.0118, -0.4205, -0.4365, sombre, 0.1355, 0, 26, 0.0101).boite(0.0015, 0.0125, 0.0024, noir, 0, 0.1315, -0.429).vis(0.0128, 0.062, -0.422, 0.0032);
  a.boite(0.018, 0.012, 0.045, sombre, 0, 0.113, -0.075).boite(0.0145, 0.0022, 0.05, acier, 0, 0.1205, -0.082, 0.05).boite(0.006, 0.013, 0.004, sombre, -0.006, 0.127, -0.06).boite(0.006, 0.013, 0.004, sombre, 0.006, 0.127, -0.06); for (const s of [-1, 1]) a.tube(0.0032, 0.0032, -0.078, -0.084, acier, 0.1185, s * 0.0108, 12); for (let i = 0; i < 7; i++) a.boite(0.008, 0.0004, 0.0008, noir, 0, 0.1222 - i * 0.0003, -0.066 - i * 0.0052, 0.05);
  // poignée bakélite quadrillée, pontet, crosse en noyer
  a.poignee([[0.012, 0.0135, 0.024, -0.018], [-0.03, 0.0138, 0.02, -0.019], [-0.07, 0.0145, 0.021, -0.02], [-0.095, 0.0155, 0.0245, -0.021]], bois, 0, 0.026, 0.02, -0.22).pontet(0.032, -0.036, 0.0285, 0.056, sombre).detente(0.031, -0.032); for (const s of [-1, 1]) a.vis(s * 0.0145, -0.012, 0.028, 0.004);
  a.long([[0.322, 0.0165, 0.092, -0.035], [0.3, 0.018, 0.094, -0.03], [0.2, 0.0165, 0.094, 0.02], [0.13, 0.0165, 0.097, 0.034], [0.088, 0.018, 0.1, 0.036]], bois, 2.6).long([[0.33, 0.0168, 0.093, -0.0365], [0.321, 0.0168, 0.093, -0.0365]], sombre, 2.6).boite(0.038, 0.006, 0.03, sombre, 0, 0.0, 0.25).vis(0.0165, 0.066, 0.108, 0.0042).vis(-0.0165, 0.066, 0.108, 0.0042);
  a.long([[-0.071, 0.0162, 0.045, -0.002], [-0.139, 0.0162, 0.045, -0.002]], tole, 5).boite(0.036, 0.004, 0.0715, sombre, 0, 0.0, -0.105).tube(0.0065, 0.0065, -0.098, -0.112, sombre, 0.022, -0.0185, 14); // puits du chargeur, poussoir
  a.piece('chargeur', 0, 0.02, -0.105); for (let i = 0; i < 9; i++) { const t = i * 0.0636, y = -0.012 - i * 0.0236, z = -i * i * 0.00075; a.boite(0.0204, 0.0272, 0.0505, tole, 0, y, z, t); for (const s of [-1, 1]) a.boite(0.0016, 0.0262, 0.0048, acier, s * 0.0103, y, z - 0.0115, t).boite(0.0016, 0.0262, 0.0048, acier, s * 0.0103, y, z + 0.0095, t); } a.boite(0.0245, 0.006, 0.057, sombre, 0, -0.214, -0.056, 0.54).cartouche(laiton, cuivre, 0, 0.004, -0.002, 0.044, 0.0054);
  a.piece('culasse', -0.021, 0.078, 0.0).tube(0.0055, 0.0055, 0.006, -0.006, acier, 0).pose(rond(0.0058, 0.0046, 0.026), acier, -0.013, 0, 0, 0, 0, Math.PI / 2).pose(new THREE.SphereGeometry(0.0062, 14, 8), acier, -0.027, 0, 0).boite(0.0014, 0.019, 0.055, acier, 0.0428, -0.001, -0.02);
  a.fixe(); return a.fini([0, 0.062, -0.5], [0.026, 0.078, -0.02]);
}

/** Winchester 1897 « trench gun » : chien apparent, pompe cannelée, manchon perforé, tenon de baïonnette. */
function pompe() {
  const a = new Atelier(), { acier, sombre, noir, bois, laiton, rouge } = a.m;
  a.tube(0.0128, 0.0116, -0.115, -0.558, acier, 0.066, 0, 24).tube(0.0119, 0.0119, -0.55, -0.562, acier, 0.066, 0, 24, 0.0088).tube(0.0087, 0.0087, -0.556, -0.557, noir, 0.066).tube(0.0118, 0.0118, -0.12, -0.5, sombre, 0.037, 0, 22).tube(0.0134, 0.0134, -0.498, -0.517, acier, 0.037, 0, 22); for (let i = 0; i < 5; i++) a.tube(0.0137, 0.0137, -0.501 - i * 0.003, -0.5024 - i * 0.003, noir, 0.037);
  // manchon : une tôle cintrée, percée en quinconce
  { const f = new THREE.Shape(); const L = 0.315, W = 0.0605; f.moveTo(0, 0); f.lineTo(L, 0); f.lineTo(L, W); f.lineTo(0, W); f.closePath(); for (let i = 0; i < 15; i++) for (let j = 0; j < 4; j++) { const h = new THREE.Path(); h.absellipse(0.013 + i * 0.0207 + (j % 2) * 0.0085 - 0.003, 0.0085 + j * 0.0145, 0.0062, 0.0042, 0, 6.2832); if (0.013 + i * 0.0207 + (j % 2) * 0.0085 < L - 0.008) f.holes.push(h); } const g = new THREE.ExtrudeGeometry(f, { depth: 0.0013, bevelEnabled: false, curveSegments: 7 }), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getY(i) / 0.0188 - 1.61 + Math.PI / 2, r = 0.0182 + q.getZ(i); q.setXYZ(i, Math.cos(u) * r, Math.sin(u) * r, -q.getX(i)); } a.pose(fini(g, undefined, 0.9), acier, 0, 0.066, -0.19); }
  for (const z of [-0.2, -0.495]) a.tube(0.0198, 0.0198, z, z - 0.009, sombre, 0.066, 0, 24, 0.0165).vis(0.0198, 0.062, z - 0.0045, 0.0026);
  a.boite(0.023, 0.05, 0.03, sombre, 0, 0.05, -0.528).boite(0.0095, 0.0125, 0.05, sombre, 0, 0.0175, -0.52).boite(0.013, 0.004, 0.05, acier, 0, 0.0115, -0.52).vis(0.0118, 0.052, -0.528, 0.0036).vis(-0.0118, 0.052, -0.528, 0.0036).boite(0.006, 0.0025, 0.014, sombre, 0, 0.0868, -0.545).pose(new THREE.SphereGeometry(0.003, 14, 10), laiton, 0, 0.0905, -0.545);
  // carcasse à dos rond : fenêtre, vis, marquage
  a.long([[0.078, 0.0135, 0.055, 0.024], [0.062, 0.0165, 0.076, 0.018], [0.03, 0.0178, 0.0885, 0.0145], [-0.03, 0.0178, 0.0895, 0.014], [-0.112, 0.0178, 0.088, 0.0155], [-0.122, 0.0165, 0.086, 0.018]], sombre, 3).boite(0.0014, 0.0225, 0.068, noir, 0.0178, 0.0655, -0.055).boite(0.0024, 0.002, 0.07, acier, 0.0182, 0.0535, -0.055); for (const s of [-1, 1]) for (const [y, z] of [[0.028, -0.095], [0.026, 0.045], [0.034, 0.012]]) a.vis(s * 0.0172, y, z, 0.0036, acier, y * 60);
  a.grave('WINCHESTER 1897', 0.062, -0.0186, 0.056, -0.035, -Math.PI / 2).boite(0.0046, 0.0036, 0.004, acier, 0, 0.0905, -0.02).pontet(0.016, -0.006, 0.0265, 0.056, sombre).detente(0.018, -0.002).boite(0.016, 0.0028, 0.15, acier, 0, 0.0128, -0.035);
  a.long([[0.38, 0.0205, 0.026, -0.108], [0.36, 0.022, 0.0285, -0.104], [0.24, 0.0198, 0.031, -0.056], [0.16, 0.0165, 0.034, -0.026], [0.11, 0.0155, 0.041, -0.002], [0.072, 0.0158, 0.056, 0.02]], bois, 2.4).long([[0.389, 0.0208, 0.027, -0.1095], [0.38, 0.0208, 0.027, -0.1095]], sombre, 2.4); for (const y of [0.005, -0.082]) a.tube(0.004, 0.004, 0.3905, 0.3885, acier, y, 0, 14);
  a.piece('chien', 0, 0.066, 0.074).boite(0.0072, 0.025, 0.0085, acier, 0, 0.011, 0.0035, 0.35).boite(0.0115, 0.005, 0.0135, acier, 0, 0.0235, 0.0125, 0.5); for (let i = 0; i < 5; i++) a.boite(0.0112, 0.0008, 0.0009, noir, 0, 0.0268 - i * 0.0011, 0.0088 + i * 0.0021, 0.5);
  a.piece('culasse', 0, 0.07, 0.03).long([[0.035, 0.0088, 0.009, -0.009], [-0.035, 0.0088, 0.009, -0.009]], acier, 4).boite(0.0022, 0.004, 0.03, sombre, 0.0092, 0.002, -0.015);
  a.piece('pompe', 0, 0.037, -0.265).tube(0.0218, 0.0218, 0.078, -0.078, bois, 0, 0, 26, 0.0125); for (let i = 0; i < 17; i++) a.tube(0.0232, 0.0232, 0.0685 - i * 0.0083, 0.0635 - i * 0.0083, bois, 0, 0, 26, 0.02); a.tube(0.0165, 0.0165, 0.081, 0.077, acier, 0, 0, 22, 0.0125).tube(0.0165, 0.0165, -0.077, -0.081, acier, 0, 0, 22, 0.0125).boite(0.0046, 0.0095, 0.13, acier, -0.0165, 0, 0.13);
  // cartouche : tube de carton, culot, sertissage étoilé
  a.piece('cartouche').pose(rond(0.0098, 0.0098, 0.046, 22), rouge, 0, 0, -0.008, Math.PI / 2).pose(rond(0.0103, 0.0101, 0.0175, 22), laiton, 0, 0, 0.0225, Math.PI / 2).pose(rond(0.0111, 0.0111, 0.0016, 22), laiton, 0, 0, 0.0312, Math.PI / 2).pose(rond(0.0028, 0.0028, 0.0008, 12), a.m.cuivre, 0, 0, 0.0322, Math.PI / 2); for (let i = 0; i < 6; i++) a.boite(0.0006, 0.0072, 0.0008, noir, Math.sin(i * 1.047) * 0.0042, Math.cos(i * 1.047) * 0.0042, -0.0313, 0, 0, -i * 1.047);
  a.fixe(); return a.fini([0, 0.066, -0.58], [0.02, 0.066, -0.05]);
}

/** Mosin-Nagant 91/30 : fût long, grenadières, lunette PU sur montage latéral, levier coudé. */
function mosin() {
  const a = new Atelier(), { acier, sombre, noir, boisClair, laiton, cuivre } = a.m;
  a.tube(0.0115, 0.0085, -0.1, -0.78, acier, 0.062, 0, 22).tube(0.0088, 0.0088, -0.774, -0.783, acier, 0.062, 0, 22, 0.0046).tube(0.0045, 0.0045, -0.779, -0.78, noir, 0.062).tube(0.0152, 0.0152, 0.03, -0.1, sombre, 0.062, 0, 26).tube(0.0158, 0.0128, -0.098, -0.128, sombre, 0.062, 0, 26);
  a.long([[-0.12, 0.0205, 0.078, 0.024], [-0.2, 0.02, 0.0795, 0.0245], [-0.3, 0.0185, 0.079, 0.026], [-0.5, 0.0168, 0.077, 0.0305], [-0.66, 0.0155, 0.075, 0.034], [-0.682, 0.0148, 0.074, 0.036]], boisClair, 2.5).long([[0.09, 0.018, 0.05, 0.004], [-0.02, 0.0205, 0.0535, 0.006], [-0.12, 0.021, 0.055, 0.01]], boisClair, 2.6).tube(0.0148, 0.0142, -0.68, -0.692, sombre, 0.055, 0, 22); for (const s of [-1, 1]) a.boite(0.0014, 0.004, 0.2, noir, s * 0.0188, 0.052, -0.27, 0, s * 0.012);
  a.long([[0.41, 0.0205, 0.03, -0.1], [0.39, 0.022, 0.0325, -0.096], [0.25, 0.0198, 0.0325, -0.05], [0.17, 0.0168, 0.032, -0.026], [0.12, 0.0158, 0.036, -0.008], [0.07, 0.017, 0.05, 0.004]], boisClair, 2.4).long([[0.419, 0.0208, 0.031, -0.1015], [0.41, 0.0208, 0.031, -0.1015]], sombre, 2.4); for (const s of [-1, 1]) a.boite(0.0014, 0.012, 0.03, sombre, s * 0.0202, -0.018, 0.29).boite(0.0018, 0.0052, 0.02, noir, s * 0.0205, -0.018, 0.29);
  for (const z of [-0.34, -0.62]) a.long([[z + 0.0065, 0.0202, 0.081, 0.0245], [z - 0.0065, 0.0198, 0.081, 0.025]], sombre, 2.5).boite(0.008, 0.007, 0.012, sombre, 0, 0.0225, z).vis(0.0058, 0.0225, z, 0.0028);
  a.pose(new THREE.TorusGeometry(0.0075, 0.0014, 8, 22), sombre, 0, 0.091, -0.755).boite(0.004, 0.012, 0.008, sombre, 0, 0.076, -0.755).boite(0.001, 0.0085, 0.002, noir, 0, 0.088, -0.755).tube(0.0026, 0.0026, -0.66, -0.795, acier, 0.0415, 0, 12); // guidon à tunnel, baguette
  a.boite(0.017, 0.041, 0.07, sombre, 0, -0.012, -0.055, 0.12).boite(0.0185, 0.004, 0.074, acier, 0, -0.033, -0.053, 0.12).pontet(0.003, -0.002, 0.0265, 0.052, sombre).detente(0.004, 0.002).vis(0.0088, -0.014, -0.078, 0.003).vis(-0.0088, -0.014, -0.078, 0.003).grave('ТУЛА 1938 г.', 0.04, 0, 0.0785, -0.068, 0, -Math.PI / 2);
  // lunette PU : tube, bagues, tourelles crantées, embase
  a.tube(0.0125, 0.0125, 0.05, -0.1, sombre, 0.122, 0, 26).tube(0.0156, 0.0126, 0.072, 0.046, sombre, 0.122, 0, 26, 0.0118).tube(0.0126, 0.0168, -0.088, -0.12, sombre, 0.122, 0, 26, 0.0125).tube(0.016, 0.016, 0.071, 0.067, acier, 0.122, 0, 26, 0.012).tube(0.0171, 0.0171, -0.116, -0.12, acier, 0.122, 0, 26, 0.0128);
  a.pose(new THREE.SphereGeometry(0.03, 20, 8, 0, 6.2832, 0, 0.42).rotateX(Math.PI / 2), surface('#0c2a30', 'mat', 160, { emissive: '#0a262b', specular: '#e8ffff' }), 0, 0.122, 0.0385).pose(new THREE.CircleGeometry(0.0126, 22).rotateY(Math.PI), surface('#143038', 'mat', 160, { emissive: '#0a1d22' }), 0, 0.122, -0.113);
  a.boite(0.02, 0.012, 0.026, sombre, 0, 0.131, -0.02); for (const [x, y, q] of [[0, 0.142, 0], [-0.0205, 0.122, Math.PI / 2]] as const) { a.pose(rond(0.0078, 0.0078, 0.01, 22), acier, x, y, -0.02, 0, 0, q).pose(rond(0.0086, 0.0086, 0.003, 22), sombre, x - (q ? 0.0045 : 0), y + (q ? 0 : 0.0045), -0.02, 0, 0, q); for (let i = 0; i < 14; i++) { const w = i * 0.4488; a.pose(bloc(0.0009, 0.0026, 0.0009, 0), noir, q ? x - 0.0045 : x + Math.cos(w) * 0.0086, q ? y + Math.cos(w) * 0.0086 : y + 0.0045, -0.02 + Math.sin(w) * 0.0086, 0, 0, q); } }
  a.boite(0.0065, 0.062, 0.062, sombre, -0.0185, 0.087, -0.022).boite(0.0085, 0.022, 0.078, acier, -0.0185, 0.062, -0.022).pose(rond(0.0072, 0.0072, 0.006, 18), acier, -0.0245, 0.074, 0.0, 0, 0, Math.PI / 2).vis(-0.0232, 0.062, -0.05, 0.004).vis(-0.0232, 0.095, -0.022, 0.0034); for (const z of [0.015, -0.062]) { a.tube(0.0158, 0.0158, z, z - 0.0125, acier, 0.122, 0, 26, 0.0125); for (const s of [-1, 1]) a.vis(s * 0.0158, 0.1225, z - 0.0062, 0.0024); }
  // culasse : le corps coulisse, le levier tourne
  a.piece('culasse', 0, 0.062, 0.045).tube(0.0092, 0.0092, 0.035, -0.07, acier, 0, 0, 22).boite(0.004, 0.0065, 0.07, acier, 0.0075, 0.004, -0.02).tube(0.0118, 0.0118, 0.058, 0.034, sombre, 0, 0, 24).tube(0.0076, 0.0068, 0.064, 0.057, acier, 0, 0, 20).pose(rond(0.0052, 0.0042, 0.05, 16), acier, 0.03, -0.012, -0.004, 0, 0, -1.95 + Math.PI).pose(new THREE.SphereGeometry(0.0098, 20, 14), acier, 0.056, -0.0245, -0.004); for (let i = 0; i < 12; i++) a.pose(bloc(0.001, 0.002, 0.018, 0), noir, Math.cos(i * 0.5236) * 0.0118, Math.sin(i * 0.5236) * 0.0118, 0.046, 0, 0, i * 0.5236);
  a.piece('lame', 0, 0.083, -0.03).boite(0.011, 0.066, 0.004, acier, 0, 0.028, 0.024); for (let i = 0; i < 5; i++) a.cartouche(laiton, cuivre, 0, 0.004 + i * 0.012, 0, 0.066, 0.0058);
  a.fixe(); return a.fini([0, 0.062, -0.8], [0.02, 0.07, 0.0]);
}

/** MG 42 : manchon carré ajouré, capot basculant, bande de cartouches. */
function mg42() {
  const a = new Atelier(), { acier, sombre, noir, laiton, cuivre, tole, bakelite } = a.m;
  a.long([[0.12, 0.0205, 0.0905, 0.03], [-0.18, 0.0218, 0.0915, 0.029]], tole, 7).boite(0.048, 0.02, 0.24, sombre, 0, 0.036, -0.03).tube(0.0085, 0.0085, -0.18, -0.66, acier, 0.066, 0, 22);
  // manchon : quatre faces embouties, chacune percée de longues ouvertures
  { const face = () => { const f = new THREE.Shape(), L = 0.47, W = 0.04; f.moveTo(0, 0); f.lineTo(L, 0); f.lineTo(L, W); f.lineTo(0, W); f.closePath(); for (let i = 0; i < 8; i++) { const x0 = 0.013 + i * 0.0572, x1 = x0 + 0.043, r = 0.0115, h = new THREE.Path(); h.absarc(x0 + r, W / 2, r, Math.PI / 2, Math.PI * 1.5, false); h.absarc(x1 - r, W / 2, r, -Math.PI / 2, Math.PI / 2, false); h.closePath(); f.holes.push(h); } return new THREE.ExtrudeGeometry(f, { depth: 0.0018, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0009, bevelSegments: 1, curveSegments: 7 }); }; for (let k = 0; k < 4; k++) a.pose(fini(face().rotateY(Math.PI / 2).translate(0.0205, -0.02, 0), undefined, 0.5).applyMatrix4(new THREE.Matrix4().makeRotationZ((k * Math.PI) / 2)), tole, 0, 0.066, -0.178); }
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a.tube(0.0046, 0.0046, -0.176, -0.648, tole, 0.066 + y * 0.0195, x * 0.0195, 12); for (let i = 0; i < 7; i++) a.boite(0.045, 0.045, 0.0024, sombre, 0, 0.066, -0.243 - i * 0.0572);
  a.tube(0.018, 0.018, -0.64, -0.67, sombre, 0.066, 0, 24).tube(0.0115, 0.022, -0.67, -0.722, sombre, 0.066, 0, 26, 0.0092).tube(0.0068, 0.0068, -0.69, -0.691, noir, 0.066); for (let i = 0; i < 10; i++) a.pose(bloc(0.0025, 0.003, 0.018), noir, Math.cos(i * 0.628) * 0.018, 0.066 + Math.sin(i * 0.628) * 0.018, -0.655, 0, 0, i * 0.628);
  a.boite(0.006, 0.026, 0.006, sombre, 0, 0.1, -0.6).boite(0.012, 0.005, 0.016, acier, 0, 0.0895, -0.6).boite(0.022, 0.006, 0.05, sombre, 0, 0.094, -0.215).boite(0.007, 0.016, 0.004, sombre, -0.006, 0.105, -0.2).boite(0.007, 0.016, 0.004, sombre, 0.006, 0.105, -0.2);
  for (const s of [-1, 1]) { a.boite(0.0016, 0.005, 0.2, sombre, s * 0.0222, 0.0745, -0.03).boite(0.0016, 0.003, 0.2, acier, s * 0.0222, 0.0545, -0.03); for (const [y, z] of [[0.083, 0.09], [0.04, 0.09], [0.083, -0.155], [0.04, -0.155], [0.064, 0.03]]) a.rivet(s * 0.0222, y, z, 0.0032); } a.grave('MG 42  cra  1943', 0.07, 0.0224, 0.0648, 0.0, Math.PI / 2).boite(0.0014, 0.018, 0.085, noir, 0.0222, 0.05, -0.12);
  a.poignee([[0.0, 0.0125, 0.022, -0.02], [-0.03, 0.0132, 0.0195, -0.0205], [-0.07, 0.0138, 0.0205, -0.0215], [-0.105, 0.0148, 0.0225, -0.024]], bakelite, 0, 0.026, 0.02, -0.25).pontet(0.027, -0.032, 0.03, 0.06, sombre, 0.0024).detente(0.027, -0.027); for (const s of [-1, 1]) { a.vis(s * 0.014, -0.02, 0.03, 0.004); for (let i = 0; i < 7; i++) a.boite(0.0008, 0.0012, 0.03, noir, s * 0.0137, 0.008 - i * 0.011, 0.0235 + i * 0.0028, -0.25); }
  a.long([[0.36, 0.0185, 0.105, -0.04], [0.342, 0.02, 0.106, -0.036], [0.3, 0.0185, 0.099, -0.012], [0.25, 0.017, 0.092, 0.012], [0.16, 0.016, 0.086, 0.03], [0.12, 0.02, 0.09, 0.03]], bakelite, 2.8).long([[0.128, 0.0214, 0.0915, 0.029], [0.116, 0.0214, 0.0915, 0.029]], sombre, 5);
  for (const s of [-1, 1]) { a.pose(rond(0.0048, 0.0044, 0.24, 14), sombre, s * 0.016, 0.03, -0.5, Math.PI / 2 - 0.05, 0, s * 0.04).boite(0.02, 0.006, 0.026, sombre, s * 0.021, 0.034, -0.385); for (let i = 0; i < 4; i++) a.pose(rond(0.002, 0.002, 0.0102, 10), noir, s * 0.016, 0.0295, -0.44 - i * 0.03, 0, 0, Math.PI / 2); }
  a.piece('culasse', 0.028, 0.05, -0.1).boite(0.012, 0.014, 0.03, acier, 0, 0, 0).pose(rond(0.0062, 0.0056, 0.03, 18), acier, 0.018, 0, 0.004, 0, 0, Math.PI / 2).stries(5, 0.0355, 0, 0, 0.009, 0.0018, noir);
  a.piece('capot', 0, 0.092, -0.165).pose(profil([[0.198, 0.0225, 0.016, -0.002], [0.19, 0.0245, 0.0175, -0.0025], [0.01, 0.025, 0.0175, -0.0025], [0.001, 0.0235, 0.0155, -0.0015]], 5), tole, 0, 0, 0).pose(profil([[0.155, 0.0125, 0.0235, 0.015], [0.145, 0.0145, 0.0245, 0.015], [0.035, 0.0145, 0.0245, 0.015], [0.025, 0.0125, 0.0235, 0.015]], 4), sombre, 0, 0, 0).boite(0.02, 0.012, 0.014, acier, 0, 0.013, 0.202).pose(rond(0.004, 0.004, 0.05, 14), acier, 0, 0.004, 0.0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) for (const z of [0.03, 0.1, 0.17]) a.rivet(s * 0.0248, 0.0075, z, 0.0026);
  a.piece('bande', -0.024, 0.078, -0.095); for (let i = 0; i < 20; i++) { const u = i / 19, x = -0.012 - Math.sin(Math.min(1, u * 2.2) * 1.45) * 0.055, y = 0.006 - Math.max(0, u - 0.08) ** 1.15 * 0.34; a.cartouche(laiton, cuivre, x, y, Math.sin(u * 7) * 0.004, 0.066, 0.0058); a.pose(rond(0.0068, 0.0068, 0.02, 12, 0.0056), sombre, x, y, 0.012, Math.PI / 2); }
  a.piece('tambour', -0.075, 0.03, -0.09).pose(rond(0.056, 0.056, 0.075, 34), a.m.olive, 0, 0, 0, Math.PI / 2).pose(new THREE.TorusGeometry(0.036, 0.003, 8, 30), sombre, 0, 0, 0.0385).pose(new THREE.TorusGeometry(0.05, 0.002, 8, 34), sombre, 0, 0, 0.038).boite(0.02, 0.028, 0.004, sombre, 0.012, 0.02, 0.0395).vis(0, 0, 0, 0.001);
  a.piece('canon', 0.005, 0.066, -0.3).tube(0.0092, 0.0092, 0.12, -0.36, surface('#6d4038', 'acier', 50, { emissive: '#5a1c08' }), 0, 0, 20);
  a.pieces.tambour.visible = a.pieces.canon.visible = false;
  a.fixe(); return a.fini([0, 0.066, -0.75], [0, 0.02, -0.09]);
}

/** Lance-flammes : tube, collerette, manomètre, allumeur, flexible tressé qui part vers le dos. */
function flammes() {
  const a = new Atelier(), { acier, sombre, noir, tole, olive, laiton, cuivre } = a.m, veille = new THREE.MeshBasicMaterial({ color: '#ffb25a', fog: false });
  a.tube(0.0165, 0.0165, 0.12, -0.44, olive, 0.056, 0, 26).tube(0.021, 0.021, -0.42, -0.47, sombre, 0.056, 0, 26).tube(0.013, 0.025, -0.47, -0.54, sombre, 0.056, 0, 28, 0.0118).tube(0.0115, 0.0115, -0.5, -0.501, noir, 0.056, 0, 24); for (const z of [0.1, -0.02, -0.16, -0.4]) { a.tube(0.0185, 0.0185, z, z - 0.008, acier, 0.056, 0, 26); a.vis(0.0184, 0.056, z - 0.004, 0.0026); }
  a.tube(0.005, 0.005, 0.02, -0.5, cuivre, 0.03, 0.012, 14).tube(0.0075, 0.0075, -0.5, -0.545, sombre, 0.031, 0.012, 18, 0.0045); for (const z of [-0.05, -0.2, -0.35, -0.48]) a.boite(0.012, 0.017, 0.009, acier, 0.009, 0.036, z); for (let i = 0; i < 9; i++) a.tube(0.0208, 0.0208, -0.31 - i * 0.0105, -0.3145 - i * 0.0105, tole, 0.056, 0, 26, 0.0165);
  a.poignee([[0.01, 0.0135, 0.02, -0.02], [-0.04, 0.0138, 0.0195, -0.0205], [-0.095, 0.0145, 0.0215, -0.0225]], sombre, 0, 0.034, 0.02, -0.2).boite(0.007, 0.05, 0.0075, acier, 0, 0.016, -0.026, -0.3).poignee([[0, 0.0135, 0.0135, -0.0135], [-0.045, 0.0142, 0.0142, -0.0142], [-0.09, 0.015, 0.015, -0.015]], sombre, 0, 0.036, -0.23, 0); for (let i = 0; i < 6; i++) a.pose(new THREE.TorusGeometry(0.0146, 0.0012, 6, 20), noir, 0, 0.02 - i * 0.012, -0.23, Math.PI / 2);
  // manomètre : cadran, aiguille, lunette de laiton
  a.pose(rond(0.0145, 0.0145, 0.011, 26), laiton, -0.022, 0.084, -0.005, 0.95).pose(new THREE.CircleGeometry(0.0125, 24).rotateX(-Math.PI / 2), surface('#c9c6b4', 'mat', 30), -0.022, 0.0874, 0.0, 0.95).boite(0.0009, 0.0006, 0.0105, a.m.rouge, -0.0205, 0.0884, -0.001, 0.95, 0.7).tube(0.004, 0.004, 0.0, -0.01, laiton, 0.072, -0.018, 12); for (let i = 0; i < 7; i++) { const w = -2.2 + i * 0.73; a.pose(bloc(0.0007, 0.0005, 0.0022, 0).translate(0, 0, -0.0105).applyMatrix4(new THREE.Matrix4().makeRotationY(w)), noir, -0.022, 0.0878, 0.0002, 0.95); }
  a.tube(0.014, 0.014, 0.2, 0.12, tole, 0.056, 0, 22).tube(0.0165, 0.0165, 0.2, 0.185, laiton, 0.056, 0, 6).pose(new THREE.TorusGeometry(0.11, 0.0105, 12, 30, 1.9), noir, 0, -0.054, 0.2, 0, Math.PI / 2, 0); for (let i = 0; i < 26; i++) { const w = i * 0.073; a.pose(new THREE.TorusGeometry(0.0108, 0.0011, 5, 14), sombre, 0, -0.054 + Math.sin(w) * 0.11, 0.2 - Math.cos(w) * -0.11 * 0 + Math.cos(w) * -0.11 + 0.0, w); }
  a.piece('vanne', 0, 0.082, 0.05).pose(new THREE.TorusGeometry(0.02, 0.0028, 10, 28), laiton, 0, 0, 0, Math.PI / 2).pose(rond(0.0055, 0.0055, 0.008, 6), laiton, 0, 0, 0).boite(0.036, 0.0026, 0.0036, laiton, 0, 0, 0).boite(0.0036, 0.0026, 0.036, laiton, 0, 0, 0); for (let i = 0; i < 8; i++) a.pose(new THREE.SphereGeometry(0.0034, 8, 6), laiton, Math.cos(i * 0.785) * 0.0208, 0, Math.sin(i * 0.785) * 0.0208);
  a.piece('bonbonne', -0.04, 0.045, -0.06).tube(0.0235, 0.0235, 0.08, -0.08, a.m.rouge, 0, 0, 26).pose(new THREE.SphereGeometry(0.0233, 24, 12), a.m.rouge, 0, 0, -0.08).pose(new THREE.SphereGeometry(0.0233, 24, 12), a.m.rouge, 0, 0, 0.08).tube(0.009, 0.009, 0.114, 0.095, laiton, 0, 0, 6).tube(0.024, 0.024, 0.03, 0.024, noir, 0, 0, 26).tube(0.024, 0.024, -0.024, -0.03, noir, 0, 0, 26);
  a.piece('veilleuse', 0.012, 0.031, -0.552); a.pieces.veilleuse.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), veille));
  a.fixe(); return a.fini([0, 0.056, -0.56], [0, 0, 0]);
}

// ------------------------------------------------------------------ Partitions du C96
const R0: Cle = [0, -0.11, -0.2, 0.12, 0.3, 0.5, 0.2], fin = (c: Cle, k: number): Cle => [k, ...(c.slice(1) as [number, number, number, number, number, number])] as Cle;
/** Main au-dessus de la fenêtre, tenant la lame-chargeur. */
const T = (k: number, y: number, x = -0.035, z = 0.02): Cle => [k, x, y, z, 1.25, -0.5, -0.1];
/** Main sur les oreilles de la culasse. */
const Q = (k: number, tire = 0): Cle => [k, -0.012, 0.108, 0.088 + tire * 0.045, 1.05, -0.35, 0.1];
const L = (k: number, v = 1): Cle => [k, -0.07 * v, 0.035 * v, 0, 0.28 * v, 0.35 * v, -0.35 * v];
const OUV = 0.031;

const c96Lame: Partition = { duree: 2.3, effet: 0.86, arme: [[0, 0, 0, 0], L(0.14), L(0.84), [0.9, -0.03, 0, 0.02, 0.1, 0.12, -0.1], [1, 0, 0, 0]],
  gauche: [R0, T(0.12, 0.34), T(0.34, 0.175), T(0.42, 0.175), T(0.62, 0.087), T(0.68, 0.1), [0.8, -0.16, 0.0, 0.08, 1, -0.4, 0], fin(R0, 1)],
  pieces: { lame: [[0, 0, 0.18, 0], [0.12, 0, 0.18, 0], [0.34, 0, 0, 0], [0.42, 0, 0, 0], [0.62, 0, -0.088, 0], [0.66, 0, -0.088, 0], [0.8, -0.13, -0.04, 0.03, 0, 0, 0.8]], culasse: [[0, 0, 0, OUV], [0.82, 0, 0, OUV], [0.85, 0, 0, 0]] },
  voir: { lame: [0.08, 0.8] }, vider: ['lame', 0.42, 0.62], sons: [[0, 'tissu'], [0.33, 'lame'], [0.42, 'pousse'], [0.82, 'culasse']], coups: [[0.62, 0.5], [0.84, 1]] };
/** Arme couchée sur le flanc, la paume enfonce tout d'un coup. */
const c96Couchee: Partition = { duree: 1.95, effet: 0.84, arme: [[0, 0, 0, 0], [0.15, -0.05, 0.075, 0.02, 0.12, 0.25, 1.05], [0.72, -0.05, 0.075, 0.02, 0.12, 0.25, 1.05], [0.82, -0.02, 0.05, 0, 0.35, 0.1, -0.35], [0.9, 0, 0.01, 0, 0.1, 0, 0.12], [1, 0, 0, 0]],
  gauche: [R0, T(0.16, 0.3, -0.03, 0.05), T(0.3, 0.172), T(0.4, 0.172), T(0.46, 0.21), T(0.53, 0.084), T(0.6, 0.12), [0.72, -0.14, 0.02, 0.12, 1, -0.3, 0], fin(R0, 0.9)],
  pieces: { lame: [[0, 0.02, 0.15, 0.03], [0.16, 0.02, 0.13, 0.03], [0.3, 0, 0, 0], [0.47, 0, 0, 0], [0.53, 0, -0.088, 0], [0.62, 0.0, -0.088, 0], [0.76, 0.12, -0.02, -0.05, 1, 0, -2]], culasse: [[0, 0, 0, OUV], [0.78, 0, 0, OUV], [0.81, 0, 0, 0]] },
  voir: { lame: [0.1, 0.76] }, vider: ['lame', 0.47, 0.53], sons: [[0, 'tissu'], [0.29, 'lame'], [0.5, 'tape'], [0.5, 'pousse'], [0.78, 'culasse']], coups: [[0.53, 1.4], [0.8, 1]] };
/** Les doigts tremblent : la lame dérape une première fois. */
const c96Tremblante: Partition = { duree: 3, effet: 0.89, arme: [[0, 0, 0, 0], L(0.12, 1.1), [0.3, -0.075, 0.05, 0, 0.38, 0.4, -0.3], L(0.42, 0.95), L(0.86), [1, 0, 0, 0]],
  gauche: [R0, T(0.1, 0.33), T(0.2, 0.18, -0.02), T(0.25, 0.165, -0.065, 0.035), T(0.31, 0.24, -0.05), T(0.36, 0.2, -0.02), T(0.41, 0.19, -0.05), T(0.49, 0.175), T(0.55, 0.175), T(0.61, 0.13), T(0.65, 0.15), T(0.72, 0.087), [0.83, -0.16, 0, 0.08, 1, -0.4, 0], fin(R0, 1)],
  pieces: { lame: [[0, 0, 0.17, 0], [0.1, 0, 0.17, 0], [0.2, 0.012, 0.006, 0], [0.25, -0.035, -0.01, 0.015, 0, 0, 0.5], [0.31, -0.012, 0.07, 0, 0, 0, 0.2], [0.41, -0.012, 0.012, 0, 0, 0, -0.2], [0.49, 0, 0, 0], [0.55, 0, 0, 0], [0.61, 0, -0.045, 0], [0.65, 0, -0.045, 0], [0.72, 0, -0.088, 0], [0.76, 0, -0.088, 0], [0.84, -0.13, -0.04, 0.03, 0, 0, 0.8]], culasse: [[0, 0, 0, OUV], [0.86, 0, 0, OUV], [0.88, 0, 0, 0]] },
  voir: { lame: [0.07, 0.84] }, vider: ['lame', 0.55, 0.72], sons: [[0, 'tissu'], [0.19, 'lame'], [0.24, 'sec'], [0.4, 'lame'], [0.48, 'lame'], [0.56, 'pousse'], [0.86, 'culasse']], coups: [[0.25, 0.8], [0.72, 0.8], [0.87, 1]] };

/** Deux tractions franches. */
const jamTire: Partition = { duree: 1.5, effet: 0.72, arme: [[0, 0, 0, 0], [0.2, -0.05, 0.045, 0, 0.18, 0.5, -0.5], [0.8, -0.05, 0.045, 0, 0.18, 0.5, -0.5], [1, 0, 0, 0]], gauche: [R0, Q(0.22), Q(0.3), Q(0.38, 1), Q(0.46), Q(0.56), Q(0.64, 1), Q(0.7, 1), [0.8, -0.1, 0.06, 0.16, 0.8, 0, 0], fin(R0, 1)],
  pieces: { culasse: [[0, 0, 0, 0.017], [0.3, 0, 0, 0.017], [0.38, 0, 0, 0.026], [0.46, 0, 0, 0.017], [0.56, 0, 0, 0.017], [0.64, 0, 0, OUV], [0.7, 0, 0, OUV], [0.72, 0, 0, 0]] }, sons: [[0, 'tissu'], [0.34, 'tire'], [0.46, 'sec'], [0.6, 'tire'], [0.7, 'lache']], coups: [[0.38, 1], [0.64, 1.2], [0.72, 1.2]], ejecte: [0.64] };
/** Arme retournée, frappée du plat de la main : la cartouche tombe. */
const jamFrappe: Partition = { duree: 1.95, effet: 0.8, arme: [[0, 0, 0, 0], [0.18, -0.06, 0.08, 0.03, 0.1, 0.3, -1.9], [0.62, -0.06, 0.08, 0.03, 0.1, 0.3, -1.9], [0.74, -0.04, 0.05, 0, 0.2, 0.4, -0.4], [1, 0, 0, 0]],
  gauche: [R0, [0.2, -0.13, 0.06, 0.02, 0.3, 0.2, -1.2], [0.28, -0.045, 0.05, 0.0, 0.3, 0.2, -1.2], [0.36, -0.14, 0.06, 0.02, 0.3, 0.2, -1.2], [0.43, -0.042, 0.05, 0.0, 0.3, 0.2, -1.2], [0.52, -0.12, 0.07, 0.04, 0.5, 0, -0.8], Q(0.66), Q(0.73, 1), Q(0.78, 1), fin(R0, 1)],
  pieces: { culasse: [[0, 0, 0, 0.017], [0.43, 0, 0, 0.017], [0.46, 0, 0, 0.024], [0.66, 0, 0, 0.024], [0.73, 0, 0, OUV], [0.78, 0, 0, OUV], [0.8, 0, 0, 0]] }, sons: [[0, 'tissu'], [0.27, 'tape'], [0.42, 'tape'], [0.44, 'tire'], [0.78, 'lache']], coups: [[0.28, 1.6], [0.43, 2], [0.8, 1.2]], ejecte: [0.45] };
/** Près du visage : on arrache la cartouche, puis un coup de poing referme tout. */
const jamArrache: Partition = { duree: 2.15, effet: 0.84, arme: [[0, 0, 0, 0], [0.18, -0.1, 0.085, 0.09, 0.42, 0.75, -0.25], [0.6, -0.1, 0.085, 0.09, 0.42, 0.75, -0.25], [0.8, -0.06, 0.05, 0.05, 0.2, 0.4, -0.15], [1, 0, 0, 0]],
  gauche: [R0, [0.2, -0.05, 0.16, 0.05, 1.3, -0.4, 0], [0.28, -0.022, 0.115, 0.015, 1.4, -0.4, 0], [0.4, -0.018, 0.118, 0.02, 1.4, -0.3, 0.25], [0.46, -0.13, 0.24, 0.08, 1, -0.2, 0.6], [0.58, -0.1, 0.13, 0.2, 0.6, 0, 0], [0.68, -0.06, 0.1, 0.22, 0.4, 0, 0], [0.75, -0.01, 0.085, 0.115, 0.4, 0, 0], [0.84, -0.06, 0.08, 0.18, 0.4, 0, 0], fin(R0, 1)],
  pieces: { culasse: [[0, 0, 0, 0.017], [0.38, 0, 0, 0.017], [0.44, 0, 0, OUV], [0.72, 0, 0, OUV], [0.75, 0, 0, 0]] }, sons: [[0, 'tissu'], [0.29, 'sec'], [0.36, 'sec'], [0.42, 'tire'], [0.74, 'tape'], [0.75, 'lache']], coups: [[0.34, 0.6], [0.4, 0.6], [0.44, 1], [0.75, 2.4]], ejecte: [0.45] };

const FICHE_C96: Fiche = {
  nom: 'Mauser C96', creer: c96, chargeur: 10, mode: 'semi', cadence: 0.2, degats: 1, plombs: 1, dispersion: 0.008, portee: 170,
  recul: { z: 3.8, rx: 19, rz: 8, cam: 1, secousse: 0.42 }, flamme: 1, son: { choc: 1.5, crack: 1.5, corps: 1.15, hf: 7600, basse: 0.75, f0: 128, tau: 0.03, queue: 1, traine: 2.4, sature: 1.9, mec: [[0.036, 2600, 0.5], [0.079, 1900, 0.55]] },
  hanche: [0.135, -0.165, -0.37], visee: [0, -0.0955, -0.36], zoom: 25, poids: 1, repos: R0, appui: [0, -0.004, -0.028, 0.012, 0.05, 0.2, 0.1],
  recharges: [{ quand: 'vide', p: c96Lame }, { quand: 'vide', p: c96Couchee }, { quand: 'reste', p: c96Couchee }, { quand: 'reste', p: c96Lame }, { quand: 'peur', p: c96Tremblante }], enraye: [jamTire, jamFrappe, jamArrache], tauxEnraye: 1,
  sortie: { duree: 1.7, arme: [[0, 0, -0.32, 0.05, -0.7, 0.2, 0], [0.24, -0.05, 0.045, 0, 0.18, 0.35, -0.25], [0.72, -0.05, 0.045, 0, 0.18, 0.35, -0.25], [1, 0, 0, 0]], gauche: [R0, Q(0.34), Q(0.4), Q(0.52, 1), Q(0.57, 1), [0.7, -0.09, 0.07, 0.17, 0.8, 0, 0], fin(R0, 1)], pieces: { culasse: [[0, 0, 0, 0], [0.4, 0, 0, 0], [0.52, 0, 0, OUV], [0.57, 0, 0, OUV], [0.59, 0, 0, 0]] }, sons: [[0, 'tissu'], [0.42, 'tire'], [0.57, 'lache']], coups: [[0.59, 1]] },
};

// ------------------------------------------------------------------ Armes longues
/** Main gauche sous le garde-main, à la distance z. */
const S = (k: number, z: number, y = 0.012, x = -0.012): Cle => [k, x, y, z, 1.42, 0.18, 0.35];
const RS = S(0, -0.27), DR: Cle = [0, 0, 0, 0, 0, 0, 0], CROSSE: Cle = [0, 0.002, 0.028, 0.062, -0.62, 0, 0];
const longue = (r: Cle, sons: [number, string][], p?: Partial<Partition>): Partition => ({ duree: 1.2, arme: [[0, 0.02, -0.4, 0.1, -0.9, 0.5, 0.2], [0.45, 0, 0.02, 0, 0.12, 0.1, -0.1], [1, 0, 0, 0]], gauche: [r, fin(r, 1)], sons: [[0, 'tissu'], ...sons], ...p });

const stgPropre: Partition = { duree: 2.5, effet: 0.93, arme: [[0, 0, 0, 0], [0.14, -0.05, 0.03, 0.05, 0.22, 0.35, -0.42], [0.62, -0.05, 0.035, 0.05, 0.25, 0.38, -0.4], [0.75, -0.03, 0.02, 0.03, 0.12, 0.2, 0.28], [0.9, -0.02, 0.01, 0.02, 0.06, 0.1, 0.15], [1, 0, 0, 0]],
  gauche: [RS, [0.13, -0.012, -0.12, -0.13, 0.6, 0.3, 0.1], [0.2, -0.012, -0.12, -0.13, 0.6, 0.3, 0.1], [0.31, -0.08, -0.36, 0.0, 0.6, 0.3, 0.1], [0.4, -0.08, -0.36, 0.0, 0.6, 0.3, 0.1], [0.52, -0.012, -0.15, -0.12, 0.6, 0.3, 0.1], [0.57, -0.012, -0.11, -0.13, 0.6, 0.3, 0.1], [0.72, -0.05, 0.075, -0.005, 0.9, -0.3, -1], [0.79, -0.05, 0.075, 0.07, 0.9, -0.3, -1], [0.85, -0.07, 0.07, 0.03, 0.9, -0.2, -0.6], S(1, -0.27)],
  pieces: { chargeur: [[0, 0, 0, 0], [0.2, 0, 0, 0], [0.31, -0.05, -0.27, 0.12, 0.4, 0, 0.3], [0.4, -0.05, -0.27, 0.12, 0.4, 0, 0.3], [0.52, 0, -0.045, 0.01, 0.12], [0.57, 0, 0, 0]], culasse: [[0, 0, 0, 0], [0.72, 0, 0, 0], [0.79, 0, 0, 0.075], [0.82, 0, 0, 0.075], [0.84, 0, 0, 0]] },
  sons: [[0, 'tissu'], [0.19, 'chargeurOut'], [0.51, 'chargeurIn'], [0.74, 'tire'], [0.82, 'lache']], coups: [[0.57, 1.2], [0.84, 1]] };
/** Un coup de poignet chasse le chargeur vide. */
const stgVif: Partition = { duree: 1.75, effet: 0.72, arme: [[0, 0, 0, 0], [0.12, 0, 0.03, 0, 0.1, 0, 0.75], [0.2, 0.0, 0.035, 0, 0.12, -0.2, -0.75], [0.4, -0.04, 0.05, 0.05, 0.35, 0.3, -0.3], [0.7, -0.03, 0.05, 0.05, 0.32, 0.3, -0.3], [1, 0, 0, 0]],
  gauche: [RS, [0.15, -0.1, -0.25, 0.02, 0.6, 0.3, 0.1], [0.35, -0.08, -0.34, 0.0, 0.6, 0.3, 0.1], [0.55, -0.012, -0.16, -0.12, 0.6, 0.3, 0.1], [0.62, -0.012, -0.105, -0.13, 0.6, 0.3, 0.1], S(1, -0.27)],
  pieces: { chargeur: [[0, 0, 0, 0], [0.14, 0, 0, 0], [0.26, 0.3, -0.35, -0.05, 1, 1, 2], [0.3, -0.05, -0.27, 0.12, 0.4, 0, 0.3], [0.35, -0.05, -0.25, 0.12, 0.4, 0, 0.3], [0.55, 0, -0.05, 0.01, 0.12], [0.62, 0, 0, 0]] }, sons: [[0.12, 'chargeurOut'], [0.36, 'chute'], [0.55, 'chargeurIn']], coups: [[0.14, 1], [0.62, 1.6]] };

const P0 = -0.265, CART = [0, -0.012, -0.03, -0.05] as const;
/** Une cartouche par le dessous ; la partition se répète. */
const pompeUne: Partition = { duree: 0.62, effet: 0.62, arme: [[0, -0.05, 0.055, 0.04, 0.3, 0.32, -0.55], [0.5, -0.05, 0.057, 0.04, 0.32, 0.32, -0.56], [0.62, -0.05, 0.064, 0.04, 0.34, 0.32, -0.55], [1, -0.05, 0.055, 0.04, 0.3, 0.32, -0.55]],
  gauche: [[0, -0.06, -0.22, 0.05, 1, 0.3, 0.2], [0.32, CART[1], -0.06, -0.02, 1.2, 0.2, 0.2], [0.6, CART[1], CART[2], -0.075, 1.35, 0.2, 0.2], [0.7, -0.02, -0.05, -0.05, 1.3, 0.2, 0.2], [1, -0.06, -0.22, 0.05, 1, 0.3, 0.2]],
  pieces: { cartouche: [[0, -0.045, -0.17, 0.02], [0.32, 0, -0.015, -0.045], [0.6, 0, 0.032, -0.12]] }, voir: { cartouche: [0, 0.6] }, sons: [[0.36, 'cartouche']], coups: [[0.58, 0.7]] };
/** Chambre vide : une cartouche jetée directement par la fenêtre, puis la pompe claque. */
const pompeDirecte: Partition = { duree: 1.15, effet: 0.9, arme: [[0, 0, 0, 0], [0.2, -0.05, 0.03, 0.03, 0.12, 0.35, 0.65], [0.66, -0.05, 0.03, 0.03, 0.12, 0.35, 0.65], [0.85, 0, 0.02, 0.01, 0.12, 0, 0], [1, -0.05, 0.055, 0.04, 0.3, 0.32, -0.55]],
  gauche: [S(0, P0), S(0.12, P0 + 0.09), [0.3, 0.03, 0.2, 0.05, 1.5, -0.6, 0.4], [0.5, 0.045, 0.1, -0.05, 1.5, -0.7, 0.4], [0.58, 0.05, 0.12, -0.04, 1.5, -0.7, 0.4], S(0.74, P0 + 0.09), S(0.8, P0 + 0.09), S(0.86, P0), [1, -0.06, -0.22, 0.05, 1, 0.3, 0.2]],
  pieces: { cartouche: [[0, 0.03, 0.19, 0], [0.3, 0.03, 0.17, -0.0], [0.5, 0.022, 0.066, -0.055], [0.56, 0.004, 0.064, -0.055]], pompe: [[0, 0, 0, 0], [0.12, 0, 0, 0.09], [0.8, 0, 0, 0.09], [0.86, 0, 0, 0]], culasse: [[0, 0, 0, 0], [0.12, 0, 0, 0.07], [0.8, 0, 0, 0.07], [0.86, 0, 0, 0]] }, voir: { cartouche: [0.16, 0.56] }, sons: [[0.05, 'pompe1'], [0.48, 'cartouche'], [0.8, 'pompe2']], coups: [[0.12, 1], [0.86, 1.6]] };
const pompeApres: Partition = { duree: 0.62, effet: 0.8, arme: [[0, 0, 0, 0], [0.35, 0.0, 0.015, 0.035, 0.12, 0.05, -0.12], [0.62, 0, 0.005, -0.02, 0.03, 0, 0.03], [1, 0, 0, 0]], gauche: [S(0, P0), S(0.22, P0), S(0.42, P0 + 0.09), S(0.48, P0 + 0.09), S(0.66, P0), S(1, P0)],
  pieces: { pompe: [[0, 0, 0, 0], [0.22, 0, 0, 0], [0.42, 0, 0, 0.09], [0.48, 0, 0, 0.09], [0.66, 0, 0, 0]], culasse: [[0, 0, 0, 0], [0.22, 0, 0, 0], [0.42, 0, 0, 0.07], [0.48, 0, 0, 0.07], [0.66, 0, 0, 0]], chien: [[0, 0, 0, 0, 0], [0.42, 0, 0, 0, 0.7], [1, 0, 0, 0, 0.7]] }, sons: [[0.24, 'pompe1'], [0.5, 'pompe2']], coups: [[0.42, 0.9], [0.66, 1.3]], ejecte: [0.42] };

// levier du Mosin : lever, tirer, pousser, baisser. La main droite suit.
const VR = 1.35, DM: Cle[] = [[0, 0, 0, 0], [0.16, 0.052, 0.035, 0.0, 0.2, 0, -0.5], [0.3, 0.05, 0.075, 0.0, 0.2, 0, -0.9], [0.46, 0.05, 0.075, 0.1, 0.2, 0, -0.9]];
const mosinApres: Partition = { duree: 1.15, effet: 0.84, arme: [[0, 0, 0, 0], [0.3, -0.02, 0, 0.02, 0.05, 0.05, -0.16], [0.46, -0.02, 0.01, 0.045, 0.1, 0.05, -0.18], [0.7, -0.01, 0, 0, 0.02, 0, -0.08], [1, 0, 0, 0]], gauche: [S(0, -0.3), S(1, -0.3)], droite: [...DM, [0.52, 0.05, 0.075, 0.1, 0.2, 0, -0.9], [0.68, 0.05, 0.075, 0.0, 0.2, 0, -0.9], [0.8, 0.052, 0.035, 0.0, 0.2, 0, -0.5], [1, 0, 0, 0]],
  pieces: { culasse: [[0, 0, 0, 0], [0.16, 0, 0, 0], [0.3, 0, 0, 0, 0, 0, VR], [0.46, 0, 0, 0.095, 0, 0, VR], [0.52, 0, 0, 0.095, 0, 0, VR], [0.68, 0, 0, 0, 0, 0, VR], [0.8, 0, 0, 0]] }, sons: [[0.2, 'verrou1'], [0.54, 'verrou2']], coups: [[0.46, 0.8], [0.68, 0.9]], ejecte: [0.45] };
const ouvert = (a: number, b: number): Cle[] => [[0, 0, 0, 0], [a * 0.5, 0, 0, 0, 0, 0, VR], [a, 0, 0, 0.095, 0, 0, VR], [b, 0, 0, 0.095, 0, 0, VR], [b + 0.08, 0, 0, 0, 0, 0, VR], [b + 0.13, 0, 0, 0]];
const main = (a: number, b: number): Cle[] => [[0, 0, 0, 0], [a * 0.3, 0.052, 0.035, 0, 0.2, 0, -0.5], [a * 0.5, 0.05, 0.075, 0, 0.2, 0, -0.9], [a, 0.05, 0.075, 0.1, 0.2, 0, -0.9], [a + 0.08, 0, 0, 0], [b - 0.06, 0, 0, 0], [b, 0.05, 0.075, 0.1, 0.2, 0, -0.9], [b + 0.08, 0.05, 0.075, 0, 0.2, 0, -0.9], [b + 0.13, 0.052, 0.035, 0, 0.2, 0, -0.5], [1, 0, 0, 0]];
const PM: Cle = [0, -0.055, 0.04, 0.05, 0.28, 0.32, -0.35];
const mosinLame: Partition = { duree: 3.1, effet: 0.94, arme: [[0, 0, 0, 0], fin(PM, 0.14), fin(PM, 0.8), [1, 0, 0, 0]], droite: main(0.16, 0.8), gauche: [S(0, -0.3), S(0.18, -0.3), [0.32, -0.05, 0.27, 0.02, 1.3, -0.4, -0.1], [0.42, -0.035, 0.165, 0.01, 1.3, -0.4, -0.1], [0.48, -0.035, 0.165, 0.01, 1.3, -0.4, -0.1], [0.6, -0.03, 0.1, 0.01, 1.3, -0.4, -0.1], [0.66, -0.05, 0.14, 0.02, 1.3, -0.4, -0.1], S(0.8, -0.3), S(1, -0.3)],
  pieces: { culasse: ouvert(0.16, 0.8), lame: [[0, 0, 0.14, 0], [0.32, 0, 0.12, 0], [0.42, 0, 0.0, 0], [0.48, 0, 0, 0], [0.6, 0, -0.055, 0], [0.63, 0, -0.055, 0], [0.74, 0.12, 0.05, 0.05, 0, 1, -2]] }, voir: { lame: [0.22, 0.72] }, vider: ['lame', 0.48, 0.6], sons: [[0.04, 'verrou1'], [0.41, 'lame'], [0.48, 'pousse'], [0.8, 'verrou2']], coups: [[0.16, 0.7], [0.6, 1], [0.88, 1]] };
/** Rapide : tout le poids du pouce, et la culasse rabattue d'un revers. */
const mosinVif: Partition = { ...mosinLame, duree: 2.35, arme: [[0, 0, 0, 0], [0.12, -0.03, 0.07, 0.06, 0.5, 0.15, 0.3], [0.62, -0.03, 0.06, 0.06, 0.42, 0.15, 0.3], [0.84, 0.0, 0.03, 0.03, 0.1, 0.05, -0.3], [1, 0, 0, 0]] };

const RM = S(0, -0.3, -0.02);
const mgBande: Partition = { duree: 4.2, effet: 0.94, arme: [[0, 0, 0, 0], [0.12, -0.05, 0.03, 0.1, 0.3, 0.3, -0.12], [0.8, -0.05, 0.03, 0.1, 0.3, 0.3, -0.12], [1, 0, 0, 0]],
  gauche: [RM, [0.12, -0.01, 0.13, 0.03, 1.2, -0.3, 0], [0.2, -0.02, 0.25, 0.0, 1.2, -0.3, 0], [0.3, -0.16, -0.2, 0.06, 0.8, 0.2, 0], [0.42, -0.1, 0.09, -0.07, 1, 0.2, -0.6], [0.52, -0.045, 0.105, -0.075, 1, 0.2, -0.6], [0.57, -0.03, 0.12, -0.07, 1, 0.2, -0.6], [0.65, -0.02, 0.26, 0.0, 1.2, -0.3, 0], [0.71, -0.01, 0.125, 0.03, 1.2, -0.3, 0], [0.76, -0.01, 0.16, 0.03, 1.2, -0.3, 0], S(0.92, -0.3, -0.02), S(1, -0.3, -0.02)],
  droite: [[0, 0, 0, 0], [0.76, 0, 0, 0], [0.81, 0.05, 0.03, -0.1, 0.5, 0, -0.6], [0.86, 0.05, 0.03, 0.02, 0.5, 0, -0.6], [0.9, 0.05, 0.03, -0.1, 0.5, 0, -0.6], [1, 0, 0, 0]],
  pieces: { capot: [[0, 0, 0, 0], [0.13, 0, 0, 0], [0.2, 0, 0, 0, -1.15], [0.65, 0, 0, 0, -1.15], [0.71, 0, 0, 0]], bande: [[0, 0, 0, 0], [0.24, 0, 0, 0], [0.25, -0.16, -0.32, 0.12], [0.32, -0.14, -0.28, 0.1], [0.42, -0.07, 0.03, 0.02], [0.52, 0, 0.012, 0], [0.57, 0, 0, 0]], culasse: [[0, 0, 0, 0], [0.81, 0, 0, 0], [0.86, 0, 0, 0.11], [0.9, 0, 0, 0]] }, sons: [[0.12, 'capot'], [0.4, 'bande'], [0.55, 'lame'], [0.69, 'capot'], [0.82, 'tire'], [0.89, 'lache']], coups: [[0.71, 1.8], [0.9, 1]] };
const mgTambour: Partition = { duree: 3.5, effet: 0.93, arme: [[0, 0, 0, 0], [0.12, -0.04, 0.05, 0.08, 0.2, 0.3, 0.35], [0.76, -0.04, 0.05, 0.08, 0.2, 0.3, 0.35], [1, 0, 0, 0]],
  gauche: [RM, [0.12, -0.13, 0.03, -0.09, 0.5, 0.5, -0.4], [0.22, -0.3, -0.3, 0.05, 0.5, 0.5, -0.4], [0.38, -0.3, -0.25, 0.05, 0.5, 0.5, -0.4], [0.52, -0.135, 0.03, -0.09, 0.5, 0.5, -0.4], [0.6, -0.04, 0.12, -0.07, 1, 0.2, -0.6], [0.68, -0.02, 0.13, 0.0, 1.2, -0.3, 0], S(0.84, -0.3, -0.02), S(1, -0.3, -0.02)],
  droite: mgBande.droite, pieces: { tambour: [[0, 0, 0, 0], [0.12, 0, 0, 0], [0.22, -0.2, -0.33, 0.12], [0.38, -0.2, -0.28, 0.12], [0.52, 0, 0, 0]], bande: [[0, 0, -9, 0], [0.55, 0, -9, 0], [0.56, 0, 0, 0]], culasse: mgBande.pieces!.culasse }, voir: { tambour: [0, 0.98] }, sons: [[0.12, 'capot'], [0.5, 'capot'], [0.58, 'bande'], [0.82, 'tire'], [0.89, 'lache']], coups: [[0.52, 1.6], [0.9, 1]] };
/** Surchauffe : le canon rougi glisse par le côté, un neuf prend sa place. */
const mgCanon: Partition = { duree: 3.4, effet: 0.9, arme: [[0, 0, 0, 0], [0.14, -0.08, 0.06, 0.14, 0.12, 0.6, 0.15], [0.84, -0.08, 0.06, 0.14, 0.12, 0.6, 0.15], [1, 0, 0, 0]],
  gauche: [RM, [0.16, 0.045, 0.08, -0.16, 1.2, -0.5, -0.5], [0.24, 0.06, 0.08, -0.14, 1.2, -0.5, -0.5], [0.38, 0.14, 0.05, 0.12, 1.2, -0.5, -0.5], [0.5, -0.12, -0.3, 0.1, 1, 0, 0], [0.64, 0.1, 0.06, 0.05, 1.2, -0.5, -0.5], [0.78, 0.045, 0.08, -0.16, 1.2, -0.5, -0.5], S(0.92, -0.3, -0.02), S(1, -0.3, -0.02)],
  pieces: { canon: [[0, 0, 0, 0], [0.18, 0, 0, 0], [0.24, 0.03, 0, 0.02, 0, -0.15], [0.4, 0.12, -0.05, 0.4, 0, -0.2], [0.44, 0.2, -0.5, 0.5, 0.6, -0.2]] }, voir: { canon: [0.16, 0.46] }, sons: [[0.18, 'verrou1'], [0.42, 'chute'], [0.7, 'verrou2']], coups: [[0.24, 0.8], [0.78, 1.4]] };

const RF = S(0, -0.23, 0.0);
const flammeBonbonne: Partition = { duree: 3.6, effet: 0.86, arme: [[0, 0, 0, 0], [0.12, -0.05, 0.03, 0.08, 0.22, 0.3, 0.4], [0.72, -0.05, 0.03, 0.08, 0.22, 0.3, 0.4], [0.86, 0, 0.03, 0.04, 0.3, 0, 0], [1, 0, 0, 0]],
  gauche: [RF, [0.1, -0.02, 0.12, 0.06, 1.3, -0.2, 0], [0.16, -0.02, 0.12, 0.06, 1.3, -0.2, 0.7], [0.24, -0.08, 0.05, -0.06, 0.6, 0.4, -0.8], [0.34, -0.25, -0.25, 0.05, 0.6, 0.4, -0.8], [0.44, -0.22, -0.2, 0.0, 0.6, 0.4, -0.8], [0.57, -0.08, 0.05, -0.06, 0.6, 0.4, -0.8], [0.63, -0.08, 0.05, -0.06, 0.6, 0.4, -0.4], [0.7, -0.02, 0.12, 0.06, 1.3, -0.2, 0.7], [0.78, -0.02, 0.12, 0.06, 1.3, -0.2, 0], S(1, -0.23, 0)],
  pieces: { vanne: [[0, 0, 0, 0], [0.1, 0, 0, 0], [0.17, 0, 0, 0, 0, 3, 0], [0.7, 0, 0, 0, 0, 3, 0], [0.79, 0, 0, 0, 0, 0, 0]], bonbonne: [[0, 0, 0, 0], [0.24, 0, 0, 0], [0.34, -0.2, -0.33, 0.12, 0.5], [0.44, -0.17, -0.28, 0.08, 0.4], [0.57, 0, 0, 0]] }, voir: { veilleuse: [0.88, 2] }, sons: [[0.08, 'visse'], [0.2, 'gaz'], [0.56, 'chargeurIn'], [0.7, 'visse'], [0.87, 'sec']], coups: [[0.57, 1.2]] };

export const ARSENAL: Record<NomArme, Fiche> = {
  c96: FICHE_C96,
  stg44: { nom: 'StG 44', creer: stg44, chargeur: 30, mode: 'auto', cadence: 0.115, degats: 1, plombs: 1, dispersion: 0.014, portee: 170, recul: { z: 2.9, rx: 7.5, rz: 4.5, cam: 0.6, secousse: 0.3 }, flamme: 1, son: { choc: 2, crack: 1.4, corps: 1.35, hf: 6200, basse: 1, f0: 104, tau: 0.038, queue: 1.05, traine: 2.6, sature: 2.1, mec: [[0.04, 1500, 0.55], [0.082, 1150, 0.6]] },
    hanche: [0.115, -0.185, -0.3], visee: [0, -0.1335, -0.2], zoom: 24, poids: 0.93, repos: RS, appui: RS, recharges: [{ quand: 'vide', p: stgPropre }, { quand: 'reste', p: stgVif }, { quand: 'peur', p: stgVif }], enraye: [{ ...stgPropre, duree: 1.3, effet: 0.8, gauche: [RS, [0.3, -0.05, 0.075, -0.005, 0.9, -0.3, -1], [0.5, -0.05, 0.075, 0.07, 0.9, -0.3, -1], [0.62, -0.07, 0.07, 0.03, 0.9, -0.2, -0.6], S(1, -0.27)], pieces: { culasse: [[0, 0, 0, 0.03], [0.3, 0, 0, 0.03], [0.5, 0, 0, 0.075], [0.57, 0, 0, 0.075], [0.6, 0, 0, 0]] }, sons: [[0.35, 'tire'], [0.57, 'lache']], coups: [[0.5, 1], [0.6, 1.2]], ejecte: [0.5] }], tauxEnraye: 0.2, sortie: longue(RS, [[0.4, 'chargeurIn']]) },
  pompe: { nom: 'Winchester 1897', creer: pompe, chargeur: 6, mode: 'coup', cadence: 0.7, degats: 0.5, plombs: 9, dispersion: 0.075, portee: 45, recul: { z: 6.4, rx: 24, rz: 11, cam: 1.9, secousse: 0.7 }, flamme: 1.8, son: { choc: 3.6, crack: 1, corps: 1.8, hf: 4300, basse: 1.6, f0: 82, tau: 0.062, queue: 1.35, traine: 3.2, sature: 2.6, mec: [] }, etui: true,
    hanche: [0.12, -0.175, -0.26], visee: [0, -0.1, -0.2], zoom: 16, poids: 0.95, droite: CROSSE, repos: S(0, P0), appui: S(0, P0), recharges: [{ quand: 'vide', p: pompeDirecte }, { quand: 'reste', parUnite: true, p: pompeUne }], enraye: [pompeApres], tauxEnraye: 0, apres: pompeApres, sortie: longue(S(0, P0), [[0.45, 'pompe1'], [0.62, 'pompe2']], { duree: 1.3, gauche: [S(0, P0), S(0.45, P0), S(0.57, P0 + 0.09), S(0.62, P0 + 0.09), S(0.74, P0), S(1, P0)], pieces: { pompe: [[0, 0, 0, 0], [0.45, 0, 0, 0], [0.57, 0, 0, 0.09], [0.62, 0, 0, 0.09], [0.74, 0, 0, 0]], culasse: [[0, 0, 0, 0], [0.45, 0, 0, 0], [0.57, 0, 0, 0.07], [0.62, 0, 0, 0.07], [0.74, 0, 0, 0]] }, coups: [[0.57, 1], [0.74, 1.4]] }) },
  mosin: { nom: 'Mosin-Nagant 91/30', creer: mosin, chargeur: 5, mode: 'coup', cadence: 1.2, degats: 6, plombs: 1, dispersion: 0.012, portee: 260, traverse: true, recul: { z: 6, rx: 20, rz: 9, cam: 2.1, secousse: 0.75 }, flamme: 1.7, son: { choc: 2.6, crack: 2.2, corps: 1.5, hf: 8800, basse: 1.35, f0: 92, tau: 0.045, queue: 1.7, traine: 3.8, sature: 2.5, mec: [] },
    hanche: [0.12, -0.17, -0.27], visee: [0, -0.122, -0.13], zoom: 57, lunette: true, poids: 0.92, droite: CROSSE, repos: S(0, -0.3), appui: S(0, -0.3), recharges: [{ quand: 'vide', p: mosinLame }, { quand: 'reste', p: mosinVif }, { quand: 'peur', p: mosinVif }], enraye: [mosinApres], tauxEnraye: 0, apres: mosinApres, sortie: longue(S(0, -0.3), [[0.4, 'verrou2']]) },
  mg42: { nom: 'MG 42', creer: mg42, chargeur: 150, mode: 'auto', cadence: 0.05, degats: 1, plombs: 1, dispersion: 0.034, portee: 170, recul: { z: 1.9, rx: 3.4, rz: 3.6, cam: 0.36, secousse: 0.36 }, flamme: 1.3, son: { choc: 2.2, crack: 1.7, corps: 1.35, hf: 7000, basse: 0.95, f0: 98, tau: 0.03, queue: 0.62, traine: 1.5, sature: 2.3, mec: [[0.022, 1750, 0.4]] },
    hanche: [0.14, -0.21, -0.27], visee: [0, -0.113, -0.24], zoom: 17, poids: 0.72, repos: RM, appui: RM, recharges: [{ quand: 'vide', p: mgBande }, { quand: 'reste', p: mgTambour }], enraye: [mgCanon], tauxEnraye: 0, sortie: longue(RM, [[0.5, 'capot']], { duree: 1.6 }) },
  flammes: { nom: 'Lance-flammes', creer: flammes, chargeur: 100, mode: 'flammes', cadence: 0.05, degats: 0.12, plombs: 1, dispersion: 0.05, portee: 13, recul: { z: 0.35, rx: 0.4, rz: 0.5, cam: 0.03, secousse: 0.12 }, flamme: 0, son: { choc: 4, crack: 0.2, corps: 1, hf: 900, basse: 1, f0: 60, tau: 0.09, queue: 0.4, traine: 1.2, sature: 1.2, mec: [] },
    hanche: [0.125, -0.185, -0.28], visee: [0.03, -0.14, -0.24], zoom: 8, poids: 0.85, repos: RF, appui: RF, recharges: [{ p: flammeBonbonne }], enraye: [flammeBonbonne], tauxEnraye: 0, sortie: longue(RF, [[0.4, 'visse'], [0.8, 'sec']]) },
};
export const NOMS = Object.keys(ARSENAL) as NomArme[];
/** L'arme seule, pour la main du héros pendant les scènes. */
export const construire = (n: NomArme) => ARSENAL[n].creer().groupe;
