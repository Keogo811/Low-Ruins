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

  tir() {
    this.souffle(1400, 0.4, 0.9, 0.16, 'lowpass', 0.9); this.souffle(180, 0.7, 1, 0.4, 'lowpass', 0.7);
  }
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
