// Tous les sons sont fabriqués par le code : aucun fichier audio à charger.
import type { BruitArme } from './arme';

export class Son {
  private c?: AudioContext;
  private sortie!: GainNode;
  private echo!: ConvolverNode;
  private bruit!: AudioBuffer;
  private menace!: GainNode;
  private etouffe!: BiquadFilterNode; private maitre!: DynamicsCompressorNode; private general!: GainNode; private sature!: WaveShaperNode;
  private pan = 0; private att = 1; private sourd = 0;
  private grattage = 0;
  volume = 0.7;

  demarrer() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch (e) { console.error('Son indisponible :', e); return; }
    const c = this.c, n = c.sampleRate;
    this.sortie = c.createGain(); this.etouffe = c.createBiquadFilter(); this.etouffe.type = 'lowpass'; this.etouffe.frequency.value = 20000; this.maitre = c.createDynamicsCompressor(); this.maitre.threshold.value = -9; this.maitre.ratio.value = 9; this.maitre.attack.value = 0.001; this.maitre.release.value = 0.16; this.general = c.createGain(); this.general.gain.value = this.volume;
    // limiteur : rien ne dépasse jamais 0,85, même quand tout hurle à la fois
    const lim = c.createWaveShaper(), cl = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cl[i] = Math.tanh(x * 1.6) * 0.92; } lim.curve = cl;
    this.sortie.connect(this.etouffe).connect(this.maitre).connect(lim).connect(this.general).connect(c.destination);
    this.sature = c.createWaveShaper(); const co = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5 - 1) * 5; co[i] = Math.tanh(x); } this.sature.curve = co; this.sature.connect(this.maitre);
    this.bruit = c.createBuffer(1, n * 3, n);
    const b = this.bruit.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    // réverbération longue : l'espace est immense et vide
    const ri = c.createBuffer(2, n * 4, n);
    for (let k = 0; k < 2; k++) { const d = ri.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.echo = c.createConvolver(); this.echo.buffer = ri;
    const ge = c.createGain(); ge.gain.value = 0.5; this.echo.connect(ge).connect(this.sortie);
    // vent
    for (const [f, q, g, v] of [[260, 1.2, 0.1, 0.07], [620, 3, 0.03, 0.11]]) {
      const s = this.source(true), fi = c.createBiquadFilter(), ga = c.createGain(), l = c.createOscillator(), lg = c.createGain(), lf = c.createGain();
      fi.type = 'bandpass'; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = g;
      l.frequency.value = v; lg.gain.value = g * 0.6; lf.gain.value = f * 0.35; l.connect(lg).connect(ga.gain); l.connect(lf).connect(fi.frequency); l.start();
      s.connect(fi).connect(ga).connect(this.sortie); s.start();
    }
    // bourdon grave, à peine audible, qui enfle avec le danger
    this.menace = c.createGain(); this.menace.gain.value = 0.02;
    const pb = c.createBiquadFilter(); pb.type = 'lowpass'; pb.frequency.value = 170;
    for (const f of [41.2, 41.7, 61.9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(pb); o.start(); }
    pb.connect(this.menace).connect(this.sortie);
  }

  regler(v: number) { this.volume = v; if (this.c) this.general.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  /** Joue des sons depuis un point : `cote` de -1 à 1, `force` de 0 à 1. */
  depuis(cote: number, force: number, f: () => void) { this.pan = cote; this.att = force; f(); this.pan = 0; this.att = 1; }
  pause() { void this.c?.suspend(); }

  private source(boucle = false) { const s = this.c!.createBufferSource(); s.buffer = this.bruit; s.loop = boucle; s.loopEnd = 3; return s; }

  private souffle(f: number, q: number, gain: number, duree: number, type: BiquadFilterType = 'bandpass', echo = 0, vitesse = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, s = this.source(), fi = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    fi.type = type; fi.frequency.value = f; fi.Q.value = q; s.playbackRate.value = vitesse;
    g.gain.setValueAtTime(Math.max(0.0002, gain * this.att), t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(fi).connect(g); if (this.pan) { const pa = c.createStereoPanner(); pa.pan.value = this.pan; g.connect(pa).connect(this.sortie); } else g.connect(this.sortie);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    s.start(t, Math.random() * 2, duree + 0.05);
  }

  pas(course: boolean) { this.souffle(300 + Math.random() * 160, 0.8, course ? 0.32 : 0.2, 0.13, 'lowpass', 0.1); this.souffle(2300, 0.7, 0.025, 0.09); }

  eau(course: boolean) { this.souffle(900 + Math.random() * 500, 0.9, course ? 0.3 : 0.17, 0.22, 'bandpass', 0.25, 0.8); this.souffle(2600, 0.8, 0.04, 0.3, 'highpass', 0.15); }

  /** 7,63 mm Mauser : claquement supersonique, coup de poing, acier, puis l'écho des ruines. */
  tir() {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime;
    const couche = (type: BiquadFilterType, f0: number, f1: number, q: number, gain: number, d: number, retard = 0, sat = true, ech = 0) => { const s = this.source(), fi = c.createBiquadFilter(), g = c.createGain(), T = t + retard; fi.type = type; fi.Q.value = q; fi.frequency.setValueAtTime(f0, T); fi.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(gain, T); g.gain.exponentialRampToValueAtTime(0.0001, T + d); s.connect(fi).connect(g).connect(sat ? this.sature : this.maitre); if (ech) { const e = c.createGain(); e.gain.value = ech; g.connect(e).connect(this.echo); } s.start(T, Math.random() * 2, d + 0.05); };
    couche('highpass', 2600, 1300, 0.5, 1.5, 0.04); couche('lowpass', 7200, 260, 0.7, 1.7, 0.17, 0.002, true, 1.4); couche('bandpass', 480, 210, 0.8, 1.6, 0.3, 0.004, true, 1.1); couche('lowpass', 210, 60, 0.8, 1.5, 0.5, 0.006, false, 1.2);
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.17); g.gain.setValueAtTime(1.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(g).connect(this.sature); o.start(t); o.stop(t + 0.26);
    couche('bandpass', 3400, 3000, 9, 0.5, 0.03, 0.038, false); couche('bandpass', 2100, 1800, 7, 0.55, 0.045, 0.085, false); // culasse, aller et retour
    for (const [r, k] of [[0.19, 0.34], [0.36, 0.2], [0.61, 0.13], [1.02, 0.07]]) couche('lowpass', 1500, 240, 0.6, k, 0.42, r, false, 0.8);
    // l'oreille se ferme, puis revient avec un sifflement
    this.sourd = Math.min(1, this.sourd + 0.24); const fr = this.etouffe.frequency; fr.cancelScheduledValues(t); fr.setValueAtTime(700, t); fr.exponentialRampToValueAtTime(20000, t + 0.55 + this.sourd * 1.1);
    const s2 = c.createOscillator(), g2 = c.createGain(); s2.frequency.value = 5350; g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.014 * this.sourd, t + 0.12); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.1 + this.sourd * 1.6); s2.connect(g2).connect(this.maitre); s2.start(t); s2.stop(t + 2.9);
  }
  mecanique(n: BruitArme) {
    if (n === 'tissu') this.souffle(1500, 0.6, 0.06, 0.22); else if (n === 'tire') { this.souffle(1500, 4, 0.4, 0.05); this.souffle(2600, 6, 0.16, 0.12); } else if (n === 'lache') { this.souffle(2300, 5, 0.6, 0.04); setTimeout(() => this.souffle(1100, 3, 0.6, 0.07), 38); }
    else if (n === 'enraye') setTimeout(() => { this.souffle(1300, 6, 0.7, 0.07); this.souffle(3000, 9, 0.3, 0.05); }, 90);
    else if (n === 'lame') this.souffle(2700, 7, 0.3, 0.05); else if (n === 'pousse') for (let i = 0; i < 9; i++) setTimeout(() => this.souffle(1700 + i * 90, 8, 0.16, 0.028), i * 34);
    else { this.souffle(1900, 4, 0.45, 0.05); setTimeout(() => this.souffle(1200, 3, 0.5, 0.06), 60); }
  }
  douille(f: number) { this.souffle(5000 + Math.random() * 1500, 15, 0.13 * f, 0.07, 'bandpass', 0.25); this.souffle(8200, 12, 0.06 * f, 0.05); }

  /** Respiration du personnage : longue et basse au calme, courte et rauque dans la peur. */
  respirer(inspire: boolean, s: number) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime, d = 1.7 - s * 1.15, src = this.source(true), g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((0.018 + s * 0.13) * (inspire ? 0.75 : 1), t + d * (inspire ? 0.55 : 0.18)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const [f, q, a] of inspire ? [[1250, 2.2, 1], [2700, 3, 0.45]] : [[620, 1.7, 1], [1500, 2.6, 0.4]]) {
      const fi = c.createBiquadFilter(), ga = c.createGain(); fi.type = 'bandpass'; fi.Q.value = q; ga.gain.value = a; fi.frequency.setValueAtTime(f, t); fi.frequency.linearRampToValueAtTime(f * (inspire ? 1.35 : 0.72), t + d); src.connect(fi).connect(ga).connect(g);
    }
    if (s > 0.45 && !inspire) { // un filet de voix tremble dans l'expiration
      const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), og = c.createGain(), fi = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(172, t); o.frequency.linearRampToValueAtTime(138, t + d); v.frequency.value = 11; vg.gain.value = 9; v.connect(vg).connect(o.frequency); og.gain.value = 0.07 * (s - 0.4); fi.type = 'bandpass'; fi.frequency.value = 760; fi.Q.value = 2; o.connect(fi).connect(og).connect(g); for (const x of [o, v]) { x.start(t); x.stop(t + d); }
    }
    g.connect(this.sortie); src.start(t, Math.random() * 2); src.stop(t + d + 0.05);
  }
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
  /** Voix déformée : scies instables passées dans une bouche. `f` : hauteurs, `form` : voyelles. */
  private voix(d: number, gain: number, f: number[], form: [number, number][], o: { gliss?: number; trem?: number; grain?: number; attaque?: number; sat?: boolean; echo?: number } = {}) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, t = c.currentTime, g = c.createGain(), mel = c.createGain(), att = o.attaque ?? 0.02; mel.gain.value = 0.6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain * this.att), t + att); g.gain.setValueAtTime(Math.max(0.001, gain * this.att), t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const h of f) { const s = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(h, t); s.frequency.exponentialRampToValueAtTime(h * (o.gliss ?? 1), t + d); v.type = 'square'; v.frequency.value = (o.trem ?? 9) * (0.7 + Math.random() * 0.6); vg.gain.value = h * (o.grain ?? 0.08); v.connect(vg).connect(s.frequency); s.connect(mel); for (const x of [s, v]) { x.start(t); x.stop(t + d + 0.02); } }
    const n = this.source(true), ng = c.createGain(); ng.gain.value = 0.5; n.connect(ng).connect(mel); n.start(t, Math.random()); n.stop(t + d);
    for (const [fr, q] of form) { const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = q; fi.frequency.setValueAtTime(fr, t); fi.frequency.linearRampToValueAtTime(fr * (0.6 + Math.random() * 0.8), t + d); mel.connect(fi).connect(g); }
    const pa = c.createStereoPanner(); pa.pan.value = this.pan; g.connect(pa); pa.connect(o.sat ? this.sature : this.sortie); const e = c.createGain(); e.gain.value = o.echo ?? 0.6; pa.connect(e).connect(this.echo);
  }
  /** Hurlement qui commence à l'envers. */
  cri() { this.voix(0.32, 0.35, [180, 271], [[700, 3], [1500, 4]], { gliss: 3.6, attaque: 0.28 }); setTimeout(() => { this.voix(1.5, 0.3, [640, 671, 913, 1290], [[950, 3], [2300, 5], [3600, 6]], { gliss: 0.42, trem: 31, grain: 0.3, sat: true, echo: 1 }); this.grave(130, 28, 0.9, 0.9, 0.6); this.bug(2); }, 230); }
  /** Râle bas, tout en grains. */
  rale(f: number) { this.voix(0.5 + Math.random() * 0.8, 0.3 * f, [47 + Math.random() * 25, 71], [[330, 4], [840, 6], [1900, 8]], { gliss: 0.6 + Math.random(), trem: 24, grain: 0.7, attaque: 0.09 }); }
  /** Plusieurs voix parlent, aucune ne dit rien. */
  chuchoter(f = 1) {
    const n = 6 + Math.floor(Math.random() * 6), p = this.pan, a = this.att; let r = 0;
    for (let i = 0; i < n; i++) { const d = 0.07 + Math.random() * 0.13; setTimeout(() => { this.pan = Math.max(-1, Math.min(1, p + (Math.random() - 0.5) * 0.5)); this.att = a; const v = [[700, 1200], [350, 2200], [450, 900], [600, 1800]][Math.floor(Math.random() * 4)]; this.souffle(v[0], 5, 0.22 * f, d * 1.5); this.souffle(v[1], 7, 0.18 * f, d * 1.5); this.souffle(5200, 2, 0.05 * f, d * 0.6); this.pan = 0; this.att = 1; }, r * 1000); r += d + Math.random() * 0.06; }
  }
  /** Quelqu'un respire juste derrière l'oreille. */
  nuque() { const s = Math.random() < 0.5 ? -0.9 : 0.9; this.depuis(s, 1, () => { this.souffle(900, 1.4, 0.3, 0.9, 'bandpass', 0, 0.7); this.souffle(2100, 2, 0.13, 0.7); }); setTimeout(() => this.depuis(s, 1, () => this.chuchoter(1.3)), 650); }
  /** Vertèbres. */
  craque() { const n = 2 + Math.floor(Math.random() * 6), p = this.pan, a = this.att; for (let i = 0; i < n; i++) setTimeout(() => { this.pan = p; this.att = a; this.souffle(900 + Math.random() * 1700, 5, 0.75, 0.022, 'bandpass', 0.35); this.souffle(260, 2, 0.5, 0.05); this.pan = 0; this.att = 1; }, i * (35 + Math.random() * 60)); }
  /** Bloc de pierre qui pivote. */
  pierre(f: number) { this.souffle(190, 1.2, 0.5 * f, 0.7, 'lowpass', 0.5, 0.35); this.souffle(620, 2.5, 0.16 * f, 0.5, 'bandpass', 0.4, 0.3); }
  rire(f: number) { for (let i = 0; i < 6; i++) setTimeout(() => this.voix(0.34, 0.3 * f, [58 - i * 3, 87 - i * 4], [[420, 5], [900, 6]], { gliss: 0.8, trem: 5, grain: 0.05, echo: 1.2 }), i * 330); }
  parasite(d = 0.4) { this.souffle(4200, 0.4, 0.3, d, 'highpass'); this.souffle(1200, 0.5, 0.2, d); this.bug(1.5); }
  /** Une petite voix fredonne, un peu faux. */
  berceuse() { if (!this.c || this.c.state !== 'running') return; const c = this.c; [76, 74, 71, 74, 76, 81, 79.4].forEach((m, i) => { const t = c.currentTime + i * 0.62, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), g = c.createGain(), pa = c.createStereoPanner(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); v.frequency.value = 5.2; vg.gain.value = 7; v.connect(vg).connect(o.frequency); pa.pan.value = this.pan; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07 * this.att, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.66); o.connect(g).connect(pa); pa.connect(this.sortie); pa.connect(this.echo); for (const x of [o, v]) { x.start(t); x.stop(t + 0.7); } }); }
  clic() { this.souffle(3100, 5, 0.35, 0.035); }
  impact() { this.souffle(900, 1, 0.12, 0.14, 'bandpass', 0.25); }

  /** Crayon qu'on frotte : la voix des ombres. */
  crayon(force: number) { this.souffle(1900 + Math.random() * 2300, 2.6, 0.11 * force, 0.05 + Math.random() * 0.09, 'bandpass', 0.12, 0.7 + Math.random() * 0.8); }
  dechirure() { for (let i = 0; i < 6; i++) setTimeout(() => this.crayon(2.2), i * 38); this.souffle(520, 1, 0.3, 0.5, 'bandpass', 0.6); }
  coup() { this.souffle(120, 0.7, 1.1, 0.35, 'lowpass', 0.3); for (let i = 0; i < 5; i++) setTimeout(() => this.crayon(3), i * 30); }

  /** Quelques notes lentes et lointaines, réservées aux moments forts. */
  notes(suite: number[], ecart = 1.5) {
    if (!this.c) return;
    const c = this.c;
    suite.forEach((m, i) => {
      const t = c.currentTime + 0.1 + i * ecart, f = 440 * 2 ** ((m - 69) / 12);
      for (const [k, a] of [[1, 0.1], [2, 0.03], [3.01, 0.012]]) {
        const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
        o.connect(g); g.connect(this.sortie); g.connect(this.echo); o.start(t); o.stop(t + 3.8);
      }
    });
  }

  /** Appelé à chaque image avec la distance de l'ombre la plus proche. */
  avancer(dt: number, proche: number, nombre: number) {
    if (!this.c || this.c.state !== 'running') return;
    const f = nombre ? Math.max(0, 1 - proche / 45) : 0;
    this.menace.gain.setTargetAtTime(0.02 + f * 0.13, this.c.currentTime, 0.6);
    this.grattage -= dt; this.sourd = Math.max(0, this.sourd - dt * 0.12);
    if (f > 0 && this.grattage < 0) { this.crayon(f * f * 1.6); if (Math.random() < 0.05) this.rale(f); this.grattage = 0.03 + Math.random() * 0.14; }
  }
}
