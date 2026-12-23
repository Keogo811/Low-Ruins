// Les musiques : rares. Chacune marque un moment, puis s'éteint et laisse la place au vent.
// Un thème « une fois » ne recommence pas tant qu'on n'a pas quitté l'endroit assez longtemps.
import BAL from '../themes/bal.ogg';
import BOSS from '../themes/boss.ogg';
import MAIN from '../themes/main.ogg';
import MENU from '../themes/menu.ogg';
import MONTAGNE from '../themes/montagne.ogg';
import OEIL from '../themes/oeil.ogg';
import ROUTE from '../themes/route.ogg';
import SABLES from '../themes/sables.ogg';
import TENIR from '../themes/tenir.ogg';
import VILLE from '../themes/ville.ogg';

const FICHIERS = { menu: MENU, sables: SABLES, montagne: MONTAGNE, route: ROUTE, bal: BAL, tenir: TENIR, ville: VILLE, boss: BOSS, oeil: OEIL, main: MAIN };
export type Air = keyof typeof FICHIERS;
/** Ce que l'endroit réclame : un thème, et sa force de 0 à 1. */
export type Airs = Partial<Record<Air, number>>;
const TOURNE: Air[] = ['menu', 'bal', 'tenir', 'boss'], /** Secondes pour monter, pour s'éteindre. */ RYTHME: Partial<Record<Air, [number, number]>> = { tenir: [1.5, 5], boss: [0.8, 2.5], oeil: [0.6, 3], bal: [1.2, 1.2], menu: [3, 2] }, OUBLI = 100;
interface Piste { a: HTMLAudioElement; k: number; joue: boolean; finie: boolean; absent: number }

// Pour le boss, le joueur peut préférer son propre fichier : le navigateur le garde, il ne quitte jamais sa machine.
const BASE = 'low-ruins', RAYON = 'musique', CLE = 'boss';
const base = () => new Promise<IDBDatabase>((ok, non) => { const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore(RAYON); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const lire = async () => { const b = await base(); return new Promise<File | undefined>((ok, non) => { const r = b.transaction(RAYON).objectStore(RAYON).get(CLE); r.onsuccess = () => ok(r.result as File | undefined); r.onerror = () => non(r.error); }); };
const garder = async (f?: File) => { const b = await base(); return new Promise<void>((ok, non) => { const t = b.transaction(RAYON, 'readwrite'); if (f) t.objectStore(RAYON).put(f, CLE); else t.objectStore(RAYON).delete(CLE); t.oncomplete = () => ok(); t.onerror = () => non(t.error); }); };

export class Musique {
  private pistes = new Map<Air, Piste>(); /** Volume général du jeu, 0 à 1. */ volume = 0.7; /** Fichier du joueur pour le boss. */ nom = ''; surNom: () => void = () => {};
  constructor() { lire().then((f) => { if (f) this.poser(f); }).catch(() => { /* pas de mémoire dans ce navigateur */ }); }
  private piste(n: Air) { let p = this.pistes.get(n); if (!p) { const a = new Audio(URL.createObjectURL(new Blob([FICHIERS[n]], { type: 'audio/ogg; codecs=opus' }))); a.loop = TOURNE.includes(n); p = { a, k: 0, joue: false, finie: false, absent: 0 }; const q = p; a.onended = () => { q.finie = true; q.k = 0; q.joue = false; }; this.pistes.set(n, p); } return p; }
  private poser(f: File) { const p = this.piste('boss'); this.nom = f.name; p.a.src = URL.createObjectURL(f); p.a.onerror = () => { if (this.nom) void this.oublier(); }; this.surNom(); }
  async choisir(f: File) { this.poser(f); try { await garder(f); } catch { /* navigation privée : à rechoisir la prochaine fois */ } }
  /** Revient au thème du jeu. */
  async oublier() { this.nom = ''; const p = this.pistes.get('boss'); if (p) { p.a.onerror = null; p.a.pause(); this.pistes.delete('boss'); } this.surNom(); try { await garder(); } catch { /* rien à effacer */ } }
  pause() { for (const p of this.pistes.values()) p.a.pause(); }
  /** Thèmes en cours et leur force, pour les essais. */
  get etat() { return [...this.pistes].filter(([, p]) => p.joue).map(([n, p]) => `${n} ${p.k.toFixed(2)}`); }
  avancer(dt: number, veut: Airs) {
    for (const n of Object.keys(veut) as Air[]) if (veut[n]! > 0) this.piste(n); const geste = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
    for (const [n, p] of this.pistes) {
      const but = veut[n] ?? 0; if (but <= 0) { p.absent += dt; if (p.absent > OUBLI || TOURNE.includes(n)) p.finie = false; } else p.absent = 0; if (p.finie) continue;
      const [monte, baisse] = RYTHME[n] ?? [5, 8]; p.k = but > p.k ? Math.min(but, p.k + dt / monte) : Math.max(but, p.k - dt / baisse);
      if (p.k <= 0.001 && but <= 0) { p.k = 0; if (p.joue) { p.joue = false; p.a.pause(); if (!TOURNE.includes(n)) p.finie = true; } continue; }
      if (!geste) { p.k = 0; continue; } if (!p.joue) { p.joue = true; p.a.currentTime = 0; } if (p.a.paused) p.a.play().catch(() => { /* le navigateur attend un geste */ }); p.a.volume = Math.min(1, p.k ** 1.4 * this.volume * 0.75);
    }
  }
}
