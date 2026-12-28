// La vue à la première personne : elle joue les partitions de l'arsenal,
// encaisse le recul, et porte les mains du soldat.
import * as THREE from 'three';
import { sculpterMain } from './sculpture';
import { matiere } from './retro';
import { volume } from './perso';
import { ARSENAL, type Cle, type Fiche, type Modele, type NomArme, type Partition } from './arsenal';

const lerp = THREE.MathUtils.lerp;
/** Valeur d'une piste à l'instant k, avec départs et arrivées en douceur. */
function lire(l: Cle[] | undefined, k: number, o: number[]) {
  if (!l?.length) return false; let i = 0; while (i < l.length - 1 && l[i + 1][0] <= k) i++;
  const a = l[i], b = l[Math.min(i + 1, l.length - 1)], d = b[0] - a[0], u = d > 0 ? Math.min(1, Math.max(0, (k - a[0]) / d)) : 0, e = u * u * (3 - 2 * u);
  for (let j = 0; j < 6; j++) { const x = a[j + 1] ?? 0, y = b[j + 1] ?? 0; o[j] = x + (y - x) * e; } return true;
}
interface Instance { f: Fiche; m: Modele; repos: Record<string, [THREE.Vector3, THREE.Euler, boolean]>; droite: THREE.Group; balles: number; enraye: boolean; chaleur: number }
type Genre = 'sortie' | 'recharge' | 'enraye' | 'apres' | 'inspecte' | 'manie' | 'coup';
const PIERRE = new THREE.Color('#c3c1b8');
export type Resultat = 'feu' | 'vide' | 'enraye' | null;

export class Arme {
  groupe = new THREE.Group(); visee = 0; miroir = 0;
  /** L'arme en main. */ nom: NomArme = 'c96';
  bouche = new THREE.Object3D(); ejection = new THREE.Object3D();
  surBruit: (n: string) => void = () => {}; surEjection: () => void = () => {};
  /** 0 à 1 : l'arme s'écarte pour laisser place à un coup. */ ecart = 0;
  /** Mains vides : rien à tirer, rien à montrer. */ desarmee = false;
  /** Balles dans les poches. Sans réserve, elles ne manquent jamais. */ reserve: Partial<Record<NomArme, number>> | null = null;
  /** Des doigts raides : 1 = normal, plus = plus lent. */ raideur = 1;
  private gant = matiere('#1f2327'); private drap = matiere('#23272b'); private plaque = matiere('#343a40');
  /** De 0 à 1 : la chair des mains devient pierre. */
  petrifier(k: number) { const c = (m: THREE.MeshLambertMaterial, a: string, f: number) => m.color.set(a).lerp(PIERRE, Math.min(1, f)); c(this.gant, '#1f2327', k * 1.7); c(this.plaque, '#343a40', k * 1.7); c(this.drap, '#23272b', (k - 0.45) * 1.9 > 0 ? (k - 0.45) * 1.9 : 0); const n = this.neuves; if (n) [...n.peaux, ...n.draps].forEach((m, i) => m.color.copy(n.teintes[i]).lerp(PIERRE, Math.min(1, i < n.peaux.length ? k * 1.7 : Math.max(0, (k - 0.45) * 1.9)))); }
  /** Les mains du nouveau corps (acte refait). Sans elles, on garde les anciennes. */ private neuves: { droite: THREE.Group; gauche: THREE.Group; miroir: THREE.Group; peaux: THREE.MeshStandardMaterial[]; draps: THREE.MeshStandardMaterial[]; teintes: THREE.Color[] } | null = null; private neuf = false;
  gantee(m: { droite: THREE.Group; gauche: THREE.Group; miroir: THREE.Group; peaux: THREE.MeshStandardMaterial[]; draps: THREE.MeshStandardMaterial[] } | null) {
    if (m && !this.neuves) { this.neuves = { ...m, teintes: [...m.peaux, ...m.draps].map((x) => x.color.clone()) }; this.gauche.add(m.gauche); this.mainMiroir.children[2].add(m.miroir); } this.neuf = !!m; const montrer = (o: THREE.Object3D, n?: THREE.Object3D) => { const x = o as THREE.Mesh; if (x.isMesh) x.layers.set(this.neuf ? 31 : 0); for (const c of o.children) if (c === n) c.visible = this.neuf; else c.visible = !this.neuf; };
    montrer(this.gauche, this.neuves?.gauche); montrer(this.mainMiroir.children[2], this.neuves?.miroir); for (const i of this.stock.values()) this.ganter(i);
  }
  private ganter(i: Instance) { if (i.f.droite) return; if (this.neuf && this.neuves) i.droite.add(this.neuves.droite); for (const c of i.droite.children) c.visible = (c === this.neuves?.droite) === this.neuf; }
  readonly glace: THREE.Mesh;
  private stock = new Map<NomArme, Instance>(); private i!: Instance;
  private porte = new THREE.Group(); private gauche: THREE.Mesh; private mainMiroir = new THREE.Group(); private main = sculpterMain();
  private jeu?: { g: Genre; p: Partition; t: number; s: number; c: number; e: number; fait: boolean }; private dernier = new Map<string, Partition>();
  private cadence = 0; private repos = 0; private va = 0; private suite: NomArme | null = null; private rangement = 0;
  private z = 0; private vz = 0; private rx = 0; private vrx = 0; private rz = 0; private vrz = 0; private y = 0; private vy = 0;
  private retardX = 0; private retardY = 0; private cour = 0; private baisse = 1;
  /** Accroché à la caméra, jamais caché : le nombre de lampes du monde ne doit pas changer, sinon tout se recompile. */ readonly eclair = new THREE.PointLight('#ffc676', 0, 34, 1.25); /** Une scène l'emprunte pour éclairer les visages. */ eclairer(p: THREE.Vector3 | null, i = 0, c = '#ffc676') { const e = this.eclair; e.color.set(c); e.intensity = i; if (p && e.parent) { e.parent.updateWorldMatrix(true, false); e.parent.worldToLocal(e.position.copy(p)); } } private flammes: THREE.Mesh[] = []; private fl = new THREE.Group();
  private tmp = [0, 0, 0, 0, 0, 0]; private pg = [0, 0, 0, 0, 0, 0]; private pd = [0, 0, 0, 0, 0, 0];

  constructor(glace: THREE.Texture) {
    this.groupe.add(this.porte);
    const gant = this.gant, mir = this.main.clone().scale(-1, 1, 1), ix = mir.index!; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } mir.computeVertexNormals();
    this.gauche = new THREE.Mesh(mir, gant); this.manche(this.gauche, -1); this.groupe.add(this.gauche);
    // flamme : un jet, une étoile, un halo
    const feu = new THREE.MeshBasicMaterial({ color: '#fff4cf', fog: false }), feu2 = new THREE.MeshBasicMaterial({ color: '#ff9634', fog: false, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const etoile = (n: number, r0: number, r1: number) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i / n / 2) * 6.283, r = i % 2 ? r0 : r1 * (0.6 + 0.6 * Math.abs(Math.sin(i * 5.1))); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } return new THREE.ShapeGeometry(s); };
    this.flammes.push(new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0).scale(0.65, 0.65, 4.2), feu), new THREE.Mesh(etoile(7, 0.022, 0.12), feu2), new THREE.Mesh(etoile(5, 0.03, 0.075), feu)); this.flammes[0].position.z = -0.14; this.flammes[2].position.z = -0.012;
    this.flammes.push(new THREE.Mesh(etoile(4, 0.02, 0.13), feu2)); this.flammes[3].rotation.y = Math.PI / 2; this.flammes[3].position.z = -0.1; this.fl.add(...this.flammes); this.flammes.forEach((o) => { o.visible = false; });
    // grand éclat de miroir tenu par la main gauche
    const f = new THREE.Shape([[-0.085, -0.05], [-0.1, 0.045], [-0.03, 0.082], [0.045, 0.066], [0.104, 0.074], [0.09, -0.03], [0.03, -0.062]].map(([x, y]) => new THREE.Vector2(x * 1.75, y * 1.65))), g = new THREE.ShapeGeometry(f), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / 0.3675, 0.5 + (p.getY(i) - 0.0165) / 0.2607);
    this.glace = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glace, fog: false, color: '#dff4f2' })); const dos = new THREE.Mesh(new THREE.ShapeGeometry(f).scale(1.035, 1.045, 1), matiere('#9fb6b8', { side: THREE.DoubleSide, emissive: '#29484a' })); dos.position.z = -0.002;
    const mm = new THREE.Mesh(mir, gant); mm.position.set(-0.1, -0.088, 0.012); mm.rotation.set(0.75, 0.35, 0.3); this.manche(mm, -1); this.mainMiroir.add(this.glace, dos, mm); this.groupe.add(this.mainMiroir);
    this.prendre('c96');
  }

  private manche(p: THREE.Object3D, s: number) {
    const drap = this.drap, gant = this.gant, k = new THREE.Group(); k.position.set(s * 0.014, -0.082, 0.165); k.rotation.set(-1.27, 0, 0); p.add(k);
    k.add(new THREE.Mesh(volume([[0, 0.043, 0.043, -0.043], [-0.02, 0.05, 0.05, -0.05], [-0.34, 0.07, 0.07, -0.07]], 8), drap), new THREE.Mesh(volume([[0.012, 0.045, 0.045, -0.045], [-0.03, 0.047, 0.047, -0.047]], 8), gant)); k.traverse((o) => { o.frustumCulled = false; }); return k;
  }

  private instance(n: NomArme) {
    let i = this.stock.get(n); if (i) return i;
    const f = ARSENAL[n], m = f.creer(), droite = new THREE.Group(), d = new THREE.Mesh(this.main, this.gant), poing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), this.plaque); poing.position.set(0.012, 0.028, 0.03); poing.rotation.x = -0.25; if (!f.droite) d.add(poing); // main sur la crosse : trop près de l'œil pour la plaque
    const b = this.manche(d, 1), fil = new THREE.Mesh(volume([[0, 0.053, 0.053, -0.053], [-0.016, 0.054, 0.054, -0.054]], 8), matiere('#b3202c', { emissive: '#35060a' })); fil.position.y = -0.045; b.add(fil); droite.add(d); m.groupe.add(droite); m.groupe.visible = false; this.porte.add(m.groupe);
    const repos: Instance['repos'] = {}; for (const [k, o] of Object.entries(m.pieces)) repos[k] = [o.position.clone(), o.rotation.clone(), o.visible];
    m.groupe.traverse((o) => { o.frustumCulled = false; }); i = { f, m, repos, droite, balles: f.chargeur, enraye: false, chaleur: 0 }; this.stock.set(n, i); return i;
  }
  private prendre(n: NomArme) { if (this.i) this.i.m.groupe.visible = false; this.i = this.instance(n); this.nom = n; if (this.neuves) this.ganter(this.i); this.i.m.groupe.visible = true; this.bouche = this.i.m.bouche; this.ejection = this.i.m.ejection; this.bouche.add(this.fl); this.fl.scale.setScalar(Math.max(0.01, this.i.f.flamme)); this.jeu = undefined; this.cadence = 0; }

  get fiche() { return this.i.f; } get balles() { return this.i.balles; } set balles(n: number) { this.i.balles = n; } get enraye() { return this.i.enraye; } set enraye(b: boolean) { this.i.enraye = b; } get chaleur() { return this.i.chaleur; }
  get recharge() { return this.jeu?.g === 'recharge'; }
  /** Une action longue est en cours. */
  get occupee() { return !!this.jeu && (this.jeu.g === 'recharge' || this.jeu.g === 'enraye' || this.jeu.g === 'sortie') || !!this.suite; }

  changer(n: NomArme) { if (n === this.nom || this.suite) return; this.suite = n; this.jeu = undefined; this.surBruit('tissu'); }
  /** Prend une arme tout de suite. */
  forcer(n: NomArme) { this.suite = null; this.rangement = 0; this.prendre(n); }
  /** Un coup au corps à corps interrompt tout. */
  jouerCoup() { this.jeu = undefined; }
  /** Frappe dans le vide, sans quitter la vue : revers de l'arme, ou direct du gauche. */
  fouetter(n: 'revers' | 'direct' | 'pied') {
    const r = this.i.f.repos.slice(1) as number[], g = (k: number, ...v: number[]) => [k, ...v] as unknown as Cle, l = this.nom === 'c96' ? 1 : 0.8;
    const p: Partition = n === 'revers' ? { duree: 0.56, arme: [[0, 0, 0, 0], [0.24, 0.1 * l, 0.13, 0.06, 0.55, -0.35, -0.75], [0.44, -0.3 * l, -0.02, -0.17 * l, -0.15, 0.75, 0.95], [0.6, -0.33 * l, -0.06, -0.12, -0.1, 0.8, 1.05], [1, 0, 0, 0]], coups: [[0.44, 1.2]] }
      : n === 'direct' ? { duree: 0.54, arme: [[0, 0, 0, 0], [0.22, 0.02, -0.01, -0.02, 0, -0.15, 0], [0.44, 0.09, -0.05, 0.1, 0.05, 0.35, 0.1], [1, 0, 0, 0]], gauche: [g(0, ...r), g(0.2, -0.24, -0.03, 0.14, 0.25, 0.15, 0.1), g(0.42, -0.12, 0.1, -0.36, 0.12, 0.05, 1.2), g(0.54, -0.12, 0.09, -0.32, 0.12, 0.05, 1.2), g(1, ...r)] }
      : { duree: 0.62, arme: [[0, 0, 0, 0], [0.3, 0.05, 0.03, 0.05, 0.12, 0.1, -0.25], [0.5, 0.06, 0.05, 0.07, 0.16, 0.12, -0.3], [1, 0, 0, 0]] };
    this.lancer('coup', p);
  }
  /** La lame de tranchée, dans la main gauche. Elle part de la hanche, traverse la vue, et disparaît. */
  private surin: THREE.Group | null = null; private taille = -1; private sens = 1;
  prendreLame(main: THREE.Group, lame: THREE.Group) { if (this.surin) return; const g = this.surin = new THREE.Group(); lame.position.set(0, 0.0, 0.0); lame.rotation.set(-0.75, Math.PI, 0); g.add(main, lame); g.traverse((o) => { o.frustumCulled = false; }); g.visible = false; this.groupe.add(g); }
  tailler() { this.jeu = undefined; this.taille = 0; this.sens = -this.sens; }
  private jouerLame(dt: number) {
    const g = this.surin; if (!g) return; if (this.taille < 0) { g.visible = false; return; } this.taille += dt / 0.5; const k = this.taille; if (k >= 1) { this.taille = -1; g.visible = false; return; }
    const S = THREE.MathUtils.smoothstep, a = S(k, 0, 0.26), b = S(k, 0.26, 0.52), z = S(k, 0.62, 1), s = this.sens, L = (x: number, y: number, t: number) => x + (y - x) * t; g.visible = true;
    // d'un côté à l'autre, puis retour : jamais deux fois le même geste. L'avant-bras part toujours d'en bas à gauche.
    type C = [number, number, number, number, number, number]; const g0: C = [-0.36, -0.06, -0.3, 0.55, 0.35, 0.55], d0: C = [0.15, 0.02, -0.38, 0.6, -0.95, -0.95], bas: C = [-0.3, -0.62, -0.12, 0.9, 0.1, 0], de = s > 0 ? g0 : d0, fin = s > 0 ? d0 : g0, v = bas.map((x, n) => { const m = L(L(x, de[n], a), fin[n], b); return L(m, bas[n], z); }); const arc = Math.sin(b * Math.PI) * (1 - z); g.position.set(v[0], v[1] - 0.03 * arc, v[2] - 0.13 * arc); g.rotation.set(v[3], v[4], v[5]); this.gauche.visible = false;
  }
  /** La main gauche va vers une porte et la pousse. */
  pousser() { if (this.occupee) return; const r = this.i.f.repos.slice(1) as number[], g = (k: number, ...v: number[]) => [k, ...v] as unknown as Cle; this.lancer('coup', { duree: 1.15, arme: [[0, 0, 0, 0], [0.3, 0.05, -0.05, 0.05, -0.12, -0.1, 0.05], [0.7, 0.05, -0.05, 0.05, -0.12, -0.1, 0.05], [1, 0, 0, 0]], gauche: [g(0, ...r), g(0.24, -0.26, -0.02, -0.02, 0.9, 0.2, 0.2), g(0.42, -0.2, 0.06, -0.22, 1.1, 0.15, 0.1), g(0.66, -0.17, 0.05, -0.34, 1.15, 0.1, 0.05), g(1, ...r)] }); }
  /** L'arme accuse le coup reçu. */
  secouer(cote: number, f: number) { this.vz += 1.1 * f; this.vrx += 4 * f; this.vrz += cote * 9 * f; this.vy -= 0.5 * f; if (this.jeu?.g === 'inspecte' || this.jeu?.g === 'manie') this.jeu = undefined; }
  private lancer(g: Genre, p: Partition) { this.jeu = { g, p, t: 0, s: 0, c: 0, e: 0, fait: false }; this.repos = 0; }
  /** Choisit une partition, différente de la précédente si possible. */
  private choisir(cle: string, l: Partition[]) { const d = this.dernier.get(this.nom + cle), r = l.length > 1 ? l.filter((p) => p !== d) : l, p = r[Math.floor(Math.random() * r.length)]; this.dernier.set(this.nom + cle, p); return p; }

  /** Force une variante précise, pour l'essayer. */
  montrer(g: 'recharge' | 'enraye', n: number) { const l = g === 'enraye' ? this.i.f.enraye : this.i.f.recharges.map((r) => r.p), p = l[n % l.length]; if (g === 'enraye') this.i.enraye = true; else this.i.balles = 0; this.lancer(g, p); }

  tirer(peur: number): Resultat {
    if (this.desarmee) return null;
    const i = this.i, f = i.f; if (this.cadence > 0 || this.suite) return null;
    if (this.jeu) { if (this.jeu.g === 'recharge' && f.recharges.some((r) => r.parUnite && r.p === this.jeu!.p) && i.balles > 0) this.jeu = undefined; else if (this.jeu.g === 'coup') return null; else if (this.jeu.g !== 'inspecte' && this.jeu.g !== 'manie') return null; }
    this.jeu = undefined; this.repos = 0;
    if (i.enraye) return 'enraye'; if (i.balles <= 0) return 'vide';
    // des mains paniquées chambrent mal : le coup ne part pas
    if (f.tauxEnraye && peur > 0.55 && i.balles < f.chargeur && Math.random() < (peur - 0.5) * 0.13 * f.tauxEnraye) { i.enraye = true; this.cadence = 0.35; this.vz += 0.8; this.vrz += 5; this.surBruit('enraye'); return 'enraye'; }
    i.balles--; this.cadence = f.cadence; i.chaleur = Math.min(1, i.chaleur + (f.mode === 'auto' ? 0.03 : f.mode === 'flammes' ? 0.01 : 0.18));
    const r = f.recul, v = 1 - this.visee * (f.lunette ? 0.2 : 0.5), h = Math.random() - 0.4; this.vz += r.z * (0.6 + 0.4 * v); this.vrx += r.rx * v; this.vrz += h * r.rz * v; this.vy += r.rx * 0.02 * v; this.va = 1;
    if (f.flamme) { this.eclair.intensity = 85 * f.flamme; const n = Math.random(); this.flammes.forEach((o, k) => { o.visible = k < 3 || n > 0.45; o.rotation.z = k === 3 ? 0 : Math.random() * 6; o.scale.setScalar(0.7 + Math.random() * 0.75); }); }
    if (f.apres) this.lancer('apres', f.apres); else if (f.mode !== 'flammes') this.surEjection();
    return 'feu';
  }
  recharger(peur = 0) {
    if (this.desarmee) return;
    if (this.occupee || this.jeu?.g === 'coup') return; const i = this.i; if (i.enraye) { this.lancer('enraye', this.choisir('e', i.f.enraye)); return; } if (i.balles >= i.f.chargeur || this.poche <= 0 || this.jeu?.g === 'apres') return;
    if (i.f.nom === 'MG 42' && i.chaleur > 0.85) { this.lancer('enraye', i.f.enraye[0]); return; }
    const l = i.f.recharges, vide = i.balles === 0, q = peur > 0.6 && l.some((r) => r.quand === 'peur') && Math.random() < 0.7 ? 'peur' : vide ? 'vide' : 'reste', c = l.filter((r) => !r.quand || r.quand === q); this.lancer('recharge', this.choisir('r' + q, (c.length ? c : l).map((r) => r.p)));
  }
  jouer(n: 'sortie' | 'inspecte') { if (this.occupee || this.desarmee) return; if (n === 'sortie') this.lancer('sortie', this.i.f.sortie); else this.lancer('inspecte', this.inspection()); this.surBruit('tissu'); }
  private inspection(): Partition { const r = this.i.f.repos, long = this.nom !== 'c96', k = long ? 0.62 : 1; return { duree: 4.2, arme: [[0, 0, 0, 0], [0.18, -0.09 * k, 0.07, long ? 0.06 : 0, 0.24, 1.15 * k, 0.35], [0.38, -0.09 * k, 0.075, long ? 0.06 : 0, 0.2, 1.05 * k, 0.4], [0.56, -0.06, 0.07, long ? 0.08 : 0, 0.24, -0.9 * k, -0.45], [0.82, -0.06, 0.072, long ? 0.08 : 0, 0.2, -0.8 * k, -0.5], [1, 0, 0, 0]], gauche: long ? undefined : [r, [0.5, ...r.slice(1)] as Cle, [0.6, -0.012, 0.108, 0.088, 1.05, -0.35, 0.1], [0.68, -0.012, 0.108, 0.112, 1.05, -0.35, 0.1], [0.76, -0.012, 0.108, 0.088, 1.05, -0.35, 0.1], [1, ...r.slice(1)] as Cle], pieces: long ? {} : { culasse: [[0, 0, 0, 0], [0.6, 0, 0, 0], [0.68, 0, 0, 0.024], [0.76, 0, 0, 0]] }, sons: long ? [[0.45, 'tissu']] : [[0.62, 'sec'], [0.75, 'sec']] }; }
  /** Remet une arme dans l'état où elle était : `n` balles engagées. */
  charger(nom: NomArme, n: number) { this.instance(nom).balles = n; }
  engagees(nom: NomArme) { return this.instance(nom).balles; }
  /** Ce qu'il reste en poche pour l'arme tenue. */ get poche() { return this.reserve ? this.reserve[this.nom] ?? 0 : Infinity; }
  remplir() { for (const i of this.stock.values()) { if (!this.reserve) i.balles = i.f.chargeur; i.enraye = false; i.chaleur = 0; } this.jeu = undefined; this.suite = null; }

  avancer(dt: number, t: number, e: { vise: boolean; vitesse: number; course: boolean; pas: number; stress: number; dx: number; dy: number; libre: boolean; vy: number; tremble: number; roulis: number; miroir: boolean }) {
    const vers = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    // changer d'arme : l'une descend, l'autre monte
    if (this.suite) { this.rangement = Math.min(1, this.rangement + dt * 4.2); if (this.rangement >= 1) { this.prendre(this.suite); this.suite = null; this.rangement = 0; this.lancer('sortie', this.i.f.sortie); } }
    const i = this.i, f = i.f, m = i.m, j = this.jeu;
    if (j && e.vise && (j.g === 'inspecte' || j.g === 'manie')) this.jeu = undefined;
    const gene = this.jeu && this.jeu.g !== 'apres';
    this.miroir = vers(this.miroir, e.miroir && e.libre && !gene ? 1 : 0, 9); this.visee = vers(this.visee, e.vise && !gene && !this.suite && e.libre && !(f.lunette && this.jeu) ? 1 : 0, f.lunette ? 7 : 10); this.cour = vers(this.cour, e.course ? 1 : 0, 8); this.baisse = vers(this.baisse, e.libre ? 0 : 1, 6);
    this.cadence -= dt; i.chaleur = Math.max(0, i.chaleur - dt * (f.mode === 'auto' ? 0.07 : 0.11)); this.eclair.intensity *= Math.exp(-dt * 30); if (this.eclair.intensity > 0.05 && this.eclair.parent) this.eclair.parent.worldToLocal(this.fl.getWorldPosition(this.eclair.position)); else this.eclair.intensity = 0; if (this.cadence < f.cadence - 0.04) this.flammes.forEach((o) => { o.visible = false; });
    const res = (x: number, v: number, k: number, a: number): [number, number] => { const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let q = 0; q < n; q++) { v += (-k * x - a * v) * h; x += v * h; } return [x, v]; };
    [this.z, this.vz] = res(this.z, this.vz, 230, 19); [this.rx, this.vrx] = res(this.rx, this.vrx, 150, 13.5); [this.rz, this.vrz] = res(this.rz, this.vrz, 180, 13); [this.y, this.vy] = res(this.y, this.vy, 170, 15); this.va *= Math.exp(-dt * (f.mode === 'auto' ? 32 : 19)); this.z = Math.min(0.13, this.z); this.rx = Math.min(0.9, this.rx);
    this.retardX = vers(this.retardX, Math.max(-1, Math.min(1, e.dx * 0.02)), 8 * f.poids); this.retardY = vers(this.retardY, Math.max(-1, Math.min(1, e.dy * 0.02)), 8 * f.poids);

    // ---- pièces au repos
    for (const [k, o] of Object.entries(m.pieces)) { const [p, r, v] = i.repos[k]; o.position.copy(p); o.rotation.copy(r); o.visible = v; }
    const cul = m.pieces.culasse, dir = this.nom === 'c96' ? 0.031 : this.nom === 'stg44' ? 0.06 : 0.07; if (cul && f.mode !== 'coup') cul.position.z += (i.enraye ? 0.55 : i.balles === 0 && this.nom === 'c96' ? 1 : this.va) * dir;
    if (this.nom === 'c96') { m.pieces.chien.rotation.x = this.va > 0.3 || i.balles === 0 ? 0.75 : 0.25; m.pieces.detente.rotation.x = -0.25 - this.va * 0.35; }
    for (const n of ['lame', 'cartouche', 'tambour', 'canon']) if (m.pieces[n]) m.pieces[n].visible = false;
    if (this.nom === 'pompe') m.pieces.chien.rotation.x = 0.7 - this.va * 0.7;
    if (this.nom === 'mg42') { m.pieces.bande.children.forEach((c, k) => { c.visible = k < i.balles * 2; }); m.pieces.bande.position.x += Math.sin(t * 60) * 0.004 * this.va; m.pieces.bande.rotation.z = Math.sin(e.pas * 3.14) * 0.06; }
    if (this.nom === 'flammes') m.pieces.veilleuse.scale.setScalar(0.8 + Math.random() * 0.5);

    // ---- la partition en cours
    const A = this.tmp.fill(0), G = this.pg, D = this.pd.fill(0), rg = [f.repos, f.appui].map((c) => c.slice(1) as number[]); for (let q = 0; q < 6; q++) G[q] = lerp(rg[0][q] ?? 0, rg[1][q] ?? 0, this.visee);
    let fondu = 0;
    if (this.jeu) {
      const q = this.jeu, p = q.p, lent = (q.g === 'recharge' ? 1 - e.stress * 0.12 : 1) / (q.g === 'recharge' || q.g === 'enraye' ? this.raideur : 1); q.t += dt * lent; const k = Math.min(1, q.t / p.duree), unite = q.g === 'recharge' && f.recharges.some((r) => r.parUnite && r.p === p); fondu = Math.min(1, q.t / 0.14);
      lire(p.arme, k, A); if (unite) for (let n = 0; n < 6; n++) A[n] *= Math.min(1, q.t / 0.16); if (lire(p.gauche, k, this.libreG)) for (let n = 0; n < 6; n++) G[n] = lerp(G[n], this.libreG[n], fondu); lire(p.droite, k, D);
      for (const [n, c] of Object.entries(p.pieces ?? {})) { const o = m.pieces[n], b = i.repos[n]; if (!o || !lire(c, k, this.libreP)) continue; const v = this.libreP; o.position.set(b[0].x + v[0], b[0].y + v[1], b[0].z + v[2]); o.rotation.set(b[1].x + v[3], b[1].y + v[4], b[1].z + v[5]); }
      for (const [n, [a, b]] of Object.entries(p.voir ?? {})) if (m.pieces[n]) m.pieces[n].visible = k >= a && k <= b;
      if (p.vider) { const [n, a, b] = p.vider, o = m.pieces[n], nb = o.children.length - 1; o.children.forEach((c, z) => { if (z) c.visible = k < a + ((b - a) * (z - 1)) / nb; }); }
      while (p.sons && q.s < p.sons.length && k >= p.sons[q.s][0]) this.surBruit(p.sons[q.s++][1]);
      while (p.coups && q.c < p.coups.length && k >= p.coups[q.c][0]) { const g = p.coups[q.c++][1]; this.vz += g * 0.55; this.vrx += g * 1.6; this.vrz += (Math.random() - 0.5) * g * 3; }
      while (p.ejecte && q.e < p.ejecte.length && k >= p.ejecte[q.e]) { q.e++; this.surEjection(); }
      if (!q.fait && k >= (p.effet ?? 1)) { q.fait = true; if (q.g === 'recharge') { const n = Math.min(this.poche, unite || f.nom === 'Winchester 1897' ? 1 : f.chargeur - i.balles); i.balles = Math.min(f.chargeur, i.balles + n); if (this.reserve) this.reserve[this.nom] = this.poche - n; } if (q.g === 'enraye') { i.enraye = false; if (f.nom === 'MG 42') i.chaleur = 0; } }
      if (k >= 1) { const suite = q.g === 'recharge' && f.nom === 'Winchester 1897' && i.balles < f.chargeur; this.jeu = undefined; if (suite) { this.lancer('recharge', f.recharges[1].p); this.jeu!.t = 0.0; } }
    } else { this.repos += dt; if (this.repos > 9 && e.vitesse < 0.5 && e.stress < 0.5 && !e.vise && !e.miroir) this.lancer('manie', { duree: 1.6, arme: [[0, 0, 0, 0], [0.3, 0, 0.012, 0, 0.12, 0.14, 0.08], [0.55, 0, 0.012, 0, 0.1, 0.14, -0.1], [1, 0, 0, 0]] }); }

    // ---- l'arme dans l'espace
    const vi = this.visee, mi = this.miroir, H = f.hanche, V = f.visee, mv = Math.min(1.4, e.vitesse / 3.5) * (1 - vi * 0.75), b = Math.sin(e.pas * Math.PI), b2 = Math.sin(e.pas * Math.PI * 2), inertie = 2 - f.poids;
    const tr = e.tremble * (1 - vi * 0.3), n = (a: number, c: number) => (Math.sin(t * a) + Math.sin(t * c)) * tr * 0.0013, r = Math.sin(t * (1.6 + e.stress * 2.4)) * (0.002 + e.stress * 0.004) * (1 - vi * 0.6), saut = Math.max(-0.05, Math.min(0.05, e.vy * 0.008)), long = this.nom !== 'c96' ? 1 : 0, ra = this.rangement + this.ecart;
    this.porte.position.set(
      lerp(H[0], V[0], vi) + b * 0.013 * mv * inertie - this.retardX * 0.035 * inertie + n(31, 47.3) - this.cour * 0.05 + A[0] + e.roulis * 0.35 * (1 - vi) + mi * 0.06 + this.ecart * 0.1,
      lerp(H[1], V[1], vi) - Math.abs(b2) * 0.011 * mv * inertie + this.retardY * 0.02 + r + n(37.7, 53.1) - this.baisse * 0.38 - this.cour * 0.05 - saut + A[1] + this.y - mi * 0.06 - ra * 0.34,
      lerp(H[2], V[2], vi) + this.z + A[2] + this.cour * long * 0.05);
    this.porte.rotation.set(this.rx + this.retardY * 0.05 - this.cour * (long ? 0.25 : 0.55) + A[3] - mi * 0.3 - ra * 0.8, lerp(0.035, 0, vi) + this.retardX * 0.1 * inertie + this.cour * (long ? 0.85 : 0.5) + A[4], b * 0.022 * mv + this.rz + this.retardX * 0.06 + A[5] + e.roulis * 0.8 * (1 - vi) + this.cour * long * 0.3);
    i.droite.visible = !f.droite || this.visee < 0.45;
    const dr = f.droite; i.droite.position.set((dr?.[1] ?? 0) + D[0], (dr?.[2] ?? 0) + D[1], (dr?.[3] ?? 0) + D[2]); i.droite.rotation.set((dr?.[4] ?? 0) + D[3], (dr?.[5] ?? 0) + D[4], (dr?.[6] ?? 0) + D[5]);
    // la main gauche vit dans le repère de l'arme
    this.porte.updateMatrix(); const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(G[3], G[4], G[5])); this.gauche.position.set(G[0], G[1], G[2]).applyMatrix4(this.porte.matrix); this.gauche.quaternion.copy(this.porte.quaternion).multiply(q0); this.gauche.visible = mi < 0.3 && this.ecart < 0.5;
    this.mainMiroir.visible = mi > 0.02; this.mainMiroir.position.set(-0.13 + n(29, 43) * 2 + b * 0.006 * mv, -0.035 - (1 - mi) * 0.42 + r + n(33, 51) * 2, -0.36); this.mainMiroir.rotation.set(-0.1 + (1 - mi) * 0.9, 0.2, 0.05 + n(27, 39) * 5 + e.roulis);
    this.porte.visible = !(f.lunette && vi > 0.86);
    if (f.lunette && vi > 0.86) this.gauche.visible = false;
    if (this.desarmee) this.porte.visible = this.gauche.visible = false; this.jouerLame(dt);
  }
  private libreG = [0, 0, 0, 0, 0, 0]; private libreP = [0, 0, 0, 0, 0, 0];
}
