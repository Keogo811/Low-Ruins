// Bruitages : de vraies prises pour les mécanismes, les pas et les coups (sons/SOURCES.md) ; voix, tirs et ambiances sont calculés.
import { SR, coupDeFeu, geste, haleine, pas as synthPas, brasier, CRIS, GESTES, type Onde, type Souffle, type Tir } from './synthese';
import BANQUE from '../sons/banque.ogg';
import TABLE from './banque.json';
import PEUR from '../sons/peur.ogg';
import TABLE_PEUR from './peur.json';

/** Un morceau de son prêt à jouer. */
interface Extrait { b: AudioBuffer; de?: number; d?: number }
const PRISES = TABLE as unknown as Record<string, [number, number][]>;
/** Les sons de l'arc I, montés par outils/peur.py. */
const EFFROI = TABLE_PEUR as unknown as Record<string, [number, number][]>;
/** Chaque ombre garde sa voix : on apprend à la reconnaître. [nom, volume, vitesse] */
export type Moment = 'rode' | 'vu' | 'bond' | 'blesse' | 'mort' | 'mur';
type Voix = Record<Moment, [string, number, number][]>;
const VOIX: Voix[] = [
  { rode: [['gargouille', 0.6, 1], ['gorge', 0.7, 1], ['avale', 0.5, 1]], vu: [['grogne', 0.9, 1]], bond: [['hurle', 0.75, 0.85]], blesse: [['gargouille', 0.8, 1.5]], mort: [['gorge', 0.9, 0.7], ['gargouille', 0.9, 0.7]], mur: [['gorge', 0.6, 1.3]] },
  { rode: [['fredon', 0.42, 1.2], ['hoquet', 0.5, 1], ['rire', 0.4, 0.62]], vu: [['hoquet', 0.8, 1.25], ['ouEsTu', 0.6, 0.7]], bond: [['cri', 0.45, 1.3]], blesse: [['pleurs', 0.6, 1.7]], mort: [['pleurs', 0.7, 1.15], ['chant', 0.5, 0.5]], mur: [['rire', 0.45, 1.25]] },
  { rode: [['insecte', 0.6, 1], ['machoire', 0.6, 1], ['dents', 0.5, 1]], vu: [['insecte', 0.9, 1.7], ['dents', 0.8, 0.7]], bond: [['insecte', 0.9, 2.2], ['cri', 0.32, 1.7]], blesse: [['machoire', 0.9, 1.5]], mort: [['insecte', 0.9, 0.5], ['machoire', 0.9, 0.7]], mur: [['ongles', 0.6, 1]] },
  { rode: [['murmure', 0.7, 1], ['sifflement', 0.4, 0.9], ['souffleOuEsTu', 0.6, 0.8]], vu: [['aspire', 0.6, 1.2]], bond: [['sifflement', 0.6, 1.9], ['murmure', 0.9, 1.7]], blesse: [['aspire', 0.7, 1.7]], mort: [['sifflement', 0.6, 0.6], ['murmure', 0.9, 0.6]], mur: [['murmure', 0.6, 1.3], ['ongles', 0.45, 1.4]] },
  { rode: [['grogne', 0.6, 0.9], ['machoire', 0.5, 0.7], ['ongles', 0.4, 0.7]], vu: [['hurle', 0.8, 1.1]], bond: [['grogne', 1, 1.5]], blesse: [['hurle', 0.6, 1.6]], mort: [['grogne', 1, 0.55]], mur: [['grogne', 0.5, 1.2], ['ongles', 0.5, 0.9]] },
];
/** Ce qu'on entend au loin, selon l'endroit. [nom, volume, vitesse min, vitesse max] */
export type Zone = 'ville' | 'vallee' | 'mer' | 'nef' | 'desert' | 'oasis' | 'clos';
const LOINTAINS: Record<Zone, [string, number, number, number][]> = {
  ville: [['ferraille', 0.6, 0.6, 1], ['grince', 0.55, 0.5, 0.9], ['eboulis', 0.7, 0.6, 1], ['porte', 0.6, 0.6, 0.9], ['sifflement', 0.2, 0.3, 0.5], ['murmure', 0.22, 0.5, 0.8], ['cloche', 0.3, 0.7, 0.9]],
  vallee: [['eboulis', 0.7, 0.5, 0.9], ['grince', 0.6, 0.35, 0.6], ['colosse', 0.7, 0.6, 0.9], ['sifflement', 0.28, 0.25, 0.4], ['os', 0.6, 0.4, 0.7], ['avale', 0.4, 0.35, 0.5]],
  mer: [['ferraille', 0.55, 0.35, 0.6], ['grince', 0.6, 0.3, 0.5], ['colosse', 0.5, 0.45, 0.7], ['fredon', 0.2, 0.5, 0.7], ['cloche', 0.35, 0.5, 0.7], ['chant', 0.16, 0.45, 0.6]],
  desert: [['sifflement', 0.24, 0.2, 0.34], ['colosse', 0.5, 0.32, 0.55], ['murmure', 0.22, 0.35, 0.6], ['ferraille', 0.3, 0.35, 0.55], ['sirene', 0.24, 0.55, 0.8], ['homme', 0.26, 0.7, 0.95], ['plainte', 0.55, 0.5, 0.9], ['tambour', 0.6, 0.7, 0.95], ['choeur', 0.2, 0.6, 0.85], ['nourrisson', 0.14, 0.6, 0.85]],
  clos: [['grince', 0.6, 0.4, 0.8], ['ongles', 0.4, 0.5, 0.9], ['foule', 0.42, 0.7, 1], ['porte', 0.6, 0.5, 0.8], ['nourrisson', 0.24, 0.7, 0.95], ['plainte', 0.55, 0.45, 0.8], ['tambour', 0.65, 0.8, 1], ['gorge', 0.35, 0.6, 0.9], ['homme', 0.24, 0.6, 0.9], ['machoire', 0.3, 0.5, 0.8], ['fredon', 0.22, 0.6, 0.85]],
  oasis: [['fredon', 0.2, 0.7, 0.9], ['chant', 0.16, 0.6, 0.8], ['sifflement', 0.12, 0.3, 0.4]],
  nef: [['murmure', 0.4, 0.5, 0.9], ['cloche', 0.45, 0.5, 0.8], ['porte', 0.5, 0.5, 0.7], ['fredon', 0.25, 0.6, 0.8], ['grince', 0.4, 0.4, 0.7]],
};

export class Son {
  private c?: AudioContext;
  private sortie!: GainNode;
  private echo!: ConvolverNode;
  private bruit!: AudioBuffer;
  private menace!: GainNode;
  private etouffe!: BiquadFilterNode; private maitre!: DynamicsCompressorNode; private general!: GainNode; private sature!: WaveShaperNode; private coups!: GainNode;
  /** Position de la source, dans le repère de la tête : droite, haut, arrière. */
  private rel: [number, number, number] | null = null; private att = 1; private sourd = 0;
  private lit = new Map<string, AudioBuffer[]>(); private dernier = new Map<string, number>(); private ambiance!: GainNode; private flamme?: { g: GainNode };
  private grattage = 0; private prises?: AudioBuffer; private loin = 4; private nappe?: { g: GainNode; f: BiquadFilterNode }; private rafale = 9;
  /** Où l'on est, et la tension de l'instant (0 à 1) : l'ambiance suit. */
  zone: Zone = 'ville'; tension = 0;
  /** On marche dans le sable. */ sable = false;
  /** Rumeurs permises, choisies par l'histoire, et secondes entre deux. `null` : celles du lieu, serrées. */ repertoire: [string, number, number, number][] | null = null; cadence: [number, number] = [20, 40];
  volume = 0.7;

  /** Arc I : rien ne sonne que ce que l'histoire demande. Ni vent, ni bourdon, ni rumeurs. */ sobre = false;
  private effrois?: AudioBuffer; private fonds = new Map<string, { g: GainNode; k: number }>();
  /** Un son de l'arc I. `gain` 1 : tel que monté. */
  acte(nom: string, gain = 1, vitesse = 1, echo = 0) { const l = EFFROI[nom]; if (!this.pret || !l || !this.effrois) return; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.dernier.get(nom)) i = (i + 1) % l.length; this.dernier.set(nom, i); this.jouer({ b: this.effrois, de: l[i][0], d: l[i][1] }, gain * 0.8, { vitesse: vitesse * (0.98 + Math.random() * 0.04), echo }); }
  /** Un fond en boucle, qui monte et descend sans se faire remarquer. */
  fond(nom: string, k: number, lent = 2.2) { if (!this.pret || !this.effrois) return; const c = this.c!; let f = this.fonds.get(nom); if (!f) { if (k <= 0.001) return; const s = c.createBufferSource(), g = c.createGain(), [a, d] = EFFROI[nom][0]; s.buffer = this.effrois; s.loop = true; s.loopStart = a + 0.003; s.loopEnd = a + d - 0.003; g.gain.value = 0; s.connect(g).connect(this.sortie); s.start(0, a + 0.01); this.fonds.set(nom, f = { g, k: -1 }); } if (Math.abs(f.k - k) < 0.004) return; f.k = k; f.g.gain.setTargetAtTime(k, c.currentTime, lent * 0.45); }
  /** Tout s'arrête, tout de suite. C'est ce qu'on entend le mieux. */
  couper(d = 0.12) { if (!this.c) return; for (const f of this.fonds.values()) { f.k = -1; f.g.gain.cancelScheduledValues(this.c.currentTime); f.g.gain.setTargetAtTime(0, this.c.currentTime, d); } }

  demarrer() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch (e) { console.error('Son indisponible :', e); return; }
    const c = this.c, n = c.sampleRate;
    this.sortie = c.createGain(); this.etouffe = c.createBiquadFilter(); this.etouffe.type = 'lowpass'; this.etouffe.frequency.value = 20000; this.maitre = c.createDynamicsCompressor(); this.maitre.threshold.value = -9; this.maitre.ratio.value = 9; this.maitre.attack.value = 0.001; this.maitre.release.value = 0.16; this.general = c.createGain(); this.general.gain.value = this.volume;
    // limiteur : rien ne dépasse jamais 0,85, même quand tout hurle à la fois
    const lim = c.createWaveShaper(), cl = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cl[i] = Math.tanh(x * 1.6) * 0.92; } lim.curve = cl;
    this.sortie.connect(this.etouffe).connect(this.maitre).connect(lim).connect(this.general).connect(c.destination);
    this.sature = c.createWaveShaper(); const co = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5 - 1) * 5; co[i] = Math.tanh(x); } this.sature.curve = co; this.sature.connect(this.maitre);
    this.coups = c.createGain(); this.coups.gain.value = 1.25; this.coups.connect(this.maitre);
    this.bruit = c.createBuffer(1, n * 3, n);
    const b = this.bruit.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    // réverbération longue : l'espace est immense et vide
    const ri = c.createBuffer(2, n * 4, n);
    for (let k = 0; k < 2; k++) { const d = ri.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.echo = c.createConvolver(); this.echo.buffer = ri;
    const ge = c.createGain(); ge.gain.value = 0.5; this.echo.connect(ge).connect(this.sortie);
    this.ambiance = c.createGain(); this.ambiance.connect(this.sortie);
    // vent
    for (const [f, q, g, v] of [[260, 1.2, 0.1, 0.07], [620, 3, 0.03, 0.11]]) {
      const s = this.source(true), fi = c.createBiquadFilter(), ga = c.createGain(), l = c.createOscillator(), lg = c.createGain(), lf = c.createGain();
      fi.type = 'bandpass'; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = g;
      l.frequency.value = v; lg.gain.value = g * 0.6; lf.gain.value = f * 0.35; l.connect(lg).connect(ga.gain); l.connect(lf).connect(fi.frequency); l.start();
      s.connect(fi).connect(ga).connect(this.ambiance); s.start();
    }
    // bourdon grave, à peine audible, qui enfle avec le danger
    this.menace = c.createGain(); this.menace.gain.value = 0.02;
    const pb = c.createBiquadFilter(); pb.type = 'lowpass'; pb.frequency.value = 170;
    for (const f of [41.2, 41.7, 61.9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(pb); o.start(); }
    pb.connect(this.menace).connect(this.ambiance);
  }

  regler(v: number) { this.volume = v; if (this.c) this.general.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  /** Joue des sons depuis un point, au casque : droite, haut, arrière (mètres). `force` de 0 à 1. */
  depuis(rel: [number, number, number], force: number, f: () => void) { const [r, a] = [this.rel, this.att]; this.rel = rel; this.att = force; f(); this.rel = r; this.att = a; }
  /** Même endroit, mais plus tard. */
  private apres(ms: number, f: () => void) { const r = this.rel, a = this.att; setTimeout(() => { const [r0, a0] = [this.rel, this.att]; this.rel = r; this.att = a; f(); this.rel = r0; this.att = a0; }, ms); }
  /** Entrée où brancher un son : placé dans l'espace, et assourdi par la distance. */
  private entree(vers: AudioNode = this.sortie): AudioNode {
    if (!this.rel) return vers; const c = this.c!, p = c.createPanner(), l = c.createBiquadFilter(), n = Math.hypot(...this.rel) || 1; p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0;
    p.positionX.value = this.rel[0] / n; p.positionY.value = this.rel[1] / n; p.positionZ.value = this.rel[2] / n; l.type = 'lowpass'; l.frequency.value = 900 + 17000 * this.att ** 0.8; l.connect(p).connect(vers); return l;
  }

  private travaux: (() => void)[] = []; private commandes = new Set<string>(); private occupe = false;
  /** Un calcul à la fois, entre deux images. */
  private travailler() { if (this.occupe) return; this.occupe = true; const f = () => { this.travaux.shift()?.(); if (this.travaux.length) setTimeout(f, 40); else this.occupe = false; }; setTimeout(f, 40); }
  private fabriquer(cle: string, f: (g: number) => Onde) {
    let l = this.lit.get(cle); if (!l) this.lit.set(cle, l = []); const o = f(l.length * 97 + cle.length * 13 + 5), b = new AudioBuffer({ numberOfChannels: o.length, length: o[0].length, sampleRate: SR }); o.forEach((v, i) => b.copyToChannel(v as Float32Array<ArrayBuffer>, i)); l.push(b); return b;
  }
  /** Échantillons calculés une fois, puis réutilisés. */
  private tampon(cle: string, n: number, f: (g: number) => Onde) {
    const l = this.lit.get(cle) ?? []; if (!l.length) return this.fabriquer(cle, f);
    if (l.length < n && !this.commandes.has(cle)) { this.commandes.add(cle); this.travaux.push(() => { this.commandes.delete(cle); this.fabriquer(cle, f); }); this.travailler(); } // une variante de plus, mais plus tard
    let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.dernier.get(cle)) i = (i + 1) % l.length; this.dernier.set(cle, i); return l[i];
  }
  /** Une prise réelle si la banque l'a, sinon la version calculée. */
  private prise(nom: string): Extrait | null {
    const l = PRISES[nom]; if (l && this.prises) { let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.dernier.get(nom)) i = (i + 1) % l.length; this.dernier.set(nom, i); return { b: this.prises, de: l[i][0], d: l[i][1] }; }
    if (CRIS[nom]) return { b: this.tampon('v:' + nom, 3, CRIS[nom]) }; if (GESTES[nom]) return { b: this.tampon('g:' + nom, 3, (g) => geste(nom, g)) }; return null;
  }
  private jouer(x: AudioBuffer | Extrait, gain: number, o: { vitesse?: number; echo?: number; vers?: AudioNode } = {}) {
    const e: Extrait = 'b' in x ? x : { b: x }, c = this.c!, s = c.createBufferSource(), g = c.createGain(); s.buffer = e.b; s.playbackRate.value = o.vitesse ?? 0.97 + Math.random() * 0.06; g.gain.value = gain * this.att; s.connect(g).connect(this.entree(o.vers)); if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; g.connect(e).connect(this.echo); } if (e.de === undefined) s.start(); else s.start(0, e.de, e.d); return s;
  }
  private get pret() { return !!this.c && this.c.state === 'running'; }
  /** Prépare les sons dès le menu, par petits morceaux, pour ne jamais figer l'image en jeu. */
  preparer(arme: string, p: Tir) {
    const w = (cle: string, n: number, f: (g: number) => Onde) => { for (let i = 0; i < n; i++) this.travaux.push(() => this.fabriquer(cle, f)); };
    new OfflineAudioContext(1, 1, SR).decodeAudioData(PEUR.slice().buffer).then((b) => { this.effrois = b; }, (e) => console.warn('Sons de l’arc I illisibles :', e));
    new OfflineAudioContext(1, 1, SR).decodeAudioData(BANQUE.slice().buffer).then((b) => { this.prises = b; }, (e) => console.warn('Prises illisibles, sons calculés à la place :', e));
    w('t:' + arme, 3, (g) => coupDeFeu(p, g)); for (const k of ['marche', 'course', 'peur', 'calme'] as Souffle[]) for (const i of [true, false]) w('h:' + k + i, 3, (g) => haleine(k, i, g)); w('pas', 4, (g) => synthPas(g, 0.7)); for (const k of Object.keys(CRIS)) w('v:' + k, ['archet', 'murmure', 'cloche', 'colosse', 'sirene', 'choeur', 'cantique', 'treuil', 'wagonnet', 'plainte', 'foule', 'tambour', 'sonnerie', 'homme', 'nourrisson', 'baleine', 'corne', 'abysse', 'sonar', 'coque'].includes(k) ? 1 : 2, CRIS[k]); w('g:gaz', 1, (g) => geste('gaz', g)); this.travailler();
  }
  /** Une voix des ombres. */
  cri_(nom: string, gain = 0.5, vitesse = 1, echo = 0.5) { const e = this.pret && this.prise(nom); if (e) this.jouer(e, gain, { vitesse: vitesse * (0.95 + Math.random() * 0.1), echo }); }
  geste(nom: string, gain = 0.6, vers?: AudioNode) { const e = this.pret && this.prise(nom); if (e) this.jouer(e, gain, { vers }); }
  /** Voix d'une ombre : `qui` choisit sa famille, `grand` la fait descendre dans les graves. */
  ombre(qui: number, m: Moment, f = 1, grand = 1) { const l = VOIX[Math.floor(Math.abs(qui)) % VOIX.length][m], [n, g, v] = l[Math.floor(Math.random() * l.length)]; this.cri_(n, g * f, (v * (0.93 + (Math.abs(qui * 7.3) % 1) * 0.16)) / grand ** 0.45, 0.45); }
  /** Le monde retient son souffle : l'ambiance s'éteint, puis revient. */
  silence(d: number) { if (!this.c || this.sobre) return; const g = this.ambiance.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.02, t, 0.5); g.setTargetAtTime(1, t + d, 1.6); }
  pause() { void this.c?.suspend(); }

  private source(boucle = false) { const s = this.c!.createBufferSource(); s.buffer = this.bruit; s.loop = boucle; s.loopEnd = 3; return s; }

  private souffle(f: number, q: number, gain: number, duree: number, type: BiquadFilterType = 'bandpass', echo = 0, vitesse = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, s = this.source(), fi = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    fi.type = type; fi.frequency.value = f; fi.Q.value = q; s.playbackRate.value = vitesse;
    g.gain.setValueAtTime(Math.max(0.0002, gain * this.att), t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(fi).connect(g).connect(this.entree());
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    s.start(t, Math.random() * 2, duree + 0.05);
  }

  pas(course: boolean, gain = 1) { if (this.sable) { this.pasSable(course, gain); return; } if (this.pret) { const v = 0.88 + Math.random() * 0.2; if (this.prises) this.jouer(this.prise('pas')!, (course ? 0.5 : 0.27) * gain, { vitesse: v, echo: 0.09 }); this.jouer(this.tampon('pas', 7, (g) => synthPas(g, 0.7)), (course ? 0.2 : 0.12) * gain, { vitesse: v, echo: 0.05 }); if (gain <= 1 && Math.random() < (course ? 0.7 : 0.25)) this.geste('barda', course ? 0.13 : 0.06); } }

  /** Le sable s'enfonce, crisse, puis coule. */
  private pasSable(course: boolean, gain: number) {
    if (!this.pret) return; const k = (course ? 1.5 : 1) * gain, v = 0.85 + Math.random() * 0.3; this.souffle(420 * v, 0.7, 0.2 * k, 0.17, 'bandpass', 0.03, 0.7); this.souffle(2300 * v, 0.8, 0.055 * k, 0.12, 'bandpass', 0.02); this.apres(course ? 70 : 120, () => this.souffle(1500 * v, 0.6, 0.045 * k, 0.26, 'bandpass', 0.03, 0.8)); this.grave(74 * v, 42, 0.1 * k, 0.09);
    if (gain <= 1 && Math.random() < (course ? 0.7 : 0.25)) this.geste('barda', course ? 0.13 : 0.06);
  }
  /** Nappes continues, montées et baissées en douceur : pyramides, tempête, ver sous le sable, oasis. */
  private couches = new Map<string, GainNode>();
  couche(nom: 'pyramide' | 'tempete' | 'ver' | 'oasis' | 'angoisse' | 'flot' | 'sourd' | 'mine' | 'cristaux' | 'caverne' | 'neant' | 'ressac' | 'large' | 'abysse' | 'orage' | 'ruines', k: number) {
    if (!this.pret) return; const c = this.c!; let g = this.couches.get(nom);
    if (!g) {
      if (k <= 0.001) return; g = c.createGain(); g.gain.value = 0; g.connect(this.sortie); this.couches.set(nom, g); const G = g;
      const osc = (f: number, a: number, type: OscillatorType = 'sine', lfo = 0.1) => { const o = c.createOscillator(), q = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = type; o.frequency.value = f; q.gain.value = a; l.frequency.value = lfo; lg.gain.value = a * 0.6; l.connect(lg).connect(q.gain); o.connect(q).connect(G); o.start(); l.start(); }, vent = (f: number, q: number, a: number, type: BiquadFilterType, lfo: number) => { const s = this.source(true), b = c.createBiquadFilter(), v = c.createGain(), l = c.createOscillator(), lg = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = a; l.frequency.value = lfo; lg.gain.value = f * 0.4; l.connect(lg).connect(b.frequency); l.start(); s.connect(b).connect(v).connect(G); s.start(); };
      if (nom === 'pyramide') { osc(36.7, 0.5, 'sine', 0.07); osc(55.2, 0.3, 'triangle', 0.11); osc(73.9, 0.14, 'triangle', 0.19); osc(441, 0.012, 'sine', 0.23); osc(587, 0.009, 'sine', 0.31); }
      if (nom === 'tempete') { vent(420, 0.8, 0.8, 'bandpass', 0.21); vent(1300, 2.2, 0.28, 'bandpass', 0.33); vent(3800, 0.5, 0.09, 'highpass', 0.13); vent(110, 0.7, 0.9, 'lowpass', 0.09); }
      if (nom === 'ver') { vent(95, 0.8, 1.5, 'lowpass', 2.3); osc(31, 0.7, 'sine', 3.1); osc(46.5, 0.35, 'triangle', 4.7); vent(700, 0.7, 0.12, 'bandpass', 1.7); }
      if (nom === 'angoisse') { for (const [f, a, l] of [[38.9, 0.6, 0.9], [41.2, 0.5, 0.63], [58.3, 0.24, 0.17], [61.7, 0.2, 0.23], [466, 0.018, 0.09], [493, 0.016, 0.13], [1244, 0.007, 0.21], [1318, 0.006, 0.29]]) osc(f, a, f < 100 ? 'triangle' : 'sine', l); vent(160, 1.4, 0.16, 'bandpass', 0.31); }
      if (nom === 'sourd') { const sh = c.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 3.2); sh.curve = cu; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 135; sh.connect(lp).connect(G); for (const [f, a, l] of [[27.5, 0.55, 0.31], [29.1, 0.5, 0.23], [41.2, 0.4, 1.35], [55, 0.3, 0.47], [82.4, 0.12, 0.7]]) { const o = c.createOscillator(), q = c.createGain(), m = c.createOscillator(), mg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; q.gain.value = a; m.frequency.value = l; mg.gain.value = a * 0.7; m.connect(mg).connect(q.gain); o.connect(q).connect(sh); o.start(); m.start(); } vent(58, 1.1, 2.4, 'lowpass', 0.4); }
      if (nom === 'mine') { vent(120, 0.9, 0.9, 'lowpass', 0.07); vent(520, 3, 0.1, 'bandpass', 0.05); osc(49, 0.35, 'triangle', 0.09); osc(51.9, 0.25, 'sine', 0.06); }
      if (nom === 'cristaux') { for (const [f, a, l] of [[146.8, 0.3, 0.05], [220, 0.26, 0.08], [293.7, 0.2, 0.11], [440, 0.14, 0.07], [554.4, 0.09, 0.13], [659.3, 0.08, 0.09], [987.8, 0.035, 0.17], [1318.5, 0.02, 0.23]]) { osc(f, a, 'sine', l); osc(f * 1.003, a * 0.6, 'sine', l * 1.3); } g.connect(this.echo); }
      if (nom === 'caverne') { for (const [f, a, l] of [[98, 0.4, 0.04], [146.8, 0.3, 0.06], [196, 0.26, 0.05], [246.9, 0.18, 0.08], [293.7, 0.16, 0.07], [392, 0.1, 0.11], [587.3, 0.05, 0.13]]) { osc(f, a, 'triangle', l); osc(f * 0.997, a * 0.5, 'sine', l * 1.7); } vent(900, 0.4, 0.05, 'bandpass', 0.08); g.connect(this.echo); }
      if (nom === 'neant') { osc(27.5, 0.8, 'sine', 0.13); osc(29, 0.6, 'sine', 0.11); osc(1864, 0.012, 'sine', 0.05); osc(1975, 0.01, 'sine', 0.07); }
      if (nom === 'ressac') { vent(330, 0.4, 1.3, 'lowpass', 0.11); vent(1500, 0.5, 0.32, 'bandpass', 0.11); vent(4200, 0.4, 0.09, 'highpass', 0.13); }
      if (nom === 'large') { vent(260, 0.5, 0.9, 'lowpass', 0.17); vent(760, 0.9, 0.34, 'bandpass', 0.29); vent(2400, 0.7, 0.05, 'bandpass', 0.41); }
      if (nom === 'abysse') { osc(24.5, 0.8, 'sine', 0.06); osc(36.7, 0.5, 'triangle', 0.09); osc(38.1, 0.4, 'sine', 0.07); osc(155.6, 0.05, 'sine', 0.11); osc(164.8, 0.045, 'sine', 0.08); vent(85, 1.2, 1.3, 'lowpass', 0.05); g.connect(this.echo); }
      if (nom === 'orage') { vent(200, 0.6, 1.5, 'lowpass', 0.19); vent(900, 0.7, 0.6, 'bandpass', 0.37); vent(5200, 0.3, 0.28, 'highpass', 0.23); osc(32.7, 0.5, 'sine', 0.4); }
      if (nom === 'ruines') { vent(170, 0.8, 0.9, 'lowpass', 0.07); vent(640, 5, 0.12, 'bandpass', 0.05); vent(1500, 9, 0.05, 'bandpass', 0.11); osc(30.9, 0.55, 'triangle', 0.05); osc(46.2, 0.3, 'triangle', 0.08); osc(65.4, 0.12, 'sawtooth', 0.03); osc(233, 0.02, 'sine', 0.07); osc(247, 0.018, 'sine', 0.09); g.connect(this.echo); }
      if (nom === 'flot') { vent(240, 0.5, 1.6, 'lowpass', 0.7); vent(900, 0.6, 0.6, 'bandpass', 1.1); vent(3200, 0.5, 0.2, 'highpass', 0.9); osc(43, 0.5, 'sine', 2.2); }
      if (nom === 'oasis') { for (const [f, a, l] of [[220, 0.3, 0.07], [277.2, 0.22, 0.11], [329.6, 0.2, 0.05], [493.9, 0.09, 0.13], [830.6, 0.03, 0.17]]) osc(f, a, 'sine', l); g.connect(this.echo); }
    }
    const max = { pyramide: 0.3, tempete: 0.55, ver: 0.8, oasis: 0.09, angoisse: 0.2, flot: 0.75, sourd: 0.62, mine: 0.3, cristaux: 0.13, caverne: 0.15, neant: 0.4, ressac: 0.4, large: 0.34, abysse: 0.42, orage: 0.6, ruines: 0.34 }[nom]; g.gain.setTargetAtTime(Math.max(0, Math.min(1, k)) * max, c.currentTime, 0.5);
  }
  verre_() { this.cri_('verre', 0.75, 0.9 + Math.random() * 0.3, 0.35); }
  os() { this.craque(); }
  /** Un pas de trop, juste derrière. */
  pasDeTrop() { this.depuis([Math.random() - 0.5, -0.6, 1.2], 0.9, () => { this.pas(false, 1.6); this.apres(420, () => this.pas(false, 1.1)); }); }
  /** Une respiration qui n'est pas la tienne. */
  halete(cote: number) { this.depuis([cote, 0.1, 0.5], 0.8, () => { for (let i = 0; i < 3; i++) this.apres(i * 1500, () => { this.cri_('gorge', 0.32, 0.8, 0); this.apres(760, () => this.cri_('aspire', 0.16, 0.6, 0)); }); }); }
  /** Le cri d'un ver : plus un effondrement qu'une voix. */
  ver(f: number) { this.cri_('colosse', 1.1 * f, 0.42, 1); this.cri_('grogne', 0.5 * f, 0.3, 1); this.grave(52, 19, 0.9 * f, 2.2, 0.7); this.souffle(240, 0.6, 0.8 * f, 2.4, 'lowpass', 0.7); }

  eau(course: boolean) { this.souffle(900 + Math.random() * 500, 0.9, course ? 0.3 : 0.17, 0.22, 'bandpass', 0.25, 0.8); this.souffle(2600, 0.8, 0.04, 0.3, 'highpass', 0.15); }

  /** Coup de feu : l'arme joue très près, l'oreille encaisse, la plaine répond. */
  tir(arme: string, p: Tir, force = 1) {
    if (!this.pret) return; const c = this.c!, t = c.currentTime;
    this.jouer(this.tampon('t:' + arme, 4, (g) => coupDeFeu(p, g)), 1.5 * force, { vers: this.coups, vitesse: 0.975 + Math.random() * 0.05 });
    // coup au sternum
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(p.f0 * 0.9, t); o.frequency.exponentialRampToValueAtTime(27, t + 0.2); g.gain.setValueAtTime(1.1 * p.basse * force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g).connect(this.coups); o.start(t); o.stop(t + 0.36);
    this.sourd = Math.min(1, this.sourd + 0.2 * force); const fr = this.etouffe.frequency; fr.cancelScheduledValues(t); fr.setValueAtTime(420, t); fr.exponentialRampToValueAtTime(20000, t + 0.5 + this.sourd * 1.2);
    if (this.sourd > 0.3) { const s2 = c.createOscillator(), g2 = c.createGain(); s2.frequency.value = 5350; g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.012 * this.sourd, t + 0.12); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1 + this.sourd * 1.6); s2.connect(g2).connect(this.maitre); s2.start(t); s2.stop(t + 2.8); }
  }
  prechauffer(arme: string, p: Tir) { if (this.lit.has('t:' + arme) || this.commandes.has('p' + arme)) return; this.commandes.add('p' + arme); for (let i = 0; i < 3; i++) this.travaux.unshift(() => this.fabriquer('t:' + arme, (g) => coupDeFeu(p, g))); this.travailler(); }
  /** L'enrayage passe par-dessus la surdité : on doit le reconnaître les yeux fermés. */
  mecanique(n: string, arme = '') { const k = PRISES[arme + ':' + n] ? arme + ':' + n : n, g: Record<string, number> = { tissu: 0.4, enraye: 1.1, lame: 0.6, pousse: 0.7, douille: 0.4, gaz: 0.5, chute: 0.6, bande: 0.7 }; this.geste(k, g[n] ?? 0.85, n === 'enraye' ? this.maitre : undefined); }
  douille(f: number, etui = false) { const e = this.pret && this.prise(etui ? 'etui' : 'douille'); if (e) this.jouer(e, 0.3 * f, { vitesse: 0.88 + Math.random() * 0.25, echo: 0.25 }); }
  /** Lance-flammes : intensité 0 à 1. */
  feu(k: number) {
    if (!this.pret) return; const c = this.c!; if (!this.flamme) { if (k <= 0) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.tampon('brasier', 1, brasier); s.loop = true; g.gain.value = 0; s.connect(g).connect(this.maitre); s.start(); this.flamme = { g }; }
    this.flamme.g.gain.setTargetAtTime(k * 0.95, c.currentTime, k > 0 ? 0.05 : 0.18);
  }
  /** Poste de radio : souffle, sifflement d'accord, une voix qui passe. */
  poste() { this.souffle(1900 + Math.random() * 1500, 1.2, 0.22, 1.2); if (Math.random() < 0.45) this.cri_(Math.random() < 0.5 ? 'chant' : 'ouEsTu', 0.42, 0.85, 0.2); else this.bug(0.6); }
  fend() { this.geste('fend', 0.55); }
  /** Impact au corps à corps : poing, botte ou métal. */
  heurte(n: 'choc' | 'botte' | 'crosse' = 'choc') { this.geste(n, 1.05, this.maitre); this.grave(78, 38, 0.45, 0.14); }
  /** Un corps retombe. */
  tombe() { this.geste('tombe', 0.8); }
  /** Tout ce que le joueur émet de la gorge passe par le masque : sourd, creux, tout près. */
  private masque?: BiquadFilterNode;
  private gorge() { if (this.masque) return this.masque; const c = this.c!, l = c.createBiquadFilter(), p = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 850; l.Q.value = 1.2; p.type = 'peaking'; p.frequency.value = 380; p.Q.value = 2.4; p.gain.value = 9; l.connect(p).connect(this.sortie); return this.masque = l; }
  /** Esquive : semelles qui dérapent, tissu, un souffle bref. */
  esquive() { this.geste('dash', 0.85); if (this.pret) this.jouer(this.tampon('h:coursefalse', 4, (g) => haleine('course', false, g)), 0.3); }
  /** Le joueur encaisse. */
  blesse(f: number) { this.geste('choc', 0.7); if (this.c) this.geste('blesse', 0.95 + f * 0.15, this.gorge()); this.grave(80, 30, 0.6, 0.3); this.apres(90, () => this.geste('barda', 0.4)); this.apres(420, () => this.respirer(true, 'peur', 0.36)); }

  /** Respiration du soldat. `f` : à quel point on l'entend. */
  respirer(inspire: boolean, genre: Souffle, f: number) { if (this.pret) this.jouer(this.tampon('h:' + genre + inspire, 4, (g) => haleine(genre, inspire, g)), f * 1.35 * (inspire ? 0.8 : 1), { vitesse: 0.96 + Math.random() * 0.08 }); }
  private grave(f0: number, f1: number, gain: number, d: number, echo = 0, retard = 0) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime + retard, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.sortie);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); } o.start(t); o.stop(t + d + 0.05);
  }
  coeur(s: number) { this.grave(72, 42, 0.5 * s, 0.13); this.grave(62, 38, 0.36 * s, 0.13, 0, 0.17 - s * 0.05); }
  /** Un pas de colosse : `proche` de 0 à 1. */
  seisme(proche: number) { this.grave(58, 24, 0.2 + proche, 1.3, 0.8); this.souffle(130, 0.6, 0.25 + proche * 0.8, 1.1, 'lowpass', 0.7); }
  /** Trompe de l'Apocalypse, très loin. */
  trompe(force = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime, d = 6.5, fi = c.createBiquadFilter(), g = c.createGain(); fi.type = 'lowpass'; fi.Q.value = 1.5; fi.frequency.setValueAtTime(90, t); fi.frequency.linearRampToValueAtTime(620, t + 1.6); fi.frequency.linearRampToValueAtTime(120, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * force, t + 1.1); g.gain.setValueAtTime(0.13 * force, t + 3.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const f of [55, 55.5, 82.6, 110.4, 58.3]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.9); o.frequency.linearRampToValueAtTime(f * 0.9, t + d); o.connect(fi); o.start(t); o.stop(t + d); }
    fi.connect(g); g.connect(this.sortie); g.connect(this.echo);
  }
  /** Erreur numérique : quelques échantillons coincés. */
  bug(force = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, n = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) { const t = c.currentTime + i * 0.045, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = [47, 94, 1310, 2200, 330][Math.floor(Math.random() * 5)]; g.gain.setValueAtTime(0.045 * force, t); g.gain.setValueAtTime(0, t + 0.03); o.connect(g).connect(this.sortie); o.start(t); o.stop(t + 0.035); }
  }
  /** Hurlement : une aspiration à l'envers, un trou, puis le cri. */
  cri(aspire = true) { if (!this.pret) return; if (aspire) this.cri_('aspire', 0.5, 1.5, 0.2); this.apres(aspire ? 620 : 0, () => { this.cri_('cri', 0.95, 0.9 + Math.random() * 0.3, 0.9); this.grave(120, 26, 0.8, 0.9, 0.6); }); }
  /** Bruits d'une ombre proche : jamais deux fois la même chose. */
  rale(f: number) { const h = Math.random(); if (h < 0.3) this.cri_('gorge', 0.75 * f, 0.9 + Math.random() * 0.5); else if (h < 0.5) this.cri_('dents', 0.6 * f); else if (h < 0.7) this.cri_('avale', 0.6 * f, 0.9); else if (h < 0.85) this.cri_('fredon', 0.4 * f, 1.1); else this.cri_('hoquet', 0.5 * f, 0.9); }
  chuchoter(f = 1) { this.cri_('souffleOuEsTu', 0.6 * f, 0.85 + Math.random() * 0.4, 0.3); }
  /** Quelqu'un est juste derrière l'oreille. */
  nuque() { const s = Math.random() < 0.5 ? -1 : 1; this.depuis([s, 0, 0.35], 1, () => { this.cri_('gorge', 0.55, 1.1, 0); this.apres(1300, () => this.cri_('souffleOuEsTu', 0.9, 0.95, 0)); }); }
  craque() { if (this.pret) this.jouer(this.prise('os')!, 0.95, { vitesse: 0.75 + Math.random() * 0.3, echo: 0.3 }); }
  /** Bloc de pierre qui pivote. */
  pierre(f: number) { this.souffle(190, 1.2, 0.5 * f, 0.7, 'lowpass', 0.5, 0.35); this.souffle(620, 2.5, 0.16 * f, 0.5, 'bandpass', 0.4, 0.3); }
  rire(f: number) { this.cri_('rire', 0.55 * f, 1, 0.7); }
  enfant(nom: 'rire' | 'pleurs' | 'ouEsTu' | 'chant', f = 1, vitesse = 1) { this.cri_(nom, 0.5 * f, vitesse, 0.8); }
  archet(f = 1) { this.cri_('archet', 0.3 * f, 0.8 + Math.random() * 0.5, 0.8); }
  parasite(d = 0.4) { this.souffle(4200, 0.4, 0.3, d, 'highpass'); this.souffle(1200, 0.5, 0.2, d); this.bug(1.5); }
  berceuse() { this.cri_('chant', 0.42, 1, 0.8); }
  clic() { this.geste('sec', 0.6); }
  impact() { this.geste('impact', 0.5); }

  /** Crayon qu'on frotte : la voix des ombres. */
  crayon(force: number) { this.souffle(1900 + Math.random() * 2300, 2.6, 0.11 * force, 0.05 + Math.random() * 0.09, 'bandpass', 0.12, 0.7 + Math.random() * 0.8); }
  dechirure() { for (let i = 0; i < 5; i++) this.apres(i * 38, () => this.crayon(1.6)); this.souffle(520, 1, 0.3, 0.5, 'bandpass', 0.6); }
  coup() { this.geste('choc', 0.9); this.souffle(120, 0.7, 0.9, 0.35, 'lowpass', 0.3); }

  /** Quelques notes lentes et lointaines, réservées aux moments forts. */
  notes(suite: number[], ecart = 1.5, force = 1) {
    if (!this.c) return;
    const c = this.c;
    suite.forEach((m, i) => {
      const t = c.currentTime + 0.1 + i * ecart, f = 440 * 2 ** ((m - 69) / 12);
      for (const [k, a] of [[1, 0.1], [2, 0.03], [3.01, 0.012]]) {
        const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * force, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
        o.connect(g); g.connect(this.sortie); g.connect(this.echo); o.start(t); o.stop(t + 3.8);
      }
    });
  }

  /** Le décor vit loin de toi : tôle, éboulis, cloches. Plus la tension monte, plus c'est près et dans ton dos. */
  private lointain() {
    const l = this.repertoire ?? LOINTAINS[this.zone], e = l.filter((x) => x[0] !== this.derniereRumeur), d = e.length ? e : l, [n, g, a, b] = d[Math.floor(Math.random() * d.length)], t = this.tension, an = Math.random() < 0.35 + t * 0.4 ? (Math.random() - 0.5) * 2 : Math.random() * 6.283; this.derniereRumeur = n;
    this.depuis([Math.sin(an) * 10, 1 + Math.random() * 3, Math.cos(an) * 10], 0.28 + Math.random() * 0.25 + t * 0.2, () => this.cri_(n, g * 1.5, a + Math.random() * (b - a), 1.3));
  }
  private derniereRumeur = '';
  /** Bourrasque : le vent monte, passe, retombe. */
  private souffleLong() { const c = this.c!, t = c.currentTime, s = this.source(true), f = c.createBiquadFilter(), g = c.createGain(), d = 4 + Math.random() * 3; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(520, t + d * 0.45); f.frequency.linearRampToValueAtTime(160, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + d * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(this.ambiance); s.start(t); s.stop(t + d); }
  /** Appelé à chaque image avec la distance de l'ombre la plus proche. */
  avancer(dt: number, proche: number, nombre: number) {
    if (!this.c || this.c.state !== 'running') return;
    if (this.sobre) { this.ambiance.gain.setTargetAtTime(0, this.c.currentTime, 0.4); this.sourd = Math.max(0, this.sourd - dt * 0.12); return; }
    const f = nombre ? Math.max(0, 1 - proche / 45) : 0;
    this.menace.gain.setTargetAtTime(0.018 + f * 0.1, this.c.currentTime, 0.6);
    // nappe : un accord faux qu'on ne remarque que lorsqu'il s'arrête
    if (!this.nappe) { const c = this.c, g = c.createGain(), fi = c.createBiquadFilter(); g.gain.value = 0; fi.type = 'lowpass'; fi.frequency.value = 400; for (const [h, a] of [[73.4, 0.5], [77.9, 0.4], [146.2, 0.25], [311.7, 0.12], [329.9, 0.1], [1108, 0.035], [1174, 0.03], [1661, 0.018]]) { const o = c.createOscillator(), og = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = h < 400 ? 'triangle' : 'sine'; o.frequency.value = h; og.gain.value = a; v.frequency.value = 0.05 + Math.random() * 0.13; vg.gain.value = a * 0.7; v.connect(vg).connect(og.gain); o.connect(og).connect(fi); o.start(); v.start(); } fi.connect(g).connect(this.ambiance); g.connect(this.echo); this.nappe = { g, f: fi }; }
    const z = this.tension; this.nappe.g.gain.setTargetAtTime(0.012 + z * z * 0.085, this.c.currentTime, 1.8); this.nappe.f.frequency.setTargetAtTime(260 + z * 2300, this.c.currentTime, 2.2);
    this.loin -= dt; if (this.loin < 0 && this.repertoire) { this.loin = this.cadence[0] + Math.random() * (this.cadence[1] - this.cadence[0]); if (this.repertoire.length) this.lointain(); } else if (this.loin < 0) { this.loin = (this.zone === 'desert' || this.zone === 'clos' ? 3.6 : 5.5) + Math.random() * 7 - z * 2.6; this.lointain(); }
    this.rafale -= dt; if (this.rafale < 0) { this.rafale = 11 + Math.random() * 16; const s = Math.random() < 0.5 ? -1 : 1; this.depuis([s, 0.4, 0.3], 0.5, () => this.cri_('sifflement', 0.16, 0.22 + Math.random() * 0.12, 0.9)); this.souffleLong(); }
    this.grattage -= dt; this.sourd = Math.max(0, this.sourd - dt * 0.12);
    if (f > 0.3 && this.grattage < 0) { this.crayon(f * f * 0.9); this.grattage = 0.05 + Math.random() * 0.4; } // par à-coups, avec des trous
  }
}
