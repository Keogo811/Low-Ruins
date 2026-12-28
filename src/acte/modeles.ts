// Les corps de l'arc I : le nouveau Brother et sa sœur (sculptés pour Ruins Wrath), les statues, et le Serein.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import BROTHER from '../../modeles/brother.glb'; import SOEUR from '../../modeles/soeur.glb'; import SEREIN from '../../modeles/serein.bin'; import STATUES from '../../modeles/statues.bin';
import type { Personnage } from '../perso';
import { surface, type Matiere } from './matieres';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let brother!: THREE.Group, petite!: THREE.Group;
export async function lireModeles() {
  await MeshoptDecoder.ready; const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const lire = async (o: Uint8Array<ArrayBuffer>) => (await l.parseAsync(o.slice().buffer, '')).scene as unknown as THREE.Group; [brother, petite] = await Promise.all([lire(BROTHER), lire(SOEUR)]);
}
/** Lit un maillage tassé : positions sur 16 bits, puis les faces. */
function entete(o: Uint8Array<ArrayBuffer>) { const n = new DataView(o.buffer, o.byteOffset).getUint32(0, true); return { h: JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + n))), d: 4 + n }; }
function points(o: Uint8Array<ArrayBuffer>, d: number, n: number, min: number[], max: number[]) { const q = new Uint16Array(o.slice(d, d + n * 6).buffer), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = min[i % 3] + (q[i] / 65535) * (max[i % 3] - min[i % 3]); return p; }
const cale = (n: number) => (n + 3) & ~3;

/** Un nom suivi de ~ : la même statue, pour le lointain. */
export type Pose = `${Proche}~` | Proche;
type Proche = 'assis' | 'yeux' | 'rampe' | 'crie' | 'court' | 'elle_court' | 'supplie' | 'couche' | 'tombe' | 'gisant' | 'madone' | 'ange' | 'porteur' | 'valse' | 'mere' | 'decapite' | 'brise' | 'manchot' | 'tete_vide' | 'garde' | 'marche' | 'leve' | 'agenouille' | 'tend' | 'recule' | 'mange' | 'tourne' | 'prie' | 'debout' | 'elle_mange' | 'elle_tourne' | 'elle_prie' | 'elle_cache' | 'elle';
let figes: Record<Pose, THREE.BufferGeometry> | null = null;
export function statues() {
  if (figes) return figes; const { h, d } = entete(STATUES), r = {} as Record<Pose, THREE.BufferGeometry>;
  for (const [k, q] of Object.entries(h as Record<string, { o: number; n: number; f: number; min: number[]; max: number[] }>)) { const g = new THREE.BufferGeometry(), a = d + q.o, b = a + cale(q.n * 6); g.setAttribute('position', new THREE.BufferAttribute(points(STATUES, a, q.n, q.min, q.max), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(STATUES.slice(b, b + q.f * 2).buffer), 1)); g.computeVertexNormals(); r[k as Pose] = g; }
  return figes = r;
}

export interface Corps { mesh: THREE.SkinnedMesh; os: Record<string, THREE.Bone>; matieres: THREE.MeshStandardMaterial[] }
/** Un Serein : chaque os garde l'orientation du monde au repos, plus simple à poser. */
export function serein(): Corps {
  const { h, d } = entete(SEREIN) as { h: { os: [string, number, number, number, number, number, number, number][]; n: number; f: number; groupes: number[]; min: number[]; max: number[] }; d: number }, g = new THREE.BufferGeometry(); let o = d;
  g.setAttribute('position', new THREE.BufferAttribute(points(SEREIN, o, h.n, h.min, h.max), 3)); o += cale(h.n * 6); g.setAttribute('skinIndex', new THREE.BufferAttribute(SEREIN.slice(o, o + h.n * 4), 4)); o += h.n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(SEREIN.slice(o, o + h.n * 4), 4, true)); o += h.n * 4;
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(SEREIN.slice(o, o + h.f * 2).buffer), 1)); let k = 0; h.groupes.forEach((n, i) => { g.addGroup(k, n, i); k += n; }); g.computeVertexNormals();
  const os: Record<string, THREE.Bone> = {}, l = h.os.map(([n]) => { const b = new THREE.Bone(); b.name = n; os[n] = b; return b; }); h.os.forEach(([, p, x, y, z], i) => { const q = p >= 0 ? h.os[p] : null; l[i].position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0)); if (p >= 0) l[p].add(l[i]); });
  const matieres = [surface('pierre', '#17130f', { corps: true, e: 2.2, rugueux: 0.38, f: 0.9 }), surface('pierre', '#b3ad9f', { corps: true, e: 3, rugueux: 0.85, f: 0.7, deux: true }), surface('pierre', '#a8946a', { corps: true, e: 6, rugueux: 0.5 })], mesh = new THREE.SkinnedMesh(g, matieres);
  mesh.add(l[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(l)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return { mesh, os, matieres };
}

// ------------------------------------------------------------------ l'habit : un beau modèle qui suit un squelette simple
const DRAPS: [RegExp, Matiere, number, number][] = [[/drap|capote|laine|caban|echarpe|gilet|robe|ruban|bas|sangle|poche|rouge$|cagoule|nuit/, 'toile', 3, 0.95], [/cuir|gomme|caoutchouc/, 'pierre', 5, 0.6], [/casque|acier|plaque|arme|lame|laiton|or$|filtre/, 'metal', 4, 0.5], [/noyer|bois/, 'bois', 4, 0.6]];
type Lien = { b: THREE.Bone; j: (p: Personnage) => THREE.Object3D; c: THREE.Quaternion; /** À mi-chemin de celui-ci. */ m?: [(p: Personnage) => THREE.Object3D, number] };
/** Un os qui pend : une mèche, un pan de manteau. Il suit avec du retard. */
type Souple = { b: THREE.Bone; q0: THREE.Quaternion; d: THREE.Vector3; L: number; p: THREE.Vector3; v: THREE.Vector3; k: number; f: number; vu: boolean; /** Où était sa racine. */ h: THREE.Vector3 };
const MOU: Record<string, [number, number]> = { chev1: [150, 11], chev2: [95, 8], chev3: [70, 6.5], chev4: [55, 5.5], chev5: [45, 5], robe1: [170, 11], robe2: [90, 8], cape1: [130, 10], cape2: [75, 7], colA: [160, 12], colB: [160, 12], dosA: [200, 14], dosB: [200, 14] };
export class Habit {
  groupe: THREE.Group; private liens = new Map<THREE.Bone, Lien>(); private racine!: THREE.Bone; private y0 = 0; private ordre: THREE.Bone[] = []; /** Taille par rapport au squelette. */ k = 1; lueurs: THREE.MeshStandardMaterial[] = []; private mous = new Map<THREE.Bone, Souple>(); /** Temps écoulé depuis la dernière pose : c'est lui qui fait balancer les tissus. */ dt = 0;
  os = (n: string) => this.groupe.getObjectByName(n) as THREE.Bone;
  /** `pierre` : tout le corps est changé en statue, sauf les yeux. */
  constructor(quoi: 'brother' | 'soeur', pierre = false, /** Une matière à soi, par nom. */ habiller?: (n: string, c: THREE.Color) => THREE.MeshStandardMaterial | undefined) {
    const g = this.groupe = clone(quoi === 'brother' ? brother : petite) as THREE.Group; const faits = new Map<string, THREE.Material>();
    g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const s = m.material as THREE.MeshStandardMaterial, n = s.name; let k = faits.get(n);
      if (!k) { const c = '#' + s.color.getHexString(), d = DRAPS.find(([r]) => r.test(n)); if (/lueur/.test(n)) { const l = new THREE.MeshStandardMaterial({ color: '#1a0202', emissive: '#ff2412', emissiveIntensity: 2.2, roughness: 0.3 }); this.lueurs.push(l); k = l; } else if ((k = habiller?.(n, s.color))) { /* faite */ } else if (pierre) k = surface('pierre', '#86827a', { corps: true, e: 2.4, f: 1.1, deux: true }); else { const x = surface(d?.[1] ?? 'pierre', c, { corps: true, e: d?.[2] ?? 3, rugueux: d?.[3] ?? 0.8, f: 0.6, deux: s.side === THREE.DoubleSide, metal: d?.[1] === 'metal' ? 0.45 : 0, c: 0.6 }); x.color.multiplyScalar(1.7); k = x; } faits.set(n, k!); }
      m.material = k!; m.userData.nom = n; });
    g.updateMatrixWorld(true); const w = (n: string) => this.os(n).getWorldPosition(V()), droite = w('upperarm01_L').x < w('upperarm01_R').x ? ['L', 'R'] : ['R', 'L']; // l'indice 0 du squelette est à x négatif
    const lier = (n: string, j: Lien['j'], vers?: string, but = V(0, -1, 0)) => { const b = this.os(n); if (!b) return; const q0 = b.getWorldQuaternion(new THREE.Quaternion()), a = new THREE.Quaternion(); if (vers) a.setFromUnitVectors(w(vers).sub(w(n)).normalize(), but); this.liens.set(b, { b, j, c: a.multiply(q0) }); };
    this.racine = this.os('root') ?? this.os('spine05'); lier(this.racine.name, (p) => p.bassin); lier('spine03', (p) => p.torse); this.liens.get(this.os('spine03'))!.m = [(p) => p.bassin, 0.5]; lier('spine01', (p) => p.torse); lier('neck01', (p) => p.tete); this.liens.get(this.os('neck01'))!.m = [(p) => p.torse, 0.55]; lier('head', (p) => p.tete);
    droite.forEach((c, i) => { lier(`upperarm01_${c}`, (p) => p.epaules[i], `lowerarm01_${c}`); lier(`lowerarm01_${c}`, (p) => p.coudes[i], `wrist_${c}`); lier(`wrist_${c}`, (p) => p.mains[i], `finger3-1_${c}`); lier(`upperleg01_${c}`, (p) => p.hanches[i], `lowerleg01_${c}`); lier(`lowerleg01_${c}`, (p) => p.genoux[i], `foot_${c}`); lier(`foot_${c}`, (p) => p.pieds[i]); });
    this.y0 = this.racine.position.y; this.racine.traverse((o) => { if ((o as THREE.Bone).isBone) this.ordre.push(o as THREE.Bone); }); for (const b of this.ordre) { const r = MOU[b.name]; if (!r || pierre) continue; const e = b.children.find((o) => MOU[o.name]), h = w(b.name), v = e ? e.getWorldPosition(V()).sub(h) : h.clone().sub(b.parent!.getWorldPosition(V())); if (!e) v.y = -Math.abs(v.y); const L = Math.max(0.08, v.length()); this.mous.set(b, { b, q0: b.quaternion.clone(), d: v.normalize().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()), L, p: V(), v: V(), k: r[0], f: r[1], vu: false, h: V() }); }
    this.droite = `wrist_${droite[0]}`; this.gauche = `wrist_${droite[1]}`; this.apprendrePoings();
  }
  /** Une prise dans la main, orientée comme la main du squelette : 0 droite, 1 gauche. */
  prise(i: 0 | 1) { const b = this.os(i ? this.gauche : this.droite), g = new THREE.Group(); g.quaternion.copy(this.liens.get(b)!.c).invert(); b.add(g); return g; }
  /** Un point d'attache sur le corps, dans le repère du squelette au repos. */
  attache(n: string) { const b = this.os(n) ?? this.racine, l = this.liens.get(b), g = new THREE.Group(); if (l) g.quaternion.copy(l.c).invert(); b.add(g); return g; }
  readonly droite: string; readonly gauche: string;
  /** Ses doigts, ouverts puis fermés. */ private doigts: { b: THREE.Bone; o: THREE.Quaternion; f: THREE.Quaternion }[][] = [[], []];
  /** À faire au repos : on ferme chaque main une fois, et on retient les deux poses. */
  private apprendrePoings() { [this.droite, this.gauche].forEach((n, i) => { const c = n.slice(-1), s = c === 'R' ? 1 : -1, os = (q: string) => this.os(`${q}_${c}`), P = (q: string) => os(q).getWorldPosition(V()), a = P('finger3-1').sub(P('wrist')).normalize(), b = P('finger2-1').sub(P('finger5-1')); b.addScaledVector(a, -b.dot(a)).normalize(); const l = this.doigts[i]; for (let f = 5; f > 0; f--) for (let k = 3; k > 0; k--) { const x = os(`finger${f}-${k}`); if (x) l.push({ b: x, o: x.quaternion.clone(), f: x.quaternion.clone() }); } const t = (q: string, axe: THREE.Vector3, k: number) => { const o = os(q); if (!o) return; const w = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(w.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(axe, k)).multiply(w)); this.groupe.updateMatrixWorld(true); }; for (let f = 5; f > 1; f--) for (let k = 3; k > 0; k--) t(`finger${f}-${k}`, b, [1.35, 1.5, 0.9][k - 1] * s); for (let k = 3; k > 0; k--) t(`finger1-${k}`, a, -[0.7, 0.6, 0.5][k - 1] * s); t('finger1-1', b, 0.5 * s); for (const q of l) { q.f.copy(q.b.quaternion); q.b.quaternion.copy(q.o); } this.groupe.updateMatrixWorld(true); }); }
  /** 0 : main ouverte ; 1 : poing serré. */
  poing(i: 0 | 1, k: number) { for (const q of this.doigts[i]) q.b.quaternion.slerpQuaternions(q.o, q.f, k); }
  /** Il pose ses armes : on ne garde que ce qu'il porte sur lui. */
  desarmer() { this.groupe.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const g = m.geometry, I = g.index!, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, main = (v: number) => { for (let j = 0; j < 4; j++) if (sw.getComponent(v, j) > 0.5 && /^arme/.test(m.skeleton.bones[si.getComponent(v, j)].name)) return true; return false; }, ix: number[] = []; for (let i = 0; i < I.count; i += 3) if (!main(I.getX(i))) ix.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); if (ix.length < I.count) { m.geometry = g.clone(); m.geometry.setIndex(ix); } }); }
  /** Prend la pose du squelette `p`, à la place de `p`. */
  suivre(p: Personnage) {
    const g = this.groupe; p.groupe.updateWorldMatrix(true, true); p.groupe.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.scale.setScalar(this.k); g.updateMatrixWorld(true);
    const bp = p.bassin.position; this.racine.position.set(bp.x, this.y0 + (bp.y - 0.95), bp.z); const Q = new THREE.Quaternion(), P = new THREE.Quaternion();
    for (const b of this.ordre) { const l = this.liens.get(b); if (l) { l.j(p).getWorldQuaternion(Q); if (l.m) Q.slerp(l.m[0](p).getWorldQuaternion(P), l.m[1]); Q.multiply(l.c); b.parent!.getWorldQuaternion(P); b.quaternion.copy(P.invert().multiply(Q)); } const s = this.mous.get(b); if (s) this.pendre(s); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent!.matrixWorld, b.matrix); } this.dt = 0;
  }
  private t0 = V(); private t1 = V(); private t2 = V(); private t3 = V(); private r0 = new THREE.Quaternion(); private r1 = new THREE.Quaternion();
  private pendre(s: Souple) {
    const b = s.b, h = this.t0, r = this.t1, q = this.r0; b.quaternion.copy(s.q0); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent!.matrixWorld, b.matrix); h.setFromMatrixPosition(b.matrixWorld); b.parent!.getWorldQuaternion(q).multiply(s.q0); r.copy(s.d).applyQuaternion(q); const L = s.L * this.k; this.t2.copy(h).addScaledVector(r, L); if (!s.vu || s.p.distanceToSquared(this.t2) > 0.5) { s.vu = true; s.p.copy(this.t2); s.v.set(0, 0, 0); } else s.p.addScaledVector(this.t3.copy(h).sub(s.h), 0.8); s.h.copy(h);
    let t = Math.min(0.1, this.dt); while (t > 0.0001) { const e = Math.min(0.012, t); t -= e; s.v.x += ((this.t2.x - s.p.x) * s.k - s.v.x * s.f) * e; s.v.y += ((this.t2.y - s.p.y) * s.k - s.v.y * s.f - 1.2) * e; s.v.z += ((this.t2.z - s.p.z) * s.k - s.v.z * s.f) * e; s.p.addScaledVector(s.v, e); }
    const v = this.t2.copy(s.p).sub(h).normalize(), a = r.angleTo(v), m = 0.62; if (a > m) v.copy(r).applyAxisAngle(this.t0.copy(r).cross(v).normalize(), m); h.setFromMatrixPosition(b.matrixWorld); s.p.copy(h).addScaledVector(v, L); this.r1.setFromUnitVectors(r, v).multiply(q); b.parent!.getWorldQuaternion(q); b.quaternion.copy(q.invert().multiply(this.r1));
  }
}

// ------------------------------------------------------------------ ses mains, vues par ses yeux : celles du corps, figées dans une prise
/** Flexion des trois phalanges, du pouce au petit doigt, en radians ; puis écart du pouce. */
export type Prise = { d: [number, number, number][]; pouce?: [number, number, number] };
const FERMEE: Prise = { d: [[0.25, 0.35, 0.3], [0.42, 0.75, 0.35], [1.0, 1.5, 0.95], [1.05, 1.55, 1.0], [1.1, 1.55, 1.0]], pouce: [0.5, 0.25, 0] }, PINCEE: Prise = { d: [[0.2, 0.25, 0.3], [0.75, 0.6, 0.3], [0.85, 0.75, 0.4], [0.95, 0.85, 0.45], [1.0, 0.95, 0.5]], pouce: [0.35, 0.2, 0] }, POING: Prise = { d: [[0.35, 0.6, 0.6], [1.05, 1.5, 0.95], [1.1, 1.55, 1.0], [1.12, 1.55, 1.0], [1.15, 1.55, 1.0]], pouce: [0.7, 0.55, 0] };
export interface MainFP { g: THREE.Group; peaux: THREE.MeshStandardMaterial[]; draps: THREE.MeshStandardMaterial[] }
const PM = { gant: null as THREE.MeshStandardMaterial | null, drap: null as THREE.MeshStandardMaterial | null };
export function mainFP(cote: 'R' | 'L', prise: 'fermee' | 'pincee' | 'poing' = 'fermee'): MainFP {
  const m = clone(brother) as THREE.Group, q = prise === 'fermee' ? FERMEE : prise === 'poing' ? POING : PINCEE; m.updateMatrixWorld(true); const os = (n: string) => m.getObjectByName(`${n}_${cote}`) as THREE.Bone, P = (n: string) => os(n).getWorldPosition(V()), c = cote === 'R' ? 1 : -1;
  const poignet = P('wrist'), a = P('finger3-1').sub(poignet).normalize(), b = P('finger2-1').sub(P('finger5-1')); b.addScaledVector(a, -b.dot(a)).normalize(); const paume = V().crossVectors(b, a).multiplyScalar(c); // vers où se referment les doigts
  const tourner = (n: string, axe: THREE.Vector3, k: number) => { const o = os(n); if (!o || !k) return; const w = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(w.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(axe, k)).multiply(w)); m.updateMatrixWorld(true); };
  for (let f = 5; f > 1; f--) for (let k = 3; k > 0; k--) tourner(`finger${f}-${k}`, b, q.d[f - 1][k - 1] * c);
  { const p = q.pouce ?? [0, 0, 0]; for (let k = 3; k > 0; k--) tourner(`finger1-${k}`, a, -q.d[0][k - 1] * c * 0.6); tourner('finger1-1', paume, p[0] * c * 0.5); tourner('finger1-1', b, p[1] * c); }
  // du corps vers la main de l'arme : l'index en haut, la paume contre la crosse
  const A2 = V(0.08 * c, 0.1, -1).normalize(), B2 = V(0, 1, 0.12); B2.addScaledVector(A2, -B2.dot(A2)).normalize(); const base = (x: THREE.Vector3, y: THREE.Vector3) => new THREE.Matrix4().makeBasis(V().crossVectors(x, y), y, x), M = new THREE.Matrix4().makeTranslation(0.031 * c, -0.03, 0.089).multiply(base(A2, B2)).multiply(base(a, b).invert()).multiply(new THREE.Matrix4().makeTranslation(-poignet.x, -poignet.y, -poignet.z));
  const g = new THREE.Group(), v = V(), garde = new RegExp(`^(finger\\d-\\d|wrist|lowerarm01|upperarm01)_${cote}$`), gant = PM.gant ??= surface('pierre', '#2b2520', { corps: true, e: 9, rugueux: 0.55, f: 0.6 }), drap = PM.drap ??= surface('toile', '#23252a', { corps: true, e: 6, rugueux: 0.95, f: 0.8, deux: true });
  m.traverse((o) => {
    const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return; s.skeleton.update(); const G = s.geometry, p = G.attributes.position, I = G.index!, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, nom = (s.material as THREE.Material).name; if (/arme|lame|noyer|laiton/.test(nom)) return;
    const dedans = new Uint8Array(p.count); for (let i = 0; i < p.count; i++) { let k = 0; for (let j = 0; j < 4; j++) if (garde.test(s.skeleton.bones[si.getComponent(i, j)].name)) k += sw.getComponent(i, j); dedans[i] = k > 0.6 ? 1 : 0; }
    const ix: number[] = [], n = new Map<number, number>(), pos: number[] = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every((x) => dedans[x])) continue; for (const x of t) { let y = n.get(x); if (y === undefined) { y = n.size; n.set(x, y); v.fromBufferAttribute(p, x); s.applyBoneTransform(x, v); v.applyMatrix4(s.matrixWorld).applyMatrix4(M); pos.push(v.x, v.y, v.z); } ix.push(y); } }
    if (!ix.length) return; const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setIndex(ix); e.computeVertexNormals(); const f = new THREE.Mesh(e, /cuir|gomme/.test(nom) ? gant : drap); f.frustumCulled = false; f.receiveShadow = true; f.userData.nom = nom; g.add(f);
  });
  return { g, peaux: [gant], draps: [drap] };
}
