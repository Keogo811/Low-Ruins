// Tous les sons sont fabriqués par le code : aucun fichier audio à charger.
export class Son {
  private c?: AudioContext;
  private sortie!: GainNode;
  private echo!: ConvolverNode;
  private bruit!: AudioBuffer;
  private menace!: GainNode;
  private grattage = 0;
  volume = 0.7;

  demarrer() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch (e) { console.error('Son indisponible :', e); return; }
    const c = this.c, n = c.sampleRate;
    this.sortie = c.createGain(); this.sortie.gain.value = this.volume; this.sortie.connect(c.destination);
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

  regler(v: number) { this.volume = v; if (this.c) this.sortie.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  pause() { void this.c?.suspend(); }

  private source(boucle = false) { const s = this.c!.createBufferSource(); s.buffer = this.bruit; s.loop = boucle; s.loopEnd = 3; return s; }

  private souffle(f: number, q: number, gain: number, duree: number, type: BiquadFilterType = 'bandpass', echo = 0, vitesse = 1) {
    if (!this.c || this.c.state !== 'running') return;
    const c = this.c, s = this.source(), fi = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    fi.type = type; fi.frequency.value = f; fi.Q.value = q; s.playbackRate.value = vitesse;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(fi).connect(g).connect(this.sortie);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    s.start(t, Math.random() * 2, duree + 0.05);
  }

  pas(course: boolean) { this.souffle(300 + Math.random() * 160, 0.8, course ? 0.32 : 0.2, 0.13, 'lowpass', 0.1); this.souffle(2300, 0.7, 0.025, 0.09); }

  eau(course: boolean) { this.souffle(900 + Math.random() * 500, 0.9, course ? 0.3 : 0.17, 0.22, 'bandpass', 0.25, 0.8); this.souffle(2600, 0.8, 0.04, 0.3, 'highpass', 0.15); }

  /** Le 7,63 mm claque sec, puis l'écho remplit la plaine. */
  tir() {
    this.souffle(2600, 0.4, 0.85, 0.09, 'lowpass', 1); this.souffle(190, 0.7, 1, 0.3, 'lowpass', 0.8); setTimeout(() => { this.souffle(3600, 6, 0.12, 0.03); }, 45);
  }
  mecanique(n: 'lame' | 'pousse' | 'culasse') {
    if (n === 'lame') this.souffle(2700, 7, 0.3, 0.05); else if (n === 'pousse') for (let i = 0; i < 9; i++) setTimeout(() => this.souffle(1700 + i * 90, 8, 0.16, 0.028), i * 34);
    else { this.souffle(1900, 4, 0.45, 0.05); setTimeout(() => this.souffle(1200, 3, 0.5, 0.06), 60); }
  }
  douille() { setTimeout(() => { for (let i = 0; i < 3; i++) setTimeout(() => this.souffle(5200 + Math.random() * 900, 14, 0.09 / (i + 1), 0.05, 'bandpass', 0.2), i * 95); }, 420); }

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
  cri() { this.bug(2); this.dechirure(); this.grave(210, 38, 0.5, 0.9, 1); }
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
    this.grattage -= dt;
    if (f > 0 && this.grattage < 0) { this.crayon(f * f * 1.6); this.grattage = 0.03 + Math.random() * 0.16; }
  }
}
