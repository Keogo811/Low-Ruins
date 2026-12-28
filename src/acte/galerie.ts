// La galerie : les monstres d'origine, remodelés. Rien que leur visage ; ils ne font encore rien.
import * as THREE from 'three';
import COU from '../../modeles/cou.bin'; import COUSEUSE from '../../modeles/couseuse.bin'; import CRIEUR from '../../modeles/crieur.bin'; import SONNEUR from '../../modeles/sonneur.bin';
import { tr } from '../langue';
import type { Decor } from './decor';
import { surface } from './matieres';
import { ZA } from './plan';
import { N } from './salle';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** [nom, phrase, fichier, hauteur du regard, distance, angle de départ, profondeur du pas] */
const PIECES: [string, string, Uint8Array<ArrayBuffer>, number, number, number][] = [['Le Cou cassé', 'Elle est restée debout. Sa tête, non.', COU, 1.2, 3.1, 0.3], ['La Couseuse', 'Elle a cousu ensemble ce qu’elle a trouvé.', COUSEUSE, 1.1, 3.6, 0.35], ['Le Sonneur', 'Sa tête est dans la cloche.', SONNEUR, 1.15, 3.6, 0.35], ['Le Crieur', 'Il a crié si fort que sa poitrine s’est ouverte.', CRIEUR, 1.65, 4.6, 0.25]];
function lire(o: Uint8Array<ArrayBuffer>) {
  const n = new DataView(o.buffer, o.byteOffset).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + n))) as { n: number; f: number; b: number; min: number[]; max: number[] }; let k = 4 + n; const q = new Uint16Array(o.slice(k, k + h.n * 6).buffer), p = new Float32Array(h.n * 3); for (let i = 0; i < h.n * 3; i++) p[i] = h.min[i % 3] + (q[i] / 65535) * (h.max[i % 3] - h.min[i % 3]); k += (h.n * 6 + 3) & ~3;
  const c = new Uint16Array(h.n * 4); for (let i = 0; i < h.n * 4; i++) c[i] = Math.round((o[k + i] / 255) ** 2 * 65535); k += h.n * 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(h.b ? new Uint32Array(o.slice(k, k + h.f * 4).buffer) : new Uint16Array(o.slice(k, k + h.f * 2).buffer), 1)); g.computeVertexNormals(); return g;
}
export class Galerie {
  ouverte = false; private i = 0; private o: THREE.Mesh | null = null; private faits = new Map<number, THREE.Mesh>(); private t = { value: 0 }; private a = 0; private h = 0; private z = 1; private va = 0; private repos = 0; private e = 0; private tenu = false; private g = new THREE.Group(); private c = V(0, 0, ZA - N);
  constructor(d: Decor) {
    d.groupe.add(this.g); this.g.visible = false;
    addEventListener('keydown', (e) => { if (!this.ouverte) return; if (e.code === 'Escape') { location.reload(); return; } const k = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code]; if (k) { e.preventDefault(); this.montrer(this.i + k); } if (e.code === 'ArrowUp' || e.code === 'KeyW') this.z = Math.max(0.3, this.z * 0.86); if (e.code === 'ArrowDown' || e.code === 'KeyS') this.z = Math.min(1.5, this.z * 1.16); }, true);
    addEventListener('wheel', (e) => { if (this.ouverte) this.z = THREE.MathUtils.clamp(this.z * Math.exp(e.deltaY * 0.0011), 0.26, 1.5); }, { passive: true });
    addEventListener('pointerdown', () => { this.tenu = true; }); addEventListener('pointerup', () => { this.tenu = false; });
    addEventListener('pointermove', (e) => { if (!this.ouverte || (!this.tenu && !document.pointerLockElement)) return; this.repos = 4; this.a -= e.movementX * 0.006; this.va = 0; this.h = THREE.MathUtils.clamp(this.h + e.movementY * 0.0042, -1.1, 1.5); });
  }
  private piece(i: number) { let m = this.faits.get(i); if (!m) { const g = lire(PIECES[i][2]); m = new THREE.Mesh(g, surface('platre', '#ffffff', { corps: true, points: true, e: 2.6, f: 0.55, c: 0.5, rugueux: 0.86, deux: true, humide: true, vit: this.t })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.position.set(0, 0.08, ZA - N); this.faits.set(i, m); this.g.add(m); } return m; }
  montrer(i: number) { this.i = (i + PIECES.length) % PIECES.length; if (this.o) this.o.visible = false; this.o = this.piece(this.i); this.o.visible = true; this.e = 0; this.a = PIECES[this.i][5]; this.h = 0; this.z = 1; const e = document.getElementById('galerie')!; e.className = 'visible'; e.children[0].textContent = tr(PIECES[this.i][0]); e.children[1].textContent = tr(PIECES[this.i][1]); e.children[2].innerHTML = `${this.i + 1} / ${PIECES.length} <kbd>←</kbd><kbd style="margin-left:0">→</kbd> ${tr('Suivant')} <kbd>${tr('Souris')}</kbd> ${tr('Tourner')} <kbd>${tr('Molette')}</kbd> ${tr('Approcher')} <kbd>${tr('Échap')}</kbd> ${tr('Menu')}`; }
  ouvrir() { this.ouverte = true; this.g.visible = true; this.montrer(0); }
  fermer() { this.ouverte = false; this.g.visible = false; document.getElementById('galerie')!.className = ''; }
  /** La caméra tourne lentement ; la souris prend la main. */
  image(cam: THREE.PerspectiveCamera, dt: number) { this.t.value += dt; this.e += dt; this.repos -= dt; this.va += ((this.repos > 0 ? 0 : 0.16) - this.va) * Math.min(1, dt); this.a += this.va * dt; const [, , , y, d] = PIECES[this.i], D = d * this.z * (1 + 0.5 * Math.exp(-this.e * 2.4)), yy = THREE.MathUtils.clamp(y + this.h * y * 0.75, 0.25, y * 2), f = Math.sin(this.t.value * 0.7) * 0.012; cam.position.set(Math.sin(this.a) * D, Math.max(0.2, yy + 0.06 * D + f), this.c.z + Math.cos(this.a) * D); cam.lookAt(0, yy, this.c.z); cam.fov = 42; cam.updateProjectionMatrix(); }
}
