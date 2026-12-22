// L'arsenal : pour chaque arme, un modèle, des réglages, et ses animations écrites comme une partition.
import * as THREE from 'three';
import { matiere } from './retro';
import { volume } from './perso';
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

// ------------------------------------------------------------------ Atelier
const M = () => ({ acier: matiere('#56606c'), sombre: matiere('#2a2f37'), noir: matiere('#090b0d'), bois: matiere('#7a4a30'), boisClair: matiere('#93603c'), laiton: matiere('#b98f48'), rouge: matiere('#8e2622'), tole: matiere('#444c50'), bakelite: matiere('#3a2620'), olive: matiere('#4d5340') });
type Mat = THREE.Material;
class Atelier {
  g = new THREE.Group(); pieces: Record<string, THREE.Object3D> = {}; m = M(); private ou: THREE.Object3D = this.g;
  /** Les pièces suivantes appartiennent à ce morceau mobile, pivot en (x, y, z). */
  piece(nom: string, x = 0, y = 0, z = 0) { const p = new THREE.Group(), i = new THREE.Group(); p.position.set(x, y, z); p.add(i); this.g.add(p); this.pieces[nom] = i; this.ou = i; return this; }
  fixe() { this.ou = this.g; return this; }
  pose(geo: THREE.BufferGeometry, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); this.ou.add(o); return this; }
  boite(l: number, h: number, p: number, m: Mat, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { return this.pose(new THREE.BoxGeometry(l, h, p), m, x, y, z, rx, ry, rz); }
  /** Tube le long du canon, de z0 (arrière) à z1 (avant). */
  tube(r0: number, r1: number, z0: number, z1: number, m: Mat, y: number, x = 0, n = 9) { return this.pose(new THREE.CylinderGeometry(r1, r0, z0 - z1, n), m, x, y, (z0 + z1) / 2, -Math.PI / 2); }
  /** Profil étiré le long du canon : [z, demi-largeur, haut, bas]. */
  long(c: [number, number, number, number][], m: Mat, n = 8) { const g = volume(c.map(([z, w, h, b]) => [-z, w, -b, -h]), n), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), -p.getZ(i), -p.getY(i)); const a = g.attributes.position; for (let i = 0; i < a.count; i += 3) { const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1); a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z); } g.computeVertexNormals(); return this.pose(g, m, 0, 0, 0); }
  cartouche(m: Mat, balle: Mat, x: number, y: number, z: number, l = 0.045, r = 0.0052, dir = -1) { this.pose(new THREE.CylinderGeometry(r * 0.92, r, l * 0.68, 6), m, x, y, z, (Math.PI / 2) * dir); return this.pose(new THREE.ConeGeometry(r * 0.62, l * 0.42, 6), balle, x, y, z + dir * l * 0.52, (Math.PI / 2) * dir); }
  fini(b: P3, e: P3): Modele { const bouche = new THREE.Object3D(), ejection = new THREE.Object3D(); bouche.position.set(...b); ejection.position.set(...e); this.g.add(bouche, ejection); this.g.traverse((o) => { o.frustumCulled = false; }); return { groupe: this.g, pieces: this.pieces, bouche, ejection }; }
}

/** L'arme seule, réutilisée dans la main du héros pendant les scènes. */
function c96(): Modele {
  const g = new THREE.Group(), acier = matiere('#4a5260'), sombre = matiere('#2b303a'), bois = matiere('#6b4030'), laiton = matiere('#b08a48');
  const a = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; p.add(o); return o; };
  const boite = (l: number, h: number, p: number) => new THREE.BoxGeometry(l, h, p);
  // canon conique, collerette, guidon
  a(g, new THREE.CylinderGeometry(0.0062, 0.0092, 0.145, 8), acier, 0, 0.074, -0.178, -Math.PI / 2);
  a(g, new THREE.CylinderGeometry(0.0115, 0.0115, 0.014, 8), sombre, 0, 0.074, -0.108, Math.PI / 2);
  a(g, new THREE.CylinderGeometry(0.0036, 0.0036, 0.004, 6), matiere('#050608'), 0, 0.074, -0.251, Math.PI / 2);
  a(g, volume([[0, 0.0016, 0.006, -0.006], [0.0125, 0.001, -0.001, -0.005]], 4), sombre, 0, 0.08, -0.241);
  // extension du canon, hausse à curseur
  a(g, boite(0.0215, 0.027, 0.125), acier, 0, 0.073, -0.04); a(g, boite(0.0235, 0.006, 0.09), sombre, 0, 0.066, -0.03);
  a(g, boite(0.012, 0.005, 0.05), sombre, 0, 0.0885, -0.066, 0.05);
  for (const s of [-1, 1]) a(g, boite(0.0045, 0.0065, 0.004), sombre, s * 0.0042, 0.0945, -0.044);
  // carcasse, panneaux creusés, boîtier-chargeur
  a(g, boite(0.024, 0.032, 0.125), acier, 0, 0.044, -0.022); for (const s of [-1, 1]) a(g, boite(0.002, 0.016, 0.06), sombre, s * 0.0122, 0.046, -0.012);
  a(g, boite(0.0235, 0.06, 0.05), acier, 0, 0.012, -0.071); a(g, boite(0.0255, 0.006, 0.053), sombre, 0, -0.019, -0.071);
  for (const s of [-1, 1]) a(g, boite(0.002, 0.034, 0.034), sombre, s * 0.0121, 0.013, -0.071);
  // pontet et détente
  const pontet = a(g, new THREE.TorusGeometry(0.0155, 0.0022, 5, 10, Math.PI * 1.25), sombre, 0, 0.018, -0.029); pontet.rotation.set(0, Math.PI / 2, -2.2, 'YXZ');
  const detente = a(g, boite(0.004, 0.018, 0.005), sombre, 0, 0.019, -0.026, -0.25);
  // crosse ronde, rainurée, qui s'élargit vers le bas
  const crosse = new THREE.Group(); crosse.position.set(0, 0.032, 0.022); crosse.rotation.x = -0.2; g.add(crosse);
  a(crosse, volume([[0.004, 0.011, 0.016, -0.017], [-0.03, 0.0125, 0.0165, -0.0165], [-0.075, 0.0155, 0.02, -0.02], [-0.098, 0.0165, 0.022, -0.022], [-0.106, 0.012, 0.016, -0.016]], 8), bois, 0, 0, 0);
  for (let i = 0; i < 7; i++) { const y = -0.022 - i * 0.0105, k = 0.0128 + i * 0.00048; a(crosse, volume([[y, k, 0.0172 + i * 0.0006, -0.0172 - i * 0.0006], [y - 0.0025, k, 0.0172 + i * 0.0006, -0.0172 - i * 0.0006]], 8), sombre, 0, 0, 0); }
  a(crosse, new THREE.TorusGeometry(0.008, 0.0016, 4, 9), acier, 0, -0.112, 0.012);
  // culasse et chien annulaire
  const culasse = new THREE.Group(); g.add(culasse);
  a(culasse, boite(0.0135, 0.0145, 0.062), sombre, 0, 0.0755, 0.046); for (const s of [-1, 1]) a(culasse, boite(0.007, 0.011, 0.009), acier, s * 0.0095, 0.0755, 0.072);
  const chien = new THREE.Group(); chien.position.set(0, 0.052, 0.057); g.add(chien);
  const an = a(chien, new THREE.TorusGeometry(0.0078, 0.0028, 5, 10), sombre, 0, 0.022, 0.017); an.rotation.y = Math.PI / 2; a(chien, boite(0.006, 0.02, 0.008), sombre, 0, 0.008, 0.008, 0.6);
  // lame-chargeur de dix cartouches
  const lame = new THREE.Group(); g.add(lame); lame.visible = false;
  a(lame, boite(0.003, 0.088, 0.013), acier, 0, 0.15, -0.018); for (let i = 0; i < 10; i++) a(lame, new THREE.CylinderGeometry(0.0022, 0.0042, 0.034, 6), laiton, 0, 0.11 + i * 0.0088, -0.042, -Math.PI / 2);
  const bouche = new THREE.Object3D(); bouche.position.set(0, 0.074, -0.27); g.add(bouche);
  g.traverse((o) => { o.frustumCulled = false; });
  const ejection = new THREE.Object3D(); ejection.position.set(0.012, 0.09, 0.02); g.add(ejection);
  return { groupe: g, pieces: { culasse, chien, detente, lame }, bouche, ejection };
}

/** StG 44 : tôle emboutie, chargeur courbe, tube de gaz au-dessus du canon. */
function stg44() {
  const a = new Atelier(), { acier, sombre, noir, bois, tole } = a.m;
  a.tube(0.009, 0.0085, -0.2, -0.47, acier, 0.062).tube(0.0115, 0.0115, -0.47, -0.5, sombre, 0.062).tube(0.0045, 0.0045, -0.499, -0.502, noir, 0.062);
  a.tube(0.0105, 0.0105, -0.16, -0.36, tole, 0.093).tube(0.0125, 0.0125, -0.36, -0.385, sombre, 0.093).boite(0.014, 0.036, 0.022, sombre, 0, 0.078, -0.372);
  a.long([[-0.05, 0.021, 0.107, 0.035], [-0.17, 0.021, 0.107, 0.035]], tole, 10).long([[0.09, 0.02, 0.105, 0.032], [-0.05, 0.022, 0.108, 0.03]], tole, 10);
  for (const s of [-1, 1]) a.boite(0.003, 0.008, 0.2, acier, s * 0.0215, 0.072, -0.03).boite(0.003, 0.02, 0.05, sombre, s * 0.0218, 0.05, 0.02);
  a.long([[-0.17, 0.0225, 0.082, 0.036], [-0.26, 0.0235, 0.08, 0.036], [-0.335, 0.0205, 0.078, 0.042]], tole, 10); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) a.boite(0.002, 0.007, 0.02, noir, s * 0.0232, 0.066, -0.19 - i * 0.028);
  // organes de visée
  a.boite(0.006, 0.04, 0.012, sombre, 0, 0.115, -0.44, 0.35).boite(0.018, 0.018, 0.012, sombre, 0, 0.072, -0.44).pose(new THREE.TorusGeometry(0.0115, 0.0018, 5, 12), sombre, 0, 0.138, -0.447).boite(0.0016, 0.014, 0.003, noir, 0, 0.133, -0.447);
  a.boite(0.018, 0.012, 0.045, sombre, 0, 0.113, -0.075).boite(0.006, 0.013, 0.004, sombre, -0.006, 0.127, -0.06).boite(0.006, 0.013, 0.004, sombre, 0.006, 0.127, -0.06);
  // poignée, pontet, crosse
  a.pose(volume([[0.012, 0.0135, 0.024, -0.018], [-0.05, 0.0135, 0.02, -0.02], [-0.095, 0.015, 0.024, -0.02]], 8), bois, 0, 0.026, 0.02, -0.22).pose(new THREE.TorusGeometry(0.021, 0.0024, 4, 10, Math.PI), sombre, 0, 0.03, -0.034, Math.PI, Math.PI / 2, 0).boite(0.004, 0.02, 0.005, sombre, 0, 0.02, -0.03, -0.25);
  a.long([[0.32, 0.016, 0.092, -0.035], [0.3, 0.018, 0.094, -0.03], [0.2, 0.016, 0.094, 0.02], [0.09, 0.018, 0.1, 0.036]], bois, 9).boite(0.034, 0.125, 0.008, sombre, 0, 0.03, 0.322);
  a.boite(0.03, 0.05, 0.062, tole, 0, 0.022, -0.105);
  a.piece('chargeur', 0, 0.02, -0.105); for (let i = 0; i < 7; i++) { const t = i * 0.075; a.boite(0.0205, 0.036, 0.05, i % 2 ? tole : sombre, 0, -0.015 - i * 0.031, -i * i * 0.0021, t); } a.boite(0.025, 0.008, 0.056, sombre, 0, -0.216, -0.092, 0.5);
  a.piece('culasse', -0.021, 0.078, 0.0).tube(0.0055, 0.0055, 0.006, -0.006, acier, 0).pose(new THREE.CylinderGeometry(0.0055, 0.0045, 0.026, 6), acier, -0.013, 0, 0, 0, 0, Math.PI / 2).boite(0.002, 0.022, 0.055, noir, 0.0425, -0.002, -0.02);
  return a.fini([0, 0.062, -0.52], [0.026, 0.078, -0.02]);
}

/** Winchester 1897 « trench gun » : chien apparent, pompe cannelée, manchon perforé. */
function pompe() {
  const a = new Atelier(), { acier, sombre, noir, bois, laiton, rouge } = a.m;
  a.tube(0.0125, 0.0115, -0.12, -0.56, acier, 0.066, 0, 10).tube(0.0082, 0.0082, -0.559, -0.562, noir, 0.066).tube(0.0118, 0.0118, -0.12, -0.5, sombre, 0.037, 0, 10).tube(0.013, 0.013, -0.5, -0.515, acier, 0.037);
  // manchon
  for (let i = 0; i < 13; i++) a.pose(new THREE.TorusGeometry(0.0185, 0.0022, 4, 9, Math.PI * 1.15), acier, 0, 0.066, -0.2 - i * 0.025, 0, 0, -0.24); for (const u of [-0.1, 0.55, 1.2, 1.9, 2.55, 3.2]) a.boite(0.0035, 0.0022, 0.31, acier, Math.cos(u) * 0.0187, 0.066 + Math.sin(u) * 0.0187, -0.35, 0, 0, u);
  a.boite(0.024, 0.052, 0.03, sombre, 0, 0.05, -0.53).boite(0.01, 0.014, 0.05, sombre, 0, 0.018, -0.52).pose(new THREE.SphereGeometry(0.003, 6, 5), laiton, 0, 0.0925, -0.545);
  // carcasse à dos rond
  a.long([[0.075, 0.0165, 0.058, 0.022], [0.05, 0.0175, 0.086, 0.016], [0.0, 0.0175, 0.09, 0.014], [-0.12, 0.0175, 0.088, 0.016]], sombre, 9).boite(0.002, 0.024, 0.07, noir, 0.0172, 0.062, -0.055).boite(0.004, 0.004, 0.004, acier, 0, 0.0915, -0.02);
  a.pose(new THREE.TorusGeometry(0.02, 0.0024, 4, 10, Math.PI), sombre, 0, 0.018, -0.006, Math.PI, Math.PI / 2, 0).boite(0.004, 0.02, 0.005, acier, 0, 0.008, -0.002, -0.2);
  a.long([[0.38, 0.021, 0.026, -0.108], [0.36, 0.022, 0.028, -0.104], [0.24, 0.0195, 0.03, -0.056], [0.13, 0.0165, 0.036, -0.012], [0.07, 0.0165, 0.056, 0.02]], bois, 9).boite(0.044, 0.138, 0.012, noir, 0, -0.041, 0.386);
  a.piece('chien', 0, 0.066, 0.074).boite(0.007, 0.024, 0.008, acier, 0, 0.012, 0.004, 0.35).boite(0.011, 0.005, 0.012, acier, 0, 0.023, 0.012, 0.5);
  a.piece('culasse', 0, 0.07, 0.03).boite(0.018, 0.018, 0.07, acier, 0, 0, 0);
  a.piece('pompe', 0, 0.037, -0.265).tube(0.0225, 0.0225, 0.075, -0.075, bois, 0, 0, 11); for (let i = 0; i < 8; i++) a.tube(0.0238, 0.0238, 0.062 - i * 0.0165, 0.055 - i * 0.0165, sombre, 0, 0, 11); a.boite(0.005, 0.01, 0.12, acier, -0.017, 0, 0.12);
  a.piece('cartouche', 0, 0, 0).pose(new THREE.CylinderGeometry(0.0098, 0.0098, 0.046, 9), rouge, 0, 0, -0.008, Math.PI / 2).pose(new THREE.CylinderGeometry(0.0104, 0.0104, 0.017, 9), laiton, 0, 0, 0.022, Math.PI / 2);
  return a.fini([0, 0.066, -0.58], [0.02, 0.066, -0.05]);
}

/** Mosin-Nagant 91/30, lunette PU, levier coudé. */
function mosin() {
  const a = new Atelier(), { acier, sombre, noir, boisClair, laiton } = a.m;
  a.tube(0.0115, 0.0085, -0.1, -0.78, acier, 0.062, 0, 9).tube(0.0042, 0.0042, -0.779, -0.782, noir, 0.062).tube(0.015, 0.015, 0.03, -0.12, sombre, 0.062, 0, 10);
  a.long([[-0.12, 0.0205, 0.078, 0.024], [-0.3, 0.0185, 0.079, 0.026], [-0.66, 0.0155, 0.075, 0.034], [-0.69, 0.0145, 0.073, 0.037]], boisClair, 9).long([[0.09, 0.018, 0.05, 0.004], [-0.12, 0.021, 0.055, 0.01]], boisClair, 9);
  a.long([[0.41, 0.021, 0.03, -0.1], [0.39, 0.022, 0.032, -0.096], [0.25, 0.0195, 0.032, -0.05], [0.13, 0.0165, 0.034, -0.014], [0.07, 0.017, 0.05, 0.004]], boisClair, 9).boite(0.043, 0.134, 0.01, sombre, 0, -0.035, 0.414);
  for (const z of [-0.34, -0.62]) a.long([[z + 0.012, 0.0205, 0.081, 0.024], [z - 0.012, 0.02, 0.081, 0.025]], sombre, 9); a.pose(new THREE.TorusGeometry(0.0075, 0.0016, 4, 9), sombre, 0, 0.091, -0.755).boite(0.004, 0.012, 0.008, sombre, 0, 0.076, -0.755);
  a.boite(0.018, 0.042, 0.07, sombre, 0, -0.012, -0.055, 0.12).pose(new THREE.TorusGeometry(0.02, 0.0024, 4, 10, Math.PI), sombre, 0, 0.006, -0.002, Math.PI, Math.PI / 2, 0).boite(0.004, 0.02, 0.004, acier, 0, -0.003, 0.002, -0.2);
  // lunette PU sur son montage latéral
  a.tube(0.0125, 0.0125, 0.05, -0.1, sombre, 0.122, 0, 10).tube(0.0155, 0.0125, 0.07, 0.045, sombre, 0.122, 0, 10).tube(0.0125, 0.0165, -0.09, -0.118, sombre, 0.122, 0, 10).pose(new THREE.CircleGeometry(0.0125, 10), matiere('#1b4a50', { emissive: '#0f3a40' }), 0, 0.122, 0.0705);
  a.tube(0.0075, 0.0075, 0.0, -0.014, acier, 0.139).pose(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 8), acier, 0, 0.138, -0.02).pose(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 8), acier, -0.016, 0.122, -0.02, 0, 0, Math.PI / 2).boite(0.007, 0.065, 0.06, sombre, -0.018, 0.088, -0.022); for (const z of [0.015, -0.062]) a.tube(0.0155, 0.0155, z, z - 0.012, acier, 0.122, 0, 10);
  // culasse : le corps coulisse, le levier tourne
  a.piece('culasse', 0, 0.062, 0.045).tube(0.0092, 0.0092, 0.035, -0.07, acier, 0).tube(0.0115, 0.0115, 0.058, 0.034, sombre, 0).pose(new THREE.CylinderGeometry(0.0042, 0.005, 0.05, 6), acier, 0.03, -0.012, -0.004, 0, 0, -1.95).pose(new THREE.SphereGeometry(0.0095, 7, 6), acier, 0.055, -0.024, -0.004);
  a.piece('lame', 0, 0.083, -0.03).boite(0.011, 0.066, 0.004, acier, 0, 0.028, 0.024); for (let i = 0; i < 5; i++) a.cartouche(laiton, acier, 0, 0.004 + i * 0.012, 0, 0.062, 0.0056);
  return a.fini([0, 0.062, -0.8], [0.02, 0.07, 0.0]);
}

/** MG 42 : manchon carré ajouré, capot basculant, bande de cartouches. */
function mg42() {
  const a = new Atelier(), { acier, sombre, noir, laiton, tole, bakelite } = a.m;
  a.boite(0.044, 0.062, 0.3, tole, 0, 0.06, -0.03).boite(0.048, 0.02, 0.24, sombre, 0, 0.036, -0.03).tube(0.0085, 0.0085, -0.18, -0.66, acier, 0.066);
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a.boite(0.007, 0.007, 0.46, tole, x * 0.0205, 0.066 + y * 0.0215, -0.41);
  for (let i = 0; i < 8; i++) { const z = -0.19 - i * 0.0635; for (const s of [-1, 1]) a.boite(0.0045, 0.045, 0.014, tole, s * 0.0215, 0.066, z).boite(0.044, 0.0045, 0.014, tole, 0, 0.066 + s * 0.0225, z); }
  a.tube(0.018, 0.018, -0.64, -0.67, sombre, 0.066, 0, 8).tube(0.0115, 0.022, -0.67, -0.72, sombre, 0.066, 0, 9).tube(0.012, 0.012, -0.7205, -0.722, noir, 0.066);
  a.boite(0.006, 0.026, 0.006, sombre, 0, 0.1, -0.6).boite(0.022, 0.006, 0.05, sombre, 0, 0.094, -0.215).boite(0.007, 0.016, 0.004, sombre, -0.006, 0.105, -0.2).boite(0.007, 0.016, 0.004, sombre, 0.006, 0.105, -0.2);
  a.pose(volume([[0.0, 0.0125, 0.022, -0.02], [-0.05, 0.0135, 0.02, -0.022], [-0.105, 0.0145, 0.022, -0.024]], 8), bakelite, 0, 0.026, 0.02, -0.25).pose(new THREE.TorusGeometry(0.022, 0.0026, 4, 10, Math.PI), sombre, 0, 0.026, -0.03, Math.PI, Math.PI / 2, 0).boite(0.005, 0.024, 0.006, acier, 0, 0.016, -0.026, -0.2);
  a.long([[0.36, 0.019, 0.105, -0.04], [0.34, 0.02, 0.106, -0.035], [0.25, 0.017, 0.092, 0.012], [0.16, 0.016, 0.086, 0.03], [0.12, 0.02, 0.09, 0.03]], bakelite, 9);
  for (const s of [-1, 1]) a.pose(new THREE.CylinderGeometry(0.005, 0.0045, 0.24, 5), sombre, s * 0.016, 0.03, -0.5, Math.PI / 2 - 0.05, 0, s * 0.04).boite(0.02, 0.006, 0.026, sombre, s * 0.021, 0.034, -0.385);
  a.piece('culasse', 0.028, 0.05, -0.1).boite(0.012, 0.014, 0.03, acier, 0, 0, 0).pose(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), acier, 0.018, 0, 0.004, 0, 0, Math.PI / 2);
  a.piece('capot', 0, 0.092, -0.165).boite(0.05, 0.02, 0.2, tole, 0, 0.007, 0.1).boite(0.03, 0.008, 0.13, sombre, 0, 0.02, 0.09).boite(0.02, 0.012, 0.014, acier, 0, 0.013, 0.202);
  a.piece('bande', -0.024, 0.078, -0.095); for (let i = 0; i < 20; i++) { const u = i / 19, x = -0.012 - Math.sin(Math.min(1, u * 2.2) * 1.45) * 0.055, y = 0.006 - Math.max(0, u - 0.08) ** 1.15 * 0.34; a.cartouche(laiton, acier, x, y, Math.sin(u * 7) * 0.004, 0.058, 0.0058); a.boite(0.013, 0.013, 0.012, sombre, x, y, 0.014); }
  a.piece('tambour', -0.075, 0.03, -0.09).pose(new THREE.CylinderGeometry(0.056, 0.056, 0.075, 14), a.m.olive, 0, 0, 0, Math.PI / 2).pose(new THREE.TorusGeometry(0.036, 0.004, 4, 14), sombre, 0, 0, 0.039);
  a.piece('canon', 0.005, 0.066, -0.3).tube(0.0092, 0.0092, 0.12, -0.36, matiere('#6d4038', { emissive: '#5a1c08' }), 0);
  a.pieces.tambour.visible = a.pieces.canon.visible = false;
  return a.fini([0, 0.066, -0.75], [0, 0.02, -0.09]);
}

/** Lance-flammes : tube, allumeur, flexible qui part vers le dos. */
function flammes() {
  const a = new Atelier(), { acier, sombre, noir, tole, olive, laiton } = a.m, veille = new THREE.MeshBasicMaterial({ color: '#ffb25a', fog: false });
  a.tube(0.0165, 0.0165, 0.12, -0.44, olive, 0.056, 0, 10).tube(0.021, 0.021, -0.42, -0.47, sombre, 0.056, 0, 10).tube(0.013, 0.025, -0.47, -0.535, sombre, 0.056, 0, 11).tube(0.016, 0.016, -0.5352, -0.537, noir, 0.056, 0, 11);
  a.tube(0.0055, 0.0055, 0.02, -0.5, tole, 0.03, 0.012, 6).tube(0.0075, 0.0075, -0.5, -0.545, sombre, 0.031, 0.012, 6); for (let i = 0; i < 6; i++) a.tube(0.0205, 0.0205, -0.31 - i * 0.017, -0.316 - i * 0.017, acier, 0.056, 0, 10);
  a.pose(volume([[0.01, 0.0135, 0.02, -0.02], [-0.095, 0.0145, 0.021, -0.022]], 8), sombre, 0, 0.034, 0.02, -0.2).boite(0.006, 0.05, 0.01, acier, 0, 0.018, -0.024, -0.3).pose(volume([[0, 0.0135, 0.0135, -0.0135], [-0.09, 0.015, 0.015, -0.015]], 8), sombre, 0, 0.036, -0.23);
  a.tube(0.014, 0.014, 0.2, 0.12, tole, 0.056, 0, 9).pose(new THREE.TorusGeometry(0.11, 0.0115, 6, 16, 1.9), noir, 0, -0.054, 0.2, 0, Math.PI / 2, 0);
  a.piece('vanne', 0, 0.082, 0.05).pose(new THREE.TorusGeometry(0.02, 0.0032, 5, 12), laiton, 0, 0, 0, Math.PI / 2).boite(0.036, 0.003, 0.004, laiton, 0, 0, 0).boite(0.004, 0.003, 0.036, laiton, 0, 0, 0);
  a.piece('bonbonne', -0.04, 0.045, -0.06).tube(0.0235, 0.0235, 0.085, -0.085, matiere('#7a2a22'), 0, 0, 11).pose(new THREE.SphereGeometry(0.0235, 10, 6), matiere('#7a2a22'), 0, 0, -0.085).tube(0.009, 0.009, 0.11, 0.085, laiton, 0);
  a.piece('veilleuse', 0.012, 0.031, -0.552).pose(new THREE.OctahedronGeometry(0.0085, 0), veille, 0, 0.003, 0);
  return a.fini([0, 0.056, -0.56], [0, 0, 0]);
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
