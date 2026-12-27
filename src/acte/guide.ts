// Ce qui tient la main du joueur : la touche à presser, le but du moment, l'endroit où aller.
import * as THREE from 'three';
import { azertyActif, toucheAgir, tr } from '../langue';

/** `agir`, `marche` et `avant` suivent le clavier du joueur. */
export type Touche = 'agir' | 'marche' | 'avant' | string;
export interface Demande { touches: Touche[]; texte: string; /** 0 à 1 ; à 1, c'est appris. */ progres: () => number; fini?: () => void; urgent?: boolean }
const $ = (id: string) => document.getElementById(id)!;
interface Repere { p: THREE.Vector3; texte: string; cache: boolean; e: HTMLElement; /** Depuis quand on le montre. */ t: number; /** Au-delà, il se tait. */ loin: number }

export class Guide {
  private en: (Demande & { vu: number; fait: number }) | null = null; private file: Demande[] = []; private peint = ''; private reperes = new Map<string, Repere>(); private v = new THREE.Vector3(); private but_ = ''; private jauge_ = '';
  get occupe() { return !!this.en; }
  private noms(t: Touche): string[] { return t === 'agir' ? [toucheAgir()] : t === 'marche' ? (azertyActif() ? ['Z', 'Q', 'S', 'D'] : ['W', 'A', 'S', 'D']) : t === 'avant' ? [azertyActif() ? 'Z' : 'W'] : [t === '+' ? '+' : tr(t)]; }
  /** Une chose à la fois ; les suivantes attendent. */
  demander(...l: Demande[]) { this.file.push(...l); }
  /** Oublie tout ce qui était demandé. */
  taire() { this.en = null; this.file = []; $('guide').classList.remove('visible'); this.peint = ''; }
  vider() { this.taire(); this.but(''); this.jauges(''); for (const k of [...this.reperes.keys()]) this.montrer(k, null); }
  but(m: string) { if (m === this.but_) return; this.but_ = m; const e = $('but'); if (m) e.innerHTML = tr(m); e.classList.toggle('visible', !!m); }
  /** Un point à rejoindre, dessiné par-dessus le monde. */
  montrer(id: string, p: THREE.Vector3 | null, texte = '', o: { cache?: boolean; loin?: number } = {}) { const a = this.reperes.get(id); if (!p) { a?.e.remove(); this.reperes.delete(id); return; } if (a) { a.p.copy(p); return; } const e = document.createElement('div'); e.innerHTML = `<i></i><span>${tr(texte)}</span>`; if (o.cache) e.className = 'cache'; $('reperes').append(e); this.reperes.set(id, { p: p.clone(), texte, cache: !!o.cache, e, t: 0, loin: o.loin ?? 40 }); }
  jauges(h: string) { if (h !== this.jauge_) { this.jauge_ = h; $('jauges').innerHTML = h; } }
  avancer(dt: number, cam: THREE.PerspectiveCamera, actif: boolean) {
    if (!this.en && this.file.length) { this.en = { ...this.file.shift()!, vu: 0, fait: -1 }; }
    const g = $('guide'), q = this.en; if (q) {
      q.vu += dt; const k = q.fait >= 0 ? 1 : Math.min(1, Math.max(0, q.progres())), cle = q.texte + q.touches.join(); if (cle !== this.peint) { this.peint = cle; g.innerHTML = `<span class="touches">${q.touches.map((t) => (t === 'ou' ? `<span class="ou">${tr('ou')}</span>` : this.noms(t).map((n) => (n === '+' ? '<span class="ou">+</span>' : `<kbd>${n}</kbd>`)).join(''))).join('')}</span><span>${tr(q.texte)}</span><i class="jauge"></i>`; } g.className = 'visible' + (q.fait >= 0 ? ' fait' : q.urgent ? ' urgent' : ''); (g.lastElementChild as HTMLElement).style.width = `${k * 100}%`;
      if (q.fait < 0 && k >= 1) { q.fait = 0; q.fini?.(); } else if (q.fait >= 0) { q.fait += dt; if (q.fait > 0.7) { if (this.en === q) this.en = null; this.peint = ''; } }
    } else if (g.classList.contains('visible')) g.classList.remove('visible');
    if (!actif) return; const L = innerWidth, H = innerHeight; for (const r of this.reperes.values()) { const d = r.p.distanceTo(cam.position), v = this.v.copy(r.p).applyMatrix4(cam.matrixWorldInverse), dos = v.z > -0.1; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (dos) { x = -x; y = -y; const m = Math.max(Math.abs(x), Math.abs(y), 0.01); x /= m; y /= m; } const b = Math.max(Math.abs(x) / (r.cache ? 0.8 : 0.9), Math.abs(y) / 0.82, 1); x /= b; y /= b; const bord = b > 1 || dos; r.e.style.transform = `translate(${(x * 0.5 + 0.5) * L}px, ${(0.5 - y * 0.5) * H}px) translate(-50%, -50%)`; r.t += dt; const bat_ = r.t % 14; r.e.style.opacity = d > r.loin ? '0' : d < 1.6 ? '0' : bord ? (bat_ < 5 ? '.6' : '.25') : bat_ < 5 || d < 5 ? '.95' : '.3'; }
  }
}
export const barre = (nom: string, k: number, c = '') => `<div class="${c}">${nom ? `<span>${nom}</span>` : ''}<span class="barre"><b style="width:${Math.round(k * 100)}%"></b></span></div>`;
/** Ce qui te reste de sang, ce que la pierre t'a pris : deux choses, deux remèdes. */
export const reste = (nom: string, c: string, k: number, remede: string) => `<div class="reste ${c}"><span>${tr(nom)}</span><span class="barre"><b style="width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%"></b></span><small>${remede}</small></div>`;
