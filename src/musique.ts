// La musique du boss. Elle n'est jamais dans le jeu ni dans le dépôt : le joueur choisit son propre fichier, le navigateur le garde.
// Sinon, le jeu cherche `musiques/boss.mp3` à côté de la page. Sans fichier, les nappes d'ambiance suffisent.
const BASE = 'low-ruins', RAYON = 'musique', CLE = 'boss';
const base = () => new Promise<IDBDatabase>((ok, non) => { const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore(RAYON); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const lire = async () => { const b = await base(); return new Promise<File | undefined>((ok, non) => { const r = b.transaction(RAYON).objectStore(RAYON).get(CLE); r.onsuccess = () => ok(r.result as File | undefined); r.onerror = () => non(r.error); }); };
const garder = async (f: File) => { const b = await base(); return new Promise<void>((ok, non) => { const t = b.transaction(RAYON, 'readwrite'); t.objectStore(RAYON).put(f, CLE); t.oncomplete = () => ok(); t.onerror = () => non(t.error); }); };

export class Musique {
  private a = new Audio(); private k = 0; private lancee = false; private url = '';
  /** Volume général du jeu, 0 à 1. */ volume = 0.7; /** Vrai si un fichier lisible est prêt. */ prete = false; nom = ''; surNom: () => void = () => {};
  constructor() {
    this.a.loop = true; this.a.preload = 'auto'; this.a.oncanplay = () => { this.prete = true; this.surNom(); }; this.a.onerror = () => { this.prete = false; this.nom = ''; this.surNom(); };
    lire().then((f) => { if (f) this.poser(f); else this.a.src = 'musiques/boss.mp3'; }).catch(() => { this.a.src = 'musiques/boss.mp3'; });
  }
  private poser(f: File) { if (this.url) URL.revokeObjectURL(this.url); this.nom = f.name; this.a.src = this.url = URL.createObjectURL(f); }
  /** Le joueur a choisi un fichier. Il reste en mémoire pour les prochaines fois, si le navigateur le permet. */
  async choisir(f: File) { this.poser(f); try { await garder(f); } catch { /* navigation privée : à rechoisir la prochaine fois */ } }
  pause() { this.a.pause(); }
  /** `but` de 0 à 1 : elle monte vite, elle s'éteint lentement, et reprend du début à chaque nouvelle rencontre. */
  avancer(dt: number, but: number) {
    if (!this.prete) return; this.k += (but - this.k) * (1 - Math.exp(-dt * (but > this.k ? 1.6 : 0.7))); if (but === 0 && this.k < 0.01) { this.k = 0; if (this.lancee) { this.a.pause(); this.lancee = false; } return; }
    if (!this.lancee) { this.lancee = true; this.a.currentTime = 0; } if (this.a.paused) this.a.play().catch(() => { /* pas encore de geste du joueur */ }); this.a.volume = Math.min(1, Math.max(0, this.k * this.volume * 0.75));
  }
}
