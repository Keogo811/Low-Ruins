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
type Proche = 'garde' | 'marche' | 'leve' | 'agenouille' | 'tend' | 'recule' | 'mange' | 'tourne' | 'prie' | 'debout' | 'elle_mange' | 'elle_tourne' | 'elle_prie' | 'elle_cache' | 'elle';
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
type Lien = { b: THREE.Bone; j: (p: Personnage) => THREE.Object3D; c: THREE.Quaternion };
export class Habit {
  groupe: THREE.Group; private liens = new Map<THREE.Bone, Lien>(); private racine!: THREE.Bone; private y0 = 0; private ordre: THREE.Bone[] = []; /** Taille par rapport au squelette. */ k = 1; lueurs: THREE.MeshStandardMaterial[] = [];
  os = (n: string) => this.groupe.getObjectByName(n) as THREE.Bone;
  /** `pierre` : tout le corps est changé en statue, sauf les yeux. */
  constructor(quoi: 'brother' | 'soeur', pierre = false) {
    const g = this.groupe = clone(quoi === 'brother' ? brother : petite) as THREE.Group; const faits = new Map<string, THREE.Material>();
    g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const s = m.material as THREE.MeshStandardMaterial, n = s.name; let k = faits.get(n);
      if (!k) { const c = '#' + s.color.getHexString(), d = DRAPS.find(([r]) => r.test(n)); if (/lueur/.test(n)) { const l = new THREE.MeshStandardMaterial({ color: '#1a0202', emissive: '#ff2412', emissiveIntensity: 2.2, roughness: 0.3 }); this.lueurs.push(l); k = l; } else if (pierre) k = surface('pierre', '#86827a', { corps: true, e: 2.4, f: 1.1, deux: true }); else { const x = surface(d?.[1] ?? 'pierre', c, { corps: true, e: d?.[2] ?? 3, rugueux: d?.[3] ?? 0.8, f: 0.6, deux: s.side === THREE.DoubleSide, metal: d?.[1] === 'metal' ? 0.45 : 0, c: 0.6 }); x.color.multiplyScalar(1.7); k = x; } faits.set(n, k); }
      m.material = k; });
    g.updateMatrixWorld(true); const w = (n: string) => this.os(n).getWorldPosition(V()), droite = w('upperarm01_L').x < w('upperarm01_R').x ? ['L', 'R'] : ['R', 'L']; // l'indice 0 du squelette est à x négatif
    const lier = (n: string, j: Lien['j'], vers?: string, but = V(0, -1, 0)) => { const b = this.os(n); if (!b) return; const q0 = b.getWorldQuaternion(new THREE.Quaternion()), a = new THREE.Quaternion(); if (vers) a.setFromUnitVectors(w(vers).sub(w(n)).normalize(), but); this.liens.set(b, { b, j, c: a.multiply(q0) }); };
    this.racine = this.os('root') ?? this.os('spine05'); lier(this.racine.name, (p) => p.bassin); lier('spine03', (p) => p.torse); lier('spine01', (p) => p.torse); lier('head', (p) => p.tete);
    droite.forEach((c, i) => { lier(`upperarm01_${c}`, (p) => p.epaules[i], `lowerarm01_${c}`); lier(`lowerarm01_${c}`, (p) => p.coudes[i], `wrist_${c}`); lier(`wrist_${c}`, (p) => p.mains[i], `finger3-1_${c}`); lier(`upperleg01_${c}`, (p) => p.hanches[i], `lowerleg01_${c}`); lier(`lowerleg01_${c}`, (p) => p.genoux[i], `foot_${c}`); lier(`foot_${c}`, (p) => p.pieds[i]); });
    this.y0 = this.racine.position.y; this.racine.traverse((o) => { if ((o as THREE.Bone).isBone) this.ordre.push(o as THREE.Bone); }); this.droite = `wrist_${droite[0]}`; this.gauche = `wrist_${droite[1]}`;
  }
  /** Une prise dans la main, orientée comme la main du squelette : 0 droite, 1 gauche. */
  prise(i: 0 | 1) { const b = this.os(i ? this.gauche : this.droite), g = new THREE.Group(); g.quaternion.copy(this.liens.get(b)!.c).invert(); b.add(g); return g; }
  readonly droite: string; readonly gauche: string;
  /** Prend la pose du squelette `p`, à la place de `p`. */
  suivre(p: Personnage) {
    const g = this.groupe; p.groupe.updateWorldMatrix(true, true); p.groupe.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.scale.setScalar(this.k); g.updateMatrixWorld(true);
    const bp = p.bassin.position; this.racine.position.set(bp.x, this.y0 + (bp.y - 0.95), bp.z); const Q = new THREE.Quaternion(), P = new THREE.Quaternion();
    for (const b of this.ordre) { const l = this.liens.get(b); if (l) { l.j(p).getWorldQuaternion(Q).multiply(l.c); b.parent!.getWorldQuaternion(P); b.quaternion.copy(P.invert().multiply(Q)); } b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent!.matrixWorld, b.matrix); }
  }
}
