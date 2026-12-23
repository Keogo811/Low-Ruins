// L'accueil : des paupières closes, un geste, et l'on ouvre les yeux sur la ville. L'oeil suit ce que l'on regarde.
// Les navigateurs interdisent le son avant un premier geste : c'est lui qui ouvre les yeux et lance la musique.
import * as THREE from 'three';
import { garder, lire, tr } from './langue';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
/** L'air de la petite soeur, une note par ligne du menu. */
const AIR = [69, 72, 76, 74, 69, 67, 69];
export interface Prises { reveiller(): void; note(m: number): void; ouvrirYeux(): void }

export class Accueil {
  /** Les yeux sont-ils ouverts ? Avant : ni son, ni menu. */ ouvert = false; /** Ce que l'oeil du ciel doit suivre, en pixels. Rien : il te regarde. */ vise: THREE.Vector2 | null = null;
  private oubli = 0; private derniere: Element | null = null;
  constructor(private p: Prises) {
    document.body.classList.add('ferme');
    const reveil = (e: Event) => { if (this.ouvert || (e instanceof KeyboardEvent && (e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey))) return; e.preventDefault(); this.ouvrir(); };
    addEventListener('keydown', reveil); $('seuil').addEventListener('click', reveil);
    const menu = $('menu'); addEventListener('mousemove', (e) => { if (this.actif) this.suivre(e.clientX, e.clientY); });
    for (const b of menu.querySelectorAll<HTMLElement>('#choix button, #outils button')) for (const q of ['mouseenter', 'focus']) b.addEventListener(q, () => this.toucher(b, q === 'focus'));
    addEventListener('keydown', (e) => this.touche(e));
    for (const n of ['commandes', 'reglages']) $('b-' + n).onclick = () => this.volet(n);
  }
  private get actif() { return this.ouvert && /menu|pause|credits/.test(document.body.dataset.etat ?? ''); }
  private suivre(x: number, y: number) { (this.vise ??= new THREE.Vector2()).set(x, y); this.oubli = 7; }
  private ouvrir() { this.ouvert = true; this.p.reveiller(); document.body.classList.remove('ferme'); this.p.ouvrirYeux(); setTimeout(() => { if (document.body.dataset.etat === 'menu') $('ville').focus({ preventScroll: true }); }, 900); }
  private toucher(b: HTMLElement, clavier: boolean) { if (!this.actif) return; if (b.dataset.propos) { const f = b.id === 'arc5' ? lire('fin') : null; $('propos').textContent = tr(f === 'bonne' ? 'Vous étiez deux à le regarder.' : f === 'mauvaise' ? 'Elle attend encore. Tu peux revenir.' : b.dataset.propos); for (const q of document.querySelectorAll('#choix .vu')) q.classList.remove('vu'); b.classList.add('vu'); } if (clavier) { const r = b.getBoundingClientRect(); this.suivre(r.left + r.width / 2, r.top + r.height / 2); } if (b === this.derniere) return; this.derniere = b; const i = [...b.parentElement!.children].indexOf(b); if (document.body.dataset.etat === 'menu' && b.dataset.propos) this.p.note(AIR[i % AIR.length]); }
  /** Un seul volet à la fois ; le même bouton le referme. */
  volet(n: string) { for (const q of ['commandes', 'reglages']) { const o = q === n && $(q).hidden; $(q).hidden = !o; $('b-' + q).setAttribute('aria-expanded', String(o)); } }
  private touche(e: KeyboardEvent) {
    if (!this.actif) return; if (e.code === 'Escape') { this.volet(''); return; } const sur = document.activeElement; if (!/^Arrow(Up|Down)$/.test(e.code) || sur instanceof HTMLInputElement || sur instanceof HTMLSelectElement) return;
    e.preventDefault(); const l = [...document.querySelectorAll<HTMLElement>('#menu button')].filter((b) => b.offsetParent), i = l.indexOf(sur as HTMLElement), k = e.code === 'ArrowDown' ? 1 : -1; l[i < 0 ? 0 : (i + k + l.length) % l.length]?.focus();
  }
  /** Où l'oeil doit se tourner, vu l'endroit où il est à l'écran. */
  regard(dt: number, cam: THREE.PerspectiveCamera, dir: THREE.Vector3): THREE.Vector2 | null {
    this.oubli -= dt; if (this.oubli < 0) this.vise = null; if (!this.actif || !this.vise) return null;
    const o = cam.position.clone().addScaledVector(dir, 1000).project(cam), x = (this.vise.x / innerWidth) * 2 - 1 - o.x, y = 1 - (this.vise.y / innerHeight) * 2 - o.y; return new THREE.Vector2(THREE.MathUtils.clamp(x * 0.75, -0.95, 0.95), THREE.MathUtils.clamp(y * 0.55, -0.7, 0.45));
  }
}

/** Un réglage du menu, gardé d'une partie à l'autre. */
export function reglage(id: string, f: (v: string) => void, evenement = 'input') {
  const e = $<HTMLInputElement | HTMLSelectElement>(id), coche = e instanceof HTMLInputElement && e.type === 'checkbox', val = () => (coche ? (e.checked ? '1' : '') : e.value), v = lire('reglage-' + id);
  if (v !== null) { if (coche) e.checked = !!v; else { e.value = v; } } if (e instanceof HTMLSelectElement && e.selectedIndex < 0) e.selectedIndex = 1; f(val()); e.addEventListener(evenement, () => { f(val()); garder('reglage-' + id, val()); });
}
